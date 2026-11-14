import { useEffect, useRef } from 'react'
import { ArrowRight, Check, Flag, House, LocateFixed, Sprout, Truck, Wind } from 'lucide-react'
import { baseChecks, fieldDays } from './operations'
import type { BaseCheck, firstDay } from './operations'

const icons = { oxygen: Wind, food: Sprout, habitat: House }

type Day = typeof firstDay

export function BaseReadiness({ day }: { day: Day }) {
  return <section className="base-readiness" aria-label="Crew supplies">
    <h3>Crew supplies</h3>
    {baseChecks.map(({ id, name }) => {
      const Icon = icons[id]
      return <div key={id}><Icon size={17} aria-hidden="true" /><span>{name}</span>
        <meter min={0} max={100} value={day.reserves[id]} aria-label={name}/>
        <strong>{day.reserves[id]}%</strong>
      </div>
    })}
  </section>
}

export function FutureGoal({ day, atSite, onCheck, onLeave, onRide, onLower, canRide, roverBroken, fallback, onTerminal }: {
  day: Day
  atSite: boolean
  fallback: boolean
  canRide: boolean
  roverBroken: boolean
  onCheck: (check: BaseCheck) => void
  onLeave: () => void
  onRide: () => void
  onLower: () => void
  onTerminal: () => void
}) {
  const job = fieldDays[day.index]
  const ready = day.checks.length === baseChecks.length
  return <section className="future-goal" aria-label="Today’s goal" key={day.index + day.phase}>
    <div className="day-progress" aria-label="Today’s steps">
      <span data-current={day.phase === 'prep'}><span>{day.phase === 'prep' ? '1' : <Check size={14}/>}</span> Crew check</span>
      <span data-current={day.phase === 'field'}><span>2</span> Field mission</span>
    </div>
    <h2>{day.phase === 'prep' ? 'Get your crew ready' : job.title}</h2>
    <p>{day.phase === 'prep' ? job.story : job.instruction}</p>
    {day.phase === 'prep' ? <>
      <div className="base-checks">
        {baseChecks.map(({ id, name, action, detail }) => {
          const Icon = icons[id]
          const complete = day.checks.includes(id)
          return <button className="base-check" disabled={complete} key={id} onClick={() => onCheck(id)}>
            <span className="base-check-icon"><Icon size={19} aria-hidden="true"/></span>
            <span><small>{name}</small><strong>{action}</strong><span>{detail}</span></span>
            <span className="base-check-state">{complete ? <><Check size={16}/> <span>Ready</span></> : <ArrowRight size={17} aria-hidden="true"/>}</span>
          </button>
        })}
      </div>
      <div className="future-actions">
        <span role="status">{ready ? 'Crew ready. One field mission is cleared.' : `${day.checks.length} of 3 crew checks done`}</span>
        <button className="primary-button" disabled={!ready} onClick={onLeave}>See today’s mission <ArrowRight size={17}/></button>
      </div>
    </> : <div className="field-launch">
      <div className="field-destination"><Flag size={19} aria-hidden="true"/><span><strong>Today’s discovery</strong><span>{job.reward}</span></span></div>
      {fallback ? <button className="primary-button" onClick={onTerminal}>Open field terminal <ArrowRight size={17}/></button> : atSite ?
        <button className="primary-button" onClick={onLower}><LocateFixed size={17}/> Find the terminal</button> : <div className="future-actions">
          {canRide && <button className="primary-button" onClick={onRide}><Truck size={18}/> Ride with the crew</button>}
          <button className="secondary-button" onClick={onLower}>{roverBroken ? 'Go to the rover for repairs' : canRide ? 'I’ll drive the rover' : 'Back to the rover'}</button>
        </div>}
    </div>}
  </section>
}

export function BaseDayRecap({ day, onNext, onMenu }: { day: Day; onNext: () => void; onMenu: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  const job = fieldDays[day.index]
  const done = day.index + 1 === fieldDays.length
  return <dialog className="base-day-recap" ref={dialog} aria-labelledby="base-day-title" onCancel={event => event.preventDefault()}>
    <div className="base-day-card">
      <span className="base-day-emblem"><Flag size={31} aria-hidden="true"/></span>
      <p className="base-day-number">{done ? 'Future Base' : `Day ${day.index + 1} complete`}</p>
      <h2 id="base-day-title">{done ? 'Outpost established!' : `${job.reward} secured!`}</h2>
      <p>{job.result} The crew is back at base.</p>
      <div className="discovery-list" aria-label={`${day.index + 1} of ${fieldDays.length} discoveries recovered`}>
        {fieldDays.map((item, index) => <span key={item.reward} data-found={index <= day.index}>
          {index <= day.index ? <Check size={15} aria-hidden="true"/> : <Flag size={15} aria-hidden="true"/>} {item.reward}
        </span>)}
      </div>
      <button className="primary-button" onClick={done ? onMenu : onNext}>{done ? 'Return to main menu' : `Start Day ${day.index + 2}`} <ArrowRight size={17}/></button>
    </div>
  </dialog>
}
