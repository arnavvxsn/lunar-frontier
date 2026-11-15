import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { ArrowLeft, AudioLines, Compass, Crosshair, Footprints, Headset, Radio, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { useMouseLock } from '../../outpost/useMouseLock'
import { useMissionAudio } from '../../outpost/sound'
import { eagleHeading } from '../surface'
import StoryEvaScene from './StoryEvaScene'
import type { EvaGoal, EvaTelemetry } from './StoryEvaScene'
import { createEvaSite } from './evaSite'
import type { EvaQuality, Landing, Point } from './evaSite'
import { canWalk, isOutside, noMovement } from './evaMotion'
import type { Move, Phase } from './evaMotion'
import './story-eva.css'

type Progress = { sample: boolean; reflector: boolean }

export type StoryEvaProps = {
  landing: Landing
  progress: Progress
  quality?: EvaQuality
  resumeSurface?: boolean
  onFirstStep?: () => void
  onObjective: (id: keyof Progress) => void
  onReboarded: () => void
  onBack: () => void
}

const keyMoves: Record<string, Move | undefined> = {
  w: 'forward', ArrowUp: 'forward', s: 'back', ArrowDown: 'back',
  a: 'left', ArrowLeft: 'left', d: 'right', ArrowRight: 'right', Shift: 'fast', ' ': 'hop',
}
const instructions: Record<Phase, { title: string; hint: string; action?: string }> = {
  oxygen: { title: 'Prepare for the moonwalk', hint: 'Buzz Aldrin is aboard Eagle. Check the oxygen supply before opening the hatch.', action: 'Check suit oxygen' },
  pack: { title: 'Connect your backpack', hint: 'Your portable life-support system supplies oxygen and keeps you cool outside Eagle.', action: 'Check life support' },
  hatch: { title: 'Depressurize Eagle', hint: 'With your suits ready, vent the cabin and crawl feet-first onto the porch.', action: 'Open hatch and descend' },
  egress: { title: 'Out of Eagle', hint: 'July 21, 1969 · Armstrong descends nine rungs to the footpad.' },
  sample: { title: 'Collect a contingency sample', hint: 'Follow the diamond to the loose soil. A small sample gives scientists something to study if Houston calls you back.', action: 'Equip contingency sampler' },
  scoop: { title: 'Scoop the lunar soil', hint: 'Keep holding until there is enough soil in the bag.', action: 'Hold to scoop' },
  bag: { title: 'Secure the sample', hint: 'Seal the bag and tuck it into your suit pocket.', action: 'Seal sample bag' },
  cache: { title: 'Pick up the laser reflector', hint: 'Meet Buzz outside Eagle. The case is by the equipment bay.', action: 'Pick up laser reflector' },
  carry: { title: 'Carry the reflector to the science site', hint: 'Follow the marker away from Eagle so the lander won’t interfere with the experiment.', action: 'Place and open reflector' },
  align: { title: 'Aim the reflector at Earth', hint: 'Center the bubble and turn the panel until both indicators are green.', action: 'Lock the reflector' },
  return: { title: 'Return to Eagle', hint: 'Follow the marker to the footpad. Climb back inside with the sample.', action: 'Climb back into Eagle' },
  ingress: { title: 'Back up the ladder', hint: 'July 21, 1969 · Closeout of the first moonwalk.' },
  stow: { title: 'Secure the sample for flight', hint: 'Buzz is back in the cabin. Put the sample in stowage and seal the hatch for ascent.', action: 'Stow sample and seal hatch' },
  done: { title: 'Both crew back aboard', hint: 'Hatch sealed. The sample is ready for the trip home.' },
}
const firstStep = 'That’s one small step for [a] man, one giant leap for mankind.'
const startsOnSurface = ({ sample, reflector }: Progress): Phase => reflector ? 'return' : sample ? 'cache' : 'sample'
const readyRadio: Partial<Record<Phase, { speaker: string; line: string }>> = {
  oxygen: { speaker: 'Houston', line: 'Eagle, the surface checklist is yours. Verify your suit before opening the hatch.' },
  pack: { speaker: 'Buzz Aldrin', line: 'Cabin checks good, Neil. Let’s get the backpacks online.' },
  hatch: { speaker: 'Buzz Aldrin', line: 'I’ll guide your feet through the hatch. Take it slow.' },
  cache: { speaker: 'Buzz Aldrin', line: 'The reflector is in the gray case. I’ll meet you at the ladder.' },
  carry: { speaker: 'Houston', line: 'Set it down at the science site. We need a clear view from Earth.' },
  align: { speaker: 'Houston', line: 'Adjust the level first, then line up with Earth.' },
  return: { speaker: 'Houston', line: 'Good work, Eagle. You can head back to the ladder.' },
  stow: { speaker: 'Buzz Aldrin', line: 'I’m in. Let’s stow the sample before liftoff.' },
}

class EvaDisplayBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

export default function StoryEva({
  landing, progress, quality = 'medium', resumeSurface = false, onFirstStep, onObjective, onReboarded, onBack,
}: StoryEvaProps) {
  const [resumed] = useState(resumeSurface)
  const [phase, setPhase] = useState<Phase>(() => resumed ? startsOnSurface(progress) : 'oxygen')
  const [telemetry, setTelemetry] = useState<EvaTelemetry | null>(null)
  const [first, setFirst] = useState(false)
  const [help, setHelp] = useState(false)
  const [sound, setSound] = useState(true)
  const [level, setLevel] = useState(16)
  const [aim, setAim] = useState(-24)
  const [fill, setFill] = useState(0)
  const [grounded, setGrounded] = useState(false)
  const [sceneAttempt, setSceneAttempt] = useState(0)
  const [gpuFailed, setGpuFailed] = useState(false)
  const [reduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [firstLine, setFirstLine] = useState(false)
  const scene = useRef<HTMLDivElement>(null)
  const marker = useRef<HTMLDivElement>(null)
  const controls = useRef({ ...noMovement })
  const view = useRef({ yaw: eagleHeading, pitch: 0 })
  const skip = useRef(false)
  const scoopHeld = useRef(false)
  const stick = useRef({ forward: 0, side: 0 })
  const holdStarted = useRef(0)
  const footSound = useRef(0)
  const play = useMissionAudio(sound)
  const site = useMemo(() => createEvaSite({ x: landing.x, z: landing.z }), [landing.x, landing.z])
  const moving = canWalk(phase) && !help
  const outside = isOutside(phase)
  const playingScene = phase === 'egress' || phase === 'ingress'
  const aligned = Math.abs(level) <= 3 && Math.abs(aim) <= 4
  const current = instructions[phase]
  const radio = firstLine ? { speaker: 'Neil Armstrong · historic transmission', line: firstStep } : readyRadio[phase]
  const goal = useMemo<EvaGoal | null>(() => {
    const point: Point | undefined = {
      sample: site.sample, cache: site.cache, carry: site.reflector, return: site.foot,
    }[phase as 'sample' | 'cache' | 'carry' | 'return']
    return point ? { point, name: { sample: 'Sample site', cache: 'Equipment bay', carry: 'Science site', return: 'Eagle ladder' }[phase as 'sample' | 'cache' | 'carry' | 'return'],
      reach: phase === 'cache' ? 1.64 : phase === 'return' ? 1.5 : 1.32 } : null
  }, [phase, site])
  const canAct = !gpuFailed && (!goal || Boolean(telemetry?.available)) && (phase !== 'align' || aligned)
  const look = useCallback((dx: number, dy: number) => {
    view.current.yaw -= dx * .004
    view.current.pitch = Math.max(-.62, Math.min(.88, view.current.pitch - dy * .0034))
  }, [])
  const { locked, supported, toggle, unlock, recentlyUnlocked } = useMouseLock(scene, moving, look)
  const resetInput = useCallback(() => {
    controls.current = { ...noMovement }
    stick.current = { forward: 0, side: 0 }
    scoopHeld.current = false
  }, [])
  const go = useCallback((next: Phase) => {
    setTelemetry(null)
    setPhase(next)
    resetInput()
    setFirstLine(false)
  }, [resetInput])

  const sceneArrived = useCallback(() => {
    if (phase === 'egress') {
      go(startsOnSurface(progress))
      setFirstLine(true)
      onFirstStep?.()
    } else if (phase === 'ingress') {
      go('stow')
    }
  }, [phase, progress, go, onFirstStep])

  const footfall = useCallback(() => {
    const now = performance.now()
    if (now - footSound.current > 260) {
      footSound.current = now
      play('boots', .42)
    }
  }, [play])

  const perform = useCallback(() => {
    if (!canAct || help) return
    switch (phase) {
      case 'oxygen': play('switch', .62, sound); go('pack'); break
      case 'pack': play('accept', .57); go('hatch'); break
      case 'hatch': setGrounded(true); play('door', .73); go('egress'); break
      case 'sample': play('switch', .52); go('scoop'); break
      case 'bag':
        play('accept', .70)
        onObjective('sample')
        go(progress.reflector ? 'return' : 'cache')
        break
      case 'cache': play('switch', .62); go('carry'); break
      case 'carry': play('door', .52); go('align'); break
      case 'align':
        play('accept', .78)
        onObjective('reflector')
        go('return')
        break
      case 'return': play('boots', .64); go('ingress'); break
      case 'stow':
        play('door', .73)
        go('done')
        break
      default: break
    }
  }, [canAct, go, help, onObjective, phase, play, progress.reflector, sound])

  useEffect(() => {
    if (phase !== 'done') return
    const timer = window.setTimeout(onReboarded, reduced ? 320 : 980)
    return () => window.clearTimeout(timer)
  }, [phase, onReboarded, reduced])
  useEffect(() => {
    if (!firstLine) return
    const timer = window.setTimeout(() => setFirstLine(false), 7600)
    return () => window.clearTimeout(timer)
  }, [firstLine])
  useEffect(() => {
    if (phase !== 'scoop') return
    let handle = 0
    let ratio = 0
    const tick = (now: number) => {
      const next = scoopHeld.current ? Math.min(1, (now - holdStarted.current) / 1420) : 0
      if (next !== ratio) {
        ratio = next
        setFill(next)
      }
      if (next >= 1) {
        play('boots', .82)
        go('bag')
      } else handle = requestAnimationFrame(tick)
    }
    setFill(0)
    handle = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(handle)
  }, [phase, go, play])

  const holdScoop = useCallback((held: boolean) => {
    if (held && !scoopHeld.current) holdStarted.current = performance.now()
    scoopHeld.current = held
  }, [])

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      if (key === 'Escape') {
        resetInput()
        if (locked || recentlyUnlocked()) { unlock(); return }
        setHelp(value => !value)
        return
      }
      if (help || event.target instanceof HTMLInputElement) return
      if (key === 'e' && !event.repeat) {
        if (phase === 'scoop') holdScoop(true)
        else perform()
        return
      }
      if (!moving) return
      if (!event.repeat && key === 'f') { setFirst(value => !value); return }
      if (!event.repeat && key === 'l') { toggle(); return }
      if (key === ' ' && event.target instanceof HTMLButtonElement) return
      const move = keyMoves[key]
      if (move) {
        event.preventDefault()
        if (!event.repeat || move !== 'hop') controls.current[move] = true
      }
    }
    function keyup(event: KeyboardEvent) {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      if (key === 'e') holdScoop(false)
      const move = keyMoves[key]
      if (move) controls.current[move] = false
    }
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', resetInput)
    return () => {
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', resetInput)
    }
  }, [help, moving, locked, holdScoop, perform, phase, recentlyUnlocked, resetInput, toggle, unlock])

  function dragStart(event: PointerEvent<HTMLDivElement>) {
    if (!moving || locked || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function dragLook(event: PointerEvent<HTMLDivElement>) {
    if (!moving || locked || !event.currentTarget.hasPointerCapture(event.pointerId)) return
    look(event.movementX, event.movementY)
  }
  const joystickOrigin = useRef({ x: 0, y: 0 })
  function steer(event: PointerEvent<HTMLButtonElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    const dx = event.clientX - joystickOrigin.current.x, dy = event.clientY - joystickOrigin.current.y
    const span = Math.max(35, Math.hypot(dx,dy))
    stick.current = { forward: -dy / span, side: dx / span }
    event.currentTarget.style.setProperty('--stick-x', `${dx * 24 / span}px`)
    event.currentTarget.style.setProperty('--stick-y', `${dy * 24 / span}px`)
  }
  function steerEnd(event: PointerEvent<HTMLButtonElement>) {
    stick.current = { forward: 0, side: 0 }
    event.currentTarget.style.setProperty('--stick-x', '0px')
    event.currentTarget.style.setProperty('--stick-y', '0px')
  }
  function retry() {
    setGpuFailed(false)
    setSceneAttempt(value => value + 1)
    setPhase(resumed ? startsOnSurface(progress) : 'oxygen')
    setTelemetry(null)
  }

  const fallback = <div className="eva-graphics-note"><strong>3D display unavailable</strong>
    <p>Enable hardware acceleration in your browser and reopen the moonwalk. Your saved milestones are kept.</p>
    <button onClick={retry}><RotateCcw size={16}/> Try the 3D display again</button>
  </div>
  const hires = quality === 'high'
  return <main className={`story-eva ${first && moving ? 'eva-first' : ''}`} aria-label="Apollo 11 moonwalk"
    data-eva-phase={phase} data-landing-x={landing.x} data-landing-z={landing.z}
    data-player-x={telemetry?.x} data-player-z={telemetry?.z} data-eva-x={telemetry?.x} data-eva-z={telemetry?.z}>
    <div ref={scene} className="eva-display" onPointerDown={dragStart} onPointerMove={dragLook}>
      {!gpuFailed && <EvaDisplayBoundary key={sceneAttempt} fallback={fallback}>
        <Canvas camera={{ near: .045, far: 335, fov: 59 }} dpr={hires ? [1,1.66] : quality === 'medium' ? [1,1.28] : 1}
          shadows={quality !== 'low'} gl={{ powerPreference: 'high-performance', antialias: quality !== 'low' }} fallback={fallback}
          onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', () => setGpuFailed(true), { once: true })}>
          <Suspense fallback={null}>
            <StoryEvaScene site={site} quality={quality} phase={phase} reduced={reduced}
              keys={controls} view={view} stick={stick} marker={marker} skip={skip} scoopHeld={scoopHeld}
              goal={goal} first={first} resumed={resumed} sampleSecured={progress.sample} hasReflector={progress.reflector}
              level={level} aim={aim} onArrive={sceneArrived} onTelemetry={setTelemetry} onFoot={footfall}/>
          </Suspense>
        </Canvas>
      </EvaDisplayBoundary>}
      {gpuFailed && fallback}
    </div>
    <div ref={marker} aria-hidden="true" className="eva-world-marker"><i/><span>{goal?.name}</span></div>
    {first && moving && <div className="eva-visor" aria-hidden="true"><Crosshair size={19}/></div>}
    <header className="eva-header">
      <button onClick={onBack}><ArrowLeft size={16}/> <span>Story menu</span></button>
      <div className="eva-location"><span>APOLLO 11</span><strong>SEA OF TRANQUILITY</strong><span>JUL 21 · 1969 UTC</span></div>
      <div className="eva-header-actions">
        <button aria-pressed={sound} aria-label="Mission sound" onClick={() => {
          if (!sound) play('radio',.6,true)
          setSound(!sound)
        }}>{sound ? <Volume2 size={16}/> : <VolumeX size={16}/>}</button>
        <button aria-expanded={help} onClick={() => { unlock(); resetInput(); setHelp(!help) }}><Headset size={16}/> <span>Controls</span></button>
      </div>
    </header>
    {!gpuFailed && <div className="eva-readout">
      <section className="eva-objective" aria-label="Current task">
        <div className="eva-objective-top"><span>{outside ? 'LUNAR SURFACE' : 'LUNAR MODULE EAGLE'}</span>
          <span>{Number(progress.sample) + Number(progress.reflector)} / 2 EVA tasks</span></div>
        <h1>{current.title}</h1>
        <p>{current.hint}</p>
        {goal && <div className="eva-bearing" aria-label="Navigation guidance">
          <Compass size={17} style={{ transform: `rotate(${-(telemetry?.angle ?? 0)}deg)` }}/>
          <span>{goal.name} {telemetry ? `· ${telemetry.distance} m` : ''}</span>
          {telemetry && !telemetry.available && <small>{Math.abs(telemetry.angle) > 35 ? 'Turn toward the diamond' : 'Walk to the diamond'}</small>}
        </div>}
        {phase === 'align' && <div className="eva-alignment">
          <label><span>Bubble level <output data-good={Math.abs(level) <= 3}>{level > 0 ? '+' : ''}{level}°</output></span>
            <input type="range" min="-24" max="24" step="1" value={level} onChange={event => setLevel(event.currentTarget.valueAsNumber)}/>
            <span className="eva-bubbles"><i style={{ left: `${50 + level * 1.59}%` }}/></span>
          </label>
          <label><span>Earth alignment <output data-good={Math.abs(aim) <= 4}>{aim > 0 ? '+' : ''}{aim}°</output></span>
            <input type="range" min="-38" max="38" step="1" value={aim} onChange={event => setAim(event.currentTarget.valueAsNumber)}/>
          </label>
        </div>}
        {phase === 'scoop' && <progress aria-label="Scoop progress" max={1} value={fill}/>}
        {current.action && (phase === 'scoop' ? <button className="eva-action" type="button"
          onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); holdScoop(true) }}
          onPointerUp={() => holdScoop(false)} onLostPointerCapture={() => holdScoop(false)}
          onKeyDown={event => { if (event.key === ' ' || event.key === 'Enter') holdScoop(true) }}
          onKeyUp={event => { if (event.key === ' ' || event.key === 'Enter') holdScoop(false) }}>
          <kbd>E</kbd> {current.action}</button> : <button className="eva-action" type="button" onClick={perform} disabled={!canAct || help}>
          <kbd>E</kbd> {current.action}</button>)}
        {playingScene && <button onClick={() => { skip.current = true }} className="eva-bypass">Skip animation</button>}
      </section>
    </div>}
    {radio && !gpuFailed && <aside className="eva-radio" aria-live="polite" key={radio.speaker + phase}>
      {firstLine ? <AudioLines size={18}/> : <Radio size={17}/>}
      <div><strong>{radio.speaker}</strong><p>{radio.line}</p></div>
    </aside>}
    {moving && !gpuFailed && <div className="eva-quick">
      <span><Footprints size={15}/> {telemetry?.siteDistance ?? 5} m from Eagle</span>
      <button onClick={() => setFirst(!first)}><kbd>F</kbd> {first ? 'Suit cam' : 'Follow cam'}</button>
      {supported && <button onClick={toggle}><kbd>L</kbd> {locked ? 'Release mouse' : 'Lock mouse'}</button>}
    </div>}
    {moving && !gpuFailed && <div className="eva-touch">
      <button type="button" className="eva-joystick" aria-label="Walk joystick" onPointerDown={event => {
        joystickOrigin.current = { x: event.clientX, y: event.clientY }
        event.currentTarget.setPointerCapture(event.pointerId)
      }} onPointerMove={steer} onPointerUp={steerEnd} onLostPointerCapture={steerEnd}><i /></button>
      <button type="button" className="eva-hop" onClick={() => { controls.current.hop = true }}>Hop</button>
    </div>}
    {help && <div className="eva-help" role="dialog" aria-modal="true" aria-label="Moonwalk controls">
      <section>
        <h2>Moonwalk controls</h2>
        <dl>
          <div><dt>WASD or arrows</dt><dd>Move across the surface</dd></div>
          <div><dt>Drag in the scene</dt><dd>Look around</dd></div>
          <div><dt>L</dt><dd>Lock or release the mouse</dd></div>
          <div><dt>Shift · Space</dt><dd>Move faster · low-gravity hop</dd></div>
          <div><dt>E · F</dt><dd>Interact · change camera</dd></div>
          <div><dt>Esc</dt><dd>Release the mouse or open this guide</dd></div>
        </dl>
        <button autoFocus onClick={() => setHelp(false)}>Done</button>
      </section>
    </div>}
    {grounded && phase === 'egress' && <div className="eva-hatch-fade" aria-hidden="true"/>}
  </main>
}
