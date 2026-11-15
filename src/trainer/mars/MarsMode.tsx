import { Component, memo, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Vector3 } from 'three'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BatteryCharging, ChevronUp, CircleHelp, Compass, Footprints, House, MapPin, Mouse, Radio, Tablet, Truck, Volume2, VolumeOff, Wind, X } from 'lucide-react'
import { useMissionAudio } from '../outpost/sound'
import { useMouseLock } from '../outpost/useMouseLock'
import MarsPilot from './MarsPilot'
import MarsWorld from './MarsWorld'
import MarsTask from './MarsTask'
import ScienceSites from './ScienceSites'
import ScienceTask from './ScienceTask'
import { ScienceCamera, ScienceFilmCaption } from './ScienceFilm'
import { HabitatPanel, MarsDialog, MarsTablet } from './MarsTablet'
import type { MarsTabletView } from './MarsTablet'
import { advanceSol, conditions, loadExpedition, recordTask, saveExpedition, tick } from './expedition'
import type { Expedition } from './expedition'
import { groundAt, newPose, newRover, stations } from './marsConfig'
import type { MarsInput, MarsPose, MarsRover, MarsStationId, MarsTaskId } from './marsConfig'
import { fileEvidence, scienceGoals, scienceIds, toggleEvidence, transmit } from './scienceLog'
import type { Conclusion, ScienceFilmId, ScienceTaskId } from './scienceLog'
import './mars.css'

const Landscape = memo(MarsWorld)
const Pilot = memo(MarsPilot)
const walkKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'ShiftLeft', 'ShiftRight'])
const controls = [
  ['ArrowUp', 'Move forward', ArrowUp],
  ['ArrowLeft', 'Move left', ArrowLeft],
  ['ArrowDown', 'Move back', ArrowDown],
  ['ArrowRight', 'Move right', ArrowRight],
] as const

const report: Record<MarsTaskId, string> = {
  solar: 'Cells cleaned. The auxiliary array is back online.',
  oxygen: 'Oxygen plant online. Refill faster in the habitat.',
  sample: 'Sample cataloged. Your discovery is stored in the tablet.',
}
const trailRoutes = {
  survey: [[-12,4],[-20,-4],[-23,-11],[-24,-17],[-25,-22]],
  context: [[8,5],[15,1],[18,-5],[17,-14],[19,-20],[22,-24]],
  core: [[8,5],[16,2],[23,-7],[27,-18],[32,-26],[36,-33]],
} as const

function scienceStation(id: MarsStationId): id is ScienceTaskId {
  return scienceIds.some(site => site === id)
}

function workAvailable(run: Expedition, id: MarsStationId): id is ScienceTaskId | 'solar' | 'oxygen' {
  if (scienceStation(id)) return !run.science.records[id]
  return (id === 'solar' || id === 'oxygen') && !run.done.includes(id)
}

function pointFor(id: MarsStationId, rover: MarsRover) {
  return id === 'rover' ? rover : stations[id]
}

function nearestStation(pose: MarsPose, rover: MarsRover): MarsStationId | undefined {
  if (rover.boarded) return
  if (pose.inside) return 'habitat'
  let nearest: MarsStationId | undefined
  let range = Infinity
  for (const id of [...scienceIds, 'solar', 'oxygen', 'rover'] as const) {
    const point = pointFor(id, rover)
    const distance = Math.hypot(point.x - pose.x, point.z - pose.z)
    if (distance <= stations[id].reach && distance < range) {
      nearest = id
      range = distance
    }
  }
  return nearest
}

class MarsSceneBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFailure() }
  render() { return this.state.failed ? null : this.props.children }
}

function Trail({ target, x, z, onProject }: { target: MarsStationId; x: number; z: number; onProject: (left: number, top: number, visible: boolean) => void }) {
  const position = useMemo(() => new Vector3(), [])
  const height = groundAt(x, z) + (target === 'habitat' ? 4.25 : 2.6)
  useFrame(({ camera, size }) => {
    camera.updateMatrixWorld()
    position.set(x, height, z).project(camera)
    const visible = position.z > -1 && position.z < 1 && Math.abs(position.x) < .90 && Math.abs(position.y) < .82
    onProject((position.x * .5 + .5) * size.width, (-position.y * .5 + .5) * size.height, visible)
  })
  return scienceStation(target) && trailRoutes[target].map(([tx, tz]) => <mesh key={tx} position={[tx, groundAt(tx, tz) + .032, tz]} rotation-x={-Math.PI / 2}>
    <ringGeometry args={[.21, .30, 4, 1, Math.PI / 4]} />
    <meshBasicMaterial color="#eaa96b" transparent opacity={.77} toneMapped={false} depthWrite={false} />
  </mesh>)
}

