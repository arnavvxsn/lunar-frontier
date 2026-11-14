import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowUpRight, Crosshair, Play, Radio, RotateCcw, X } from 'lucide-react'
import { comparisons, defaultMeteoroid, impactAt, impactSources, materials, sizes } from './physics'
import type { Impact, Meteoroid } from './physics'
import { alertAt, buyUpgrade, planResponse, repairs, responses, scheduleRepair, upgrades } from './defense'
import type { RadarState } from './defense'
import type { Mission } from '../mission'
import type { Playback } from './ImpactScene'
import { playSuitSound } from '../outpost/sound'
import './impact.css'

const ImpactScene = lazy(() => import('./ImpactScene'))
const compact = new Intl.NumberFormat('en', { maximumSignificantDigits: 3 })
const display = (n: number) => n !== 0 && (Math.abs(n) < .001 || Math.abs(n) >= 1e7) ? n.toExponential(2) : compact.format(n)
const tabs = ['Radar', 'Sandbox', 'History', 'Research'] as const

class MapFallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <p className="impact-no-map">3D is unavailable. The targeting grid and measurements still work.</p> : this.props.children }
}

export default function ImpactLab({ mission, onClose, onRadar, enable, craters, onCrater, canPlan }: {
  mission: Mission; onClose: () => void; onRadar: (radar: RadarState) => void; enable: () => void; craters: readonly Impact[]; canPlan: boolean; onCrater: (impact: Impact) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const audio = useRef<AudioContext | null>(null)
  const timers = useRef<number[]>([])
  const serial = useRef(0)
  const [tab, setTab] = useState<(typeof tabs)[number]>(mission.radar ? 'Radar' : 'Sandbox')
  const [rock, setRock] = useState(defaultMeteoroid)
  const [flight, setFlight] = useState<Playback | null>(null)
  const [time, setTime] = useState(0)
  const [sound, setSound] = useState(false)
  const [massInput, setMassInput] = useState('')
  const radar = mission.radar
  const locked = !canPlan
  const alert = radar && !locked ? alertAt(mission.log.length, radar.seed) : null
  const aim = impactAt(rock, -1)
  const result = tab === 'Sandbox' && flight ? flight.impact : aim
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    const node = dialog.current
    if (node && !node.open) node.showModal()
    heading.current?.focus()
    return () => node?.close()
  }, [])

  useEffect(() => () => {
    timers.current.forEach(window.clearTimeout)
    void audio.current?.close()
  }, [])

  useEffect(() => {
    if (!flight) return
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, flight.duration - (performance.now() - flight.started) / 1000)
      setTime(remaining)
      if (remaining === 0) window.clearInterval(timer)
    }, 100)
    return () => window.clearInterval(timer)
  }, [flight])

  function change<K extends keyof Meteoroid>(key: K, value: Meteoroid[K]) {
    if (time > .01) return
    setFlight(null)
    setRock(current => ({ ...current, [key]: value }))
  }

  function launch(strike: Impact, replay = false) {
    timers.current.forEach(window.clearTimeout)
    const duration = replay ? 5 : 3
    const id = ++serial.current
    setTime(duration)
    setFlight({ impact: strike, key: id, started: performance.now(), duration, rate: replay ? .48 : 1, replay })
    if (sound) {
      audio.current ??= new AudioContext()
      void audio.current.resume()
    }
    timers.current = [window.setTimeout(() => {
      if (!replay) onCrater(strike)
      if (sound && audio.current) playSuitSound(audio.current, 'impact')
    }, duration * 1000)]
  }

  function setMass() {
    const kg = Number(massInput)
    if (!Number.isFinite(kg) || kg <= 0) return
    change('diameter', Math.min(200, Math.max(.001, Math.cbrt(6 * kg / (Math.PI * materials[rock.material].density)))))
    setMassInput('')
  }

  const all = [...(radar?.impacts ?? []), ...craters]
  const last = all.at(-1)
  const recorded = flight && time <= .01
  const changeRadar = (update: RadarState) => { if (!locked) onRadar(update) }

  return <dialog ref={dialog} className="impact-lab" aria-labelledby="impact-title" onCancel={event => { event.preventDefault(); onClose() }}>
    <div className="impact-shell">
      <header className="impact-heading">
        <div><p className="eyebrow">Shackleton Outpost</p><h2 id="impact-title" ref={heading} tabIndex={-1}>Lunar impact lab</h2></div>
        <button className="icon-button" onClick={onClose} aria-label="Close impact lab"><X size={22} /></button>
      </header>
      <nav className="impact-tabs" aria-label="Impact lab views">
        {tabs.map(name => <button type="button" key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>)}
      </nav>
      {tab === 'Radar' && <div className="impact-content">
        {radar ? <>
          <h3>{alert?.title ?? (locked ? 'Planning opens at the next briefing' : 'No incoming tracks this shift')}</h3>
          {alert && <>
            <div className="radar-screen"><Radio size={23} /><div><strong>{alert.tracks.length} {alert.tracks.length === 1 ? 'track' : 'tracks'} detected</strong>
              <span>{alert.hours + (radar.upgrades.includes('radar') ? 12 : 0)} simulated hours of warning</span></div></div>
            <RadarPlot tracks={alert.tracks} precise={radar.upgrades.includes('radar')} />
            {alert.tracks.map((track, index) => <p key={index}>Track {index + 1} · {track.speed} km/s · {radar.upgrades.includes('radar') ? `x ${track.x}, z ${track.z}` : 'near the outpost · coarse fix'}</p>)}
            <div className="impact-options">
              {(Object.entries(responses) as [keyof typeof responses, (typeof responses)[keyof typeof responses]][]).map(([key, option]) =>
                <button key={key} aria-pressed={radar.responses.includes(key)} onClick={() => changeRadar(planResponse(radar, key))}>{option.name}<small>Costs {option.cost} power</small></button>)}
            </div>
            <p>Unchecked responses are skipped. Review their costs in the shift forecast before you commit.</p>
          </>}
          <h3>Repairs · {radar.parts} spare parts</h3>
          <p>{radar.damage.length ? 'Queue one repair before advancing. It uses this shift’s work window and 2 power.' : 'All systems operational.'}</p>
          <div className="impact-options">
            {radar.damage.map(key => <button key={key} disabled={locked || !!radar.repaired || radar.parts < repairs[key].parts}
              onClick={() => changeRadar(scheduleRepair(radar, key))}>
              {repairs[key].name}<small>{radar.repaired === key ? 'Repair queued' : `${repairs[key].parts} parts`}</small></button>)}
          </div>
        </> : <><h3>Train for incoming impacts</h3><p>Start a fresh six-shift run with radar alerts, two debris waves, a chance of a rare strike, and equipment repairs.</p>
          <button className="primary-button" onClick={enable}>Start impact defense mission</button></>}
      </div>}
      {tab === 'Sandbox' && <div className="impact-content">
        <div className="impact-sandbox">
          <div>
            <div className="impact-map">
              <MapFallback>
                <Suspense fallback={<p className="impact-no-map">Loading the range…</p>}>
                  <ImpactScene aim={aim} craters={craters} playback={flight} reduced={reduced}
                    onTarget={(x, z) => { change('x', x); change('z', z) }} />
                </Suspense>
              </MapFallback>
              <div className="impact-countdown" aria-live="off">
                <Crosshair size={17} />{time > .01 ? `Impact in ${time.toFixed(1)} s · ${(result.speed * time * (flight?.replay ? 3 / 5 : 1)).toFixed(1)} km` : recorded ? 'Impact recorded' : 'Tap terrain to target'}
              </div>
            </div>
            <fieldset className="impact-target" disabled={time > .01}>
              <label>Landing X <input type="number" min={-27} max={27} value={rock.x} onChange={event => change('x', Math.min(27, Math.max(-27, Number(event.target.value))))} /></label>
              <label>Landing Z <input type="number" min={-27} max={27} value={rock.z} onChange={event => change('z', Math.min(27, Math.max(-27, Number(event.target.value))))} /></label>
              <label><input type="checkbox" checked={sound} onChange={event => setSound(event.target.checked)} /> Impact sound</label>
            </fieldset>
          </div>
          <fieldset className="impact-config" disabled={time > .01}>
            <label>Size <select value={sizes.some(size => size.diameter === rock.diameter) ? rock.diameter : ''} onChange={event => change('diameter', Number(event.target.value))}>
              <option value="" disabled>Custom</option>
              {sizes.map(size => <option key={size.diameter} value={size.diameter}>{size.label}</option>)}
            </select></label>
            <label>Composition <select value={rock.material} onChange={event => change('material', event.target.value as Meteoroid['material'])}>
              {Object.entries(materials).map(([id, material]) => <option key={id} value={id}>{material.name}</option>)}
            </select></label>
            <label>Mass · kg <input type="number" min={0} step="any" value={massInput} placeholder={display(aim.mass)}
              onChange={event => setMassInput(event.target.value)} /></label>
            <button className="text-button" onClick={setMass} disabled={!massInput}>Set mass</button>
            {([
              ['speed', 'Speed', 11, 72, ' km/s'], ['angle', 'Impact angle', 5, 90, '°'], ['direction', 'Approach heading', 0, 359, '°'],
            ] as const).map(([key, label, min, max, unit]) => <label key={key}>{label} <strong>{rock[key]}{unit}</strong>
              <input type="range" min={min} max={max} value={rock[key]} aria-label={label} onChange={event => change(key, Number(event.target.value))} />
            </label>)}
            <button className="primary-button" disabled={time > .01} onClick={() => launch(impactAt(rock, Date.now()))}><Play size={16} /> Launch</button>
            {last && <button className="text-button" disabled={time > .01} onClick={() => launch(last, true)}><RotateCcw size={16} /> Slow-motion replay</button>}
          </fieldset>
        </div>
        <Measurements result={result} />
        <p className="impact-note">The lunar approach uses constant speed. The bright flash starts at contact. Time, distances on the map, and the effects are compressed for viewing. Sound represents vibration heard through the suit or equipment.</p>
        <details className="impact-more"><summary>Compare with historic events</summary>
          {comparisons.map(item => <p key={item.name}><a href={item.source} target="_blank" rel="noreferrer">{item.name} <ArrowUpRight size={12} /></a> · {item.kind} · {display(result.tnt / item.tnt * 100)}% of its TNT energy</p>)}
        </details>
      </div>}
      {tab === 'History' && <div className="impact-content"><h3>{all.length} recorded {all.length === 1 ? 'crater' : 'craters'}</h3>
        {all.length === 0 && <p>Launch a test object or advance an impact defense mission to log a strike.</p>}
        <ol className="impact-history">{all.map(entry => <li key={entry.id}>
          <span>{entry.id < 100000 ? 'Mission' : 'Sandbox'} · {entry.speed} km/s · {display(entry.craterDiameter)} m crater</span>
          <button className="text-button" onClick={() => { setTab('Sandbox'); launch(entry, true) }}>Replay <RotateCcw size={14} /></button>
        </li>)}</ol>
      </div>}
      {tab === 'Research' && <div className="impact-content">
        <h3>Outpost tech tree</h3>
        <p>{radar ? `${radar.research} research credits. Earn one after each radar event.` : 'Research unlocks during an impact defense run.'}</p>
        <div className="impact-options">
          {Object.entries(upgrades).map(([id, item]) => {
            const key = id as keyof typeof upgrades
            const obtained = radar?.upgrades.includes(key)
            const prerequisite = id === 'radar' || radar?.upgrades.includes('radar')
            return <button key={key} disabled={locked || !radar || !prerequisite || !!obtained || radar.research < item.cost}
              onClick={() => { if (radar) changeRadar(buyUpgrade(radar, key)) }}>
              {item.name}<small>{item.description}</small><small>{obtained ? 'Unlocked' : !prerequisite ? 'Requires radar' : `${item.cost} research credits`}</small>
            </button>
          })}
        </div>
        {radar && <p>{radar.safeAlerts} crew-safe events · {radar.injuries} injuries{radar.safeAlerts >= 3 && radar.injuries === 0 ? ' · All Clear achievement earned' : ''}</p>}
      </div>}
      <footer className="impact-sources">
        <p>Objects that hit the Moon can grind rock into regolith, the loose dust and rubble on its surface. NASA telescopes have observed flashes from lunar impacts.</p>
        <a href={impactSources.nasa} target="_blank" rel="noreferrer">NASA lunar impact monitoring <ArrowUpRight size={13} /></a>
        <a href={impactSources.regolith} target="_blank" rel="noreferrer">NASA Moon facts <ArrowUpRight size={13} /></a>
      </footer>
    </div>
  </dialog>
}

