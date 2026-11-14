import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Activity, BatteryCharging, BookOpen, CircleHelp, Crosshair, History, House, Orbit, Play, Radio, Rocket, Satellite, Shield, Sun } from 'lucide-react'
import { scenarios } from './mission'
import type { ScenarioId } from './mission'
import { archiveRecord, eventTime, loadDonkiRecord, weatherArchive } from './weather/archive'
import type { SolarRecord, WeatherId } from './weather/archive'
import { archiveTaskSeconds, difficulties } from './weather/clock'
import type { Difficulty } from './weather/clock'
import { apolloSource } from './apollo/flight'
import { historyChapters } from './history/chapters'
import LiveWeather from './weather/LiveWeather'
import './title-screen.css'

export type Observation = { record: SolarRecord; fromApi: boolean }
export type Chapter = 'eagle' | ScenarioId
const chapterTiles: Chapter[] = ['eagle', ...Object.values(scenarios).filter(scenario => scenario.event).map(scenario => scenario.id)]
const chapterIcons: Record<WeatherId, typeof Sun> = {
  apollo: Shield, carrington: Sun, quebec: BatteryCharging, march91: Activity, halloween: Satellite,
  stereo: Crosshair, september: Radio, crossworld: Orbit, gannon: Sun,
}
const pageCount = Math.ceil(chapterTiles.length / 8)