export default function MarsMode({ onBack }: { onBack: () => void }) {
  const [run, setRun] = useState(loadExpedition)
  const [pose, setPose] = useState(newPose)
  const [target, setTarget] = useState<MarsStationId | null>(null)
  const [panel, setPanel] = useState<'tablet' | 'habitat' | 'help' | null>(null)
  const [task, setTask] = useState<'solar' | 'oxygen' | ScienceTaskId | null>(null)
  const [film, setFilm] = useState<ScienceFilmId | null>(null)
  const [filmLeaving, setFilmLeaving] = useState(false)
  const [tabletPage, setTabletPage] = useState<MarsTabletView>('expeditions')
  const [now, setNow] = useState(Date.now)
  const [notice, setNotice] = useState('')
  const [fading, setFading] = useState(false)
  const [audio, setAudio] = useState(false)
  const [failed, setFailed] = useState(false)
  const [reduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const stage = useRef<HTMLDivElement>(null)
  const marker = useRef<HTMLSpanElement>(null)
  const poseRef = useRef(pose)
  const rover = useRef(newRover())
  const publishedRover = useRef(newRover())
  const [roverStatus, setRoverStatus] = useState(newRover)
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const input = useRef<MarsInput>({ keys: new Set(), move: [0, 0], look: [0, 0], jump: false })
  const shiftTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const audioCue = useMissionAudio(audio)
  const arrival = !run.arrived
  const obscured = !!panel || !!task || !!film || fading || failed
  const active = !obscured && !arrival
  const env = conditions(run)
  const guided = target ?? (run.air < 24 ? 'habitat' : scienceIds.find(id => !run.science.records[id]) ?? 'habitat')
  const reply = run.science.message
  const replyReady = !!reply && now >= reply.due
  const destination = pointFor(guided, roverStatus)
  const distance = Math.round(Math.hypot(destination.x - pose.x, destination.z - pose.z))
  const bearing = Math.atan2(destination.x - pose.x, pose.z - destination.z) + pose.yaw
  const compass = ['N','NE','E','SE','S','SW','W','NW'][Math.round((-pose.yaw * 4 / Math.PI % 8 + 8) % 8) % 8]
  const nearest = nearestStation(pose, roverStatus)
  const prompt = roverStatus.boarded
    ? Math.abs(roverStatus.speed) < .72 ? 'Step out of rover' : ''
    : nearest ? nearest === 'habitat' ? 'Use habitat panel' : nearest === 'rover' ? 'Board rover' : workAvailable(run, nearest) ? `Use ${stations[nearest].title}` : '' : ''

  const clearMotion = useCallback(() => {
    input.current.keys.clear()
    input.current.move = [0, 0]
    input.current.look = [0, 0]
    input.current.jump = false
    drag.current = null
  }, [])
  const sendLook = useCallback((x: number, y: number) => {
    input.current.look[0] += x
    input.current.look[1] += y
  }, [])
  const { locked, supported, toggle, unlock, recentlyUnlocked } = useMouseLock(stage, active, sendLook)
  const drawMarker = useCallback((left: number, top: number, visible: boolean) => {
    const label = marker.current
    if (!label) return
    label.style.visibility = visible ? 'visible' : 'hidden'
    if (visible) label.style.transform = `translate3d(${left}px, ${top}px, 0) translate(-50%, -50%)`
  }, [])
  const failScene = useCallback(() => setFailed(true), [])
  const aimUpdate = useCallback((value: MarsPose) => {
    poseRef.current = value
    setPose(value)
    const live = rover.current
    const last = publishedRover.current
    if (last.boarded !== live.boarded || Math.abs(last.speed - live.speed) > .2 || Math.hypot(last.x - live.x, last.z - live.z) > .28) {
      const next = { ...live }
      publishedRover.current = next
      setRoverStatus(next)
    }
  }, [])

  useEffect(() => { if (!active) clearMotion() }, [active, clearMotion])
  useEffect(() => {
    if (!active) return
    const clock = window.setInterval(() => setRun(current => tick(current, poseRef.current.inside)), 1000)
    return () => window.clearInterval(clock)
  }, [active])
  useEffect(() => {
    if (run.arrived) saveExpedition(run)
  }, [run])
  useEffect(() => {
    if (!notice) return
    const id = window.setTimeout(() => setNotice(''), 5100)
    return () => window.clearTimeout(id)
  }, [notice])
  useEffect(() => () => window.clearTimeout(shiftTimer.current), [])
  const replyDue = reply?.due
  useEffect(() => {
    if (!replyDue) return
    const timer = window.setInterval(() => {
      const time = Date.now()
      setNow(time)
      if (time >= replyDue) window.clearInterval(timer)
    }, 300)
    return () => window.clearInterval(timer)
  }, [replyDue])

  const landed = useCallback(() => {
    setRun(current => current.arrived ? current : { ...current, arrived: true })
  }, [])
  const openPanel = useCallback((opened: typeof panel, view: MarsTabletView = 'expeditions') => {
    unlock()
    clearMotion()
    audioCue(opened ? 'tablet' : 'switch', .6)
    if (opened === 'tablet') setTabletPage(view)
    setPanel(opened)
  }, [audioCue, clearMotion, unlock])

  const interact = useCallback(() => {
    if (!active) return
    if (rover.current.boarded) {
      if (Math.abs(rover.current.speed) >= .72) {
        setNotice('Ease off the controls. Step out after the rover slows.')
        return
      }
      rover.current.boarded = false
      clearMotion()
      audioCue('door', .48)
      return
    }
    const id = nearestStation(poseRef.current, rover.current)
    if (id === 'rover') {
      clearMotion()
      audioCue('motor', .55)
      rover.current.boarded = true
      setNotice('WASD to drive. Release the keys and let the rover slow before stepping out.')
    } else if (id === 'habitat') {
      openPanel('habitat')
    } else if (id && workAvailable(run, id)) {
      unlock()
      clearMotion()
      setTask(id)
      audioCue('scan', .52)
    }
  }, [active, audioCue, clearMotion, openPanel, run, unlock])

  useEffect(() => {
    function down(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || failed) return
      if (film) {
        if (event.code === 'Escape' && !event.repeat) setFilmLeaving(true)
        return
      }
      if (event.code === 'KeyT' && !event.repeat && !task && !arrival && !fading && (panel === null || panel === 'tablet')) {
        event.preventDefault()
        openPanel(panel ? null : 'tablet')
        return
      }
      if (!active) return
      if (event.code === 'KeyL' && !event.repeat) {
        event.preventDefault()
        toggle()
        return
      }
      if (event.code === 'Escape' && !event.repeat) {
        if (locked || recentlyUnlocked()) unlock()
        else openPanel('tablet')
        return
      }
      if (event.code === 'KeyE' && !event.repeat) interact()
      if (walkKeys.has(event.code)) {
        event.preventDefault()
        input.current.keys.add(event.code)
      }
      if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault()
        if (!event.repeat) input.current.jump = true
      }
    }
    function up(event: KeyboardEvent) { input.current.keys.delete(event.code) }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clearMotion)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clearMotion)
    }
  }, [active, arrival, clearMotion, failed, fading, film, interact, locked, openPanel, panel, recentlyUnlocked, task, toggle, unlock])

  function startDragging(event: PointerEvent<HTMLDivElement>) {
    if (!active || locked || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
  }

  function dragView(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current || drag.current.id !== event.pointerId) return
    sendLook(event.clientX - drag.current.x, event.clientY - drag.current.y)
    drag.current.x = event.clientX
    drag.current.y = event.clientY
  }

  function markDone(id: MarsTaskId) {
    setRun(current => recordTask(current, id))
    setNotice(report[id])
    setTarget(current => current === id ? null : current)
    setTask(null)
    audioCue('accept', .62)
  }

  function recordDiscovery(id: ScienceTaskId, quality: number) {
    setRun(current => ({
      ...current,
      science: fileEvidence(current.science, id, current.sol, quality),
      samples: current.samples + Number(id === 'core' && !current.science.records.core),
    }))
    setTarget(current => current === id ? null : current)
    setTask(null)
    setFilmLeaving(false)
    setFilm(id)
    audioCue('accept', .65)
  }

  const endFilm = useCallback(() => {
    if (!film) return
    setFilm(null)
    setFilmLeaving(false)
    if (film === 'review' || film === 'revise') {
      setRun(current => ({ ...current, science: { ...current.science, reel: true } }))
      openPanel('tablet', 'journal')
    } else {
      setNotice(`${scienceGoals[film].entry} recorded. Open the science log to pin it.`)
    }
  }, [film, openPanel])

  function sendReport(conclusion: Conclusion) {
    const time = Date.now()
    setNow(time)
    setRun(current => ({ ...current, science: transmit(current.science, conclusion, time) }))
    audioCue('radio', .65)
  }

  function reviewReport() {
    if (!reply || !replyReady) return
    setPanel(null)
    setFilmLeaving(false)
    setFilm(reply.conclusion === 'candidate' ? 'review' : 'revise')
    audioCue('radio', .65)
  }

  function reviseReport() {
    if (reply?.conclusion !== 'tooStrong' || !replyReady || !run.science.reel) return
    setRun(current => ({ ...current, science: { ...current.science, message: null, reel: false } }))
  }

  function rest() {
    setPanel(null)
    setFading(true)
    audioCue('door', .54)
    shiftTimer.current = window.setTimeout(() => {
      setRun(advanceSol)
      setTarget(null)
      setFading(false)
      setNotice('Fresh sol. Suit air is full.')
    }, reduced ? 70 : 660)
  }

  function pin(id: MarsStationId) {
    setTarget(id)
    openPanel(null)
  }

  return <main className="mars-mode" aria-label="Ares Station Mars free play" data-sol={run.sol} data-task-count={run.done.length} data-evidence-count={Object.keys(run.science.records).length} data-rover={roverStatus.boarded} data-zone={pose.inside ? 'habitat' : 'surface'}>
    <div ref={stage} className="mars-stage" onPointerDown={startDragging} onPointerMove={dragView} onLostPointerCapture={() => { drag.current = null }}>
      {!failed && <MarsSceneBoundary onFailure={failScene}>
        <Canvas camera={{ fov: 64, near: .06, far: 310 }} shadows dpr={[1, 1.55]} gl={{ powerPreference: 'high-performance' }}>
          <Suspense fallback={null}>
            <Landscape dust={env.dust} light={env.light} power={env.power} oxygen={run.done.includes('oxygen') ? 1 : 0} solarReady={run.done.includes('solar')} rover={rover} pose={poseRef} reduced={reduced}/>
            <Pilot input={input} pose={poseRef} rover={rover} arrival={arrival} paused={obscured} reduced={reduced} onReady={landed} onPose={aimUpdate}/>
            <ScienceSites surveyed={!!run.science.records.survey} cached={!!run.science.records.core} reduced={reduced}/>
            {film && <ScienceCamera key={film} id={film} reduced={reduced} leaving={filmLeaving} onEnd={endFilm}/>}
            {!film && !arrival && !pose.inside && <Trail target={guided} x={destination.x} z={destination.z} onProject={drawMarker}/>}
          </Suspense>
        </Canvas>
      </MarsSceneBoundary>}
    </div>

    {failed ? <section className="mars-unavailable">
      <h1>3D view unavailable</h1><p>Enable WebGL in your browser to explore Ares Station.</p>
      <button type="button" className="mars-primary" onClick={onBack}><ArrowLeft size={17} /> Destinations</button>
    </section> : film ? <ScienceFilmCaption id={film} onSkip={() => setFilmLeaving(true)}/> : <>
      <header className="mars-top">
        <button type="button" className="mars-icon" onClick={arrival ? onBack : () => openPanel('tablet')} aria-label={arrival ? 'Destinations' : 'Expedition tablet'}>{arrival ? <ArrowLeft size={20} /> : <Tablet size={20} />}</button>
        <div><strong>Ares Station</strong><span>Jezero Crater · Mars</span></div>
        <button type="button" className="mars-icon" aria-label={audio ? 'Mute audio' : 'Enable audio'} onClick={() => setAudio(value => !value)}>{audio ? <Volume2 size={20}/> : <VolumeOff size={20}/>}</button>
      </header>
      {arrival ? <section className="mars-arrival">
        <p>SolarEpoche · Mars training expedition</p>
        <h1>Ares Station</h1>
        <p>Drop toward Jezero and take your first steps on Mars.</p>
        <button type="button" className="mars-primary" onClick={landed}>Skip arrival <ArrowRight size={17}/></button>
      </section> : <>
        <div className="mars-vignette" aria-hidden="true" />
        {!pose.inside && <span ref={marker} className="mars-world-marker" aria-hidden="true">◆ {stations[guided].short}</span>}
        <section className="mars-nav" aria-label="Navigation">
          <span><Compass size={14} /> {compass}</span>
          <button type="button" onClick={() => openPanel('tablet')} title="Select a destination">
            <ChevronUp size={17} style={{ transform: `rotate(${bearing}rad)` }}/><strong>{stations[guided].title}</strong><span>{distance} m</span>
          </button>
        </section>
        <div className="mars-reticle" aria-hidden="true" />
        <section className="mars-suit" aria-label="Suit and station status">
          <span title="Local mean solar time on Mars">Sol {run.sol} <strong>{env.time.label}</strong></span>
          <span data-low={run.air < 24}><Wind size={16} /> Suit air <strong>{Math.ceil(run.air)}%</strong></span>
          <span><BatteryCharging size={16} /> Base power <strong>{Math.round(env.power * 100)}%</strong></span>
          {roverStatus.boarded && <span><Truck size={16} /> <strong>{Math.round(Math.abs(roverStatus.speed) * 3.6)} km/h</strong></span>}
        </section>
        <div className="mars-tips" aria-live="polite">
          {notice ? <p>{notice}</p> : env.blowing ? <p>{pose.inside ? 'Dust front passing outside.' : 'Dust front overhead. Visibility and solar output are down.'}</p>
            : env.countdown > 0 ? <p>Dust front in {Math.ceil(env.countdown)} s. Habitat is the closest shelter.</p>
              : run.air < 24 ? <p>Emergency air reserve. Head into the habitat to refill.</p>
                : run.elapsed < 16 && Object.keys(run.science.records).length === 0 ? <p>Pick an expedition on your tablet or follow the marker to Bright Angel.</p> : null}
        </div>
        {active && prompt && <button type="button" className="mars-interact mars-primary" onClick={interact}><kbd>E</kbd> {prompt} <ArrowRight size={16} /></button>}
        {active && <div className="mars-touch" aria-label="Touch movement controls">
          <div>
            {controls.map(([key, label, Icon]) => <button key={key} type="button" aria-label={label}
              onPointerDown={event => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); input.current.keys.add(key) }}
              onLostPointerCapture={() => input.current.keys.delete(key)}><Icon size={20} /></button>)}
          </div>
          {!roverStatus.boarded && <button type="button" aria-label="Hop" onPointerDown={() => { input.current.jump = true }}><Footprints size={20} /></button>}
        </div>}
        <footer className="mars-actions">
          <button type="button" className="mars-primary" onClick={() => openPanel('tablet')}><Tablet size={16} /> Tablet <kbd>T</kbd></button>
          {supported && <button type="button" className="mars-mouse" aria-pressed={locked} onClick={toggle}><Mouse size={16} /> {locked ? 'Release mouse' : 'Lock mouse'} <kbd>L</kbd></button>}
          {replyReady && !run.science.reel && <button type="button" className="mars-icon" aria-label="Read Earth reply" onClick={() => openPanel('tablet', 'journal')}><Radio size={18}/></button>}
          <button type="button" className="mars-icon" aria-label="Mars controls" onClick={() => openPanel('help')}><CircleHelp size={19} /></button>
        </footer>
      </>}
    </>}

    {panel === 'tablet' && <MarsTablet run={run} pose={pose} rover={roverStatus} target={guided} initialView={tabletPage} now={now}
      onSelect={pin} onClose={() => openPanel(null)} onLeave={onBack} onSend={sendReport} onReply={reviewReport} onRevise={reviseReport}
      onPin={id => setRun(current => ({ ...current, science: toggleEvidence(current.science, id) }))}/>}
    {panel === 'habitat' && <HabitatPanel run={run} onClose={() => openPanel(null)} onRest={rest}/>}
    {panel === 'help' && <MarsDialog title="Explore Ares" onClose={() => openPanel(null)}>
      <ul className="mars-help">
        <li><Footprints size={18} /><span><strong>Move</strong> WASD, arrows, or touch controls. Space hops and Shift runs.</span></li>
        <li><Mouse size={18} /><span><strong>Look</strong> Drag the scene or press L to lock the mouse. Escape releases it.</span></li>
        <li><MapPin size={18} /><span><strong>Work</strong> Press E or tap the prompt beside a station. The tablet pins a job and shows the map.</span></li>
        <li><House size={18} /><span><strong>Rest</strong> Walk through the habitat’s front hatch to refill your suit. Its panel starts a new sol.</span></li>
      </ul>
      <footer className="mars-dialog-foot"><button type="button" className="mars-primary" onClick={() => openPanel(null)}><X size={17} /> Close</button></footer>
    </MarsDialog>}
    {task && (scienceStation(task)
      ? <ScienceTask key={task} task={task} onClose={() => setTask(null)} onComplete={quality => recordDiscovery(task, quality)}/>
      : <MarsTask key={task} task={task} onSound={sound => { if (sound === 'scan') audioCue(sound, .45) }} onClose={() => setTask(null)} onComplete={() => markDone(task)}/>)}
    {fading && <div className="mars-rest" role="status">Resting until morning</div>}
  </main>
}
