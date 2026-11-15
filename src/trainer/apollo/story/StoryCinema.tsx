import { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowRight, AudioLines, Camera, ChevronsRight, Pause, Play, Radio, VolumeX, X } from 'lucide-react'
import { useMissionAudio } from '../../outpost/sound'
import EquipmentPanel from '../../campaign/equipment/EquipmentPanel'
import type { Exercise } from '../../campaign/equipment/exercises'
import CinemaWorld, { ReadyFallback } from './CinemaWorld'
import { buildCinemaBeats, cinemaFlights, nasaRecovery, nextCinemaMission } from './CinemaTimeline'
import type { CinemaLaunchSegment, CinemaMission, CinemaQuality, CinemaSequence } from './CinemaTimeline'
import crew11 from './CinemaApollo11Crew.jpg'
import crew12 from './CinemaApollo12Crew.jpg'
import crew13 from './CinemaApollo13Crew.jpg'
import crew14 from './CinemaApollo14Crew.jpg'
import crew15 from './CinemaApollo15Crew.jpg'
import crew16 from './CinemaApollo16Crew.jpg'
import crew17 from './CinemaApollo17Crew.jpg'
import recoveryImage from './CinemaRecovery.jpg'
import './StoryCinema.css'

export type StoryCinemaProps = {
  sequence: CinemaSequence
  onDone: () => void
  onBack: () => void
  onRecovery?: () => void
  quality?: CinemaQuality
  replay?: boolean
  landing?: { x: number; z: number }
  mission?: CinemaMission
  nextMission?: Exclude<CinemaMission, 11>
  segment?: CinemaLaunchSegment
}

const portraits: Record<CinemaMission, string> = {
  11: crew11, 12: crew12, 13: crew13, 14: crew14, 15: crew15, 16: crew16, 17: crew17,
}

const ascentBreaker: Exercise = {
  type: 'sequence', layout: [1,2,0],
  steps: ['Find the recessed breaker', 'Seat the felt-tip pen in the opening', 'Push the breaker in and check with Houston'],
  instruction: 'The plastic knob broke off on Eagle. Put Aldrin’s three actions in order to arm the ascent engine.',
  note: 'A felt-tip pen fit the recessed breaker after the plastic knob broke. On later lunar modules, guards helped protect the breaker from being bumped.',
}

class CanvasBoundary extends Component<{ children: ReactNode; onReady: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    return this.state.failed ? <ReadyFallback onReady={this.props.onReady} /> : this.props.children
  }
}

export default function StoryCinema(props: StoryCinemaProps) {
  return <SequencePlayer key={`${props.sequence}-${props.mission ?? 11}-${props.nextMission ?? ''}-${props.segment ?? ''}`} {...props} />
}

