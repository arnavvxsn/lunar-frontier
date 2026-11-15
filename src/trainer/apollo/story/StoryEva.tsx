import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { PCFShadowMap } from 'three'
import { ArrowLeft, AudioLines, Camera, Compass, Crosshair, Footprints, Headset, Radio, RotateCcw, Truck, Volume2, VolumeX } from 'lucide-react'
import { useMouseLock } from '../../outpost/useMouseLock'
import { useMissionAudio } from '../../outpost/sound'
import { eagleHeading } from '../surface'
import StoryEvaScene from './StoryEvaScene'
import type { EvaGoal, EvaTelemetry } from './StoryEvaScene'
import { createEvaSite } from './evaSite'
import type { EvaQuality, Landing, Point } from './evaSite'
import { canWalk, isOutside, noMovement } from './evaMotion'
import type { Move, Phase } from './evaMotion'
import type { Expedition } from './ExpeditionCatalog'
import EvaWorkbench from './EvaWorkbench'
import { cabinActivities, photoActivity } from './evaActivities'
import type { EvaActivity } from './evaActivities'
import historicFirstStep from './historicFirstStep.mp3'
import './story-eva.css'

type Progress = { sample: boolean; reflector: boolean }

export type StoryEvaProps = {
  landing: Landing
  progress?: Progress
  quality?: EvaQuality
  resumeSurface?: boolean
  onFirstStep?: () => void
  onObjective?: (id: keyof Progress) => void
  onReboarded: () => void
  onBack: () => void
  expedition?: Expedition
  expeditionCheckpoint?: number
  onExpeditionCheckpoint?: (checkpoint: number) => void
}

const keyMoves: Record<string, Move | undefined> = {
  w: 'forward', ArrowUp: 'forward', s: 'back', ArrowDown: 'back',
  a: 'left', ArrowLeft: 'left', d: 'right', ArrowRight: 'right', Shift: 'fast', ' ': 'hop',
}
const instructions: Record<Phase, { title: string; hint: string; action?: string }> = {
  oxygen: { title: 'Prepare for the moonwalk', hint: 'Buzz Aldrin is aboard Eagle. Identify the line that supplies oxygen to the crew’s suits.', action: 'Check suit oxygen' },
  pack: { title: 'Connect your backpack', hint: 'Connect the oxygen and cooling hoses to the matching couplings on the backpack.', action: 'Check life support' },
  hatch: { title: 'Depressurize Eagle', hint: 'Vent the cabin, check the pressure, then open the hatch for your feet-first exit.', action: 'Open hatch and descend' },
  egress: { title: 'Out of Eagle', hint: 'July 21, 1969 · Armstrong descends nine rungs to the footpad.' },
  sample: { title: 'Collect a contingency sample', hint: 'Follow the diamond to the loose soil. A small sample gives scientists something to study if Houston calls you back.', action: 'Equip contingency sampler' },
  scoop: { title: 'Scoop the lunar soil', hint: 'Set the mouth of the scoop close to the ground, then hold to fill the contingency bag.', action: 'Hold to scoop' },
  bag: { title: 'Secure the sample', hint: 'Seal the bag and tuck it into your suit pocket.', action: 'Seal sample bag' },
  cache: { title: 'Pick up the laser reflector', hint: 'Meet Buzz outside Eagle. The case is by the equipment bay.', action: 'Pick up laser reflector' },
  carry: { title: 'Carry the reflector to the science site', hint: 'Follow the marker away from Eagle so the lander won’t interfere with the experiment.', action: 'Place and open reflector' },
  align: { title: 'Aim the reflector at Earth', hint: 'Center the bubble and turn the panel until both indicators are green.', action: 'Lock the reflector' },
  field: { title: 'Explore the landing site', hint: 'Follow the marker to the field station.' },
  'field-work': { title: 'Work at the field station', hint: 'Use the tools at the station.' },
  return: { title: 'Return to Eagle', hint: 'Walk around the landing legs to reach the ladder. Bring the sample back inside.', action: 'Climb back into Eagle' },
  photo: { title: 'Photograph Little West Crater', hint: 'Armstrong took a panorama from the rim. Pan the viewfinder toward the center of the crater.', action: 'Take crater photograph' },
  ingress: { title: 'Back up the ladder', hint: 'July 21, 1969 · Closeout of the first moonwalk.' },
  stow: { title: 'Secure the sample for flight', hint: 'Buzz is back in the cabin. Put the sample in stowage and seal the hatch for ascent.', action: 'Stow sample and seal hatch' },
  done: { title: 'Both crew back aboard', hint: 'Hatch sealed. The sample is ready for the trip home.' },
}
const craterCamera = photoActivity('pan', -12)
const equipmentActivities: Partial<Record<Phase, EvaActivity>> = { ...cabinActivities, photo: craterCamera }
const firstStep = 'That’s one small step for [a] man, one giant leap for mankind.'
const noProgress = { sample: false, reflector: false }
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

