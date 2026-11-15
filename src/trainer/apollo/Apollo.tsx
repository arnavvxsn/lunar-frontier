import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CirclePause, CirclePlay, Footprints, Gauge, Mountain, Orbit, Rocket, Shovel, TriangleAlert } from 'lucide-react'
import { apolloGround, apolloReport, emptyInputs, initialDescent, landingZone, safeDescent, safeDrift, stepFlight } from './flight'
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
import './apollo.css'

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

export default function Apollo({ onBack, onContinue, onStoryLanded, onStoryEva, storyQuality }: {
  onBack: () => void; onContinue: () => void; onStoryLanded?: (site: LandingSite) => void; onStoryEva?: () => void
  storyQuality?: GraphicsQuality
}) {
  const [departing,setDeparting] = useState(false)
  const [stage, setStage] = useState<ApolloStage>('separation')
  const [crewReady, setCrewReady] = useState(false)
  const [alarmOpen,setAlarmOpen] = useState(false)
  const [alarmRead,setAlarmRead] = useState(false)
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
  const [snapshot, setSnapshot] = useState(initialDescent)
  const [attempt, setAttempt] = useState(0)
  const flight = useRef(initialDescent())
  const controls = useRef({ ...emptyInputs })
  const cockpit=useRef<HTMLDivElement>(null)
  const view=useRef({yaw:0,pitch:0})
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (!departing) return
    const timer = window.setTimeout(onContinue, reduced ? 90 : 650)
    return () => window.clearTimeout(timer)
  }, [departing, onContinue, reduced])
  const active = stage === 'manual' && !paused
  const moveLocked=useCallback((x:number,y:number)=>{
    view.current.yaw=Math.max(-.38,Math.min(.38,view.current.yaw-x*.0028))
    view.current.pitch=Math.max(-.26,Math.min(.22,view.current.pitch-y*.0028))
  },[])
  const {locked,supported:mouseLockSupported,toggle:toggleMouse,unlock:unlockMouse,recentlyUnlocked}=useMouseLock(cockpit,active&&!unavailable,moveLocked)
  const fail3D = useCallback(() => setUnavailable(true), [])
  const checkCrew = useCallback(() => {
    play('radio',.62)
    setCrewReady(true)
  },[play])
  const finishAlarm = useCallback(()=>{
    setAlarmRead(true)
    setAlarmOpen(false)
    play('accept',.56)
  },[play])
  const inspectAlarm = () => { if(!alarmRead)setAlarmOpen(true) }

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

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    if (stage !== 'manual') controls.current = { ...emptyInputs }
  }, [eva, stage])

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (stage !== 'manual' || event.repeat && event.code === 'Escape') return
      if(event.code==='KeyL'&&!event.repeat&&!event.altKey&&!event.metaKey&&!event.ctrlKey&&active){event.preventDefault();toggleMouse();return}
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
      controls.current[key] = true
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
  }, [active, stage, toggleMouse, unlockMouse, locked, recentlyUnlocked])

  useEffect(() => {
    if (!active || !unavailable) return
    let last = performance.now()
    const loop = window.setInterval(() => {
      const time = performance.now()
      advanceFallback(time - last)
      last = time
    }, 30)
    function advanceFallback(ms: number) {
      for (let dt = Math.min(ms / 1000, .085); dt > .0001; dt -= .016) stepFlight(flight.current, controls.current, Math.min(.016, dt))
      onSnapshot({ ...flight.current })
    }
    return () => window.clearInterval(loop)
  }, [active, unavailable, onSnapshot])

  function startManual() {
    setPaused(false)
    flight.current = initialDescent()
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

  const altitude = Math.max(0, snapshot.height - apolloGround(snapshot.x, snapshot.z))
  const offset = Math.hypot(snapshot.x - landingZone.x, snapshot.z - landingZone.z)
  const speed = Math.hypot(snapshot.vx, snapshot.vz)
  const moves = [
    ['left', 'Left', ArrowLeft], ['forward', 'Forward', ArrowUp], ['back', 'Back', ArrowDown], ['right', 'Right', ArrowRight],
    ['brake', 'Brake / lift', Gauge], ['descend', 'Descend', ArrowDown],
  ] as const
  const point = (x: number, z: number) => [67 + x * .95, 100 + z * 1.2] as const
  const [shipX, shipZ] = point(snapshot.x, snapshot.z)
  const [clearX, clearZ] = point(landingZone.x, landingZone.z)

  return <main className="apollo-screen" aria-label="The 1202 Alarm" data-chapter="eagle" data-stage={stage} data-eva={stage==='eva'?eva:undefined}>
    <div ref={cockpit} className="apollo-stage">
      {!unavailable && <FlightBoundary onUnavailable={fail3D}>
        <Suspense fallback={<p className="apollo-loading">Loading Eagle…</p>}><ApolloScene key={attempt} stage={stage} flight={flight} controls={controls}
          view={view} paused={paused} reduced={reduced} onSnapshot={onSnapshot} onCrewCheck={checkCrew} onAlarmRead={inspectAlarm}
          crewReady={crewReady} eva={eva} onSurfaceStep={takeFirstStep} onSampleChoice={chooseSurfaceSample} storyQuality={storyQuality}
          storyTouchdown={storyQuality && stage === 'touchdown' ? snapshot : undefined} /></Suspense>
      </FlightBoundary>}
    </div>
    <header className="apollo-top"><span><Orbit size={19} /> APOLLO 11 <small>20 JUL 1969 · SEA OF TRANQUILITY</small></span><div><button onClick={()=>{ if (!audio) play('radio',.55,true); setAudio(!audio) }} aria-pressed={audio}>Sound</button><button onClick={onBack}>{onStoryEva?'Timeline':'Mission menu'}</button></div></header>
    {stage==='check'&&!crewReady&&<button className="apollo-crew-check" onClick={checkCrew}>Talk to Buzz Aldrin</button>}
    {stage === 'manual' ? <>
      <h1 className="apollo-sr-only" tabIndex={-1} ref={heading}>Manual descent</h1>
      <div className="apollo-telemetry" aria-label="Eagle instruments">
        <div>Altitude<strong>{altitude.toFixed(1)} m</strong></div><div>Vertical<strong>{snapshot.vertical.toFixed(1)} m/s</strong></div>
        <div>Drift<strong>{speed.toFixed(1)} m/s</strong></div><div className={snapshot.fuel < 15 ? 'alarm' : ''}>Fuel<strong>{Math.ceil(snapshot.fuel)}%</strong></div><div>Fuel reserve<strong>{Math.ceil(snapshot.fuel /.88)} s</strong></div>
      </div>
      <aside className="apollo-radar" aria-label="Landing radar">
        <svg viewBox="0 0 157 127" role="img" aria-label={`Eagle is ${Math.round(offset)} meters from the clear landing zone`}>
          <path d="M8 24H148M8 52H148M8 80H148M8 108H148M29 8V119M59 8V119M89 8V119M119 8V119" stroke="#547074" opacity=".55" />
          <circle cx="67" cy="65.2" r="15" fill="#703f28" fillOpacity=".77" stroke="#f1ad74"/><text x="88" y="68" fill="#ffd2a6">ROCKS</text>
          <circle cx={clearX} cy={clearZ} r="11.6" fill="#49927c" fillOpacity=".42" stroke="#a7e6bc"/><text x={clearX + 14} y={clearZ + 3} fill="#b7f0cd">CLEAR</text>
          <circle cx={Math.min(149, Math.max(8, shipX))} cy={Math.min(119, Math.max(8, shipZ))} r="4" fill="#f3f6f4" />
        </svg>
        <strong>{offset <= landingZone.radius ? 'Over clear ground' : `${Math.ceil(offset)} m to clear ground`}</strong>
        <span>{offset <= landingZone.radius ? 'Release steering. Let Eagle settle gently.' : `${snapshot.z > landingZone.z + 3 ? 'Forward' : snapshot.z < landingZone.z - 3 ? 'Back' : ''}${Math.abs(snapshot.x - landingZone.x) > 3 ? `${Math.abs(snapshot.z - landingZone.z) > 3 ? ' · ' : ''}${snapshot.x < landingZone.x ? 'Right' : 'Left'}` : ''} to reach the clear area.`}</span>
      </aside>
      <aside className="apollo-flight-help"><p>WASD or arrows to steer · Space to brake / lift · Shift to descend</p><p>Touch down in green with drift at {safeDrift} m/s or slower and descent at {safeDescent} m/s or slower.</p></aside>
      <aside className="apollo-radio"><strong>Buzz Aldrin</strong><p>{snapshot.fuel<16?'Low fuel, Neil. Keep your drift down.':offset<=landingZone.radius?'Looks clear below. Bring us down gently.':'I have the altitude. Fly us past the rocks.'}</p></aside>
      <div className="apollo-flight-controls" aria-label="Flight controls">
        {moves.map(([input, label, Icon]) => <button key={input} aria-label={label} disabled={paused} onPointerDown={event => {
          event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); controls.current[input] = true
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
      <p className="apollo-kicker">{stage === 'separation' ? 'Apollo 11 · Lunar orbit' : stage === 'check' ? 'Commander Neil Armstrong · Inside Eagle' : stage === 'approach' ? 'Apollo 11 · Approach' : stage === 'alarm' ? 'Apollo 11 · Guidance' : 'Apollo 11 · Tranquility Base'}</p>
      <h1 tabIndex={-1} ref={heading}>{stage === 'separation' ? 'Two ships, one mission' : stage === 'check' ? 'Check in with Buzz' : stage === 'approach' ? 'Powered approach' : stage === 'alarm' ? 'Program alarm 1202' : stage === 'touchdown' ? 'Eagle has landed.' : stage === 'surface' ? 'Tranquility Base' : snapshot.result === 'aborted' ? 'Descent aborted.' : 'Eagle lost.'}</h1>
      {stage === 'separation' && <p>In lunar orbit, Eagle undocks from Columbia. Neil Armstrong and Buzz Aldrin head for the surface while Michael Collins stays in orbit.</p>}
      {stage === 'check' && <p>{crewReady?'Buzz Aldrin · Suit, oxygen and comms are good. I’ll call the altitude while you fly.':'Check your crew and communications before leaving orbit. Buzz Aldrin is at the right-hand console.'}</p>}
      {stage === 'approach' && <p>The descent engine takes Eagle out of orbit. Aldrin reads altitude and speed while Michael Collins stays in Columbia.</p>}
      {stage === 'alarm' && <p>{alarmRead?'Houston confirms that guidance can continue. Take over and fly Eagle past the boulders.':'Houston reports the critical guidance systems are still working. Read the alarm on the panel before you take over.'}</p>}
      {stage === 'touchdown' && <p>{onStoryEva ? 'Houston · We read you on the ground, Eagle. Shut down the descent engine and get ready for the moonwalk.'
        : 'On July 20, 1969, Armstrong steered past the rough terrain while Aldrin called altitude and speed. They landed safely at Tranquility Base.'}</p>}
      {stage === 'surface' && <p>{sampleSaved?'The contingency sample was secured. Aldrin joined Armstrong on the surface to set up experiments and collect more samples. Collins stayed in orbit.':'Armstrong collected an emergency reserve sample before Aldrin joined him on the surface. Together they set up experiments and collected more rocks while Collins stayed in orbit.'}</p>}
      {stage === 'loss' && <p>{snapshot.reason} <strong>In your simulation{snapshot.result === 'crashed' ? ', the crew was lost' : ', the crew survived the abort'}.</strong> The Apollo 11 crew landed safely in 1969.</p>}
      <div className="apollo-caption-actions">
        {stage === 'separation' && <button className="apollo-primary" onClick={() => {play('radio',.58);setStage('check')}}>Enter Eagle <ArrowRight size={18}/></button>}
        {stage === 'check' && crewReady && <button className="apollo-primary" onClick={() => {play('switch',.61);setStage('approach')}}>Begin powered descent <Rocket size={18} /></button>}
        {stage === 'approach' && <button className="apollo-primary" onClick={() => {play('radio',.56);setStage('alarm')}}>Check guidance <Rocket size={18} /></button>}
        {stage === 'alarm' && !alarmRead && <button className="apollo-primary" onClick={inspectAlarm}>Inspect the 1202 alarm <Gauge size={18}/></button>}
        {stage === 'alarm' && alarmRead && <button className="apollo-primary" onClick={() => {play('switch',.6);startManual()}}>Take manual control <Gauge size={18} /></button>}
        {stage === 'touchdown' && <button className="apollo-primary" onClick={()=>{
          play('accept',.56)
          if (onStoryEva) { onStoryEva(); return }
          setEva('footpad');setSurfaceHint(false);setSampleSaved(false);setStage(unavailable?'surface':'eva')
        }}>{onStoryEva ? 'Prepare to walk on the Moon' : 'See what happened next'} <ArrowRight size={18} /></button>}
        {stage === 'surface' && <button className="apollo-primary" disabled={departing} onClick={()=>archiveSeen?setDeparting(true):setArchive(true)}>{archiveSeen?'Back to Past Events':'See the NASA photographs'} <ArrowRight size={18} /></button>}
        {stage === 'loss' && <button className="apollo-primary" onClick={startManual}>Retry final descent <TriangleAlert size={18} /></button>}
        {(stage === 'surface' || stage === 'loss') && <a href={stage === 'surface' ? firstStepsSource : apolloReport} target="_blank" rel="noreferrer">Read NASA’s account ↗</a>}
      </div>
      {stage === 'alarm' && <small>Reenactment · Compressed time, scripted crew calls and simplified flight controls</small>}
    </section>}
    {alarmOpen&&<EquipmentPanel exercise={exercises['eagle-alarm']} title="Eagle guidance readout"
      onClose={()=>setAlarmOpen(false)} onSolved={finishAlarm} onAction={good=>play(good?'scan':'switch',.5)}/>}
    {archive&&<ArchiveReel id="eagle" mode="ending" onClose={()=>{setArchive(false);setArchiveSeen(true)}}/>}
    {departing && <div className="apollo-handoff" role="status"><strong>Apollo 11 complete</strong><span>Returning to Past Events</span></div>}
  </main>
}
