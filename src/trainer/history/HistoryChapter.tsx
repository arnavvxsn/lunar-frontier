import { ArrowLeft, ArrowRight, BookOpen, Film, Headphones, Pause, Play, RotateCcw, VolumeX } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { archiveRecord, eventTime, weatherArchive } from '../weather/archive'
import type { WeatherId } from '../weather/archive'
import { archiveTaskSeconds, secondsLeft } from '../weather/clock'
import type { Difficulty } from '../weather/clock'
import { useMissionAudio } from '../outpost/sound'
import { historyChapters } from './chapters'
import ArchiveActivity from './ArchiveActivity'
import type { Observation } from '../TitleScreen'
import './history.css'

const ArchiveFilm = lazy(() => import('./ArchiveFilm'))
type Phase = 'film' | 'task' | 'debrief'

export default function HistoryChapter({ id, difficulty, observation, onBack, onDrill }: {
  id: WeatherId; difficulty: Difficulty; observation?: Observation; onBack: () => void; onDrill: (level: Difficulty) => void
}) {
  const data = historyChapters[id]
  const entry = weatherArchive[id]
  const observationRecord = observation?.record ?? archiveRecord(id)
  const [mode, setMode] = useState(difficulty)
  const [phase, setPhase] = useState<Phase>('film')
  const [shot, setShot] = useState(0)
  const [deadline, setDeadline] = useState<number | null>(null)
  const [timeLeft, setTimeLeft] = useState<number | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [complete,setComplete] = useState(false)
  const [audio, setAudio] = useState(false)
  const [still, setStill] = useState(false)
  const play = useMissionAudio(audio)
  const heading = useRef<HTMLHeadingElement>(null)
  const didWin = complete && phase === 'task'
  const expired = timeLeft === 0 && !didWin

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [phase, shot, attempt])

  useEffect(() => {
    if (deadline === null || complete || phase !== 'task') return
    const timer = window.setInterval(() => {
      const remaining = secondsLeft(deadline)
      setTimeLeft(remaining)
      if (!remaining) window.clearInterval(timer)
    }, 120)
    return () => window.clearInterval(timer)
  }, [deadline, complete, phase])

  function startTask(level: Difficulty = mode) {
    const seconds = archiveTaskSeconds[level]
    setMode(level)
    setTimeLeft(seconds)
    setDeadline(seconds === null ? null : Date.now() + seconds*1000)
    setComplete(false)
    setAttempt(value => value+1)
    setPhase('task')
    play('tablet', .55)
  }

  function nextBeat() {
    setDeadline(null)
    setTimeLeft(null)
    setComplete(false)
    setShot(value => value+1)
    setPhase('film')
    play('radio', .55)
  }

  function markCorrect() {
    if (deadline !== null && Date.now() >= deadline) {
      setTimeLeft(0)
      return
    }
    setDeadline(null)
    setComplete(true)
  }

  function replay() {
    setShot(0)
    setPhase('film')
    setTimeLeft(null)
    setDeadline(null)
    setComplete(false)
    setAttempt(value=>value+1)
  }

  const scene = data.shots[shot]
  return <main className="history-player" data-event={id} data-phase={phase} style={{'--event-accent': data.color} as CSSProperties}>
    <header className="history-bar">
      <button className="history-quiet" onClick={onBack}><ArrowLeft size={17}/> Past Events</button>
      <span className="history-bar-title">{entry.title}</span>
      <button className="history-quiet" aria-pressed={audio} aria-label="Mission audio" onClick={()=>{
        if (!audio) play('radio',.55,true)
        setAudio(!audio)
      }}>{audio?<Headphones size={18}/>:<VolumeX size={18}/>} <span>Sound</span></button>
    </header>

    {phase==='film' && <section className="history-stage" data-still={still} key={shot} aria-labelledby="history-title">
      <Suspense fallback={<div className="history-film-placeholder"/>}><ArchiveFilm id={id} beat={shot} color={data.color} shot={scene} paused={still}/></Suspense>
      <div className="history-caption">
        <div className="history-label"><Film size={15} aria-hidden="true"/> {scene.location}</div>
        <h1 id="history-title" ref={heading} tabIndex={-1}>{scene.title}</h1>
        <p>{scene.caption}</p>
        <div className="history-actions">
          <button className="archive-primary" type="button" onClick={()=>shot===2 ? setPhase('debrief') : startTask()}>{shot===2?'View debrief':'Open mission tablet'} <ArrowRight size={19}/></button>
          <span className="film-counter" aria-label={`Scene ${shot+1} of 3`}>{data.shots.map((_,index)=><i key={index} data-seen={index<=shot}/>)}</span>
        </div>
      </div>
      <div className="history-film-controls">
        <span className="history-disclosure">Illustrated reconstruction · scale and time simplified</span>
        <button className="history-quiet film-motion" type="button" onClick={()=>setStill(!still)} aria-pressed={still} aria-label="Use still images">
          {still ? <Play size={16}/> : <Pause size={16}/>} <span>{still ? 'Play animation' : 'Use still image'}</span>
        </button>
      </div>
    </section>}

    {phase==='task' && <section className="history-work" aria-labelledby="history-work-heading">
      <div className="history-work-intro" key={attempt}>
        <p className="history-label">{entry.date} · Task {shot+1} of 2</p>
        <h1 id="history-work-heading" ref={heading} tabIndex={-1}>{entry.title}</h1>
        <p>{id==='apollo' || id==='quebec' || id==='halloween' ? 'Simulation inspired by the event.' : 'Training activity based on the historical record.'}</p>
      </div>
      <ArchiveActivity key={attempt} task={data.tasks[shot]} timeLeft={timeLeft} completed={didWin} onCorrect={markCorrect}
        onNext={nextBeat} onCue={accepted=>play(accepted?'accept':'switch', .64)}/>
      {expired && <div className="history-actions retry-controls">
        <button className="archive-primary" onClick={()=>startTask()}><RotateCcw size={17}/> Retry task</button>
        <button className="history-quiet" onClick={()=>startTask('training')}>Switch to Training</button>
      </div>}
    </section>}

    {phase==='debrief' && <section className="history-debrief" aria-labelledby="history-debrief-heading">
      <p className="history-label">{entry.date} · Chapter complete</p>
      <h1 id="history-debrief-heading" ref={heading} tabIndex={-1}>{entry.title}</h1>
      <p>{scene.caption}</p>
      <ul>{data.tasks.map(task=><li key={task.title}>{task.success}</li>)}</ul>
      <div className="history-sources"><BookOpen size={18} aria-hidden="true"/><div>
        <strong>Read the record</strong>
        <a href={data.source.url} target="_blank" rel="noreferrer">{data.source.title} ↗</a>
        {data.secondary && <a href={data.secondary.url} target="_blank" rel="noreferrer">{data.secondary.title} ↗</a>}
        {observationRecord && <a href={observationRecord.url} target="_blank" rel="noreferrer">{eventTime(observationRecord.time)} · {observationRecord.instrument} ↗</a>}
      </div></div>
      <div className="history-actions">
        <button className="archive-primary" onClick={onBack}>Choose another chapter <ArrowRight size={18}/></button>
        <button className="history-quiet" onClick={replay}><RotateCcw size={17}/> Replay</button>
        <button className="history-quiet" onClick={()=>onDrill(mode)}>Try a Moon-base drill</button>
      </div>
    </section>}
  </main>
}
