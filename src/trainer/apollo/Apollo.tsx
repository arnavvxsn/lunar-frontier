import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CirclePause, CirclePlay, Footprints, Gauge, Mountain, Orbit, Rocket, Shovel, TriangleAlert } from 'lucide-react'
import { apolloReport, emptyInputs, feetToMeters, flightGround, hadleyRidge, initialDescent, landingPlans, overLandingTarget, pulseDescentRate, stepFlight, tripletCrater } from './flight'
import type { Descent, Inputs } from './flight'
import type { ApolloStage } from './ApolloScene'
import { useMissionAudio } from '../outpost/sound'
import { useMouseLock } from '../outpost/useMouseLock'
import ArchiveReel from '../campaign/ArchiveReel'
import EquipmentPanel from '../campaign/equipment/EquipmentPanel'
import { exercises } from '../campaign/equipment/exercises'
import { firstStepsSource, sampleSeconds, stepSeconds } from './surface'
import type { EvaBeat, SamplePatch } from './surface'
import type { GraphicsQuality, LandingSite } from './story/progress'
import { eagleLanding, landingChecks } from './landingMissions'
import type { ApolloLandingMission } from './landingMissions'
import './apollo.css'

export type { ApolloLandingMission } from './landingMissions'

const ApolloScene = lazy(() => import('./ApolloScene'))
const keys: Partial<Record<string, keyof Inputs>> = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'forward', ArrowUp: 'forward',
  KeyS: 'back', ArrowDown: 'back', Space: 'brake', ShiftLeft: 'descend', ShiftRight: 'descend',
}

class FlightBoundary extends Component<{ children: ReactNode; onUnavailable: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onUnavailable() }
  render() { return this.state.failed ? null : this.props.children }
}

