import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Radio, ShieldAlert } from 'lucide-react'
import { durationLabel, secondsLeft } from '../weather/clock'
import type { Station } from './views'
import './dispatch.css'

export type Dispatch = {
  kind: 'warning' | 'storm' | 'contact' | 'loss' | 'action' | 'ride'
  station: Station
  kicker: string
  title: string
  message: string
}

export function DispatchOverlay({ dispatch, onEnd }: { dispatch: Dispatch; onEnd: () => void }) {
  const skip = useRef<HTMLButtonElement>(null)
  useEffect(() => { skip.current?.focus({ preventScroll: true }) }, [dispatch])
  return <div className={`mission-dispatch dispatch-${dispatch.kind}`} aria-label={dispatch.title} role="region">
    <div className="dispatch-copy" role="status">
      <p><Radio size={16} aria-hidden="true" />{dispatch.kicker}</p>
      <h2>{dispatch.title}</h2>
      <div>{dispatch.message}</div>
    </div>
    <button type="button" ref={skip} onClick={onEnd}>{dispatch.kind === 'warning' ? 'Start countdown' : dispatch.kind === 'ride' ? 'Hop out at the site' : 'Continue'} <ArrowRight size={16} aria-hidden="true" /><kbd>Esc</kbd></button>
  </div>
}

function useStormSeconds(deadline: number) {
  const [seconds, setSeconds] = useState(() => secondsLeft(deadline))
  useEffect(() => {
    const sync = () => setSeconds(secondsLeft(deadline))
    sync()
    const interval = window.setInterval(sync, 200)
    return () => window.clearInterval(interval)
  }, [deadline])
  return seconds
}

export function TabletStormTime({ deadline }: { deadline: number }) {
  const seconds = useStormSeconds(deadline)
  return <div className="tablet-storm-time"><span>Solar storm in <strong role="timer" aria-label="Time until solar storm">{durationLabel(seconds)}</strong></span><span>Confirm a crew order before the window closes.</span></div>
}

export function StormClock({ deadline, onBriefing }: { deadline: number; onBriefing: () => void }) {
  const seconds = useStormSeconds(deadline)
  return <div className={`storm-clock${seconds <= 12 ? ' urgent' : ''}`}>
    <ShieldAlert size={21} aria-hidden="true" />
    <div><span>Solar storm in</span><strong role="timer" aria-label="Time until solar storm">{durationLabel(seconds)}</strong></div>
    <button onClick={onBriefing}>Crew orders <kbd>T</kbd></button>
  </div>
}
