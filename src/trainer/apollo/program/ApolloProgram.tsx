import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, ChevronRight, CircleHelp, LockKeyhole, Play, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { readStoryQuality, saveStoryQuality } from '../story/progress'
import type { GraphicsQuality } from '../story/progress'
import { chapters, order } from './chapters'
import type { MissionNumber } from './chapters'
import { advanceProgram, completed, newProgram, phaseLabels, readProgram, saveProgram } from './progress'
import type { ProgramEvent } from './progress'
import hero from './media/taurus-littrow.jpg'
import eleven from './media/apollo-11.jpg'
import twelve from './media/apollo-12.jpg'
import thirteen from './media/apollo-13.jpg'
import fourteen from './media/apollo-14.jpg'
import fifteen from './media/apollo-15.jpg'
import sixteen from './media/apollo-16.jpg'
import './program.css'

const ProgramStory = lazy(() => import('./ProgramStory'))
const images: Record<MissionNumber, string> = {
  11: eleven, 12: twelve, 13: thirteen, 14: fourteen, 15: fifteen, 16: sixteen, 17: hero,
}
type Page = 'home' | 'timeline' | 'controls' | 'sources' | 'settings'

export default function ApolloProgram() {
  const [progress, setProgress] = useState(readProgram)
  const current = useRef(progress)
  const [replay, setReplay] = useState(newProgram)
  const replayProgress = useRef(replay)
  const [active, setActive] = useState<'story'|'replay'|null>(null)
  const [page, setPage] = useState<Page>('home')
  const [selected, select] = useState(progress.mission)
  const [quality, setQuality] = useState(readStoryQuality)
  const heading = useRef<HTMLHeadingElement>(null)
  const chapter = chapters[selected]
  const first = progress.mission === 11 && progress.phase === 'launch'
  const complete = progress.phase === 'complete'

  useEffect(() => {
    if (active) return
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [page, active])

  const close = useCallback(() => {
    select(current.current.mission)
    setPage('timeline')
    setActive(null)
  }, [])

  const onAdvance = useCallback((event: ProgramEvent) => {
    const cache = active === 'replay' ? replayProgress : current
    const result = advanceProgram(cache.current, event)
    if (result === cache.current) return result
    cache.current = result
    if (active === 'replay') setReplay(result)
    else {
      saveProgram(result)
      setProgress(result)
    }
    return result
  }, [active])

  function play(number?: MissionNumber) {
    if (number !== undefined) {
      replayProgress.current = newProgram(number)
      setReplay(replayProgress.current)
      setActive('replay')
    } else if (complete) {
      select(progress.mission)
      setPage('timeline')
    } else {
      saveProgram(current.current)
      setActive('story')
    }
  }

  function updateQuality(value: GraphicsQuality) {
    setQuality(value)
    saveStoryQuality(value)
  }

  if (active) return <Suspense fallback={<main className="program program-loading" role="status">Loading flight scene…</main>}>
    <ProgramStory progress={active === 'replay' ? replay : progress} replay={active === 'replay'}
      onAdvance={onAdvance} quality={quality} onBack={close}/>
  </Suspense>

  const openTimeline = () => { select(progress.mission); setPage('timeline') }
  return <main className={`program program--${page}`}>
    <header className="program-header">
      <button type="button" className="program-wordmark" onClick={() => setPage('home')} aria-label="Apollo home">
        <span className="program-mark" aria-hidden="true"><i/></span>
        <span>APOLLO <small>THE MOON LANDINGS</small></span>
      </button>
      <nav aria-label="Main menu">
        <button type="button" onClick={openTimeline} aria-current={page === 'timeline' ? 'page' : undefined}>Timeline</button>
        <button type="button" aria-label="Controls" onClick={() => setPage('controls')} aria-current={page === 'controls' ? 'page' : undefined}><CircleHelp size={17}/><span>Controls</span></button>
        <button type="button" aria-label="Settings" onClick={() => setPage('settings')} aria-current={page === 'settings' ? 'page' : undefined}><SlidersHorizontal size={17}/><span>Settings</span></button>
      </nav>
    </header>

    {page === 'home' && <>
      <div className="program-hero-photo" aria-hidden="true"><img src={hero} alt="" fetchPriority="high"/></div>
      <section className="program-hero">
        <p className="program-eyebrow">1969–1972 <span/> The Apollo campaign</p>
        <h1 ref={heading} tabIndex={-1}>Apollo<span>The Moon<br/>Landings</span></h1>
        <p className="program-intro">Fly the descent. Climb out of the lander. Walk the terrain that changed what we know about the Moon.</p>
        <div className="program-actions">
          <button className="program-primary" onClick={() => play()}><Play size={18}/> {first ? 'Start Apollo 11' : complete ? 'View completed campaign' : 'Continue Story'} <ArrowRight size={18}/></button>
          <button className="program-secondary" onClick={openTimeline}>Mission timeline <ChevronRight size={17}/></button>
        </div>
        {!first && !complete && <p className="program-saved">Apollo {progress.mission} <span/> {phaseLabels[progress.phase]}</p>}
      </section>
      <div className="program-home-footer">
        <button className="program-source" onClick={() => setPage('sources')}><BookOpen size={16}/> Sources and credits</button>
        <a className="program-photo-credit" href={chapters[17].source} target="_blank" rel="noreferrer">Apollo 17 · Taurus–Littrow <span>NASA / Harrison Schmitt</span><ArrowUpRight size={14}/></a>
      </div>
    </>}

    {page === 'timeline' && <section className="program-timeline-wrap">
      <h1 ref={heading} tabIndex={-1}>Mission timeline</h1>
      <div className="program-timeline">
        <ol aria-label="Apollo missions">
          {order.map(mission => {
            const done = completed(progress, mission)
            const locked = mission > progress.mission
            return <li key={mission}>
              <button className="program-timeline-row" data-mission={mission} aria-pressed={selected === mission} onClick={() => select(mission)}>
                <span className="program-node" aria-hidden="true">{done?<Check size={16}/>:locked?<LockKeyhole size={13}/>:<span/>}</span>
                <span><small>Apollo {mission} · {chapters[mission].dates}</small><strong>{chapters[mission].title}</strong></span>
                <ChevronRight size={17} aria-hidden="true"/>
              </button>
            </li>
          })}
        </ol>
        <article className="program-chapter" key={selected}>
          <div className="program-chapter-image">
            <img src={images[selected]} alt="" decoding="async"/>
            <span>Apollo {selected}</span>
          </div>
          <div className="program-chapter-body">
            <div className="program-chapter-meta"><span title={chapter.coordinates}>{chapter.site}</span><span>{chapter.dates}</span></div>
            <h2>{chapter.title}</h2>
            <p>{chapter.description}</p>
            <dl className="program-crew">
              <div><dt>Commander</dt><dd>{chapter.commander}</dd></div>
              <div><dt>Lunar module</dt><dd>{chapter.pilot}</dd></div>
              <div><dt>Command module</dt><dd>{chapter.commandPilot}</dd></div>
            </dl>
            <div className="program-actions">
              {selected === progress.mission && !complete &&
                <button className="program-primary" onClick={() => play()}><Play size={16}/> {first ? 'Start Apollo 11' : 'Continue Story'} <ArrowRight size={17}/></button>}
              {completed(progress, selected) &&
                <button className="program-secondary" onClick={() => play(selected)}><RotateCcw size={16}/> Replay Apollo {selected}</button>}
              {selected > progress.mission && <span className="program-locked"><LockKeyhole size={16}/> Unlocks after Apollo {order[order.indexOf(selected) - 1]}</span>}
            </div>
            <a className="program-source" href={chapter.source} target="_blank" rel="noreferrer">NASA mission record <ArrowUpRight size={14}/></a>
          </div>
        </article>
      </div>
    </section>}

    {page === 'controls' && <section className="program-info">
      <button className="program-source" onClick={() => setPage('home')}><ArrowLeft size={16}/> Home</button>
      <h1 ref={heading} tabIndex={-1}>Flight controls</h1>
      <dl>
        <div><dt>Final descent</dt><dd>Steer with WASD or the arrow keys. Tap Space to slow the selected descent rate, or Shift to speed it up. P66 holds that rate. Touch down inside the green area. On Apollo 17, press X when the contact light comes on.</dd></div>
        <div><dt>Moonwalk</dt><dd>Walk with WASD or the arrows and hold Shift to move faster. Drag to look or press L to capture the mouse. Press Space to hop, E to interact, and F to switch cameras.</dd></div>
        <div><dt>Lunar rover</dt><dd>On Apollo 15–17, board from beside the rover. Use W and S to drive and A and D to steer. Release the controls and let it stop before stepping off.</dd></div>
        <div><dt>Touch</dt><dd>Use the on-screen controls to fly. On the surface, drag your view and steer with the joystick. Tap the action when you reach a task.</dd></div>
        <div><dt>Saving</dt><dd>Continue Story resumes your latest mission checkpoint on this browser. Choose a completed mission on the timeline to replay it.</dd></div>
      </dl>
    </section>}

    {page === 'settings' && <section className="program-info">
      <button className="program-source" onClick={() => setPage('home')}><ArrowLeft size={16}/> Home</button>
      <h1 ref={heading} tabIndex={-1}>Settings</h1>
      <label className="program-setting">Graphics quality
        <select value={quality} onChange={event => updateQuality(event.currentTarget.value as GraphicsQuality)}>
          <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
        </select>
      </label>
    </section>}

    {page === 'sources' && <section className="program-info">
      <button className="program-source" onClick={() => setPage('home')}><ArrowLeft size={16}/> Home</button>
      <h1 ref={heading} tabIndex={-1}>Sources and credits</h1>
      <p>Apollo’s flight records, surface journals, and mission photography inform the scenes. Spacecraft are modeled at historical scale, with compressed travel times and training controls.</p>
      <ul className="program-references">
        <li><a href="https://www.nasa.gov/wp-content/uploads/static/history/alsj/" target="_blank" rel="noreferrer">Apollo Lunar Surface Journal <ArrowUpRight size={15}/></a></li>
        <li><a href="https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_sites.html" target="_blank" rel="noreferrer">NASA landing-site coordinates <ArrowUpRight size={15}/></a></li>
        <li><a href="https://www.nasa.gov/specials/apollo50th/press.html" target="_blank" rel="noreferrer">NASA press kits and mission reports <ArrowUpRight size={15}/></a></li>
        {order.map(number => <li key={number}><a href={chapters[number].source} target="_blank" rel="noreferrer">Apollo {number} mission account <ArrowUpRight size={15}/></a></li>)}
      </ul>
    </section>}
  </main>
}