class EvaDisplayBoundary extends Component<{ children: ReactNode; fallback: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFailure() }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

export default function StoryEva({
  landing, progress = noProgress, quality = 'medium', resumeSurface = false, onFirstStep, onObjective, onReboarded, onBack,
  expedition, expeditionCheckpoint = 0, onExpeditionCheckpoint,
}: StoryEvaProps) {
  const [resumed, setResumed] = useState(resumeSurface)
  const [fieldIndex, setFieldIndex] = useState(() => Math.min(2, Math.max(0, expeditionCheckpoint - 1)))
  const [fieldWork, setFieldWork] = useState(0)
  const [toolOpen, setToolOpen] = useState(false)
  const [adjustment, setAdjustment] = useState<number | null>(null)
  const [photoPending, setPhotoPending] = useState(false)
  const [phase, setPhase] = useState<Phase>(() => resumed
    ? expedition ? expeditionCheckpoint >= 3 ? 'return' : 'field' : startsOnSurface(progress)
    : 'oxygen')
  const [telemetry, setTelemetry] = useState<EvaTelemetry | null>(null)
  const [first, setFirst] = useState(false)
  const [roverMounted, setRoverMounted] = useState(false)
  const [help, setHelp] = useState(false)
  const [sound, setSound] = useState(true)
  const [level, setLevel] = useState(16)
  const [aim, setAim] = useState(-24)
  const [fill, setFill] = useState(0)
  const [detour, setDetour] = useState(false)
  const [photograph, setPhotograph] = useState<string | null>(null)
  const [photoSaved, setPhotoSaved] = useState(false)
  const photoRequest = useRef(false)
  const [sceneReady, setSceneReady] = useState(false)
  const [sceneAttempt, setSceneAttempt] = useState(0)
  const [gpuFailed, setGpuFailed] = useState(false)
  const [reduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [touchInput] = useState(() => matchMedia('(pointer: coarse)').matches)
  const [firstLine, setFirstLine] = useState(false)
  const recording = useRef<HTMLAudioElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const marker = useRef<HTMLDivElement>(null)
  const controls = useRef({ ...noMovement })
  const view = useRef({ yaw: eagleHeading, pitch: 0 })
  const skip = useRef(false)
  const scoopHeld = useRef(false)
  const stick = useRef({ forward: 0, side: 0 })
  const lockIntent = useRef(-Infinity)
  const footSound = useRef(0)
  const play = useMissionAudio(sound)
  const site = useMemo(() => createEvaSite({ x: landing.x, z: landing.z }, expedition), [expedition, landing.x, landing.z])
  const station = expedition?.stations[fieldIndex]
  const fieldAction = station?.actions[fieldWork]
  const fieldDone = phase === 'field-work' && !fieldAction
  const carryTool = phase === 'cache' || phase === 'carry'
  const activity = phase === 'field-work' ? fieldAction?.activity
    : (phase === 'photo' && photoSaved) || (carryTool && !toolOpen) ? undefined : equipmentActivities[phase]
  const activityValue = adjustment ?? (activity && 'scale' in activity ? activity.scale?.initial : undefined) ?? 0
  const photoFraming = activity?.kind === 'frame' ? { axis: activity.axis, value: activityValue } : undefined
  const fieldDial = activity?.kind === 'adjust' ? activityValue : 21
  const roverReady = expedition?.number === 16 || expedition?.number === 17 || expedition?.number === 15 && fieldIndex > 0
  const boardRover = roverReady && phase !== 'field-work' && (telemetry?.roverDistance ?? Infinity) <= 3
  const roverStopped = (telemetry?.roverSpeed ?? Infinity) < .35
  const moving = sceneReady && !gpuFailed && canWalk(phase) && !help && !toolOpen
  const outside = isOutside(phase)
  const playingScene = phase === 'egress' || phase === 'ingress'
  const aligned = Math.abs(level) <= 3 && Math.abs(aim) <= 4
  let current = instructions[phase]
  let radio = firstLine ? { speaker: 'Neil Armstrong · historic transmission', line: firstStep } : readyRadio[phase]
  if (expedition) {
    const { module, partner, commander, site, step, payload } = expedition
    if (phase === 'oxygen') current = { ...current, hint: `${partner} is aboard ${module}. Identify the line that feeds the crew’s suits.` }
    if (phase === 'hatch') current = { ...current, title: `Depressurize ${module}` }
    if (phase === 'egress') current = { ...current, title: `Out of ${module}`, hint: `${commander} descends the forward ladder at ${site}.` }
    if (phase === 'return') current = { ...current, title: `Return to ${module}`, hint: `Bring the ${payload} around the landing legs to the ladder.`, action: `Climb back into ${module}` }
    if (phase === 'stow') current = { ...current, title: 'Secure the payload for flight', hint: `${partner} is back aboard. Stow the ${payload} before closing the hatch.`, action: 'Stow the payload and seal the hatch' }
    if (phase === 'done') current = { ...current, hint: 'The hatch is sealed and the payload is ready for the return flight.' }
    if (phase === 'field' && station) current = { title: station.title, hint: station.approach, action: station.tool }
    if (phase === 'field-work' && station) current = { title: station.name, hint: fieldAction?.hint ?? station.report, action: fieldAction?.label ?? (fieldIndex === 0 ? 'Continue the traverse' : `Continue to ${module}`) }
    radio = firstLine ? { speaker: partner, line: step } : ({
      oxygen: { speaker: 'Houston', line: `${module}, you are clear to prepare for your moonwalk.` },
      pack: { speaker: partner, line: 'Check both backpacks before we vent the cabin.' },
      hatch: { speaker: partner, line: 'Go feet-first. I’ll watch your pack through the hatch.' },
      stow: { speaker: partner, line: 'Secure the payload for ascent. See you back in orbit.' },
    } as Partial<Record<Phase, { speaker: string; line: string }>>)[phase]
  } else if (phase === 'return' && detour) {
    current = { title: 'Find Little West Crater', hint: 'Follow the diamond east. Stay near the rim to frame an overhead view of the crater.', action: 'Open the camera' }
  } else if (phase === 'cache' && toolOpen) {
    current = { title: 'Release the reflector case', hint: 'Pull the retaining pin all the way out of its bracket.', action: 'Lift the reflector case' }
  } else if (phase === 'carry' && toolOpen) {
    current = { title: 'Set up the reflector', hint: 'The reflector needs a stable base before you aim it.', action: 'Open the alignment controls' }
  }
  const goal = useMemo<EvaGoal | null>(() => {
    if (toolOpen) return null
    if (phase === 'field' && station && site.fieldPoints[fieldIndex]) {
      return { point: site.fieldPoints[fieldIndex], name: station.name, reach: station.reach }
    }
    if (phase === 'return' && detour) return { point: site.observe, name: 'Little West Crater', reach: 2.15 }
    const point: Point | undefined = {
      sample: site.sample, cache: site.cache, carry: site.reflector, return: site.foot,
    }[phase as 'sample' | 'cache' | 'carry' | 'return']
    return point ? { point, name: { sample: 'Sample site', cache: 'Equipment bay', carry: 'Science site', return: `${expedition?.module ?? 'Eagle'} ladder` }[phase as 'sample' | 'cache' | 'carry' | 'return'],
      reach: phase === 'cache' ? 1.64 : phase === 'return' ? 1.5 : 1.32 } : null
  }, [detour, expedition, fieldIndex, phase, site, station, toolOpen])
  const canAct = sceneReady && !gpuFailed && (!goal || Boolean(telemetry?.available)) &&
    (phase !== 'align' || aligned) && !roverMounted
  const look = useCallback((dx: number, dy: number) => {
    view.current.yaw -= dx * .004
    view.current.pitch = Math.max(-.62, Math.min(first && !roverMounted ? 1.46 : .88, view.current.pitch - dy * .0034))
  }, [first, roverMounted])
  const changeCamera = useCallback(() => {
    view.current.pitch = Math.min(view.current.pitch, .88)
    setFirst(value => !value)
  }, [])
  const { locked, supported, toggle, unlock, recentlyUnlocked } = useMouseLock(scene, moving, look)
  const toggleLook = useCallback(() => {
    if (document.pointerLockElement !== scene.current) lockIntent.current = performance.now()
    toggle()
  }, [toggle])
  const resetInput = useCallback(() => {
    controls.current = { ...noMovement }
    stick.current = { forward: 0, side: 0 }
    scoopHeld.current = false
  }, [])
  const go = useCallback((next: Phase) => {
    setTelemetry(null)
    setToolOpen(false)
    setFill(0)
    setAdjustment(null)
    setPhotoPending(false)
    photoRequest.current = false
    setPhase(next)
    resetInput()
    setFirstLine(false)
  }, [resetInput])

  const sceneArrived = useCallback(() => {
    if (phase === 'egress') {
      go(expedition ? 'field' : startsOnSurface(progress))
      setFirstLine(true)
      if (expedition) onExpeditionCheckpoint?.(1)
      else {
        if (sound) void recording.current?.play().catch(() => {})
        onFirstStep?.()
      }
    } else if (phase === 'ingress') {
      go('stow')
    }
  }, [expedition, go, onExpeditionCheckpoint, onFirstStep, phase, progress, sound])

  const consumeSkip = useCallback(() => {
    const requested = skip.current
    skip.current = false
    return requested
  }, [])
  const consumePhotoRequest = useCallback(() => {
    const requested = photoRequest.current
    photoRequest.current = false
    return requested
  }, [])
  const placeMarker = useCallback((x: number, y: number, visible: boolean) => {
    const node = marker.current
    if (!node) return
    node.style.visibility = visible ? 'visible' : 'hidden'
    if (visible) {
      node.style.left = `${x}%`
      node.style.top = `${y}%`
    }
  }, [])

  const footfall = useCallback(() => {
    const now = performance.now()
    if (now - footSound.current > 260) {
      footSound.current = now
      play('boots', .42)
    }
  }, [play])

  const toggleRover = useCallback(() => {
    if (roverMounted ? !roverStopped : !boardRover) return
    resetInput()
    play('switch',.52)
    setRoverMounted(!roverMounted)
  }, [boardRover, play, resetInput, roverMounted, roverStopped])

  const advanceField = useCallback(() => {
    if (!station || !fieldAction) return
    const next = fieldWork + 1
    setFieldWork(next)
    setFill(0)
    setAdjustment(null)
    scoopHeld.current = false
    if (next === station.actions.length) onExpeditionCheckpoint?.(fieldIndex + 2)
    play('accept', .67)
  }, [fieldAction, fieldIndex, fieldWork, onExpeditionCheckpoint, play, station])

  const playTool = useCallback((success: boolean) => {
    play(success ? activity?.kind === 'press' ? 'impact' : 'switch' : 'scan', success ? .48 : .3)
  }, [activity?.kind, play])

  const toolProgress = useCallback((ratio: number) => {
    setFill(ratio)
    if (phase === 'scoop') scoopHeld.current = ratio > 0
  }, [phase])

  const finishActivity = useCallback(() => {
    if (!activity || !canAct || help || photoPending) return
    if (activity.kind === 'frame') {
      photoRequest.current = true
      setPhotoPending(true)
      play('scan', .55)
      return
    }
    switch (phase) {
      case 'oxygen': play('switch', .62); go('pack'); break
      case 'pack': play('accept', .57); go('hatch'); break
      case 'hatch': play('door', .73); go('egress'); break
      case 'scoop': play('boots', .62); go('bag'); break
      case 'bag':
        play('accept', .7)
        onObjective?.('sample')
        go(progress.reflector ? 'return' : 'cache')
        break
      case 'cache': play('switch', .62); go('carry'); break
      case 'carry': play('door', .52); go('align'); break
      case 'field-work': advanceField(); break
      case 'stow': play('door', .73); go('done'); break
      default: break
    }
  }, [activity, advanceField, canAct, go, help, onObjective, phase, photoPending, play, progress.reflector])

  const perform = useCallback(() => {
    if (!canAct || help || activity) return
    switch (phase) {
      case 'sample': play('switch', .52); go('scoop'); break
      case 'cache':
      case 'carry':
        unlock()
        resetInput()
        setToolOpen(true)
        play('switch', .48)
        break
      case 'align':
        play('accept', .78)
        onObjective?.('reflector')
        go('return')
        break
      case 'field':
        setFieldWork(0)
        setPhotograph(null)
        play('switch', .58)
        go('field-work')
        break
      case 'field-work': {
        const next = fieldIndex + 1
        setFieldIndex(next)
        setFieldWork(0)
        setPhotograph(null)
        go(next < 2 ? 'field' : 'return')
        break
      }
      case 'return':
        play(detour ? 'switch' : 'boots', .64)
        go(detour ? 'photo' : 'ingress')
        break
      default: break
    }
  }, [activity, canAct, detour, fieldIndex, go, help, onObjective, phase, play, resetInput, unlock])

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
    function keydown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      if (key === 'Escape') {
        if (event.repeat) return
        resetInput()
        if (locked || document.pointerLockElement === scene.current || recentlyUnlocked() || performance.now() - lockIntent.current < 650) {
          lockIntent.current = -Infinity
          unlock()
          return
        }
        setHelp(value => !value)
        return
      }
      if (help || event.target instanceof HTMLInputElement) return
      if (key === 'e' && !event.repeat) {
        if (roverMounted) toggleRover()
        else perform()
        return
      }
      if (!moving) return
      if (!event.repeat && key === 'f') { changeCamera(); return }
      if (!event.repeat && key === 'l') { toggleLook(); return }
      if (!event.repeat && key === 'r' && (boardRover || roverMounted)) { toggleRover(); return }
      if (key === ' ' && event.target instanceof HTMLButtonElement) return
      const move = keyMoves[key]
      if (move) {
        event.preventDefault()
        if (!event.repeat || move !== 'hop') controls.current[move] = true
      }
    }
    function keyup(event: KeyboardEvent) {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      const move = keyMoves[key]
      if (move && move !== 'hop') controls.current[move] = false
    }
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', resetInput)
    return () => {
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', resetInput)
    }
  }, [boardRover, changeCamera, help, moving, locked, perform, recentlyUnlocked, resetInput, roverMounted, toggleLook, toggleRover, unlock])

  function dragStart(event: PointerEvent<HTMLDivElement>) {
    if (!moving || locked || event.button !== 0) return
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function dragLook(event: PointerEvent<HTMLDivElement>) {
    const last = drag.current
    if (!moving || locked || last?.id !== event.pointerId) return
    look(event.clientX - last.x, event.clientY - last.y)
    last.x = event.clientX
    last.y = event.clientY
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
  function changeDetour(next: boolean) {
    setDetour(next)
    setTelemetry(null)
    if (phase === 'photo') go('return')
  }
  const capturePhoto = useCallback((image: string | null) => {
    setPhotograph(image)
    setPhotoPending(false)
    if (phase === 'field-work') advanceField()
    else setPhotoSaved(true)
  }, [advanceField, phase])
  function retry() {
    const restoreSurface = resumeSurface || expeditionCheckpoint > 0
    setGpuFailed(false)
    setSceneReady(false)
    setRoverMounted(false)
    setToolOpen(false)
    setSceneAttempt(value => value + 1)
    setResumed(restoreSurface)
    setFieldIndex(Math.min(2, Math.max(0, expeditionCheckpoint - 1)))
    setFieldWork(0)
    setAdjustment(null)
    setPhotoPending(false)
    photoRequest.current = false
    setFill(0)
    setPhase(restoreSurface
      ? expedition ? expeditionCheckpoint >= 3 ? 'return' : 'field' : startsOnSurface(progress)
      : 'oxygen')
    setTelemetry(null)
  }

  const fallback = <div className="eva-graphics-note"><strong>3D display unavailable</strong>
    <p>Enable hardware acceleration in your browser and reopen the moonwalk. Your saved milestones are kept.</p>
    <button onClick={retry}><RotateCcw size={16}/> Try the 3D display again</button>
  </div>
  const hires = quality === 'high'
  return <main className={`story-eva ${first && moving ? 'eva-first' : ''}`} aria-label={`Apollo ${expedition?.number ?? 11} moonwalk`}
    data-eva-phase={phase} data-rover={roverMounted ? 'driving' : roverReady ? 'parked' : undefined} data-landing-x={landing.x} data-landing-z={landing.z}
    data-player-x={telemetry?.x} data-player-z={telemetry?.z} data-eva-x={telemetry?.x} data-eva-z={telemetry?.z}>
    <div ref={scene} className="eva-display" onPointerDown={dragStart} onPointerMove={dragLook} onLostPointerCapture={() => { drag.current = null }}>
      {!gpuFailed && <EvaDisplayBoundary key={sceneAttempt} fallback={fallback} onFailure={() => setGpuFailed(true)}>
        <Canvas camera={{ near: .045, far: 700, fov: 59 }} dpr={hires ? [1,1.66] : quality === 'medium' ? [1,1.28] : 1}
          shadows={quality !== 'low' && { type: PCFShadowMap }} gl={{ powerPreference: 'high-performance', antialias: quality !== 'low' }} fallback={fallback}
          onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', () => setGpuFailed(true), { once: true })}>
          <Suspense fallback={null}>
            <StoryEvaScene site={site} quality={quality} phase={phase} reduced={reduced}
              keys={controls} view={view} stick={stick} onMarker={placeMarker} consumeSkip={consumeSkip} scoopHeld={scoopHeld}
              goal={goal} first={first} resumed={resumed} sampleSecured={progress.sample || Boolean(expedition)} hasReflector={progress.reflector}
              expedition={expedition} fieldIndex={fieldIndex} fieldWork={fieldWork} fieldDial={fieldDial} fieldFill={fill} photoFraming={photoFraming}
              reflectorSetup={phase === 'carry' && toolOpen}
              roverMounted={roverMounted} roverReady={roverReady}
              level={level} aim={aim} consumePhotoRequest={consumePhotoRequest} onPhoto={capturePhoto} onReady={() => setSceneReady(true)} onArrive={sceneArrived} onTelemetry={setTelemetry} onFoot={footfall}/>
          </Suspense>
        </Canvas>
      </EvaDisplayBoundary>}
      {gpuFailed && fallback}
    </div>
    {!expedition && <audio ref={recording} src={historicFirstStep} preload="auto" />}
    {!sceneReady && !gpuFailed && <div className="eva-initializing" role="status">Loading {expedition?.site ?? 'Tranquility Base'}…</div>}
    {!gpuFailed && <div ref={marker} aria-hidden="true" className="eva-world-marker"><i/><span>{goal?.name}</span></div>}
    {first && moving && <div className="eva-visor" aria-hidden="true"><Crosshair size={19}/></div>}
    <header className="eva-header">
      <button aria-label="Story menu" onClick={onBack}><ArrowLeft size={16}/> <span>Story menu</span></button>
      <div className="eva-location"><span>APOLLO {expedition?.number ?? 11}</span><strong>{expedition?.site ?? 'Sea of Tranquility'}</strong><span>{expedition?.date ?? 'JUL 21 · 1969 UTC'}</span></div>
      <div className="eva-header-actions">
        <button aria-pressed={sound} aria-label="Mission sound" onClick={() => {
          if (!sound) play('radio',.6,true)
          if (sound) recording.current?.pause()
          setSound(!sound)
        }}>{sound ? <Volume2 size={16}/> : <VolumeX size={16}/>}</button>
        <button aria-label="Controls" aria-expanded={help} onClick={() => { unlock(); resetInput(); setHelp(!help) }}><Headset size={16}/> <span>Controls</span></button>
      </div>
    </header>
    {!gpuFailed && <div className="eva-messages" data-moving={moving}>
      <div className="eva-readout">
        <section className="eva-objective" aria-label="Current task">
          <div className="eva-objective-top"><span>{outside ? 'LUNAR SURFACE' : `LUNAR MODULE ${expedition?.module.toUpperCase() ?? 'EAGLE'}`}</span>
            <span>{expedition ? fieldIndex + Number(fieldDone) : Number(progress.sample) + Number(progress.reflector)} / 2 moonwalk tasks</span></div>
          <h1>{current.title}</h1>
          <p>{current.hint}</p>
          {goal && <div className="eva-bearing" aria-label="Navigation guidance">
            <Compass size={17} style={{ transform: `rotate(${-(telemetry?.angle ?? 0)}deg)` }}/>
            <span>{goal.name} {telemetry ? `· ${telemetry.distance} m` : ''}</span>
            {telemetry && !telemetry.available && <small>{Math.abs(telemetry.angle) > 35 ? (telemetry.angle > 0 ? 'Look left for the diamond' : 'Look right for the diamond') : 'Walk to the diamond'}</small>}
          </div>}
          {phase === 'align' && <div className="eva-alignment">
            <label><span>Bubble level <output data-good={Math.abs(level) <= 3}>{level > 0 ? '+' : ''}{level}°</output></span>
              <input aria-label="Bubble level" type="range" min="-24" max="24" step="1" value={level} onChange={event => setLevel(event.currentTarget.valueAsNumber)}/>
              <span className="eva-bubbles"><i style={{ left: `${50 + level * 1.59}%` }}/></span>
            </label>
            <label><span>Earth alignment <output data-good={Math.abs(aim) <= 4}>{aim > 0 ? '+' : ''}{aim}°</output></span>
              <input aria-label="Earth alignment" type="range" min="-38" max="38" step="1" value={aim} onChange={event => setAim(event.currentTarget.valueAsNumber)}/>
            </label>
          </div>}
          {activity && current.action && <EvaWorkbench key={`${phase}:${fieldIndex}:${fieldWork}`}
            task={activity} label={current.action} value={activityValue} disabled={!canAct || help || photoPending}
            onAdjust={setAdjustment} onProgress={toolProgress} onFinish={finishActivity} onTool={playTool}/>}
          {phase === 'field-work' && photograph && <figure className="eva-photo expedition-photo">
            <img src={photograph} alt={`Your field photograph at ${station?.name}`}/>
            <figcaption>Field photograph recorded</figcaption>
          </figure>}
          {phase === 'photo' && photoSaved && <figure className="eva-photo">
            {photograph && <img src={photograph} alt="Your view of Little West Crater, looking over the rim" />}
            <figcaption>Crater recorded · 33 metres across</figcaption>
          </figure>}
          {!roverMounted && !activity && current.action && !(phase === 'photo' && photoSaved) &&
            <button key={phase} className="eva-action" type="button" onClick={perform} disabled={!canAct || help}>
              <kbd>E</kbd> {current.action}
            </button>}
          {moving && (boardRover || roverMounted) && <button className="eva-detour eva-rover-action" onClick={toggleRover}
            disabled={roverMounted && !roverStopped}><Truck size={15}/> {roverMounted
              ? roverStopped ? 'Step off the rover' : 'Stop to step off'
              : 'Board the rover'}</button>}
          {roverMounted && <p className="eva-rover-speed">{Math.round((telemetry?.roverSpeed ?? 0) * 3.6)} km/h · Release movement to coast</p>}
          {!expedition && phase === 'return' && !photoSaved && <button className="eva-detour" onClick={() => changeDetour(!detour)}>
            <Camera size={15}/> {detour ? 'Head back to Eagle' : 'Optional · Photograph a crater'}
          </button>}
          {phase === 'photo' && <button className="eva-detour" onClick={() => changeDetour(false)}>Head back to Eagle</button>}
          {playingScene && <button onClick={() => { skip.current = true }} className="eva-bypass">Skip animation</button>}
        </section>
      </div>
      {radio && <aside className="eva-radio" aria-live="polite" key={radio.speaker + phase}>
        {firstLine ? <AudioLines size={18}/> : <Radio size={17}/>}
        <div><strong>{radio.speaker}</strong><p>{radio.line}</p></div>
      </aside>}
    </div>}
    {moving && !gpuFailed && <div className="eva-quick">
      <span><Footprints size={15}/> {telemetry?.siteDistance ?? 5} m from {expedition?.module ?? 'Eagle'}</span>
      <button onClick={changeCamera}><kbd>F</kbd> {first ? 'Suit cam' : 'Follow cam'}</button>
      {supported && <button className="eva-lock" onClick={toggleLook}><kbd>L</kbd> {locked ? 'Release mouse' : 'Lock mouse'}</button>}
    </div>}
    {moving && !gpuFailed && <div className="eva-touch">
      <button type="button" className="eva-joystick" aria-label="Walk joystick" onPointerDown={event => {
        joystickOrigin.current = { x: event.clientX, y: event.clientY }
        event.currentTarget.setPointerCapture(event.pointerId)
      }} onPointerMove={steer} onPointerUp={steerEnd} onLostPointerCapture={steerEnd}><i /></button>
      {!roverMounted && <button type="button" className="eva-hop" onClick={() => { controls.current.hop = true }}>Hop</button>}
    </div>}
    {help && <div className="eva-help" role="dialog" aria-modal="true" aria-label="Moonwalk controls">
      <section>
        <h2>Moonwalk controls</h2>
        <dl>{touchInput ? <>
          <div><dt>Drag the joystick</dt><dd>Move across the surface</dd></div>
          <div><dt>Drag in the scene</dt><dd>Look around</dd></div>
          <div><dt>Hop</dt><dd>Take a low-gravity jump</dd></div>
          <div><dt>Action button</dt><dd>Use equipment when you reach its marker</dd></div>
          <div><dt>Equipment controls</dt><dd>Tap, hold or move the slider to finish a task</dd></div>
          <div><dt>Camera button</dt><dd>Switch between follow camera and suit camera</dd></div>
        </> : <>
          <div><dt>WASD or arrows</dt><dd>Move across the surface</dd></div>
          <div><dt>Drag in the scene</dt><dd>Look around</dd></div>
          <div><dt>L</dt><dd>Lock or release the mouse</dd></div>
          <div><dt>Shift · Space</dt><dd>Move faster · low-gravity hop</dd></div>
          <div><dt>E · F</dt><dd>Interact · change camera</dd></div>
          <div><dt>Tab · Space</dt><dd>Move between equipment controls · use the focused control</dd></div>
          {roverReady && <div><dt>R · WASD</dt><dd>Board or step off the rover · drive</dd></div>}
          <div><dt>Esc</dt><dd>Release the mouse or open this guide</dd></div>
        </>}</dl>
        <button autoFocus onClick={() => setHelp(false)}>Done</button>
      </section>
    </div>}
    {photoFraming && <div className="eva-camera-frame" data-in-frame={Math.abs(photoFraming.value) <= 2} aria-hidden="true"><Crosshair size={32}/></div>}
    {phase === 'egress' && <div className="eva-hatch-fade" aria-hidden="true"/>}
  </main>
}