export default function Apollo({ onBack, onContinue, onStoryLanded, onStoryEva, storyQuality, mission = eagleLanding }: {
  onBack: () => void; onContinue: () => void; onStoryLanded?: (site: LandingSite) => void; onStoryEva?: () => void
  storyQuality?: GraphicsQuality; mission?: ApolloLandingMission
}) {
  const [departing,setDeparting] = useState(false)
  const [stage, setStage] = useState<ApolloStage>('separation')
  const [crewReady, setCrewReady] = useState(false)
  const [alarmOpen,setAlarmOpen] = useState(false)
  const [alarmRead,setAlarmRead] = useState(false)
  const [checkIndex, setCheckIndex] = useState(0)
  const [eva,setEva] = useState<EvaBeat>('footpad')
  const [surfaceHint,setSurfaceHint] = useState(false)
  const [sampleSaved,setSampleSaved] = useState(false)
  const [archive,setArchive] = useState(false)
  const [archiveSeen,setArchiveSeen] = useState(false)
  const [audio, setAudio] = useState(false)
  const play = useMissionAudio(audio)
  const [paused, setPaused] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [snapshot, setSnapshot] = useState(() => initialDescent(mission.number))
  const [attempt, setAttempt] = useState(0)
  const flight = useRef(initialDescent(mission.number))
  const controls = useRef({ ...emptyInputs })
  const cockpit=useRef<HTMLDivElement>(null)
  const view=useRef({yaw:0,pitch:0})
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (!departing) return
    const timer = window.setTimeout(onContinue, reduced ? 90 : 650)
    return () => window.clearTimeout(timer)
  }, [departing, onContinue, reduced])
  const active = stage === 'manual' && !paused
  const eagle = mission.number === 11
  const checks = landingChecks[mission.number]
  const check = checks[checkIndex]
  const procedure = eagle ? exercises['eagle-alarm'] : check?.exercise
  const confirmation = checks[checkIndex - 1]?.detail
  const preIgnition = crewReady && check?.beforeIgnition ? check : undefined
  const readyToLand = eagle ? alarmRead : !check
  const moveLocked=useCallback((x:number,y:number)=>{
    view.current.yaw=Math.max(-.98,Math.min(.98,view.current.yaw-x*.0028))
    view.current.pitch=Math.max(-.34,Math.min(.26,view.current.pitch-y*.0028))
  },[])
  const {locked,supported:mouseLockSupported,toggle:toggleMouse,unlock:unlockMouse,recentlyUnlocked}=useMouseLock(cockpit,active&&!unavailable,moveLocked)
  const fail3D = useCallback(() => setUnavailable(true), [])
  const checkCrew = useCallback(() => {
    play('radio',.62)
    setCrewReady(true)
  },[play])
  const finishAlarm = useCallback(()=>{
    if (eagle) setAlarmRead(true)
    else setCheckIndex(index => Math.min(checks.length, index + 1))
    setAlarmOpen(false)
    play('accept',.56)
  },[checks.length,eagle,play])
  const inspectGuidance = () => {
    if (readyToLand) return
    play('switch', .55)
    setAlarmOpen(true)
  }

  function dragStart(event: PointerEvent<HTMLDivElement>) {
    if (!active || locked || event.button !== 0) return
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    const target = event.target instanceof Element ? event.target : event.currentTarget
    target.setPointerCapture(event.pointerId)
  }

  function dragMove(event: PointerEvent<HTMLDivElement>) {
    const from = drag.current
    if (!from || from.id !== event.pointerId) return
    moveLocked(event.clientX - from.x, event.clientY - from.y)
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
  }

  useEffect(()=>{
    if(stage!=='separation'&&stage!=='approach')return
    const timer=window.setTimeout(()=>setStage(stage==='separation'?'check':'alarm'),7900)
    return ()=>window.clearTimeout(timer)
  },[stage])

  useEffect(()=>{
    if(stage!=='surface'||archiveSeen||archive)return
    const timer=window.setTimeout(()=>setArchive(true),5100)
    return ()=>window.clearTimeout(timer)
  },[stage,archiveSeen,archive])

  useEffect(() => {
    if (stage !== 'eva' || (eva !== 'step' && eva !== 'sample')) return
    const timer = window.setTimeout(() => {
      if (eva === 'step') {
        play('boots',.46)
        setEva('survey')
      } else {
        play('accept',.53)
        setSampleSaved(true)
        setStage('surface')
      }
    },reduced ? 120 : (eva === 'step' ? stepSeconds : sampleSeconds) * 1000)
    return () => window.clearTimeout(timer)
  },[eva,play,reduced,stage])

  const takeFirstStep = useCallback(() => {
    if (eva !== 'footpad') return
    play('switch',.43)
    setEva('step')
  },[eva,play])

  const chooseSurfaceSample = useCallback((patch: SamplePatch) => {
    if (eva !== 'survey') return
    if (patch === 'slab') {
      play('scan',.35)
      setSurfaceHint(true)
      return
    }
    setSurfaceHint(false)
    play('boots',.42)
    setEva('sample')
  },[eva,play])

  const onSnapshot = useCallback((next: Descent) => {
    setSnapshot(next)
    if (next.result === 'landed') onStoryLanded?.({ x: next.x, z: next.z })
    if (next.result) setStage(next.result === 'landed' ? 'touchdown' : 'loss')
  }, [onStoryLanded])

  const stopEngine = useCallback(() => {
    if (!active || !flight.current.contact || flight.current.engineOff) return
    controls.current.cutoff = true
    play('switch',.7)
  },[active,play])

  const startInput = useCallback((key: keyof Inputs) => {
    const down = controls.current
    if (key === 'brake' && !down.brake && !down.descend) pulseDescentRate(flight.current, 1)
    if (key === 'descend' && !down.descend && !down.brake) pulseDescentRate(flight.current, -1)
    down[key] = true
  }, [])

  useEffect(() => {
    if (snapshot.contact && !snapshot.engineOff) play('scan', .56)
  }, [snapshot.contact, snapshot.engineOff, play])

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    if (stage !== 'manual') controls.current = { ...emptyInputs }
  }, [eva, stage])

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (stage !== 'manual' || event.repeat && event.code === 'Escape') return
      if(event.code==='KeyL'&&!event.repeat&&!event.altKey&&!event.metaKey&&!event.ctrlKey&&active){event.preventDefault();toggleMouse();return}
      if(event.code==='KeyX'&&!event.repeat&&!event.altKey&&!event.metaKey&&!event.ctrlKey&&active){stopEngine();return}
      if (event.code === 'Escape') {
        if(locked||recentlyUnlocked()){unlockMouse();return}
        event.preventDefault()
        controls.current = { ...emptyInputs }
        setPaused(value => !value)
        return
      }
      const key = keys[event.code]
      if (!key || !active || event.code === 'Space' && event.target instanceof HTMLButtonElement) return
      event.preventDefault()
      startInput(key)
    }
    function keyup(event: KeyboardEvent) {
      const key = keys[event.code]
      if (key) controls.current[key] = false
    }
    function blur() {
      controls.current = { ...emptyInputs }
      if (stage === 'manual') setPaused(true)
    }
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', blur)
    }
  }, [active, stage, toggleMouse, unlockMouse, locked, recentlyUnlocked, stopEngine, startInput])

  useEffect(() => {
    if (!active || !unavailable) return
    let last = performance.now()
    const loop = window.setInterval(() => {
      const time = performance.now()
      advanceFallback(time - last)
      last = time
    }, 30)
    function advanceFallback(ms: number) {
      for (let dt = Math.min(ms / 1000, .085); dt > .0001; dt -= .016) stepFlight(flight.current, controls.current, Math.min(.016, dt), mission.number)
      onSnapshot({ ...flight.current })
    }
    return () => window.clearInterval(loop)
  }, [active, unavailable, onSnapshot, mission.number])

  function startManual() {
    setPaused(false)
    flight.current = initialDescent(mission.number)
    controls.current = { ...emptyInputs }
    view.current={yaw:0,pitch:0}
    setSnapshot(flight.current)
    setAttempt(value => value + 1)
    setStage('manual')
  }

  function abort() {
    flight.current = { ...flight.current, result: 'aborted', reason: 'You ended the simulated landing while there was still fuel for an abort.' }
    onSnapshot(flight.current)
  }

  const plan = landingPlans[mission.number]
  const { target, hazard } = plan
  const altitude = Math.max(0, snapshot.height - flightGround(snapshot.x, snapshot.z, mission.number))
  const offset = Math.hypot(snapshot.x - target.x, snapshot.z - target.z)
  const overTarget = overLandingTarget(snapshot.x, snapshot.z, mission.number)
  const speed = Math.hypot(snapshot.vx, snapshot.vz)
  const directions = [snapshot.z > target.z + 3 ? 'Forward' : snapshot.z < target.z - 3 ? 'Back' : '',
    Math.abs(snapshot.x - target.x) > 3 ? snapshot.x < target.x ? 'Right' : 'Left' : ''].filter(Boolean).join(' · ')
  const radioCall = snapshot.engineOff ? 'Engine stopped. Hold steady.' : snapshot.contact ? 'Contact light! Cut the descent engine.'
    : snapshot.fuel < 16 ? 'Low fuel. Keep your drift down.' : overTarget ? snapshot.rod < -5
      ? 'Ease the descent with Space. Set around −1.2 m/s.' : snapshot.rod >= 0 ? 'Lower the set rate with Shift to settle.'
        : 'Looks clear below. Release steering and settle.' : plan.callout
  const moves = [
    ['left', 'Left', ArrowLeft], ['forward', 'Forward', ArrowUp], ['back', 'Back', ArrowDown], ['right', 'Right', ArrowRight],
    ['brake', 'Slower / up', Gauge], ['descend', 'Faster down', ArrowDown],
  ] as const
  const point = (x: number, z: number) => [67 + x * .95, 100 + z * 1.2] as const
  const [shipX, shipZ] = point(snapshot.x, snapshot.z)
  const [clearX, clearZ] = point(target.x, target.z)
  const [hazardX, hazardZ] = point(hazard.x, hazard.z)
  const [tripletX, tripletZ] = point(tripletCrater.x, tripletCrater.z)
  const [, ridgeZ] = point(hadleyRidge.x, hadleyRidge.z)
  const missionName = `Apollo ${mission.number}`
  const crewFirst = mission.pilot.split(' ')[0]

  return <main className="apollo-screen" aria-label={eagle ? 'The 1202 Alarm' : `${missionName} landing`} data-chapter={eagle?'eagle':`apollo-${mission.number}`} data-stage={stage} data-eva={stage==='eva'?eva:undefined}>
    <div ref={cockpit} className="apollo-stage" onPointerDown={dragStart} onPointerMove={dragMove} onLostPointerCapture={() => { drag.current = null }}>
      {!unavailable && <FlightBoundary onUnavailable={fail3D}>
        <Suspense fallback={<p className="apollo-loading">Loading {mission.lunarModule}…</p>}><ApolloScene key={attempt} stage={stage} flight={flight} controls={controls}
          view={view} paused={paused} reduced={reduced} onSnapshot={onSnapshot} onCrewCheck={checkCrew} onAlarmRead={inspectGuidance} onEngineStop={stopEngine}
          mission={mission} guidanceIndex={checkIndex}
          crewReady={crewReady} eva={eva} onSurfaceStep={takeFirstStep} onSampleChoice={chooseSurfaceSample} storyQuality={storyQuality}
          storyTouchdown={storyQuality && stage === 'touchdown' ? snapshot : undefined} /></Suspense>
      </FlightBoundary>}
    </div>
    <header className="apollo-top"><span><Orbit size={19} /> {missionName.toUpperCase()} <small>{mission.landingLabel.toUpperCase()} · {mission.site.toUpperCase()}</small></span><div><button onClick={()=>{ if (!audio) play('radio',.55,true); setAudio(!audio) }} aria-pressed={audio}>Sound</button><button onClick={onBack}>{onStoryEva?'Timeline':'Mission menu'}</button></div></header>
    {stage === 'manual' ? <>
      <h1 className="apollo-sr-only" tabIndex={-1} ref={heading}>P66 final descent</h1>
      <div className="apollo-telemetry" aria-label={`${mission.lunarModule} instruments`}>
        <div>Altitude<strong>{altitude.toFixed(1)} m</strong></div><div>Vertical<strong>{snapshot.vertical.toFixed(1)} m/s</strong></div>
        <div>Drift<strong>{speed.toFixed(1)} m/s</strong></div><div className={snapshot.fuel < 15 ? 'alarm' : ''}>Fuel<strong>{Math.ceil(snapshot.fuel)}%</strong></div><div>P66 set rate<strong>{(snapshot.rod * feetToMeters).toFixed(1)} m/s</strong></div>
      </div>
      <aside className="apollo-radar" aria-label="Landing radar">
        <svg viewBox="0 0 157 127" role="img" aria-label={`${mission.lunarModule} is ${Math.round(offset)} meters from the center of ${target.name}`}>
          <path d="M8 24H148M8 52H148M8 80H148M8 108H148M29 8V119M59 8V119M89 8V119M119 8V119" stroke="#547074" opacity=".55" />
          {mission.number === 15 && <><path d={`M43 ${ridgeZ} Q76 ${ridgeZ + 5} 111 ${ridgeZ - 3}`} fill="none" stroke="#f1ad74" strokeDasharray="3 2"/><text x="51" y={ridgeZ + 15} fill="#ffd2a6">RIDGE</text></>}
          {mission.number === 14 && <><ellipse cx={tripletX} cy={tripletZ} rx={tripletCrater.radius * .95} ry={tripletCrater.radius * 1.2} fill="#703f28" fillOpacity=".77" stroke="#f1ad74"/><text x={tripletX - 4} y={tripletZ - 17} fill="#ffd2a6" textAnchor="middle">TRIPLET</text></>}
          <ellipse cx={hazardX} cy={hazardZ} rx={hazard.radius * .95} ry={hazard.radius * 1.2} fill="#703f28" fillOpacity=".77" stroke="#f1ad74"/>
          <text x={hazardX} y={hazardZ + 3} fill="#ffd2a6" textAnchor="middle">{hazard.label}</text>
          <ellipse cx={clearX} cy={clearZ} rx={target.radius * .95} ry={target.depth * 1.2} fill="#49927c" fillOpacity=".42" stroke="#a7e6bc"/>
          <circle cx={Math.min(149, Math.max(8, shipX))} cy={Math.min(119, Math.max(8, shipZ))} r="4" fill="#f3f6f4" />
        </svg>
        <strong>{overTarget ? 'Over clear ground' : `${Math.ceil(offset)} m to ${target.name}`}</strong>
        <span>{overTarget ? `Release steering. Let ${mission.lunarModule} settle gently.` : `Steer ${directions.toLowerCase()} toward the green zone.`}</span>
        <button type="button" className="apollo-cutoff" disabled={paused || !snapshot.contact || snapshot.engineOff} onClick={stopEngine}>
          {snapshot.engineOff ? 'Engine stopped' : snapshot.contact ? 'CONTACT · Stop engine (X)' : 'Awaiting contact'}
        </button>
      </aside>
      <aside className="apollo-flight-help"><p>WASD or arrows to steer · Space slows the descent · Shift speeds it up · Drag to look</p><p>P66 holds your selected rate. Aim for about −1.2 m/s with drift below {plan.driftLimit} m/s.</p></aside>
      <aside className="apollo-radio" aria-live="polite"><strong>{mission.pilot}</strong><p>{radioCall}</p></aside>
      <div className="apollo-flight-controls" aria-label="Flight controls">
        {moves.map(([input, label, Icon]) => <button key={input} aria-label={label} disabled={paused} onPointerDown={event => {
          event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); startInput(input)
        }} onLostPointerCapture={() => { controls.current[input] = false }}><Icon size={18} /> <span>{label}</span></button>)}
      </div>
      <div className="apollo-flight-actions">{active&&!unavailable&&mouseLockSupported&&<button className="apollo-mouse-lock" aria-pressed={locked} onClick={toggleMouse}>{locked?'Release mouse (L)':'Lock mouse (L)'}</button>}<button onClick={() => {
        controls.current = { ...emptyInputs }; setPaused(!paused); heading.current?.focus()
      }}>{paused ? <CirclePlay size={18} /> : <CirclePause size={18} />}{paused ? 'Resume' : 'Pause'}</button><button onClick={abort}>Abort</button></div>
      {paused && <div className="apollo-paused" role="status">Descent paused</div>}
    </> : stage === 'eva' ? <section key={eva} className="apollo-caption apollo-caption-enter apollo-eva">
      <p className="apollo-kicker">Neil Armstrong · Tranquility Base</p>
      <h1 tabIndex={-1} ref={heading}>{eva === 'footpad' || eva === 'step' ? 'One small step' : eva === 'survey' ? 'Find a sample' : 'Collecting the sample'}</h1>
      <p>{eva === 'footpad' ? 'Several hours after landing, Armstrong came down Eagle’s ladder. Step off the footpad onto the lunar surface.'
        : eva === 'step' ? 'The first bootprint at Tranquility Base.'
          : eva === 'survey' ? 'Pick a marked patch for the long-handled sampler. This reserve sample could make it home even if the crew had to leave early.'
            : 'Armstrong collected the reserve sample in a bag and stowed it in his suit pocket.'}</p>
      {surfaceHint && <p className="apollo-sample-hint" role="status">The solid slab is too big for the scoop. Look for the loose soil with smaller fragments.</p>}
      <div className="apollo-caption-actions">
        {eva === 'footpad' && <button type="button" className="apollo-primary" onClick={takeFirstStep}><Footprints size={17} /> Step off the footpad</button>}
        {eva === 'survey' && <>
          <button type="button" onClick={()=>chooseSurfaceSample('slab')}><Mountain size={17} /> Inspect solid slab</button>
          <button type="button" className="apollo-primary" onClick={()=>chooseSurfaceSample('soil')}><Shovel size={17} /> Scoop loose soil</button>
        </>}
        {(eva === 'footpad' || eva === 'survey') && <button type="button" onClick={()=>setStage('surface')}>Skip surface activity <ArrowRight size={17} /></button>}
      </div>
    </section> : <section key={stage} className={`apollo-caption apollo-caption-enter${stage === 'loss' ? ' apollo-loss' : ''}`}>
      <p className="apollo-kicker">{stage === 'separation' ? `${missionName} · Lunar orbit` : stage === 'check' ? `Commander ${mission.commander} · Inside ${mission.lunarModule}` : stage === 'approach' ? `${missionName} · Approach` : stage === 'alarm' ? `${missionName} · Guidance` : `${missionName} · ${mission.site}`}</p>
      <h1 tabIndex={-1} ref={heading}>{stage === 'separation' ? 'Two ships, one mission' : stage === 'check' ? preIgnition?.title ?? `Check in with ${crewFirst}` : stage === 'approach' ? 'Powered approach' : stage === 'alarm' ? check?.title ?? mission.guidanceTitle : stage === 'touchdown' ? `${mission.lunarModule} has landed.` : stage === 'surface' ? 'Tranquility Base' : snapshot.result === 'aborted' ? 'Descent aborted.' : `${mission.lunarModule} lost.`}</h1>
      {stage === 'separation' && <p>In lunar orbit, {mission.lunarModule} undocks from {mission.commandModule}. {mission.commander} and {mission.pilot} head for the surface while {mission.commandPilot} stays in orbit.</p>}
      {stage === 'check' && <p aria-live="polite">{preIgnition?.brief ?? (crewReady ? confirmation ?? `${mission.pilot} · Suit, oxygen and comms are good. I’ll call the altitude while you fly.` : `Check your crew and communications before leaving orbit. ${mission.pilot} is at the right-hand console.`)}</p>}
      {stage === 'approach' && <p>{mission.number === 14 ? 'Antares ignites at minimum thrust after the temporary mode entry. Shepard and Mitchell need to complete the workaround as the burn continues.' : `The descent engine takes ${mission.lunarModule} out of orbit. ${mission.pilot} reads altitude and speed while ${mission.commandPilot} stays in ${mission.commandModule}.`}</p>}
      {stage === 'alarm' && <p aria-live="polite">{eagle ? (alarmRead?'Houston confirms that guidance can continue. Take over and fly Eagle past the boulders.':mission.guidanceBrief) : check?.brief ?? confirmation ?? mission.guidanceBrief}</p>}
      {stage === 'touchdown' && <p>{onStoryEva ? `Houston · We read you on the ground, ${mission.lunarModule}. Shut down the descent engine and get ready for the moonwalk.`
        : 'On July 20, 1969, Armstrong steered past the rough terrain while Aldrin called altitude and speed. They landed safely at Tranquility Base.'}</p>}
      {stage === 'surface' && <p>{sampleSaved?'The contingency sample was secured. Aldrin joined Armstrong on the surface to set up experiments and collect more samples. Collins stayed in orbit.':'Armstrong collected an emergency reserve sample before Aldrin joined him on the surface. Together they set up experiments and collected more rocks while Collins stayed in orbit.'}</p>}
      {stage === 'loss' && <p>{snapshot.reason} <strong>In your simulation{snapshot.result === 'crashed' ? ', the crew was lost' : ', the crew survived the abort'}.</strong> The {missionName} crew landed safely at {mission.site}.</p>}
      <div className="apollo-caption-actions">
        {stage === 'separation' && <button className="apollo-primary" onClick={() => {play('radio',.58);setStage('check')}}>Enter {mission.lunarModule} <ArrowRight size={18}/></button>}
        {stage === 'check' && !crewReady && <button className="apollo-primary" onClick={checkCrew}>Talk to {mission.pilot} <ArrowRight size={18}/></button>}
        {stage === 'check' && preIgnition && <button className="apollo-primary" onClick={inspectGuidance}>{preIgnition.action} <Gauge size={18} /></button>}
        {stage === 'check' && crewReady && !preIgnition && <button className="apollo-primary" onClick={() => {play('switch',.61);setStage('approach')}}>Begin powered descent <Rocket size={18} /></button>}
        {stage === 'approach' && <button className="apollo-primary" onClick={() => {play('radio',.56);setStage('alarm')}}>Check guidance <Rocket size={18} /></button>}
        {stage === 'alarm' && !readyToLand && <button className="apollo-primary" onClick={inspectGuidance}>{eagle ? 'Inspect the 1202 alarm' : check?.action} <Gauge size={18}/></button>}
        {stage === 'alarm' && readyToLand && <button className="apollo-primary" onClick={() => {play('switch',.6);startManual()}}>Take control in P66 <Gauge size={18} /></button>}
        {stage === 'touchdown' && <button className="apollo-primary" onClick={()=>{
          play('accept',.56)
          if (onStoryEva) { onStoryEva(); return }
          setEva('footpad');setSurfaceHint(false);setSampleSaved(false);setStage(unavailable?'surface':'eva')
        }}>{onStoryEva ? 'Prepare to walk on the Moon' : 'See what happened next'} <ArrowRight size={18} /></button>}
        {stage === 'surface' && <button className="apollo-primary" disabled={departing} onClick={()=>archiveSeen?setDeparting(true):setArchive(true)}>{archiveSeen?'Back to Past Events':'See the NASA photographs'} <ArrowRight size={18} /></button>}
        {stage === 'loss' && <button className="apollo-primary" onClick={startManual}>Retry final descent <TriangleAlert size={18} /></button>}
        {(stage === 'surface' || stage === 'loss') && <a href={stage === 'surface' ? firstStepsSource : eagle ? apolloReport : mission.source} target="_blank" rel="noreferrer">Read NASA’s account ↗</a>}
      </div>
      {stage === 'alarm' && <small>Reenactment · Compressed time, scripted crew calls and simplified flight controls</small>}
    </section>}
    {alarmOpen&&procedure&&<EquipmentPanel exercise={procedure} title={check?.title ?? 'Eagle guidance readout'}
      onClose={()=>setAlarmOpen(false)} onSolved={finishAlarm} onAction={good=>play(good?'scan':'switch',.5)}/>}
    {archive&&<ArchiveReel id="eagle" mode="ending" onClose={()=>{setArchive(false);setArchiveSeen(true)}}/>}
    {departing && <div className="apollo-handoff" role="status"><strong>Apollo 11 complete</strong><span>Returning to Past Events</span></div>}
  </main>
}
