import { Component, lazy, Suspense, useEffect, useMemo, useState } from 'react'
import type { ReactNode, Ref } from 'react'
import {
  ArrowDown, BatteryCharging, Box, FlaskConical, House, Image, MapPin, Minus, Moon, Plus, Radio,
  RotateCcw, Shield, Sprout, Sun, TriangleAlert, Truck, Users, Wind,
} from 'lucide-react'
import { outcomeCue, radioCue, stations, worldState } from './views'
import type { Flight, Station } from './views'
import type { Mission, Outcome } from '../mission'
import './outpost.css'

const Scene = lazy(() => import('./Scene'))

const icons = {
  habitat: House, crew: Users, oxygen: Wind, solar: BatteryCharging, greenhouse: Sprout,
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
  illustrationOnly: boolean
  onChangeMode: (illustrationOnly: boolean) => void
  onSceneState: (status: 'ready' | 'unavailable') => void
}

class SceneBoundary extends Component<{ children: ReactNode; onUnavailable: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onUnavailable() }
  render() { return this.state.failed ? null : this.props.children }
}

export default function OutpostViewer({ mission, light, outcome, flight, onBriefing, viewerRef, replay, onReplay, illustrationOnly, onChangeMode, onSceneState }: Props) {
  const [enabled, setEnabled] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [look, setLook] = useState<{ context: string; station: Station | null; revision: number } | null>(null)
  const [zoom, setZoom] = useState({ distance: 1, revision: 0 })

  const cue = outcome ? outcomeCue(outcome) : flight ? radioCue(flight) : null
  const immersive = !illustrationOnly && (enabled || !!cue || mission.log.length > 0)
  const context = `${mission.scenario}/${mission.log.length}/${cue?.station ?? 'briefing'}`
  const focused = look?.context === context ? look.station : cue?.station ?? null
  const revision = look?.revision ?? 0
  const view = useMemo(() => ({ station: focused, revision }), [focused, revision])
  const world = worldState(mission, light === 'Solar alert')
  const LightIcon = light === 'Ridge shadow' ? Moon : light === 'Solar alert' ? TriangleAlert : Sun
  const useScene = immersive && !unavailable
  const readout = focused === 'oxygen' ? `Oxygen ${mission.resources.oxygen}/100`
    : focused === 'solar' ? `Power ${mission.resources.power}/100`
      : focused === 'crew' ? `Crew safety ${mission.resources.safety}/100`
        : focused === 'greenhouse' ? world.cropReady ? 'Crop ready' : 'Crop growing'
          : focused === 'shelter' ? world.reinforced ? 'Reinforced shielding' : 'Basic shielding'
            : focused === 'lab' ? `Samples collected · ${mission.samples}`
              : focused === 'radio' && mission.sent > 0 ? `Samples sent · ${mission.sent}` : null
  const statusLine = world.crewSheltered && focused === 'crew' ? 'All four astronauts are in the storm shelter.'
    : focused ? stations[focused].description
      : 'Drag to orbit, or choose a station to get a closer look.'

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduceMotion(preference.matches)
    preference.addEventListener('change', sync)
    return () => preference.removeEventListener('change', sync)
  }, [])

  function chooseStation(station: Station | null) {
    setLook(previous => ({ station, context, revision: (previous?.revision ?? 0) + 1 }))
  }

  function disableScene() {
    setUnavailable(true)
    onSceneState('unavailable')
  }

  return <section className={`outpost-viewer${useScene ? ' exploring' : ''}`} tabIndex={-1} aria-label="Shackleton Outpost" ref={viewerRef}>
    <figure className={`outpost outpost-${light === 'Ridge shadow' ? 'shadow' : light === 'Solar alert' ? 'storm' : 'sun'}`}>
      <img src={`${import.meta.env.BASE_URL}mission/shackleton-outpost.jpg`}
        alt={useScene ? '' : 'Illustration of a lunar outpost with solar panels, a habitat and a greenhouse'} width="1536" height="1024" fetchPriority="high" />
      {useScene && <div className="outpost-stage" data-focus={focused ?? 'overview'} data-activity={cue?.activity ?? 'idle'} aria-hidden="true">
        <SceneBoundary onUnavailable={disableScene}>
          <Suspense fallback={<span className="outpost-loading">Loading the lunar surface…</span>}>
            <Scene view={view} zoom={zoom} cue={cue} replay={replay} light={light} world={world} reduceMotion={reduceMotion}
              onSelect={chooseStation} onUnavailable={disableScene} onReady={() => onSceneState('ready')} />
          </Suspense>
        </SceneBoundary>
      </div>}
      <div className="outpost-light"><LightIcon size={16} aria-hidden="true" />{light}</div>
      <div className="outpost-mode">
        {!unavailable && (useScene
          ? <button type="button" onClick={() => onChangeMode(true)}><Image size={15} aria-hidden="true" /> Illustration</button>
          : <button type="button" onClick={() => { setEnabled(true); onChangeMode(false) }}><Box size={16} aria-hidden="true" /> Explore in 3D</button>)}
      </div>
      {useScene && <div className="outpost-camera" aria-label="Camera controls">
        <button type="button" aria-label="Zoom in" onClick={() => setZoom(previous => ({ distance: .8, revision: previous.revision + 1 }))}><Plus size={18} aria-hidden="true" /></button>
        <button type="button" aria-label="Zoom out" onClick={() => setZoom(previous => ({ distance: 1.25, revision: previous.revision + 1 }))}><Minus size={18} aria-hidden="true" /></button>
        <button type="button" aria-label="Reset camera" onClick={() => chooseStation(focused)}><RotateCcw size={15} aria-hidden="true" /></button>
      </div>}
      <figcaption>
        <span>{useScene ? <Box size={14} aria-hidden="true" /> : <MapPin size={14} aria-hidden="true" />}
          {useScene ? 'Lunar south pole · 3D view' : 'Lunar south pole'}</span>
        <strong>{useScene && focused ? stations[focused].title : 'Shackleton Outpost'}</strong>
      </figcaption>
    </figure>
    {useScene && <div className="outpost-tools">
      <div className="outpost-stations" role="group" aria-label="Explore outpost stations">
        <button type="button" aria-pressed={focused === null} onClick={() => chooseStation(null)}><Box aria-hidden="true" size={15} />Overview</button>
        {(Object.keys(stations) as Station[]).map(id => {
          const Icon = icons[id]
          return <button type="button" aria-pressed={focused === id} key={id} onClick={() => chooseStation(id)}>
            <Icon size={15} aria-hidden="true" />{stations[id].title}
          </button>
        })}
      </div>
      <div className="outpost-description">
        <div aria-live="polite">
          <p>{cue && focused === cue.station ? cue.caption : statusLine}</p>
          {readout && <span className="outpost-readout">{readout}</span>}
        </div>
        {cue && <div className="outpost-action-tools">
          <button className="text-button" type="button" onClick={() => {
            chooseStation(cue.station)
            onReplay()
          }}><RotateCcw size={14} aria-hidden="true" /> Replay action</button>
          <button className="text-button" type="button" onClick={onBriefing}>{outcome ? 'See shift recap' : 'See radio status'} <ArrowDown size={14} aria-hidden="true" /></button>
        </div>}
      </div>
    </div>}
    {unavailable && <div className="outpost-tools outpost-description"><p role="status">3D is unavailable on this device. You can keep playing with the illustrated outpost.</p></div>}
  </section>
}
