import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { MutableRefObject, ReactNode, Ref } from 'react'
import {
  ArrowDown, ArrowRight, BatteryCharging, Box, Check, Eye, FlaskConical, House, MapPin, Minus, Moon, Orbit, Plus, Radio,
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
import { crewHints } from './crewHints'
import { currentShift } from '../mission'
import Avionics from './Avionics'
import StationAccess from './StationAccess'
import { RoverHud } from '../rover/RoverUI'
import { exitSpeed } from '../rover/drive'
import type { RoverState } from '../rover/drive'
import type { RoverRuntime } from '../rover/RoverWorld'
import { nearCabinExit } from './roomLayout'
import { blocksWalking, initialFix, isRoom } from './helmet'
import { DispatchOverlay, StormClock } from './Dispatch'
import type { Dispatch } from './Dispatch'
import type { Playback } from '../impact/ImpactScene'
import type { Impact } from '../impact/physics'
import type { Pilot, Room, SuitFix } from './helmet'

const NO_IMPACTS: readonly Impact[] = []

const Scene = lazy(() => import('./Scene'))

const icons = {
  lander: Rocket, habitat: House, crew: Users, oxygen: Wind, solar: BatteryCharging, greenhouse: Sprout,
  shelter: Shield, rover: Truck, lab: FlaskConical, radio: Radio, drill: Wrench, ice: Wind, samples: FlaskConical,
}

export type SurfaceDrop = NonNullable<Pilot['dismount']>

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
  onStation: (station: Station, nearby?: boolean) => void
  rover: MutableRefObject<RoverRuntime>; riding: number | null; setRiding: (seat: number | null) => void
  crewPassengers: number[]; driverOccupied: boolean
  roverStatus: RoverState; onRoverUpdate: (state: RoverState) => void
  tabletRaised: boolean; guided: boolean; objectiveText?: string; roverWaypoint: boolean; drop: SurfaceDrop | null
  paused: boolean
  audioOn: boolean
  playSound: ReturnType<typeof useMissionAudio>
  onAudio: () => void
  onLanderReady: () => void
  arrival: boolean
  arrivalTitle: string
  film: Dispatch | null
  deadline: number | null
  onFilmEnd: () => void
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

export default function OutpostViewer({ mission, light, outcome, flight, onBriefing, viewerRef, replay, onReplay, task, taskDone, onStation, rover, riding, setRiding, crewPassengers, driverOccupied, roverStatus, onRoverUpdate, tabletRaised, guided, objectiveText, roverWaypoint, drop, paused, audioOn, playSound, onAudio, onLanderReady, arrival, arrivalTitle, onArrivalEnd, film, deadline, onFilmEnd, incoming, onSceneState }: Props) {
  const [unavailable, setUnavailable] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [look, setLook] = useState<{ context: string; station: Station | null; revision: number } | null>(null)
  const [zoom, setZoom] = useState({ distance: 1, revision: 0 })

  const [helmet, setHelmet] = useState(true)
  const [room, setRoom] = useState<Room | null>(null)
  const [locked,setLocked] = useState(false)
  const [avionics, setAvionics] = useState(false)
  const [stationAccess, setStationAccess] = useState<Station | null>(null)
  const [airlockTransition, setAirlockTransition] = useState<{ room: Room; exiting: boolean; covered: boolean } | null>(null)
  const [fix, setFix] = useState<SuitFix>(initialFix)
  const [nightOverride, setNight] = useState<boolean | null>(null)
  const [lampOverride, setLamp] = useState<boolean | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const pilot = useRef<Pilot>({ keys: new Set(), move: [0, 0], look: [0, 0], jump: false, run: false, doorway: null, reset: false, face: null, dismount: null })
  const stageRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const night = nightOverride ?? light === 'Ridge shadow'
  const lamp = lampOverride ?? night
  const blocked = paused || !!stationAccess || avionics || arrival || !!film || !!airlockTransition
  const leaveRover = useCallback(() => {
    const car = rover.current.rig
    if (Math.abs(car.speed) > exitSpeed || car.airborne) return
    const candidates = [-1,1,0].map(side => ({x:car.x + Math.cos(car.yaw)*side*1.9 + (side ? 0 : Math.sin(car.yaw)*-2.2), z:car.z - Math.sin(car.yaw)*side*1.9 + (side ? 0 : Math.cos(car.yaw)*-2.2), yaw:car.yaw + Math.PI}))
    pilot.current.dismount = candidates.find(({x,z})=>!blocksWalking(x,z)) ?? {...candidates[2]}
    setRiding(null)
  }, [rover,setRiding])
  const reportFix = useCallback((next: SuitFix) => setFix(next), [])

  const [lastDrop, setLastDrop] = useState(drop)
  if (lastDrop !== drop) {
    setLastDrop(drop)
    if (drop) setFix({ x: drop.x, z: drop.z, heading: Math.round((720 - drop.yaw * 180 / Math.PI) % 360), altitude: 0, nearest: null })
    setRoom(null)
    setAirlockTransition(null)
    setHelmet(true)
    setStationAccess(null)
  }
  useEffect(() => {
    if (!drop) return
    pilot.current.dismount = drop
    pilot.current.doorway = null
  }, [drop])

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
    if (!avionics && !arrival && !film) return
    function dismiss(event: KeyboardEvent) {
      if (event.code !== 'Escape' && (film || !avionics || event.code !== 'KeyT')) return
      event.preventDefault()
      if (film) onFilmEnd()
      else if (avionics) setAvionics(false)
      else onArrivalEnd()
    }
    window.addEventListener('keydown', dismiss, { capture: true })
    return () => window.removeEventListener('keydown', dismiss, { capture: true })
  }, [avionics, arrival, film, onArrivalEnd, onFilmEnd])

  const [lastFilm, setLastFilm] = useState(film)
  if (lastFilm !== film) {
    setLastFilm(film)
    if (film) {
      setStationAccess(null)
      setAvionics(false)
      setAirlockTransition(null)
    }
  }

  const toggleHelmet = useCallback(() => {
    if (unavailable || airlockTransition || riding !== null) return
    setHelmet(value => !value)
    setLook(null)
    setAvionics(false)
    setStationAccess(null)
  }, [unavailable,airlockTransition,riding])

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

  useEffect(() => {
    function change() { setLocked(document.pointerLockElement === stageRef.current) }
    function motion(event: MouseEvent) { if (document.pointerLockElement === stageRef.current && !blocked) { pilot.current.look[0] += event.movementX; pilot.current.look[1] += event.movementY } }
    document.addEventListener('pointerlockchange',change)
    document.addEventListener('mousemove',motion)
    if ((blocked || !helmet) && document.pointerLockElement === stageRef.current) document.exitPointerLock()
    return () => { document.removeEventListener('pointerlockchange',change); document.removeEventListener('mousemove',motion) }
  },[blocked,helmet])

  function capturePointer() {
    try { void stageRef.current?.requestPointerLock()?.catch(() => {}) } catch { /* Mouse dragging remains available. */ }
  }

  useEffect(() => {
    if (!airlockTransition) return
    const { room: destination, exiting, covered } = airlockTransition
    const timer = window.setTimeout(() => {
      if (covered) {
        setAirlockTransition(null)
        return
      }
      pilot.current.doorway = exiting ? { exit: destination } : destination
      setRoom(exiting ? null : destination)
      setAirlockTransition({ room: destination, exiting, covered: true })
    }, covered ? 220 : 155)
    return () => window.clearTimeout(timer)
  }, [airlockTransition])

  const changeCabin = useCallback((next: Room, exiting: boolean) => {
    if (airlockTransition) return
    playSound('door')
    setStationAccess(null)
    if (reduceMotion) {
      pilot.current.doorway = exiting ? { exit: next } : next
      setRoom(exiting ? null : next)
      return
    }
    setAirlockTransition({ room: next, exiting, covered: false })
  }, [airlockTransition, playSound, reduceMotion])

  const exit = useCallback(() => {
    if (room) changeCabin(room, true)
  }, [changeCabin, room])

  const interact = useCallback((station: Station) => {
    if (room === 'lander' && station === 'lander') {
      setAvionics(true)
      playSound('scan')
    } else if (station === 'crew' || !room && isRoom(station) && !(station === 'shelter' && deadline !== null)) setStationAccess(station)
    else onStation(station,true)
  }, [room, deadline, playSound, onStation])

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
      if (event.code === 'KeyE' && !event.repeat && room && nearCabinExit(room, fix.z)) { exit(); return }
      if (event.code === 'KeyE' && !event.repeat) { if (riding !== null) leaveRover(); else if (fix.nearest) interact(fix.nearest) }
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
  }, [blocked, helmet, toggleHelmet, fix.nearest, fix.z, interact, riding, leaveRover, room, exit])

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

  const chooseStation = useCallback((station: Station | null) => {
    setLook(previous => ({ station, context, revision: (previous?.revision ?? 0) + 1 }))
  }, [context])

  const startTask = useCallback(() => {
    if (!task) return
    if (!helmet) chooseStation(task.station)
    onStation(task.station)
  }, [task, helmet, chooseStation, onStation])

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
          if (!helmet || blocked || locked) return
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
          <Suspense fallback={<span className="outpost-loading"><Orbit size={17} aria-hidden="true" /> Loading Shackleton…</span>}>
            <Scene tabletRaised={tabletRaised} guided={guided} rover={rover} riding={riding} driverOccupied={driverOccupied} onRoverUpdate={onRoverUpdate} onRoverSound={playSound} helmet={helmet} room={room} film={film} arrival={arrival && !reduceMotion} onArrivalEnd={onArrivalEnd} avionics={avionics} consoleContent={avionics ? <Avionics ready={mission.landerReady} onReady={onLanderReady} onBack={() => setAvionics(false)} onSound={playSound} /> : null} night={helmet && night} lamp={lamp} paused={blocked}
              pilot={pilot} onFix={reportFix} onStep={stepSound} incoming={incoming} impacts={mission.radar?.impacts ?? NO_IMPACTS} view={view} zoom={zoom} cue={cue} replay={replay} light={light} world={world} reduceMotion={reduceMotion}
              taskStation={task && !taskDone ? task.station : null} onSelect={selectModel} onUnavailable={disableScene} onReady={sceneReady} />
          </Suspense>
        </SceneBoundary>
      </div>}
      {airlockTransition && <div className="airlock-transition" data-covered={airlockTransition.covered} aria-hidden="true"/>}
      {film && <DispatchOverlay dispatch={film} onEnd={onFilmEnd} />}
      {deadline !== null && !film && !arrival && !avionics && <StormClock key={deadline} deadline={deadline} onBriefing={onBriefing} />}
      {!arrival && !avionics && !film && <div className="outpost-light">{helmet && night ? <Moon size={16} /> : <LightIcon size={16} aria-hidden="true" />}
        {helmet && night ? 'Surface night' : light}</div>}
      {task && !helmet && !arrival && <div className="outpost-task-callout">
        <button type="button" onClick={startTask}>
          {taskDone ? <Check size={17} aria-hidden="true" /> : <Wrench size={17} aria-hidden="true" />}
          <span><small>{taskDone ? 'Task complete' : guided ? 'Current objective' : `Shift task · save ${TASK_POWER_SAVINGS} power`}</small><strong>{task.title}</strong></span>
          <ArrowRight size={16} className="outpost-task-arrow" aria-hidden="true" />
        </button>
      </div>}
      {!arrival && !avionics && !film && <div className="outpost-view-actions">
        <div className="outpost-tablet-button"><button type="button" onClick={onBriefing}><Tablet size={18} aria-hidden="true" />
          {outcome ? 'Shift recap' : 'Tablet'} <kbd>T</kbd></button></div>
        {useScene && <div className="outpost-view-toggle">
          <button type="button" aria-pressed={helmet} onClick={event => {
            const frame = event.currentTarget.closest<HTMLElement>('.outpost-viewer')
            toggleHelmet()
            frame?.focus({ preventScroll: true })
          }}><Eye size={16} aria-hidden="true" /> {helmet ? 'Base overview' : 'First person'} <kbd>V</kbd></button>
        </div>}
      </div>}
      {helmet && !arrival && !avionics && !film && <SuitHud fix={riding===null?fix:{...fix,nearest:null}} mission={mission} room={room} objectiveText={objectiveText} objective={deadline !== null ? 'shelter' : roverWaypoint ? 'rover' : !taskDone ? task?.station ?? null : null}
        guided={guided} objectivePosition={roverWaypoint ? [roverStatus.x, 0, roverStatus.z] : undefined} cue={cue}
        onMove={move => { pilot.current.move = move }} onDrag={(x, y) => { pilot.current.look[0] += x; pilot.current.look[1] += y }}
        onHop={() => { pilot.current.jump = true }} onRun={run => { pilot.current.run = run }}
        night={night} lamp={lamp} breathing={audioOn} elapsed={elapsed} suitActive={!blocked}
        onInteract={() => riding === null && fix.nearest && interact(fix.nearest)} onLamp={() => { playSound('switch'); setLamp(!lamp) }}
        onNight={() => { setNight(!night); setLamp(null) }}
        onExitRoom={exit}
        onRetry={() => { if (riding !== null) { leaveRover(); return }; playSound('scan'); setRoom(null); pilot.current.reset = true }}
        onAudio={onAudio} />}
      {riding !== null && !film && <RoverHud state={roverStatus} driving={riding===0} driverOccupied={driverOccupied} passengers={crewPassengers} ownSeat={riding} onExit={leaveRover} onTablet={()=>onStation('rover',true)} />}
      {useScene && helmet && !blocked && <div className="pointer-lock"><button type="button" onClick={locked ? () => document.exitPointerLock() : capturePointer}>{locked ? 'Unlock mouse (Esc)' : 'Lock mouse'}</button></div>}
      {useScene && !helmet && !film && <div className="outpost-camera" aria-label="Camera controls">
        <button type="button" aria-label="Zoom in" onClick={() => setZoom(previous => ({ distance: .8, revision: previous.revision + 1 }))}><Plus size={18} aria-hidden="true" /></button>
        <button type="button" aria-label="Zoom out" onClick={() => setZoom(previous => ({ distance: 1.25, revision: previous.revision + 1 }))}><Minus size={18} aria-hidden="true" /></button>
        <button type="button" aria-label="Reset camera" onClick={() => chooseStation(focused)}><RotateCcw size={15} aria-hidden="true" /></button>
      </div>}
      {arrival && <div className="arrival-overlay arrival-in">
        <p><strong>{arrivalTitle}</strong>Approach to Shackleton Outpost</p>
        <button type="button" onClick={onArrivalEnd}>Skip arrival <kbd>Esc</kbd></button>
      </div>}
      {!helmet && !arrival && <figcaption>
        <span>{useScene ? <Box size={14} aria-hidden="true" /> : <MapPin size={14} aria-hidden="true" />}
          {useScene ? 'Lunar south pole · 3D view' : 'Lunar south pole'}</span>
        <strong>{useScene && focused ? stations[focused].title : 'Shackleton Outpost'}</strong>
      </figcaption>}
    </figure>
    {useScene && !helmet && !film && <div className="outpost-tools">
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
    {helmet && !arrival && !avionics && !film && <div className="game-view-help"><p>{riding===0?'WASD drive · E exits at low speed':riding!==null?'Passenger · T tablet · E exits at low speed':'WASD move · E interact · Space hop · Shift run'}</p>
      {cue && <button className="text-button" onClick={() => { if (!room) pilot.current.face = stations[cue.station].position; onReplay() }}>Replay action <RotateCcw size={14} /></button>}
    </div>}
    {stationAccess && <StationAccess key={stationAccess} station={stationAccess} room={room}
      hint={stationAccess === 'crew' ? crewHints[currentShift(mission).id] : undefined}
      onSound={() => playSound('scan')} onClose={() => setStationAccess(null)} onEnter={next => changeCabin(next, false)} onExit={exit}
      onBriefing={() => { setStationAccess(null); onStation(stationAccess, true) }} />}
    {unavailable && <div className="outpost-tools outpost-description game-unavailable"><p role="status">3D is unavailable on this device. You can keep playing with the illustrated outpost.</p></div>}
  </section>
}
