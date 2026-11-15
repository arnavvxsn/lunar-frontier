import { Component, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowRight, AudioLines, Camera, ChevronsRight, Pause, Play, Radio, VolumeX, X } from 'lucide-react'
import { useMissionAudio } from '../../outpost/sound'
import CinemaWorld, { ReadyFallback } from './CinemaWorld'
import { apollo11Crew, apollo12Crew, cinemaBeats, nasaApollo11Overview, nasaApollo11Timeline, nasaApollo12Overview, nasaRecovery } from './CinemaTimeline'
import type { CinemaQuality, CinemaSequence } from './CinemaTimeline'
import crew11 from './CinemaApollo11Crew.jpg'
import crew12 from './CinemaApollo12Crew.jpg'
import recoveryImage from './CinemaRecovery.jpg'
import './StoryCinema.css'

type StoryCinemaProps = {
  sequence: CinemaSequence
  onDone: () => void
  onBack: () => void
  quality?: CinemaQuality
  replay?: boolean
  landing?: { x: number; z: number }
}

class CanvasBoundary extends Component<{ children: ReactNode; onReady: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    return this.state.failed ? <ReadyFallback onReady={this.props.onReady} /> : this.props.children
  }
}

export default function StoryCinema(props: StoryCinemaProps) {
  return <SequencePlayer key={props.sequence} {...props} />
}

