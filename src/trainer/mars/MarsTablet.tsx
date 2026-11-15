import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowUpRight, BatteryCharging, BookOpen, Check, Compass, Flag, House, MapPin, Menu, Microscope, Moon, SolarPanel, Truck, Wind, X } from 'lucide-react'
import { conditions } from './expedition'
import type { Expedition } from './expedition'
import { bounds, habitat, sourceLinks, stations } from './marsConfig'
import type { MarsPose, MarsRover, MarsStationId } from './marsConfig'

import { DiscoveryCard, ScienceJournal, ScienceReferences, StatusChip } from './ScienceJournal'
import { scienceIds } from './scienceLog'
import type { Conclusion, ScienceStatus, ScienceTaskId } from './scienceLog'

const maintenance = { solar: SolarPanel, oxygen: Wind }
export type MarsTabletView = 'expeditions' | 'journal' | 'guide'

export function MarsDialog({ title, onClose, children, className = '' }: { title: string; onClose: () => void; children: ReactNode; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = dialog.current
    node?.showModal()
    return () => node?.close()
  }, [])
  return <dialog ref={dialog} className={`mars-dialog ${className}`} aria-label={title} onCancel={event => { event.preventDefault(); onClose() }}>
    <header className="mars-dialog-head">
      <h2>{title}</h2>
      <button type="button" className="mars-icon" aria-label="Close panel" onClick={onClose}><X size={21} /></button>
    </header>
    {children}
  </dialog>
}

const fieldGuide: { name: string; tag: string; status: ScienceStatus; info: string; url: string }[] = [
  { name: 'A day on Mars', status: 'Confirmed', tag: '24 h 39 m', info: 'A Martian day is called a sol. The clock runs faster during this training expedition.', url: sourceLinks.planet },
  { name: 'Martian gravity', status: 'Confirmed', tag: '3.71 m/s²', info: 'Mars pulls with about 38% of Earth’s gravity. It still pulls more than twice as hard as the Moon.', url: sourceLinks.gravity },
  { name: 'Home for four', status: 'Simulated', tag: '162 m² in game', info: 'NASA’s Mars Dune Alpha is a 1,700 square foot research habitat on Earth. Ares Station uses an 18 × 9 m shell inspired by it.', url: sourceLinks.habitat },
  { name: 'Power during a dust storm', status: 'Planned', tag: 'Fission + auxiliary solar', info: 'NASA selected fission as the primary surface power technology for initial crewed Mars planning. Here, solar is extra power for field work.', url: sourceLinks.power },
  { name: 'Breathing from air', status: 'Confirmed', tag: '122 g of oxygen', info: 'NASA’s small MOXIE experiment pulled oxygen from carbon dioxide across 16 runs. Ares Station’s larger plant is a training concept.', url: sourceLinks.oxygen },
  { name: 'A river’s footprint', status: 'Confirmed', tag: 'Jezero Crater', info: 'An ancient river brought rocks into a lake here. Perseverance studies the delta for clues about past conditions on Mars.', url: sourceLinks.delta },
]

const mapWidth = bounds.maxX - bounds.minX
const mapHeight = bounds.maxZ - bounds.minZ
const mapX = (x: number) => x - bounds.minX
const mapY = (z: number) => z - bounds.minZ

function SurveyMap({ pose, rover, target }: { pose: MarsPose; rover: MarsRover; target: MarsStationId }) {
  return <svg className="mars-map" viewBox={`0 0 ${mapWidth} ${mapHeight}`} role="img" aria-label="Map showing your position and stations around Ares">
    <defs>
      <pattern id="ares-grid" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M9 0H0v9" stroke="#cfb39b" strokeOpacity=".15" fill="none" strokeWidth=".26" /></pattern>
    </defs>
    <rect width={mapWidth} height={mapHeight} fill="url(#ares-grid)" />
    <path d="M12 0q8 13 21 11q29-8 45 5l19 14 10 17 M2 0q4 26 31 20q24-8 42 3l22 16 10 21 M0 16q9 21 24 16q38-13 53 3l21 19 9 19 M28 112q-4-18 6-25q17-13 4-24 M39 112q-3-11 4-22q18-14 10-21 M0 79q12 0 25-10q9-8 4-18" stroke="#df9c76" strokeOpacity=".35" fill="none" strokeWidth=".45"/>
    <path d={`M${mapX(0)},${mapY(12)} L${mapX(13)},${mapY(1)} L${mapX(18)},${mapY(-9)} L${mapX(23)},${mapY(-22)} L${mapX(31)},${mapY(-34)}`} fill="none" stroke="#d6ab7f" strokeWidth=".6" strokeDasharray="1.5 1.15"/>
    <rect x={mapX(habitat.x - habitat.width / 2)} y={mapY(habitat.z - habitat.depth / 2)} width={habitat.width} height={habitat.depth} rx="1" fill="#c5aaa0" opacity=".28"/>
    {Object.entries(stations).filter(([id]) => id !== 'sample').map(([id, station]) => {
      const x = mapX(id === 'rover' ? rover.x : station.x)
      const y = mapY(id === 'rover' ? rover.z : station.z)
      const placeLabelLeft = x > 80
      return <g key={id}>
        {id === target && <circle cx={x} cy={y} r="3.8" fill="none" stroke="#ffb579" strokeWidth=".55" />}
        <circle cx={x} cy={y} r="1.35" fill={id === target ? '#ffc38c' : '#a4d1cd'} />
        <text x={x + (placeLabelLeft ? -2.6 : 2.6)} y={y + (id === 'habitat' ? -2.65 : .85)} textAnchor={placeLabelLeft ? 'end' : 'start'}>{station.short}</text>
      </g>
    })}
    <g transform={`translate(${mapX(pose.x)} ${mapY(pose.z)}) rotate(${-pose.yaw * 180 / Math.PI})`}>
      <path d="M0-3.6 2.6 2.8 0 1.7-2.6 2.8z" fill="#fff5de" stroke="#311c17" strokeWidth=".5" />
    </g>
    <text x="5" y="8">N ↑</text>
  </svg>
}

