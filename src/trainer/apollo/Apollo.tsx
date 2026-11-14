import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CirclePause, CirclePlay, Gauge, Orbit, Rocket, TriangleAlert } from 'lucide-react'
import { apolloGround, apolloReport, apolloSource, emptyInputs, initialDescent, landingZone, safeDescent, safeDrift, stepFlight } from './flight'
import type { Descent, Inputs } from './flight'
import type { ApolloStage } from './ApolloScene'
import { useMissionAudio } from '../outpost/sound'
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

export default function Apollo({ onBack, onContinue }: { onBack: () => void; onContinue: () => void }) {
  const [departing,setDeparting] = useState(false)
  const [stage, setStage] = useState<ApolloStage>('separation')
  const [audio, setAudio] = useState(false)
  const play = useMissionAudio(audio)
  const [paused, setPaused] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [snapshot, setSnapshot] = useState(initialDescent)
  const [attempt, setAttempt] = useState(0)
  const flight = useRef(initialDescent())
  const controls = useRef({ ...emptyInputs })
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (!departing) return
    const timer = window.setTimeout(onContinue, reduced ? 90 : 650)
    return () => window.clearTimeout(timer)
  }, [departing, onContinue, reduced])
  const active = stage === 'manual' && !paused
  const fail3D = useCallback(() => setUnavailable(true), [])

  const onSnapshot = useCallback((next: Descent) => {
    setSnapshot(next)
    if (next.result) setStage(next.result === 'landed' ? 'touchdown' : 'loss')
  }, [])

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    if (stage !== 'manual') controls.current = { ...emptyInputs }
  }, [stage])

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (stage !== 'manual' || event.repeat && event.code === 'Escape') return
      if (event.code === 'Escape') {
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
  }, [active, stage])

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

  return <main className="apollo-screen" aria-label="Apollo 11 prologue">
    <div className="apollo-stage" aria-hidden="true">
      {!unavailable && <FlightBoundary onUnavailable={fail3D}>
        <Suspense fallback={<p className="apollo-loading">Loading Eagle…</p>}><ApolloScene key={attempt} stage={stage} flight={flight} controls={controls} paused={paused} reduced={reduced} onSnapshot={onSnapshot} /></Suspense>
      </FlightBoundary>}
    </div>
    <header className="apollo-top"><span><Orbit size={19} /> APOLLO 11 <small>20 JUL 1969 · SEA OF TRANQUILITY</small></span><div><button onClick={()=>{ if (!audio) play('radio',.55,true); setAudio(!audio) }} aria-pressed={audio}>Sound</button><button onClick={onBack}>Mission menu</button></div></header>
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
      <div className="apollo-flight-controls" aria-label="Flight controls">
        {moves.map(([input, label, Icon]) => <button key={input} aria-label={label} disabled={paused} onPointerDown={event => {
          event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); controls.current[input] = true
        }} onLostPointerCapture={() => { controls.current[input] = false }}><Icon size={18} /> <span>{label}</span></button>)}
      </div>
      <div className="apollo-flight-actions"><button onClick={() => {
        controls.current = { ...emptyInputs }; setPaused(!paused); heading.current?.focus()
      }}>{paused ? <CirclePlay size={18} /> : <CirclePause size={18} />}{paused ? 'Resume' : 'Pause'}</button><button onClick={abort}>Abort</button></div>
      {paused && <div className="apollo-paused" role="status">Descent paused</div>}
    </> : <section key={stage} className={`apollo-caption apollo-caption-enter${stage === 'loss' ? ' apollo-loss' : ''}`}>
      <p className="apollo-kicker">{stage === 'separation' ? 'Apollo 11 · Lunar orbit' : stage === 'approach' ? 'Apollo 11 · Approach' : stage === 'alarm' ? 'Apollo 11 · Guidance' : 'Apollo 11 · Tranquility Base'}</p>
      <h1 tabIndex={-1} ref={heading}>{stage === 'separation' ? 'Two ships, one mission' : stage === 'approach' ? 'The Eagle' : stage === 'alarm' ? 'Program alarm 1202' : stage === 'touchdown' ? 'Eagle has landed.' : stage === 'surface' ? 'Tranquility Base' : snapshot.result === 'aborted' ? 'Descent aborted.' : 'Eagle lost.'}</h1>
      {stage === 'separation' && <p>In lunar orbit, Eagle undocks from Columbia. Neil Armstrong and Buzz Aldrin head for the surface while Michael Collins stays in orbit.</p>}
      {stage === 'approach' && <p>Michael Collins stays in lunar orbit. Inside Eagle, you take the seat of Commander Neil Armstrong as Buzz Aldrin calls out the descent.</p>}
      {stage === 'alarm' && <p>Houston cleared the computer alarm. The guidance computer is still doing its essential work. The problem now is the terrain ahead. Take over and fly Eagle past the boulders.</p>}
      {stage === 'touchdown' && <p>On July 20, 1969, Armstrong steered past the rough terrain while Aldrin called altitude and speed. They landed safely at Tranquility Base.</p>}
      {stage === 'surface' && <p>Later, Armstrong and Aldrin stepped onto the Moon, set up experiments, and gathered rocks to take home. Collins stayed in orbit for the return trip.</p>}
      {stage === 'loss' && <p>{snapshot.reason} <strong>In your simulation{snapshot.result === 'crashed' ? ', the crew was lost' : ', the crew survived the abort'}.</strong> The Apollo 11 crew landed safely in 1969.</p>}
      <div className="apollo-caption-actions">
        {stage === 'separation' && <button className="apollo-primary" onClick={() => {play('radio',.58);setStage('approach')}}>Follow Eagle <ArrowRight size={18}/></button>}
        {stage === 'approach' && <button className="apollo-primary" onClick={() => {play('radio',.56);setStage('alarm')}}>Begin powered descent <Rocket size={18} /></button>}
        {stage === 'alarm' && <button className="apollo-primary" onClick={() => {play('switch',.6);startManual()}}>Take manual control <Gauge size={18} /></button>}
        {stage === 'touchdown' && <button className="apollo-primary" onClick={()=>{play('accept',.56);setStage('surface')}}>See what happened next <ArrowRight size={18} /></button>}
        {stage === 'surface' && <button className="apollo-primary" disabled={departing} onClick={()=>setDeparting(true)}>Back to Past Events <ArrowRight size={18} /></button>}
        {stage === 'loss' && <button className="apollo-primary" onClick={startManual}>Retry final descent <TriangleAlert size={18} /></button>}
        {(stage === 'surface' || stage === 'loss') && <a href={stage === 'surface' ? apolloSource : apolloReport} target="_blank" rel="noreferrer">Read NASA’s account ↗</a>}
      </div>
      {stage === 'alarm' && <small>Training reconstruction · compressed time and simplified flight controls</small>}
    </section>}
    {departing && <div className="apollo-handoff" role="status"><strong>Apollo 11 complete</strong><span>Returning to Past Events</span></div>}
  </main>
}
