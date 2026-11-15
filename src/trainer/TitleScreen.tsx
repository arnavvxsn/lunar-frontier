import { useState } from 'react'
import type { CSSProperties } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, CircleHelp, History, House, LockKeyhole, Moon, Orbit, Play, Radio, Rocket, RotateCcw } from 'lucide-react'
import { campaignCatalog } from './campaign/catalog'
import type { EventId } from './campaign/catalog'
import LiveWeather from './weather/LiveWeather'
import { apollo11Complete, checkpointTitles } from './apollo/story/progress'
import type { GraphicsQuality, StoryProgress } from './apollo/story/progress'
import './title-screen.css'

const archiveImage = (id:EventId) => `${import.meta.env.BASE_URL}mission/apollo/${id}.jpg`

export default function TitleScreen({ chapter, onSelect, onStart, onFuture, onMars, onImpact, returnToArchive, returnToDestinations,
  story, quality, onQuality, onStory, returnToStory }: {
  onFuture: () => void; onMars: () => void; onImpact: () => void; returnToArchive: boolean; returnToDestinations: boolean; chapter: EventId; onSelect: (chapter: EventId) => void; onStart: () => void
  story: StoryProgress; quality: GraphicsQuality; onQuality: (quality: GraphicsQuality) => void
  onStory: (mode: 'campaign' | 'replay') => void; returnToStory: boolean
}) {
  const [surface,setSurface] = useState<'home'|'modes'|'destinations'|'history'|'story'|'help'|'sources'>(returnToStory?'story':returnToArchive?'history':returnToDestinations?'destinations':'home')
  const selected=campaignCatalog.find(entry=>entry.id===chapter)??campaignCatalog[0]
  const finished=apollo11Complete(story)
  const started=story.checkpoint!=='launch'

  if (surface === 'home') return <main className="game-title-screen lunar-home">
    <div className="lunar-home-content">
      <p className="game-title-mark"><Orbit size={24}/> Junior Astronaut Mission Trainer</p>
      <h1 className="solarepoche-title">Solar<wbr/>Epoche</h1>
      <div className="lunar-home-actions">
        <button className="launch-mission" onClick={()=>setSurface('modes')}><Play size={21}/> Play <ArrowRight size={20}/></button>
        {started&&<button onClick={()=>onStory('campaign')}><Rocket size={18}/> Continue Story</button>}
        <button onClick={onImpact}><Orbit size={18}/> Impact lab</button>
        <button onClick={()=>setSurface('help')}><CircleHelp size={18}/> How to play</button>
        <button onClick={()=>setSurface('sources')}><BookOpen size={18}/> Sources</button>
      </div>
    </div>
  </main>
  if (surface === 'help' || surface === 'sources') return <main className="game-title-screen lunar-info"><section>
    <button className="archive-back" onClick={()=>setSurface('home')}><ArrowLeft size={16}/> Home</button>
    <h1>{surface==='help'?'How to play':'Mission sources'}</h1>
    {surface==='help' ? <ul>
      <li><strong>Apollo Story.</strong> Land Eagle, suit up and walk on the Moon. Follow one objective at a time. Move with WASD or the arrows, look by dragging or locking the mouse with L, hop with Space and interact with E.</li>
      <li><strong>Past Events.</strong> Step into eight Apollo chapters. Talk to the crew, then follow the highlighted equipment. Click it or use E when close. Levers move immediately. Other instruments open a short hands-on task.</li>
      <li><strong>Shackleton Outpost.</strong> Check oxygen, food, and habitat. Then bring back one Moon discovery each day. Buddy on your tablet shows the next step.</li>
      <li><strong>Ares Station.</strong> Explore the Jezero sites, collect three kinds of evidence, and send your findings to Earth. Drive between sites or travel on foot.</li>
      <li><strong>Move.</strong> Use WASD or the arrow keys and drag to look, or press L to lock or release the mouse. On a touch screen, press the movement arrows and drag the view. Open the Future Base tablet with T.</li>
      <li><strong>Ride.</strong> The crew can drive you to a field site, or you can board at the rover and drive there yourself.</li>
    </ul> : <><p>Historical observations and records ground the missions. The outpost, flight controls, and survival forecasts are simulated.</p><ul>
      <li><a href="https://www.nasa.gov/nasa-brand-center/images-and-media/" target="_blank" rel="noreferrer">Archival Apollo photography · NASA ↗</a></li>
      <li><a href="https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm" target="_blank" rel="noreferrer">Apollo 11 Story mission timeline · NASA ↗</a></li>
      <li><a href="https://ccmc.gsfc.nasa.gov/tools/DONKI/" target="_blank" rel="noreferrer">NASA DONKI storm archive ↗</a></li>
      <li><a href="https://science.nasa.gov/resource/blue-marble/" target="_blank" rel="noreferrer">Earth image · NASA Goddard Blue Marble ↗</a></li>
      <li><a href="https://science.nasa.gov/resource/earth-and-sun-from-the-moons-south-pole/" target="_blank" rel="noreferrer">Shackleton sky · NASA Scientific Visualization Studio ↗</a></li>
      <li><a href="https://www.nasa.gov/architecture/" target="_blank" rel="noreferrer">Moon to Mars Architecture · NASA ↗</a></li>
      <li><a href="https://www.nasa.gov/humans-in-space/chapea/habitat/" target="_blank" rel="noreferrer">Mars Dune Alpha habitat · NASA ↗</a></li>
      <li><a href="https://science.nasa.gov/resource/jezero-craters-scarp-a/" target="_blank" rel="noreferrer">Jezero tile photograph · NASA/JPL-Caltech/ASU/MSSS ↗</a></li>
      <li><a href="https://www.spaceweather.gov/products/goes-proton-flux" target="_blank" rel="noreferrer">NOAA GOES measurements ↗</a></li>
      {campaignCatalog.map(item=><li key={item.id}><a href={item.source} target="_blank" rel="noreferrer">{item.mission} · {item.title} ↗</a></li>)}
    </ul></>}
  </section></main>
  if (surface === 'modes') return <main className="game-title-screen lunar-modes">
    <section className="mode-picker">
      <button className="archive-back" onClick={() => setSurface('home')}><ArrowLeft size={17}/> Home</button>
      <h1>Choose how to play</h1>
      <div className="mode-grid story-mode-grid">
        <button className="mode-tile mode-story" onClick={() => setSurface('story')}>
          <span className="mode-icon"><Rocket size={25} /></span>
          <span className="mode-tile-copy"><strong>Apollo Story</strong><span>Fly the first lunar landing, step onto the Moon and bring the crew home.</span>
          <span className="mode-action">{started?'Open timeline':'Start here'} <ArrowRight size={18}/></span></span>
        </button>
        <button className="mode-tile mode-past" onClick={() => setSurface('history')}>
          <span className="mode-icon"><History size={25} /></span>
          <span className="mode-tile-copy"><strong>Past Events</strong><span>Fly the first Moon landing and explore seven more moments from Apollo.</span>
          <span className="mode-action">Choose an event <ArrowRight size={18}/></span></span>
        </button>
        <button className="mode-tile mode-future" onClick={() => setSurface('destinations')}>
          <span className="mode-icon"><House size={25} /></span>
          <span className="mode-tile-copy"><strong>Future Base</strong><span>Run a station on the Moon or explore Mars at your own pace.</span>
          <span className="mode-action">Choose a destination <ArrowRight size={18}/></span></span>
        </button>
      </div>
    </section>
  </main>
  if (surface === 'story') return <main className="game-title-screen story-menu">
    <section className="story-menu-content" aria-labelledby="story-menu-title">
      <button className="archive-back" onClick={()=>setSurface('modes')}><ArrowLeft size={17}/> Modes</button>
      <div className="story-menu-intro">
        <h1 id="story-menu-title">Apollo Story</h1>
        <p>Fly Eagle, follow Armstrong onto the lunar surface, and bring the crew home. Then take your seat for Apollo 12.</p>
        <div className="story-menu-actions">
          <button className="launch-mission" onClick={()=>onStory('campaign')}><Play size={19}/> {started?'Continue Story':'Start Apollo 11'} <ArrowRight size={19}/></button>
          {(started && !finished || story.checkpoint === 'handoff') && <span>{checkpointTitles[story.checkpoint]}</span>}
        </div>
      </div>
      <ol className="story-timeline" aria-label="Apollo mission timeline">
        <li className="story-timeline-event is-apollo11">
          <div className="story-event-body"><time dateTime="1969-07-16">16–24 July 1969</time><h2>Apollo 11</h2>
            <p>First Steps</p>
            {finished ? <button className="story-replay" onClick={()=>onStory('replay')}><RotateCcw size={16}/> Replay Apollo 11</button>
              : <span><Rocket size={15}/> {started?'In progress':'Ready to launch'}</span>}
          </div>
          {finished&&<span className="story-event-status" aria-label="Completed"><Check size={19}/></span>}
        </li>
        <li className="story-timeline-event is-apollo12">
          <div className="story-event-body"><time dateTime="1969-11-14">14 November 1969</time><h2>Apollo 12</h2>
            <p>Lightning at Launch</p>
            <span>{finished?<Check size={15}/>:<LockKeyhole size={15}/>} {story.apollo12 === 'preview-complete'?'Earth orbit checkout complete':finished?'Launch chapter unlocked':'Unlocks after Apollo 11'}</span>
          </div>
        </li>
      </ol>
      <label className="story-quality">Story graphics <select aria-label="Story graphics" value={quality} onChange={event=>onQuality(event.target.value as GraphicsQuality)}>
        <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
      </select></label>
    </section>
  </main>
  if (surface === 'destinations') return <main className="game-title-screen lunar-modes">
    <section className="mode-picker">
      <button className="archive-back" onClick={() => setSurface('modes')}><ArrowLeft size={17}/> Modes</button>
      <h1>Future Base</h1>
      <div className="mode-grid">
        <button className="mode-tile mode-future destination-moon" onClick={onFuture}>
          <span className="mode-icon"><Moon size={25} /></span>
          <span className="mode-tile-copy"><small>Moon · Crew campaign</small><strong>Shackleton Outpost</strong><span>Keep your crew safe and bring home one discovery each day.</span>
          <span className="mode-action">Start Day 1 <ArrowRight size={18}/></span></span>
        </button>
        <button className="mode-tile destination-mars" onClick={onMars}>
          <span className="mode-icon"><Orbit size={25} /></span>
          <span className="mode-tile-copy"><small>Mars · Life Search</small><strong>Ares Station</strong><span>Explore Jezero Crater and investigate the clues left by an ancient river.</span>
          <span className="mode-action">Explore Mars <ArrowRight size={18}/></span></span>
        </button>
      </div>
    </section>
  </main>
  return <main className="game-title-screen lunar-missions apollo-archive">
    <div className="lunar-picker">
      <header><button className="archive-back" onClick={()=>setSurface('modes')}><ArrowLeft size={17}/> Modes</button><h1>Past Events</h1></header>
      <div className="event-picker-layout">
        <div className="event-picker-cards">
          <div className="mission-tile-grid" role="group" aria-label="Mission tiles">
            {campaignCatalog.map(item=><button key={item.id} className="mission-tile archive" aria-pressed={chapter===item.id}
              onClick={()=>onSelect(item.id)} style={{'--chapter-accent':item.color,'--chapter-image':`url("${archiveImage(item.id)}")`} as CSSProperties}>
              <span><small>{item.mission}</small><strong>{item.title}</strong></span>
              {chapter===item.id&&<ArrowRight size={18} aria-hidden="true"/>}
            </button>)}
          </div>
        </div>
        <aside className="archive-preview lunar-selection" aria-label="Mission details">
          <div className="archive-photo"><img src={archiveImage(selected.id)} alt="" /><a href={selected.photoSource} target="_blank" rel="noreferrer">Photo · NASA ↗</a></div>
          <p className="archive-source"><Radio size={15} aria-hidden="true"/> {selected.mission} · {selected.date}</p>
          <h2>{selected.title}</h2>
          <p>Play as <strong>{selected.actor}</strong></p>
          <p>{selected.preview}</p>
          <button className="launch-mission" type="button" onClick={onStart}>Play chapter <ArrowRight size={20} aria-hidden="true"/></button>
          <a href={selected.source} target="_blank" rel="noreferrer">Historical record <ArrowUpRight size={14} aria-hidden="true"/></a>
        </aside>
      </div>
      <details className="archive-weather-details"><summary>Check live space weather</summary><LiveWeather /></details>
    </div>
  </main>
}