function SequencePlayer({ sequence, onDone, onBack, quality = 'medium', replay = false, landing }: StoryCinemaProps) {
  const [index, setIndex] = useState(0)
  const [readyShot, setReadyShot] = useState('')
  const [paused, setPaused] = useState(false)
  const [pageHidden, setPageHidden] = useState(document.hidden)
  const [audio, setAudio] = useState(false)
  const [archive, setArchive] = useState(false)
  const reduced = useReducedMotion() ?? false
  const audioEffect = useMissionAudio(audio)
  const steps = cinemaBeats[sequence]
  const beat = steps[index]
  const cue = beat.cue
  const final = index === steps.length - 1
  const ready = readyShot === beat.shot
  const duration = beat.seconds ? beat.seconds * 1000 : null
  const runTime = useRef(0)
  const action = useRef<HTMLButtonElement>(null)
  const usedAction = useRef(false)
  const archiveTrigger = useRef<HTMLButtonElement>(null)
  const archiveDialog = useRef<HTMLDialogElement>(null)
  const progressLine = useRef<HTMLDivElement>(null)
  const suspended = paused || pageHidden
  const crew = beat.shot === 'pad' ? apollo11Crew : beat.shot === 'next' ? apollo12Crew : null

  const onReady = useCallback(() => setReadyShot(beat.shot), [beat.shot])

  const advance = useCallback(() => {
    if (usedAction.current) return
    usedAction.current = true
    if (final) {
      onDone()
      return
    }
    setIndex(index + 1)
  }, [final, index, onDone])

  useEffect(() => {
    runTime.current = 0
    usedAction.current = false
  }, [index])

  useEffect(() => {
    const readVisibility = () => setPageHidden(document.hidden)
    document.addEventListener('visibilitychange', readVisibility)
    return () => document.removeEventListener('visibilitychange', readVisibility)
  }, [])

  useEffect(() => {
    if (!duration || !ready || suspended || archive) return
    const start = performance.now()
    let frame: number
    let elapsed = runTime.current
    const run = (now: number) => {
      elapsed = runTime.current + now - start
      if (progressLine.current) progressLine.current.style.transform = `scaleX(${Math.min(1, elapsed / duration)})`
      if (elapsed >= duration && !reduced) advance()
      else if (elapsed < duration) frame = requestAnimationFrame(run)
    }
    frame = requestAnimationFrame(run)
    return () => {
      cancelAnimationFrame(frame)
      if (!usedAction.current) runTime.current = elapsed
    }
  }, [advance, archive, duration, ready, reduced, suspended])

  useEffect(() => {
    if (!audio || !ready || suspended) return
    if (beat.shot === 'lift') audioEffect('impact', .54)
    if (cue && window.speechSynthesis) {
      audioEffect('radio', .43)
      const line = new SpeechSynthesisUtterance(cue.text)
      line.rate = .9
      line.volume = .73
      window.speechSynthesis.speak(line)
      return () => window.speechSynthesis.cancel()
    }
  }, [audio, audioEffect, beat.shot, cue, ready, suspended])

  useEffect(() => {
    if (!archive || !archiveDialog.current) return
    const dialog = archiveDialog.current
    dialog.showModal()
    return () => {
      dialog.close()
      archiveTrigger.current?.focus()
    }
  }, [archive])

  const skip = () => {
    if (usedAction.current) return
    usedAction.current = true
    if (sequence === 'launch') onDone()
    else setIndex(steps.length - 1)
  }

  const label = replay && beat.shot === 'recovery' ? 'Return to timeline' : beat.action
  const location = `${beat.place}${beat.time ? ` · ${beat.time}` : ''}`
  return <main className={`story-cinema story-cinema--${beat.shot}`} data-cinema={sequence} data-shot={beat.shot}>
    <div className="story-cinema-viewport" aria-hidden="true">
      <CanvasBoundary onReady={onReady}>
        <CinemaWorld shot={beat.shot} paused={suspended || archive} quality={quality} reduced={reduced} landing={landing} onReady={onReady} />
      </CanvasBoundary>
    </div>
    <div className="story-cinema-shade" aria-hidden="true" />
    <div className="story-cinema-grain" aria-hidden="true" />
    {ready && !reduced && <div className="story-cinema-cut" key={beat.shot} aria-hidden="true" />}

    <header className="story-cinema-top">
      <button className="story-cinema-quiet" onClick={onBack}><ArrowLeft size={17} /> <span>Timeline</span></button>
      <div className="story-cinema-location">
        <strong>{beat.date}</strong>
        <span>{location}</span>
      </div>
      <button className="story-cinema-quiet story-cinema-audio" aria-label={audio ? 'Mute radio' : 'Enable radio'} aria-pressed={audio}
        onClick={() => {
          if (!audio) audioEffect('radio', .32, true)
          setAudio(!audio)
        }}>
        {audio ? <AudioLines size={17} /> : <VolumeX size={17} />} <span>Radio {audio ? 'on' : 'off'}</span>
      </button>
    </header>

    {beat.shot === 'timeline' && <div className="story-cinema-timeline" aria-label="July 24 to November 14, 1969">
      <div><time>24 Jul 1969</time><strong>Apollo 11</strong><span>Pacific splashdown</span></div>
      <div className="story-cinema-track" aria-hidden="true"><div /><ArrowRight size={22} /></div>
      <div><time>14 Nov 1969</time><strong>Apollo 12</strong><span>Launch at Pad 39A</span></div>
    </div>}

    <section className="story-cinema-copy" aria-live="polite" aria-atomic="true" key={beat.shot}>
      <div className="story-cinema-kicker">{beat.shot === 'recovery' ? 'Mission report' : sequence === 'handoff' || crew ? 'Story campaign' : 'Apollo 11'}</div>
      <h1>{beat.title}</h1>
      <p className="story-cinema-detail">{beat.detail}</p>
      {crew && <div className="story-cinema-crew">
        <img src={beat.shot === 'pad' ? crew11 : crew12} alt={beat.shot === 'pad' ? 'Armstrong, Collins and Aldrin in their NASA crew portrait' : 'Conrad, Gordon and Bean in their NASA crew portrait'} />
        <ul aria-label="Crew">{crew.map(({ name, role }) => <li key={name}><strong>{name}</strong><span>{role}</span></li>)}</ul>
      </div>}
      {cue && <div className="story-cinema-caption"><Radio size={17} aria-hidden="true" /><div>
        <span>{cue.from} · Dramatized radio</span><p>{cue.text}</p>
      </div></div>}
      {label && <div className="story-cinema-actions">
        <button ref={action} className="story-cinema-primary" onClick={advance}>{label} <ArrowRight size={17} /></button>
        {beat.shot === 'recovery' && <button ref={archiveTrigger} className="story-cinema-quiet" onClick={() => setArchive(true)}>
          <Camera size={16} /> NASA recovery photo
        </button>}
      </div>}
    </section>

    <footer className="story-cinema-bottom">
      <div className="story-cinema-meta">
        {duration && <>
          <button className="story-cinema-quiet story-cinema-icon" aria-label={paused ? 'Resume scene' : 'Pause scene'}
            disabled={reduced} hidden={reduced} onClick={() => setPaused(!paused)}>
            {paused ? <Play size={17} /> : <Pause size={17} />}
          </button>
          <div aria-hidden="true" className="story-cinema-progress"><div ref={progressLine} key={beat.shot} /></div>
        </>}
        <a className="story-cinema-sources" href={sequence === 'handoff' ? nasaApollo12Overview : beat.shot === 'recovery' ? nasaRecovery : sequence === 'launch' ? nasaApollo11Overview : nasaApollo11Timeline}
          target="_blank" rel="noreferrer">NASA source</a>
      </div>
      <div className="story-cinema-transport">
        {duration && <button className="story-cinema-quiet" onClick={() => { setPaused(false); advance() }}>
          <span>{final ? 'Fly the approach' : 'Next scene'}</span> <ArrowRight size={16} />
        </button>}
        {!final && <button className="story-cinema-quiet" onClick={skip}>
          <span>{sequence === 'launch' ? 'Skip to lunar approach' : sequence === 'return' ? 'Skip to debrief' : 'Skip to Apollo 12'}</span>
          <ChevronsRight size={17} />
        </button>}
      </div>
    </footer>

    {archive && <dialog ref={archiveDialog} className="story-cinema-archive" onCancel={event => { event.preventDefault(); setArchive(false) }}>
      <figure>
        <img src={recoveryImage} alt="The Apollo 11 crew and a Navy swimmer in a raft alongside Columbia after splashdown" />
        <figcaption>
          <span>July 24, 1969</span>
          <strong>Apollo 11 comes home</strong>
          <p>The crew waits in a raft for a helicopter to take them to USS Hornet.</p>
          <a href="https://www.nasa.gov/image-article/apollo-11-comes-home/" target="_blank" rel="noreferrer">NASA · S69-21698</a>
        </figcaption>
      </figure>
      <button type="button" aria-label="Close NASA photo" onClick={() => setArchive(false)}><X size={19} /></button>
    </dialog>}
  </main>
}