function SequencePlayer({ sequence, onDone, onBack, onRecovery, quality = 'medium', replay = false, landing, mission = 11, nextMission, segment }: StoryCinemaProps) {
  const [index, setIndex] = useState(0)
  const [readyShot, setReadyShot] = useState('')
  const [paused, setPaused] = useState(false)
  const [pageHidden, setPageHidden] = useState(document.hidden)
  const [audio, setAudio] = useState(false)
  const [archive, setArchive] = useState(false)
  const [inspectingBreaker, setInspectingBreaker] = useState(false)
  const [ascentArmSet, setAscentArmSet] = useState(false)
  const reduced = useReducedMotion() ?? false
  const audioEffect = useMissionAudio(audio)
  const next = nextMission ?? nextCinemaMission(mission)
  const steps = useMemo(() => buildCinemaBeats(sequence, mission, next, segment), [sequence, mission, next, segment])
  const beat = steps[index]
  const cue = beat.cue
  const final = index === steps.length - 1
  const ready = readyShot === beat.shot
  const duration = beat.seconds ? beat.seconds * 1000 : null
  const runTime = useRef(0)
  const usedAction = useRef(false)
  const recordedRecovery = useRef(false)
  const archiveTrigger = useRef<HTMLButtonElement>(null)
  const archiveDialog = useRef<HTMLDialogElement>(null)
  const progressLine = useRef<HTMLDivElement>(null)
  const suspended = paused || pageHidden
  const flight = cinemaFlights[mission]
  const following = next ? cinemaFlights[next] : undefined
  const onscreen = beat.shot === 'next' && following ? following : flight
  const showCrew = beat.shot === 'pad'
  const showArchive = mission === 11 && beat.shot === 'recovery'
  const needsBreaker = mission === 11 && beat.shot === 'cabin' && !ascentArmSet
  const launchLabel = segment === 'launch' && mission === 12 ? 'Handle the lightning strikes' : 'Fly the approach'
  const skipLabel = sequence === 'return' ? 'Skip to debrief'
    : sequence === 'handoff' ? `Skip to Apollo ${next}`
    : mission === 13 ? 'Skip to the emergency'
    : segment === 'launch' && mission === 12 ? 'Skip to the lightning strikes'
    : 'Skip to lunar approach'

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
    if (!ready || beat.shot !== 'recovery' || recordedRecovery.current) return
    recordedRecovery.current = true
    onRecovery?.()
  }, [beat.shot, onRecovery, ready])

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
    const trigger = archiveTrigger.current
    dialog.showModal()
    return () => {
      dialog.close()
      trigger?.focus()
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
  return <main className={`story-cinema story-cinema--${beat.shot}`} data-cinema={sequence} data-shot={beat.shot} data-cinema-mission={onscreen.mission}>
    <div className="story-cinema-viewport" aria-hidden="true">
      <CanvasBoundary onReady={onReady}>
        <CinemaWorld shot={beat.shot} mission={onscreen.mission} paused={suspended || archive || inspectingBreaker} quality={quality} reduced={reduced} landing={landing} onReady={onReady} ascentArmSet={ascentArmSet} />
      </CanvasBoundary>
    </div>
    <div className="story-cinema-shade" aria-hidden="true" />
    <div className="story-cinema-grain" aria-hidden="true" />
    {ready && !reduced && <div className="story-cinema-cut" key={`cut-${beat.shot}`} aria-hidden="true" />}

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

    {beat.shot === 'timeline' && following && <div className="story-cinema-timeline" aria-label={beat.date}>
      <div><time>{flight.recovery.date}</time><strong>Apollo {mission}</strong><span>Pacific splashdown</span></div>
      <div className="story-cinema-track" aria-hidden="true"><div /><ArrowRight size={22} /></div>
      <div><time>{following.launch.date}</time><strong>Apollo {following.mission}</strong><span>Launch at Pad 39A</span></div>
    </div>}

    <section className="story-cinema-copy" aria-live="polite" aria-atomic="true" key={`copy-${beat.shot}`}>
      <div className="story-cinema-kicker">{beat.shot === 'recovery' ? 'Mission report' : sequence === 'handoff' || showCrew ? 'Story campaign' : `Apollo ${mission}`}</div>
      <h1>{beat.title}</h1>
      <p className="story-cinema-detail">{needsBreaker ? 'Eagle’s ascent-engine breaker is missing its knob. Find a way to close it before liftoff.' : beat.detail}</p>
      {showCrew && <div className="story-cinema-crew">
        <img src={portraits[onscreen.mission]} alt={`NASA portrait of the Apollo ${onscreen.mission} crew`} />
        <ul aria-label="Crew">{onscreen.crew.map(({ name, role }) => <li key={name}><strong>{name}</strong><span>{role}</span></li>)}</ul>
      </div>}
      {cue && <div className="story-cinema-caption"><Radio size={17} aria-hidden="true" /><div>
        <span>{cue.from} · Dramatized radio</span><p>{cue.text}</p>
      </div></div>}
      {label && <div className="story-cinema-actions">
        <button className="story-cinema-primary" onClick={needsBreaker ? () => setInspectingBreaker(true) : advance}>
          {needsBreaker ? 'Inspect the broken breaker' : label} <ArrowRight size={17} />
        </button>
        {showArchive && <button ref={archiveTrigger} className="story-cinema-quiet" onClick={() => setArchive(true)}>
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
        <a className="story-cinema-sources" href={showArchive ? nasaRecovery : sequence === 'return' ? flight.timeline : onscreen.overview}
          target="_blank" rel="noreferrer">NASA source</a>
      </div>
      <div className="story-cinema-transport">
        {duration && <button className="story-cinema-quiet" onClick={() => { setPaused(false); advance() }}>
          <span>{final ? launchLabel : 'Next scene'}</span> <ArrowRight size={16} />
        </button>}
        {!final && <button className="story-cinema-quiet" onClick={skip}>
          <span>{skipLabel}</span>
          <ChevronsRight size={17} />
        </button>}
      </div>
    </footer>

    {inspectingBreaker && <EquipmentPanel exercise={ascentBreaker} title="Eagle’s ascent engine" onClose={() => setInspectingBreaker(false)}
      onSolved={() => { setAscentArmSet(true); setInspectingBreaker(false); audioEffect('accept', .54) }} />}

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
