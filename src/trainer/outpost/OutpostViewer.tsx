import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode, Ref } from 'react'
import {
  ArrowDown, ArrowRight, BatteryCharging, Box, Check, Eye, FlaskConical, House, MapPin, Minus, Moon, Plus, Radio,
  Rocket, RotateCcw, Shield, Sprout, Sun, Tablet, TriangleAlert, Truck, Users, Wind, Wrench,
} from 'lucide-react'
import { outcomeCue, radioCue, stations, worldState } from './views'
import type { Flight, Station } from './views'
import { TASK_POWER_SAVINGS } from '../mission'
import type { Mission, Outcome } from '../mission'
import type { Task } from '../tasks/catalog'
import './outpost.css'
import { SuitHud } from './SuitHud'
import { activitySounds } from './sound'
import type { useMissionAudio } from './sound'
import { eventTime, weatherArchive } from '../weather/archive'
import { crewHints } from './crewHints'
import { currentShift, scenarios } from '../mission'
import Avionics from './Avionics'
import StationAccess from './StationAccess'
import { initialFix } from './helmet'
import type { Playback } from '../impact/ImpactScene'
import type { Impact } from '../impact/physics'
import type { Pilot, Room, SuitFix } from './helmet'

const NO_IMPACTS: readonly Impact[] = []

const Scene = lazy(() => import('./Scene'))

const icons = {
  lander: Rocket, habitat: House, crew: Users, oxygen: Wind, solar: BatteryCharging, greenhouse: Sprout,
  shelter: Shield, rover: Truck, lab: FlaskConical, radio: Radio,
}

type Props = {
  mission: Mission
  light: 'Sunlight' | 'Ridge shadow' | 'Solar alert'
  outcome: Outcome | null
  flight: Flight | null
  onBriefing: () => void
  viewerRef: Ref<HTMLElement>
  replay: number
  onReplay: () => void
  task: Task | null
  taskDone: boolean
  onOpenTask: () => void
  paused: boolean
  audioOn: boolean
  playSound: ReturnType<typeof useMissionAudio>
  onAudio: () => void
  onLanderReady: () => void
  arrival: boolean
  onArrivalEnd: () => void
  incoming: readonly Playback[]
  onSceneState: (status: 'ready' | 'unavailable') => void
}

class SceneBoundary extends Component<{ children: ReactNode; onUnavailable: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onUnavailable() }
  render() { return this.state.failed ? null : this.props.children }
}

