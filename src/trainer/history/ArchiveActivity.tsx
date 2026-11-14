import { ArrowLeft, ArrowRight, Check, Crosshair, RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { HistoryTask } from './chapters'

const aimAngles = [-134, -90, -51, 0, 39]

function allMatch(values: number[], target: number[]) {
  return values.length === target.length && target.every((value,i) => values[i] === value)
}

export default function ArchiveActivity({ task, timeLeft, completed, onCorrect, onNext, onCue }: {
  task: HistoryTask; timeLeft: number | null; completed: boolean
  onCorrect: () => void; onNext: () => void; onCue: (accepted: boolean) => void
}) {
  const [picks, setPicks] = useState<number[]>(task.kind === 'circuit' ? task.initial ?? [] : [])
  const [dial, setDial] = useState(1)
  const [feedback, setFeedback] = useState('')
  const [arrived, setArrived] = useState<number[]>([])
  const [attempts, setAttempts] = useState(0)
  const timeExpired = timeLeft === 0 && !completed
  const locked = completed || timeExpired
  const cost = task.kind === 'circuit' ? picks.reduce((sum,i) => sum + task.watts[i],0) : 0
  const ready = task.kind === 'recall' ? arrived.length === task.crew.length : task.kind === 'aim' || task.kind === 'order' && picks.length === task.labels.length ||
    task.kind === 'match' && task.rows.every((_,i) => (picks[i] ?? -1) >= 0) ||
    task.kind !== 'order' && task.kind !== 'match' && picks.length > 0

  useEffect(() => {
    if (task.kind !== 'recall' || picks.length === arrived.length || locked) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const timer = window.setTimeout(() => setArrived(picks),0)
      return () => window.clearTimeout(timer)
    }
    const timer = window.setTimeout(() => {
      setArrived(picks)
    }, 470)
    return () => window.clearTimeout(timer)
  }, [task, picks, locked, arrived.length])

  function submit() {
    if (locked || !ready) return
    const correct = task.kind === 'aim' ? dial === task.correct
      : task.kind === 'circuit' ? cost <= task.budget && task.required.every(i => picks.includes(i))
      : task.kind === 'match' || task.kind === 'order' ? allMatch(picks,task.correct) : task.kind === 'recall' || picks[0] === task.correct
    onCue(correct)
    if (correct) {
      setFeedback('')
      onCorrect()
    } else {
      setAttempts(previous => previous + 1)
      setFeedback(task.clue)
    }
  }

  function setOne(index: number) { setPicks([index]); setFeedback('') }
  const angle = aimAngles[dial]
  const target = (direction:number) => [97+Math.cos(direction*Math.PI/180)*70,100+Math.sin(direction*Math.PI/180)*70]

  return <article className="archive-console" aria-label="Mission tablet">
    <div className="console-intro"><div><p className="history-label">Mission tablet</p><h2>{task.title}</h2></div>
      {timeLeft !== null && !completed && <div className={timeLeft<=10?'console-timer urgent':'console-timer'}>Time left<strong role="timer" aria-label="Seconds remaining">{timeLeft}s</strong></div>}
    </div>
    <p className="console-instructions">{task.instruction}</p>
    <fieldset className="console-work" disabled={locked}>
      <legend className="history-visually-hidden">{task.title}</legend>
      {task.kind==='recall' && <>
        <div className="recall-board" aria-hidden="true">
          {task.crew.map((member,i)=><div key={member.name} data-moving={picks.includes(i)}><i/></div>)}
          <strong>Shelter</strong>
        </div>
        <p className="recall-status" aria-live="polite">{arrived.length} / {task.crew.length} inside</p>
        {task.crew.map((member,i)=><button type="button" className="console-option order-row recall-member" key={member.name} disabled={picks.includes(i)}
          onClick={()=>{setPicks(previous=>[...previous,i]);setFeedback('')}}>
          <strong>Radio {member.name.toLowerCase()}<small>{member.site} · {member.route}</small></strong>
          <span>{arrived.includes(i) ? 'Inside' : picks.includes(i) ? 'Moving' : 'Call back'}</span>
        </button>)}
      </>}
      {task.kind==='choice' && task.options.map((item,i)=><button type="button" className="console-option" key={item.label}
        aria-pressed={picks[0]===i} onClick={()=>setOne(i)}><strong>{item.label}</strong>{item.detail && <small>{item.detail}</small>}</button>)}
      {task.kind==='plot' && <div className="console-plot">
        <p className="plot-key"><span>Before</span><span>After</span><small>Practice scale</small></p>
        {task.labels.map((label,i)=><button key={label} className="console-option plot-row" type="button" aria-pressed={picks[0]===i}
          onClick={()=>setOne(i)} aria-label={`${label}, before ${task.before[i]}, after ${task.after[i]}`}>
          <strong>{label}</strong><span aria-hidden="true" className="plot-pair">
            <span style={{width:`${100*task.before[i]/Math.max(...task.before,...task.after)}%`}}>{task.before[i]}</span>
            <span style={{width:`${100*task.after[i]/Math.max(...task.before,...task.after)}%`}}>{task.after[i]}</span>
          </span>
        </button>)}
      </div>}
      {task.kind==='match' && task.rows.map((row,i)=><label key={row} className="match-row">
        <strong>{row}</strong>
        <select aria-label={row} value={picks[i] ?? -1} onChange={event=>{
          const next = [...picks]
          next[i] = Number(event.target.value)
          setPicks(next);setFeedback('')
        }}>
          <option value={-1} disabled>Choose a match</option>
          {task.labels.map((name,j)=><option key={name} value={j}>{name}</option>)}
        </select>
      </label>)}
      {task.kind==='order' && <>
        {task.labels.map((label,i)=><button className="console-option order-row" type="button" key={label} disabled={picks.includes(i)} onClick={()=>{
          setPicks(previous=>[...previous,i]);setFeedback('')
        }}><strong>{label}</strong><span>{picks.includes(i) ? `Step ${picks.indexOf(i)+1}` : 'Add'}</span></button>)}
        <button className="console-reset" type="button" disabled={!picks.length} onClick={()=>{setPicks([]); setFeedback('')}}><RotateCcw size={15}/> Reset order</button>
      </>}
      {task.kind==='circuit' && <>
        <div className="power-budget" aria-live="polite"><span>{cost} / {task.budget} units used</span>
          <meter aria-label="Backup power used" min={0} max={task.budget} value={Math.min(cost,task.budget)}/>{cost>task.budget && <strong>Over capacity</strong>}</div>
        {task.switches.map((label,i)=><button className="console-option order-row" type="button" key={label} aria-pressed={picks.includes(i)}
          onClick={()=>{setPicks(previous=>previous.includes(i)?previous.filter(pick=>pick!==i):[...previous,i]);setFeedback('')}}>
          <strong>{label}</strong><span>{task.watts[i]} units · {picks.includes(i)?'On':'Off'}</span></button>)}
      </>}
      {task.kind==='aim' && <div className="console-aim">
        <svg viewBox="0 0 194 129" aria-hidden="true">
          <circle cx="97" cy="100" r="70" fill="#111e27" stroke="#37535d"/>
          <path d="M25 100h146M97 30v80" stroke="#36535a"/>
          <line x1="97" y1="100" x2={target(aimAngles[task.correct])[0]} y2={target(aimAngles[task.correct])[1]} stroke="#ecba78" strokeWidth="5" strokeDasharray="4 5"/>
          <line x1="97" y1="100" x2={target(angle)[0]} y2={target(angle)[1]} stroke="#85dfd1" strokeLinecap="round" strokeWidth="3"/>
          <circle cx="97" cy="100" r="9" fill="#8de0d0"/>
        </svg>
        <div className="aim-control">
          <button aria-label="Aim left" type="button" disabled={dial===0} onClick={()=>setDial(dial-1)}><ArrowLeft size={18}/></button>
          <label><input type="range" min={0} max={task.labels.length-1} value={dial} onChange={event=>{setDial(Number(event.target.value));setFeedback('')}} aria-label="Sensor direction" aria-valuetext={task.labels[dial]}/><strong>{task.labels[dial]}</strong></label>
          <button aria-label="Aim right" type="button" disabled={dial===task.labels.length-1} onClick={()=>setDial(dial+1)}><ArrowRight size={18}/></button>
        </div>
      </div>}
    </fieldset>
    {completed ? <div className="console-result" role="status"><Check size={19}/>{task.success}</div>
      : <p className={feedback?'console-feedback':'console-helper'} role="status">
        {timeExpired ? 'The window closed. Retry with the same setup or switch to Training.' : feedback || (attempts ? 'Try again when you’re ready.' : '')}
      </p>}
    {!timeExpired && <button type="button" className="archive-primary" disabled={!ready && !completed} onClick={completed?onNext:submit}>
      {completed ? 'Continue' : task.kind === 'aim' ? 'Send sighting' : task.kind === 'circuit' ? 'Apply power' : task.kind === 'recall' ? 'Seal shelter' : 'Check work'}
      {completed ? <ArrowRight size={18}/> : <Crosshair size={17}/>}
    </button>}
  </article>
}