export default function TitleScreen({ chapter, onSelect, onStart, onFuture, returnToArchive }: {
  onFuture: () => void; returnToArchive: boolean; chapter: Chapter; onSelect: (chapter: Chapter) => void; onStart: (difficulty: Difficulty, observation?: Observation) => void
}) {
  const prologue = chapter === 'eagle'
  const selected = prologue ? null : scenarios[chapter]
  const event = selected?.event
  const entry = event ? weatherArchive[event] : null
  const [records, setRecords] = useState<Partial<Record<WeatherId, Observation>>>({})
  const [unavailable, setUnavailable] = useState<Partial<Record<WeatherId, boolean>>>({})
  const [surface, setSurface] = useState<'home' | 'modes' | 'history' | 'help' | 'sources'>(returnToArchive ? 'history' : 'home')
  const [page,setPage] = useState(() => Math.max(0, Math.floor(chapterTiles.indexOf(chapter) / 8)))
  const [touch,setTouch] = useState<number | null>(null)
  const [difficulty, setDifficulty] = useState<Difficulty>('training')
  const observation = event ? records[event] : undefined
  const record = observation?.record ?? (event ? archiveRecord(event) : null)
  const changePage = (index: number) => {
    const next = Math.max(0, Math.min(pageCount - 1, index))
    if (next === page) return
    setPage(next)
    onSelect(chapterTiles[next * 8])
  }
  const selectedDifficulty = difficulty
  const seconds = archiveTaskSeconds[difficulty]

  useEffect(() => {
    if (surface !== 'history' || !event || !weatherArchive[event].window || records[event] || unavailable[event]) return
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
        <button className="launch-mission" onClick={()=>setSurface('modes')}><Play size={21}/> Play <ArrowRight size={20}/></button>
        <button onClick={()=>setSurface('help')}><CircleHelp size={18}/> How to play</button>
        <button onClick={()=>setSurface('sources')}><BookOpen size={18}/> Sources</button>
      </div>
    </div>
  </main>
  if (surface === 'help' || surface === 'sources') return <main className="game-title-screen lunar-info"><section>
    <button className="archive-back" onClick={()=>setSurface('home')}><ArrowLeft size={16}/> Home</button>
    <h1>{surface==='help'?'How to play':'Mission sources'}</h1>
    {surface==='help' ? <ul>
      <li><strong>Past Events.</strong> Land Eagle in the Apollo 11 replay, or play a chapter about a real space-weather event. A Moon-base practice drill is available after each weather chapter.</li>
      <li><strong>Future Base.</strong> Check oxygen, food, and habitat. Then bring back one field discovery each day. Buddy on your tablet shows the next step.</li>
      <li><strong>Move.</strong> Use WASD or arrows and drag to look, or use the on-screen Move and Look pads. Press E to interact and T to open your tablet.</li>
      <li><strong>Ride.</strong> The crew can drive you to a field site, or you can board at the rover and drive there yourself.</li>
    </ul> : <><p>Historical observations and records ground the missions. The outpost, flight controls, and survival forecasts are simulated.</p><ul>
      <li><a href={apolloSource} target="_blank" rel="noreferrer">NASA Apollo 11 landing record ↗</a></li>
      <li><a href="https://ccmc.gsfc.nasa.gov/tools/DONKI/" target="_blank" rel="noreferrer">NASA DONKI storm archive ↗</a></li>
      <li><a href="https://science.nasa.gov/resource/blue-marble/" target="_blank" rel="noreferrer">Earth image · NASA Goddard Blue Marble ↗</a></li>
      <li><a href="https://science.nasa.gov/resource/earth-and-sun-from-the-moons-south-pole/" target="_blank" rel="noreferrer">Shackleton sky · NASA Scientific Visualization Studio ↗</a></li>
      <li><a href="https://www.spaceweather.gov/products/goes-proton-flux" target="_blank" rel="noreferrer">NOAA GOES measurements ↗</a></li>
      {Object.entries(historyChapters).map(([id, item])=><li key={id}><a href={item.source.url} target="_blank" rel="noreferrer">{weatherArchive[id as WeatherId].title} · {item.source.title} ↗</a></li>)}
    </ul></>}
  </section></main>
  if (surface === 'modes') return <main className="game-title-screen lunar-modes">
    <section className="mode-picker">
      <button className="archive-back" onClick={() => setSurface('home')}><ArrowLeft size={17}/> Home</button>
      <h1>Choose how to play</h1>
      <div className="mode-grid">
        <button className="mode-tile mode-past" onClick={() => setSurface('history')}>
          <span className="mode-icon"><History size={25} /></span>
          <span className="mode-tile-copy"><strong>Past Events</strong><span>Take the controls of Apollo 11 or investigate nine real space-weather events.</span>
          <span className="mode-action">Choose an event <ArrowRight size={18}/></span></span>
        </button>
        <button className="mode-tile mode-future" onClick={onFuture}>
          <span className="mode-icon"><House size={25} /></span>
          <span className="mode-tile-copy"><strong>Future Base</strong><span>Keep your crew safe and bring home one discovery each day.</span>
          <span className="mode-action">Start Day 1 <ArrowRight size={18}/></span></span>
        </button>
      </div>
    </section>
  </main>
  return <main className="game-title-screen lunar-missions">
    <div className="lunar-picker">
      <header><button className="archive-back" onClick={()=>setSurface('modes')}><ArrowLeft size={17}/> Modes</button><h1>Past Events</h1></header>
      <div className="mission-tile-grid" role="group" aria-label="Mission tiles" onTouchStart={event=>setTouch(event.touches[0].clientX)} onTouchEnd={event=>{
        if(touch!==null && Math.abs(event.changedTouches[0].clientX-touch)>58) changePage(page + (event.changedTouches[0].clientX < touch ? 1 : -1))
        setTouch(null)
      }}>
        {chapterTiles.slice(page*8,page*8+8).map(id=>{
          const mission=id==='eagle'?null:scenarios[id]
          const data = mission?.event ? historyChapters[mission.event] : null
          const Icon = mission?.event ? chapterIcons[mission.event] : Rocket
          return <button key={id} className={`mission-tile ${mission ? 'archive' : 'eagle'}`} aria-pressed={chapter===id} onClick={()=>onSelect(id)} style={data ? { '--chapter-accent': data.color } as CSSProperties : undefined}>
            <Icon size={24} aria-hidden="true"/><span><small>{mission?.event ? weatherArchive[mission.event].date : 'July 1969'}</small><strong>{mission?.title??'Apollo 11 · Eagle'}</strong></span>
          </button>
        })}
      </div>
      <nav className="mission-pagination" aria-label="Mission pages"><button onClick={()=>changePage(page - 1)} disabled={page===0}><ArrowLeft size={17}/> Previous</button><span>Page {page+1} / {pageCount}</span><button onClick={()=>changePage(page + 1)} disabled={page===pageCount-1}>Next <ArrowRight size={17}/></button></nav>
      <section className="archive-preview lunar-selection" aria-label="Mission details">
        <div><p className="archive-source"><Radio size={15} aria-hidden="true" /> {prologue ? 'NASA Apollo 11 mission record' : entry?.era ?? 'Training mission'}</p>
        <h2>{prologue ? 'The Eagle' : selected?.title}</h2>
        <p>{prologue ? 'Take manual control of Eagle. Fly past the boulders and land on clear ground before fuel runs out.' : event ? historyChapters[event].tasks[0].instruction : selected?.description}</p>
        {event && <p className="archive-activity-preview">You’ll play <strong>{historyChapters[event].tasks[0].title.toLowerCase()}</strong> and <strong>{historyChapters[event].tasks[1].title.toLowerCase()}</strong>.</p>}
        {record && <><p>{eventTime(record.time)} · {record.instrument}</p><p role="status">{observation ? 'Historical record retrieved from NASA’s API' : event && unavailable[event] ? 'Using the bundled NASA record' : 'Checking NASA’s archive · bundled record ready'}</p></>}
        {(prologue || entry) && <a href={prologue ? apolloSource : record?.url ?? entry?.source} target="_blank" rel="noreferrer">Open historical record <ArrowUpRight size={14} aria-hidden="true" /></a>}</div>
        <div className="lunar-selection-controls">
          {event && <label className="archive-difficulty">Difficulty <select value={difficulty} onChange={change => setDifficulty(change.target.value as Difficulty)}>
            {Object.entries(difficulties).map(([key, choice]) => <option key={key} value={key}>{choice.label}</option>)}
          </select><small>{seconds ? `${seconds}s per tablet activity. You can retry any task.` : 'Explore the event at your own pace.'}</small></label>}
          <button className="launch-mission" type="button" onClick={() => onStart(selectedDifficulty, record ? { record, fromApi: !!observation } : undefined)}>{prologue ? 'Fly Apollo 11' : 'Play chapter'} <ArrowRight size={20} aria-hidden="true" /></button>
        </div>
      </section>
      <details className="archive-weather-details"><summary>Check live space weather</summary><LiveWeather /></details>
    </div>
  </main>
}
