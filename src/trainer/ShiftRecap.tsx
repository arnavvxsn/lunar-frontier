import { useEffect, useRef } from 'react'
import { ArrowRight, ArrowUpRight, BatteryCharging, BookOpen, Check, FlaskConical, RotateCcw, Shield, TriangleAlert, Wind } from 'lucide-react'
import { scenarios, shifts, TARGET_SAMPLES } from './mission'
import type { Mission, Outcome, Source } from './mission'
import './shift-recap.css'

const meters = [
  { id: 'power', label: 'Power', icon: BatteryCharging },
  { id: 'oxygen', label: 'Oxygen', icon: Wind },
  { id: 'safety', label: 'Crew safety', icon: Shield },
] as const

const number = (value: number) => String(value).padStart(2, '0')
const change = (value: number) => value > 0 ? `+${value}` : value < 0 ? `−${-value}` : 'No change'

export default function ShiftRecap({ mission, outcome, open, onReplay, onContinue, source }: {
  source?: Source; mission: Mission; outcome: Outcome; open: boolean; onReplay: () => void; onContinue: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const scenario = scenarios[mission.scenario]
  const completed = mission.log.length
  const shift = shifts[outcome.shift]
  const lessonSource = source ?? shift.source
  const next = outcome.status === 'active' ? shifts[scenario.order[completed]] : null
  const recalled = !!outcome.alert
  const StatusIcon = recalled ? TriangleAlert : Check
  const contact = outcome.shift === 'radio' && !recalled
  const samples = contact ? outcome.sent : mission.samples

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) {
      element.showModal()
      heading.current?.focus()
    } else if (!open && element.open) {
      element.close()
    }
  }, [open])

  return <dialog ref={dialog} className="shift-recap" aria-labelledby="shift-recap-title" onCancel={event => {
    event.preventDefault()
    onReplay()
  }}>
    <div className="recap-shell">
      <header className="recap-header">
        <span>Shackleton Outpost / {scenario.title}</span>
        <ol className="recap-progress" aria-label={`Shift ${completed} of ${scenario.order.length}`}>
          {scenario.order.map((id, index) => <li key={id} className={index < completed ? 'done' : undefined} aria-current={index + 1 === completed ? 'step' : undefined}>
            <span className="recap-sr-only">{shifts[id].title}{index + 1 === completed ? ' · current' : ''}</span>
          </li>)}
        </ol>
        <span>{number(completed)} / {number(scenario.order.length)} shifts</span>
      </header>

      <div className="recap-body">
        <div className={`recap-symbol${recalled ? ' recalled' : ''}`}><StatusIcon size={31} aria-hidden="true" /></div>
        <p className="recap-kicker">Shift {number(completed)} · {shift.title}</p>
        <h2 tabIndex={-1} ref={heading} id="shift-recap-title">{outcome.lostCrew ? 'Crew lost.' : recalled ? 'Shift ended.' : 'Shift complete!'}</h2>
        <h3>{outcome.title}</h3>
        <p className="recap-outcome">{outcome.message}</p>

        <div className="recap-meters" aria-label="Outpost reserves after this shift">
          {meters.map(({ id, label, icon: Icon }) => {
            const value = outcome.resources[id]
            const delta = outcome.delta[id]
            return <div className={`recap-meter recap-${id}`} key={id}>
              <div className="recap-meter-name"><Icon aria-hidden="true" size={16} />{label}</div>
              <div className="recap-value"><strong>{value}</strong><span>/ 100</span></div>
              <div className="recap-track" role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
                <span style={{ width: `${value}%` }} />
              </div>
              <span className={`recap-change${delta < 0 ? ' lower' : delta > 0 ? ' higher' : ''}`}>{change(delta)}{delta !== 0 ? ' this shift' : ''}</span>
            </div>
          })}
        </div>

        <div className="recap-detail">
          <div><FlaskConical aria-hidden="true" size={18} /><p><strong>{contact ? 'Samples sent' : 'Samples collected'} · {samples} / {TARGET_SAMPLES} needed</strong>
            {outcome.samples > 0 && <span>+{outcome.samples} this shift</span>}
            {outcome.taskSavings > 0 && <span>Station task saved {outcome.taskSavings} power in this shift’s budget</span>}
            {outcome.landerSupport > 0 && <span>Lander backup supplied {outcome.landerSupport} power during the alert</span>}
            {outcome.impactNotes?.map(note => <span key={note}>{note}</span>)}
            {outcome.shield && <span>Shelter reinforced</span>}
            {outcome.crop && <span>Fresh greens are ready for the repair shift</span>}
          </p></div>
          <div><BookOpen aria-hidden="true" size={18} /><p><strong>Mission science</strong><span>{shift.lesson}</span>
            <a href={lessonSource.url} target="_blank" rel="noreferrer">{lessonSource.title} <ArrowUpRight size={13} aria-hidden="true" /></a>
          </p></div>
        </div>

        <div className="recap-footer">
          <button className="recap-replay" onClick={onReplay}><RotateCcw size={16} aria-hidden="true" /> Back to outpost</button>
          <div className="recap-next">
            {next && <span>Up next · {next.title}</span>}
            <button className="recap-continue" onClick={onContinue}>{next ? 'Next shift' : 'View debrief'} <ArrowRight size={18} aria-hidden="true" /></button>
          </div>
        </div>
      </div>
    </div>
  </dialog>
}