export function MarsTablet({ run, pose, rover, target, initialView, now, onSelect, onClose, onLeave, onPin, onSend, onReply, onRevise }: {
  run: Expedition; pose: MarsPose; rover: MarsRover; target: MarsStationId; initialView: MarsTabletView; now: number;
  onSelect: (id: MarsStationId) => void; onClose: () => void; onLeave: () => void;
  onPin: (id: ScienceTaskId) => void; onSend: (value: Conclusion) => void; onReply: () => void; onRevise: () => void;
}) {
  const [view, setView] = useState<MarsTabletView>(initialView)
  const env = conditions(run)
  return <MarsDialog title="Expedition tablet" onClose={onClose} className="mars-tablet">
    <nav className="mars-tabs" aria-label="Tablet screens">
      <button type="button" aria-pressed={view === 'expeditions'} onClick={() => setView('expeditions')}><Compass size={16} /> Expeditions</button>
      <button type="button" aria-pressed={view === 'journal'} onClick={() => setView('journal')}><Microscope size={16} /> Science log</button>
      <button type="button" aria-pressed={view === 'guide'} onClick={() => setView('guide')}><BookOpen size={16} /> Field guide</button>
    </nav>
    {view === 'expeditions' && <div className="mars-tablet-grid">
      <section>
        <div className="mars-tablet-stats">
          <span>Sol <strong>{run.sol}</strong> · {env.time.label}</span>
          <span><BatteryCharging size={15} /> <strong>{Math.round(env.power * 100)}%</strong></span>
          <span><Microscope size={15} /> <strong>{Object.keys(run.science.records).length} / 3</strong> evidence</span>
        </div>
        <div className="mars-jobs">
          <div className="mars-job-title"><h3>Life Search</h3><StatusChip status="Simulated" /></div>
          {scienceIds.map(id => <DiscoveryCard key={id} id={id} ready={!!run.science.records[id]} onSelect={() => onSelect(id)} />)}
          <div className="mars-return-jobs">
            <button type="button" onClick={() => onSelect('habitat')}><House size={16} /> Habitat</button>
            <button type="button" onClick={() => onSelect('rover')}><Truck size={16} /> Rover</button>
          </div>
        </div>
        <details className="mars-maintenance">
          <summary>Base upkeep</summary>
          {(['solar','oxygen'] as const).map(id => {
            const Icon = maintenance[id]
            return <button type="button" key={id} onClick={() => onSelect(id)}>
              <Icon size={16} /> {stations[id].title} {run.done.includes(id) ? <Check size={14}/> : <MapPin size={14}/>}
            </button>
          })}
        </details>
      </section>
      <section className="mars-survey">
        <SurveyMap pose={pose} rover={rover} target={target}/>
        <p><Flag size={16} /> {stations[target].title} is pinned</p>
        <p className="mars-map-status"><StatusChip status="Simulated" /> Distances are compressed for play.</p>
      </section>
    </div>}
    {view === 'journal' && <ScienceJournal science={run.science} now={now} onPin={onPin} onSend={onSend} onReply={onReply} onRevise={onRevise}/>}
    {view === 'guide' && <section className="mars-field-guide" aria-label="Mars reference facts">
      <ScienceReferences />
      {fieldGuide.map(fact => <article key={fact.name}>
        <StatusChip status={fact.status}/><h3>{fact.name}</h3><strong>{fact.tag}</strong><p>{fact.info}</p>
        <a href={fact.url} target="_blank" rel="noreferrer">NASA reference <ArrowUpRight size={13} /></a>
      </article>)}
      <p className="mars-reference-note">Future human missions are in development and planning. No human landing on Mars has taken place.</p>
    </section>}
    <footer className="mars-dialog-foot">
      <button type="button" onClick={onLeave}><Menu size={16} /> Destinations</button>
      <button type="button" className="mars-primary" onClick={onClose}>Back to Ares <ArrowUpRight size={16} /></button>
    </footer>
  </MarsDialog>
}

export function HabitatPanel({ run, onClose, onRest }: { run: Expedition; onClose: () => void; onRest: () => void }) {
  return <MarsDialog title="Crew habitat" onClose={onClose} className="mars-habitat-dialog">
    <div className="mars-habitat-body">
      <p>Your suit refills from the habitat’s reserve air supply while you’re inside.</p>
      <dl>
        <div><dt>Current sol</dt><dd>{run.sol}</dd></div>
        <div><dt>Evidence recorded</dt><dd>{Object.keys(run.science.records).length} / {scienceIds.length}</dd></div>
        <div><dt>Samples cataloged</dt><dd>{run.samples}</dd></div>
      </dl>
      <p>Rest whenever you’re ready. Your field notes and sealed cores stay in the science log.</p>
    </div>
    <footer className="mars-dialog-foot">
      <button type="button" onClick={onClose}>Keep exploring</button>
      <button type="button" className="mars-primary" onClick={onRest}><Moon size={17} /> Rest until next sol</button>
    </footer>
  </MarsDialog>
}