export default function OutpostViewer({ mission, light, outcome, flight, onBriefing, viewerRef, replay, onReplay, task, taskDone, onOpenTask, paused, audioOn, playSound, onAudio, onLanderReady, arrival, onArrivalEnd, incoming, onSceneState }: Props) {
  const [unavailable, setUnavailable] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [look, setLook] = useState<{ context: string; station: Station | null; revision: number } | null>(null)
  const [zoom, setZoom] = useState({ distance: 1, revision: 0 })

  const [helmet, setHelmet] = useState(true)
  const [room, setRoom] = useState<Room | null>(null)
  const [avionics, setAvionics] = useState(false)
  const [stationAccess, setStationAccess] = useState<Station | null>(null)
  const [fix, setFix] = useState<SuitFix>(initialFix)
  const [nightOverride, setNight] = useState<boolean | null>(null)
  const [lampOverride, setLamp] = useState<boolean | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const pilot = useRef<Pilot>({ keys: new Set(), move: [0, 0], look: [0, 0], jump: false, run: false, doorway: null, reset: false, face: null })
  const stageRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const night = nightOverride ?? light === 'Ridge shadow'
  const lamp = lampOverride ?? night
  const blocked = paused || !!stationAccess || avionics || arrival
  const reportFix = useCallback((next: SuitFix) => setFix(next), [])

  const weatherId = scenarios[mission.scenario].event
  const event = weatherId ? weatherArchive[weatherId] : null
  const cue = useMemo(() => outcome ? outcomeCue(outcome) : flight ? radioCue(flight) : null, [outcome, flight])
  const context = `${mission.scenario}/${mission.log.length}/${cue?.station ?? 'briefing'}`
  const focused = look?.context === context ? look.station : cue?.station ?? null
  const revision = look?.revision ?? 0
  const view = useMemo(() => ({ station: focused, revision }), [focused, revision])
  const world = useMemo(() => worldState(mission, light === 'Solar alert'), [mission, light])
  const LightIcon = light === 'Ridge shadow' ? Moon : light === 'Solar alert' ? TriangleAlert : Sun
  const useScene = !unavailable
  const readout = focused === 'oxygen' ? `Oxygen ${mission.resources.oxygen}/100`
    : focused === 'solar' ? `Power ${mission.resources.power}/100`
      : focused === 'crew' ? `Crew safety ${mission.resources.safety}/100`
        : focused === 'greenhouse' ? world.cropReady ? 'Crop ready' : 'Crop growing'
          : focused === 'shelter' ? world.reinforced ? 'Reinforced shielding' : 'Basic shielding'
            : focused === 'lab' ? `Samples collected · ${mission.samples}`
              : focused === 'radio' && mission.sent > 0 ? `Samples sent · ${mission.sent}` : null
  const statusLine = world.crewSheltered && focused === 'crew' ? 'All four astronauts are in the storm shelter.'
    : focused ? stations[focused].description
      : task ? 'Drag to orbit. Tap the marked station to open this shift’s task.' : 'Drag to orbit, or choose a station to get a closer look.'

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduceMotion(preference.matches)
    preference.addEventListener('change', sync)
    return () => preference.removeEventListener('change', sync)
  }, [])

  const cueKey = cue?.key
  const cueStation = cue?.station
  const activity = cue?.activity
  useEffect(() => {
    if (!activity || !audioOn) return
    playSound(activitySounds[activity])
  }, [activity, cueKey, replay, audioOn, playSound])

  const nearby = fix.nearest
  useEffect(() => {
    if (!audioOn || !helmet || blocked) return
    const timer = window.setInterval(() => {
      playSound('breath', .65)
      if (room || nearby && nearby !== 'crew') {
        playSound(room ? 'fan' : nearby === 'oxygen' ? 'pump' : nearby === 'radio' ? 'radio' : 'motor', .2)
      }
    }, 3100)
    return () => window.clearInterval(timer)
  }, [audioOn, helmet, blocked, room, nearby, playSound])

  useEffect(() => {
    if (!helmet || !cueKey || !cueStation) return
    if (room && room !== cueStation) return
    pilot.current.face = room ? [0, 1.4, -2.65] : stations[cueStation].position
  }, [helmet, room, cueKey, cueStation])

  useEffect(() => {
    if (!arrival) return
    const timer = window.setTimeout(onArrivalEnd, reduceMotion || unavailable ? 100 : 9500)
    return () => window.clearTimeout(timer)
  }, [arrival, reduceMotion, unavailable, onArrivalEnd])

  useEffect(() => {
    if (!avionics && !arrival) return
    function dismiss(event: KeyboardEvent) {
      if (event.code !== 'Escape' && (!avionics || event.code !== 'KeyT')) return
      event.preventDefault()
      if (avionics) setAvionics(false)
      else onArrivalEnd()
    }
    window.addEventListener('keydown', dismiss, { capture: true })
    return () => window.removeEventListener('keydown', dismiss, { capture: true })
  }, [avionics, arrival, onArrivalEnd])

  const toggleHelmet = useCallback(() => {
    if (unavailable) return
    setHelmet(value => !value)
    setFix(initialFix)
    setRoom(null)
    setAvionics(false)
    setStationAccess(null)
    setElapsed(0)
    pilot.current.doorway = null
    pilot.current.reset = true
  }, [unavailable])

  useEffect(() => {
    if (helmet && window.matchMedia('(pointer: coarse)').matches) {
      stageRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  }, [helmet])

  useEffect(() => {
    if (!helmet || blocked) return
    const timer = window.setInterval(() => setElapsed(value => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [helmet, blocked])

  const interact = useCallback((station: Station) => {
    if (room === 'lander' && station === 'lander') {
      setAvionics(true)
      playSound('scan')
    } else setStationAccess(station)
  }, [room, playSound])

  useEffect(() => {
    const input = pilot.current
    const keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space']
    const clear = () => { input.keys.clear(); input.move = [0, 0]; input.look = [0, 0]; input.jump = false; input.run = false }
    function down(event: KeyboardEvent) {
      const target = event.target
      if (blocked || target instanceof HTMLElement && target.closest('input, select, textarea, dialog, [contenteditable]')) return
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (event.code === 'KeyV' && !event.repeat) {
        event.preventDefault()
        toggleHelmet()
        document.querySelector<HTMLElement>('.outpost-viewer')?.focus({ preventScroll: true })
      }
      if (!helmet) return
      if (event.code === 'KeyE' && !event.repeat && fix.nearest) interact(fix.nearest)
      if (!keys.includes(event.code) || event.code === 'Space' && target instanceof HTMLButtonElement) return
      event.preventDefault()
      input.keys.add(event.code)
      if (event.code === 'Space' && !event.repeat) input.jump = true
    }
    function up(event: KeyboardEvent) { input.keys.delete(event.code) }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
    }
  }, [blocked, helmet, toggleHelmet, fix.nearest, interact])

  useEffect(() => {
    if (blocked || !helmet) {
      const input = pilot.current
      input.keys.clear()
      input.move = [0, 0]
      input.look = [0, 0]
      input.jump = false
      input.run = false
    }
  }, [blocked, helmet])

  function enter(next: Room) {
    playSound('door')
    pilot.current.doorway = next
    setRoom(next)
    setStationAccess(null)
  }

  function exit() {
    if (!room) return
    playSound('door')
    pilot.current.doorway = { exit: room }
    setRoom(null)
    setStationAccess(null)
  }

  const chooseStation = useCallback((station: Station | null) => {
    setLook(previous => ({ station, context, revision: (previous?.revision ?? 0) + 1 }))
  }, [context])

  const startTask = useCallback(() => {
    if (!task) return
    if (!helmet) chooseStation(task.station)
    onOpenTask()
  }, [task, helmet, chooseStation, onOpenTask])

  const selectModel = useCallback((station: Station) => {
    if (helmet) return
    if (station === task?.station && !taskDone) startTask()
    else chooseStation(station)
  }, [helmet, task, taskDone, startTask, chooseStation])

  const disableScene = useCallback(() => {
    setUnavailable(true)
    setAvionics(false)
    setHelmet(false)
    setRoom(null)
    onSceneState('unavailable')
  }, [onSceneState])
  const sceneReady = useCallback(() => onSceneState('ready'), [onSceneState])
  const stepSound = useCallback(() => playSound('boots'), [playSound])

  return <section className={`outpost-viewer${useScene ? ' exploring' : ''}${helmet ? ' helmet' : ''}`} tabIndex={-1} aria-label="Shackleton Outpost" ref={viewerRef}>
    <figure className={`outpost outpost-${light === 'Ridge shadow' ? 'shadow' : light === 'Solar alert' ? 'storm' : 'sun'}`}>
      <img src={`${import.meta.env.BASE_URL}mission/shackleton-outpost.jpg`}
        alt={useScene ? '' : 'Illustration of a lunar outpost with solar panels, a habitat and a greenhouse'} width="1536" height="1024" fetchPriority="high" />
      {useScene && <div ref={stageRef} className="outpost-stage" data-focus={focused ?? 'overview'} data-activity={cue?.activity ?? 'idle'} data-view={helmet ? 'helmet' : 'overview'} aria-hidden={avionics ? undefined : true}
        onPointerDown={event => {
          if (!helmet || blocked) return
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={event => {
          if (drag.current?.id !== event.pointerId) return
          pilot.current.look[0] += event.clientX - drag.current.x
          pilot.current.look[1] += event.clientY - drag.current.y
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
        }}
        onLostPointerCapture={() => { drag.current = null }}>
        <SceneBoundary onUnavailable={disableScene}>
          <Suspense fallback={<span className="outpost-loading">Loading the lunar surface…</span>}>
            <Scene helmet={helmet} room={room} arrival={arrival && !reduceMotion} onArrivalEnd={onArrivalEnd} avionics={avionics} consoleContent={avionics ? <Avionics ready={mission.landerReady} onReady={onLanderReady} onBack={() => setAvionics(false)} onSound={playSound} /> : null} night={helmet && night} lamp={lamp} paused={blocked}
              pilot={pilot} onFix={reportFix} onStep={stepSound} incoming={incoming} impacts={mission.radar?.impacts ?? NO_IMPACTS} view={view} zoom={zoom} cue={cue} replay={replay} light={light} world={world} reduceMotion={reduceMotion}
              taskStation={task && !taskDone ? task.station : null} onSelect={selectModel} onUnavailable={disableScene} onReady={sceneReady} />
          </Suspense>
        </SceneBoundary>
      </div>}
      {!arrival && !avionics && <div className="outpost-light">{helmet && night ? <Moon size={16} /> : <LightIcon size={16} aria-hidden="true" />}
        {helmet && night ? 'Surface night' : light}</div>}
      {task && !helmet && !arrival && <div className="outpost-task-callout">
        <button type="button" onClick={startTask}>
          {taskDone ? <Check size={17} aria-hidden="true" /> : <Wrench size={17} aria-hidden="true" />}
          <span><small>{taskDone ? 'Task complete' : `Shift task · save ${TASK_POWER_SAVINGS} power`}</small><strong>{task.title}</strong></span>
          <ArrowRight size={16} className="outpost-task-arrow" aria-hidden="true" />
        </button>
      </div>}
      {useScene && !arrival && !avionics && <div className="outpost-view-toggle">
        <button type="button" aria-pressed={helmet} onClick={event => {
          const frame = event.currentTarget.closest<HTMLElement>('.outpost-viewer')
          toggleHelmet()
          frame?.focus({ preventScroll: true })
        }}><Eye size={16} aria-hidden="true" /> View <kbd>V</kbd></button>
      </div>}
      {!arrival && !avionics && <div className="outpost-tablet-button"><button type="button" onClick={onBriefing}><Tablet size={18} aria-hidden="true" />
        {outcome ? 'Shift recap' : 'Tablet'} <kbd>T</kbd></button></div>}
      {helmet && !arrival && !avionics && <SuitHud fix={fix} mission={mission} room={room} objective={!taskDone ? task?.station ?? null : null} cue={cue}
        onMove={move => { pilot.current.move = move }} onDrag={(x, y) => { pilot.current.look[0] += x; pilot.current.look[1] += y }}
        onHop={() => { pilot.current.jump = true }} onRun={run => { pilot.current.run = run }}
        night={night} lamp={lamp} breathing={audioOn} elapsed={elapsed} suitActive={!blocked}
        onInteract={() => fix.nearest && interact(fix.nearest)} onLamp={() => { playSound('switch'); setLamp(!lamp) }}
        onNight={() => { setNight(!night); setLamp(null) }}
        onExitRoom={exit}
        onRetry={() => { playSound('scan'); setRoom(null); pilot.current.reset = true }}
        onAudio={onAudio} />}
      {useScene && !helmet && <div className="outpost-camera" aria-label="Camera controls">
        <button type="button" aria-label="Zoom in" onClick={() => setZoom(previous => ({ distance: .8, revision: previous.revision + 1 }))}><Plus size={18} aria-hidden="true" /></button>
        <button type="button" aria-label="Zoom out" onClick={() => setZoom(previous => ({ distance: 1.25, revision: previous.revision + 1 }))}><Minus size={18} aria-hidden="true" /></button>
        <button type="button" aria-label="Reset camera" onClick={() => chooseStation(focused)}><RotateCcw size={15} aria-hidden="true" /></button>
      </div>}
      {arrival && <div className="arrival-overlay">
        <p><strong>{scenarios[mission.scenario].title}</strong>{event && <span>{mission.record ? eventTime(mission.record.time) : event.date} · </span>}Approach to Shackleton Outpost</p>
        <button type="button" onClick={onArrivalEnd}>Skip arrival <kbd>Esc</kbd></button>
      </div>}
      {!helmet && !arrival && <figcaption>
        <span>{useScene ? <Box size={14} aria-hidden="true" /> : <MapPin size={14} aria-hidden="true" />}
          {useScene ? 'Lunar south pole · 3D view' : 'Lunar south pole'}</span>
        <strong>{useScene && focused ? stations[focused].title : 'Shackleton Outpost'}</strong>
      </figcaption>}
    </figure>
    {useScene && !helmet && <div className="outpost-tools">
      <div className="outpost-stations" role="group" aria-label="Explore outpost stations">
        <button type="button" aria-pressed={focused === null} onClick={() => chooseStation(null)}><Box aria-hidden="true" size={15} />Overview</button>
        {(Object.keys(stations) as Station[]).map(id => {
          const Icon = icons[id]
          return <button type="button" aria-pressed={focused === id} key={id} onClick={() => selectModel(id)}>
            <Icon size={15} aria-hidden="true" />{stations[id].title}
            {task?.station === id && !taskDone && <span className="station-task-dot" aria-label="Task available" />}
          </button>
        })}
      </div>
      <div className="outpost-description">
        <div aria-live="polite">
          <p>{cue && focused === cue.station ? cue.caption : statusLine}</p>
          {readout && <span className="outpost-readout">{readout}</span>}
        </div>
        <div className="outpost-action-tools">
          {cue && <button className="text-button" type="button" onClick={() => {
            chooseStation(cue.station)
            onReplay()
          }}><RotateCcw size={14} aria-hidden="true" /> Replay action</button>}
          <button className="text-button" type="button" onClick={onBriefing}>
            {outcome ? 'See shift recap' : flight ? 'See radio status' : 'Go to briefing'} <ArrowDown size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>}
    {helmet && !arrival && !avionics && <div className="game-view-help"><p>WASD move · Drag to look · Space hop · Shift run</p>
      {cue && <button className="text-button" onClick={() => { if (!room) pilot.current.face = stations[cue.station].position; onReplay() }}>Replay action <RotateCcw size={14} /></button>}
    </div>}
    {stationAccess && <StationAccess key={stationAccess} station={stationAccess} room={room}
      taskReady={task?.station === stationAccess}
      hint={stationAccess === 'crew' ? crewHints[currentShift(mission).id] : undefined}
      onSound={() => playSound('scan')} onClose={() => setStationAccess(null)} onEnter={enter} onExit={exit}
      onTask={() => { setStationAccess(null); startTask() }}
      onBriefing={() => { setStationAccess(null); window.requestAnimationFrame(onBriefing) }} />}
    {unavailable && <div className="outpost-tools outpost-description game-unavailable"><p role="status">3D is unavailable on this device. You can keep playing with the illustrated outpost.</p></div>}
  </section>
}