function Measurements({ result }: { result: Impact }) {
  const magnitude = Math.max(0, result.seismic + 2) / 10
  return <>
    <dl className="impact-metrics">
      {[
        ['Speed at contact', `${result.speed} km/s`], ['Mass', `${display(result.mass)} kg`], ['Density', `${display(result.density)} kg/m³`],
        ['Kinetic energy', `${display(result.energy)} J`], ['TNT equivalent', `${display(result.tnt)} t`], ['Crater width × depth', `${display(result.craterDiameter)} × ${display(result.depth)} m`],
        ['Ejecta reach', `${display(result.ejecta)} m`], ['Training damage radius', `${display(result.damageRadius)} m`], ['Estimated seismic magnitude', display(result.seismic)],
      ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    <div className="impact-seismograph">
      <strong>Simulated seismograph</strong>
      <svg viewBox="0 0 440 46" role="img" aria-label="Simulated ground vibration rises sharply at impact and fades afterward">
        <path d="M0 23H440" stroke="#67738b" fill="none" />
        <polyline points={Array.from({ length: 221 }, (_, i) => {
          const t = Math.max(0, i - 43)
          const trace = Math.sin(t * 1.87) * Math.exp(-t / 40) * Math.min(22, magnitude * 29)
          return `${i * 2},${23 - trace}`
        }).join(' ')} stroke="#b7efd6" fill="none" />
      </svg>
      <p>Calculator uses ½mv². Crater, ejecta, seismic and damage values are approximate classroom estimates.</p>
    </div>
  </>
}

function RadarPlot({ tracks, precise }: { tracks: readonly Meteoroid[]; precise: boolean }) {
  return <svg className="impact-radar-plot" viewBox="0 0 300 100" role="img" aria-label={precise ? 'Radar view with precise incoming tracks around the outpost' : 'Radar view showing the estimated approach area'}>
    <path d="M150 4V96M78 50H222" stroke="#556e86" />
    {[17, 30, 44].map(r => <circle key={r} cx="150" cy="50" r={r} fill="none" stroke="#446a70" />)}
    <circle cx="150" cy="50" r="4" fill="#c8eee1" />
    {tracks.map((track, index) => <circle key={index} cx={150 + track.x * 3} cy={50 + track.z * 3} r={precise ? 4 : 13}
      fill={precise ? '#ffcb8c' : '#ffcb8c52'} stroke="#ffcb8c" />)}
  </svg>
}
