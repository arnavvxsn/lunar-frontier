import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, CircleHelp, Orbit, Play, Radio, Rocket, Sun, TriangleAlert } from 'lucide-react'
import { scenarios, warningSeconds, startMission } from './mission'
import type { ScenarioId } from './mission'
import { archiveRecord, eventTime, loadDonkiRecord, weatherArchive } from './weather/archive'
import type { SolarRecord, WeatherId } from './weather/archive'
import { difficulties } from './weather/clock'
import type { Difficulty } from './weather/clock'
import { apolloSource } from './apollo/flight'
import { operations } from './operations'
import type { Operation } from './operations'
import LiveWeather from './weather/LiveWeather'
import './title-screen.css'

export type Observation = { record: SolarRecord; fromApi: boolean }
export type Chapter = 'eagle' | ScenarioId
const chapterTiles: Chapter[] = ['eagle', ...Object.keys(scenarios) as ScenarioId[]]
const pageCount = Math.ceil(chapterTiles.length / 8)

export default function TitleScreen({ chapter, onSelect, onStart, onOperation }: {
  onOperation: (mode: Operation) => void; chapter: Chapter; onSelect: (chapter: Chapter) => void; onStart: (difficulty: Difficulty, observation?: Observation) => void
}) {
  const prologue = chapter === 'eagle'
  const selected = prologue ? null : scenarios[chapter]
  const event = selected?.event
  const entry = event ? weatherArchive[event] : null
  const [records, setRecords] = useState<Partial<Record<WeatherId, Observation>>>({})
  const [unavailable, setUnavailable] = useState<Partial<Record<WeatherId, boolean>>>({})
  const [surface, setSurface] = useState<'home' | 'play' | 'help' | 'sources'>('home')
  const [page,setPage] = useState(() => Math.floor(chapterTiles.indexOf(chapter) / 8))
  const [touch,setTouch] = useState<number | null>(null)
  const [difficulty, setDifficulty] = useState<Difficulty>('mission')
  const observation = event ? records[event] : undefined
  const record = observation?.record ?? (event ? archiveRecord(event) : null)
  const selectedDifficulty = selected && !event ? 'training' : difficulty
  const seconds = selected && warningSeconds(startMission(selected.id, undefined, selectedDifficulty))

  useEffect(() => {
    if (surface !== 'play' || !event || !weatherArchive[event].window || records[event] || unavailable[event]) return
    const controller = new AbortController()
    const markOffline = () => setUnavailable(previous => ({ ...previous, [event]: true }))
    const timeout = window.setTimeout(() => { controller.abort(); markOffline() }, 6500)
    loadDonkiRecord(event, controller.signal).then(value => {
      if (value && !controller.signal.aborted) setRecords(current => ({ ...current, [event]: { record: value, fromApi: true } }))
    }).catch(() => { if (!controller.signal.aborted) markOffline() }).finally(() => window.clearTimeout(timeout))
    return () => { window.clearTimeout(timeout); controller.abort() }
  }, [event, records, unavailable, surface])

  if (surface === 'home') return <main className="game-title-screen lunar-home">
    <div className="lunar-home-content">
      <p className="game-title-mark"><Orbit size={24}/> Junior Astronaut Mission Trainer</p>
      <h1>Lunar<br/>Frontier</h1>
      <div className="lunar-home-actions">
        <button className="launch-mission" onClick={()=>setSurface('play')}><Play size={21}/> Play <ArrowRight size={20}/></button>
        <button onClick={()=>setSurface('help')}><CircleHelp size={18}/> How to play</button>
        <button onClick={()=>setSurface('sources')}><BookOpen size={18}/> Sources</button>
      </div>
    </div>
  </main>
  if (surface === 'help' || surface === 'sources') return <main className="game-title-screen lunar-info"><section>
    <button className="archive-back" onClick={()=>setSurface('home')}><ArrowLeft size={16}/> Home</button>
    <h1>{surface==='help'?'How to play':'Mission sources'}</h1>
    {surface==='help' ? <ul>
      <li><strong>Shackleton.</strong> WASD or arrows to move, Space to hop, and Shift to run. Lock the mouse or drag to look. Esc unlocks the pointer. E uses the closest station. T raises your wrist watch.</li>
      <li><strong>Station tasks.</strong> Open a machine’s work list, complete its checklist, then confirm your shift decision. Drive to field locations first to unlock their terminals.</li>
      <li><strong>Rover.</strong> Board from the garage. Hold forward for two seconds or reverse for four to start moving. Coast to a stop before getting out or making repairs.</li>
      <li><strong>Pressure.</strong> The storm clock keeps running in menus. Eagle has a fuel deadline and landing telemetry.</li>
    </ul> : <><p>Historical observations and records ground the missions. The outpost, flight controls, and survival forecasts are simulated.</p><ul>
      <li><a href={apolloSource} target="_blank" rel="noreferrer">NASA Apollo 11 landing record ↗</a></li>
      <li><a href="https://ccmc.gsfc.nasa.gov/tools/DONKI/" target="_blank" rel="noreferrer">NASA DONKI storm archive ↗</a></li>
      <li><a href="https://science.nasa.gov/resource/blue-marble/" target="_blank" rel="noreferrer">Earth image · NASA Goddard Blue Marble ↗</a></li>
      <li><a href="https://science.nasa.gov/resource/earth-and-sun-from-the-moons-south-pole/" target="_blank" rel="noreferrer">Shackleton sky · NASA Scientific Visualization Studio ↗</a></li>
      <li><a href="https://www.spaceweather.gov/products/goes-proton-flux" target="_blank" rel="noreferrer">NOAA GOES measurements ↗</a></li>
      {Object.values(weatherArchive).map(item=><li key={item.title}><a href={item.source} target="_blank" rel="noreferrer">{item.title} ↗</a></li>)}
    </ul></>}
  </section></main>
  return <main className="game-title-screen lunar-missions">
    <div className="lunar-picker">
      <header><button className="archive-back" onClick={()=>setSurface('home')}><ArrowLeft size={17}/> Home</button><h1>Choose your mission</h1></header>
      <section className="operation-picker" aria-label="Main game modes">
        {(Object.keys(operations) as Operation[]).map(mode => <button key={mode} onClick={() => onOperation(mode)}>
          {mode === 'survival' ? <Sun size={21} aria-hidden="true" /> : <Rocket size={21} aria-hidden="true" />}
          <span><strong>{operations[mode].title}</strong><small>{operations[mode].description}</small></span><ArrowRight size={18} aria-hidden="true" />
        </button>)}
      </section>
      <h2 className="archive-heading">Historical missions</h2>
      <div className="mission-tile-grid" role="group" aria-label="Mission tiles" onTouchStart={event=>setTouch(event.touches[0].clientX)} onTouchEnd={event=>{
        if(touch!==null && Math.abs(event.changedTouches[0].clientX-touch)>58) setPage(old=>Math.max(0,Math.min(pageCount-1,old+(event.changedTouches[0].clientX<touch?1:-1))))
        setTouch(null)
      }}>
        {chapterTiles.slice(page*8,page*8+8).map(id=>{
          const mission=id==='eagle'?null:scenarios[id]
          const Icon=mission ? mission.event ? TriangleAlert : Sun : Rocket
          return <button key={id} className={`mission-tile ${!mission?'eagle':mission.event?'archive':'training'}`} aria-pressed={chapter===id} onClick={()=>onSelect(id)}>
            <Icon size={24} aria-hidden="true"/><span><small>{mission?.event?weatherArchive[mission.event].date:mission?'Training':'July 1969'}</small><strong>{mission?.title??'Apollo 11 · Eagle'}</strong></span>
          </button>
        })}
      </div>
      <nav className="mission-pagination" aria-label="Mission pages"><button onClick={()=>setPage(n=>n-1)} disabled={page===0}><ArrowLeft size={17}/> Previous</button><span>Page {page+1} / {pageCount}</span><button onClick={()=>setPage(n=>n+1)} disabled={page===pageCount-1}>Next <ArrowRight size={17}/></button></nav>
      <section className="archive-preview lunar-selection" aria-label="Mission details">
        <div><p className="archive-source"><Radio size={15} aria-hidden="true" /> {prologue ? 'NASA Apollo 11 mission record' : entry?.era ?? 'Training mission'}</p>
        <h2>{prologue ? 'The Eagle' : selected?.title}</h2>
        <p>{prologue ? 'Take manual control, clear the boulder field, and land before the fuel runs out.' : selected?.description}</p>
        {record && <><p>{eventTime(record.time)} · {record.instrument}</p><p role="status">{observation ? 'Historical record retrieved from NASA’s API' : event && unavailable[event] ? 'Using the bundled NASA record' : 'Checking NASA’s archive · bundled record ready'}</p></>}
        {(prologue || entry) && <a href={prologue ? apolloSource : record?.url ?? entry?.source} target="_blank" rel="noreferrer">Open historical record <ArrowUpRight size={14} aria-hidden="true" /></a>}</div>
        <div className="lunar-selection-controls">
          {event && <label className="archive-difficulty">Difficulty <select value={difficulty} onChange={change => setDifficulty(change.target.value as Difficulty)}>
            {Object.entries(difficulties).map(([key, choice]) => <option key={key} value={key}>{choice.label}</option>)}
          </select><small>{difficulties[difficulty].note}{seconds ? ` ${seconds}s to respond once alerted.` : ''}</small></label>}
          <button className="launch-mission" type="button" onClick={() => onStart(selectedDifficulty, record ? { record, fromApi: !!observation } : undefined)}>{prologue ? 'Begin prologue' : 'Start mission'} <ArrowRight size={20} aria-hidden="true" /></button>
        </div>
      </section>
      <LiveWeather />
    </div>
  </main>
}
