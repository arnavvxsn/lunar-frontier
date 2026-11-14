import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, Check, Circle, Crosshair, Flag, Minus, Plus, X } from 'lucide-react'
import { dialStep, dialValue, fieldData } from './catalog'
import type { Task } from './catalog'
import { TASK_POWER_SAVINGS } from '../mission'
import './tasks.css'

type Status = 'playing' | 'complete'

export default function StationTask({ task, alreadyComplete, onComplete, onClose, onSound, fieldMission = false, reward = `+${TASK_POWER_SAVINGS} power in this shift’s forecast` }: {
  onSound?: (kind: 'scan' | 'accept') => void
  fieldMission?: boolean; reward?: string; task: Task; alreadyComplete: boolean; onComplete: () => void; onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [value, setValue] = useState(task.kind === 'aim' ? task.start : 0)
  const [switches, setSwitches] = useState<ReadonlySet<number>>(() => new Set())
  const [sequence, setSequence] = useState<number[]>([])
  const [channel,setChannel] = useState<number | null>(null)
  const [sorted,setSorted] = useState<Record<number,boolean>>({})
  const [rock,setRock] = useState<number | null>(null)
  const [cell, setCell] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [status, setStatus] = useState<Status>(alreadyComplete ? 'complete' : 'playing')
  const data = fieldData[task.data]

  useEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
    heading.current?.focus()
    return () => element?.close()
  }, [])

  useEffect(() => {
    if (status === 'complete') heading.current?.focus()
  }, [status])

  function submit() {
    const ready = task.kind === 'aim' ? value === task.target
      : task.kind === 'switches' ? task.switches.every((item, index) => switches.has(index) === item.target)
        : task.kind === 'sequence' ? sequence.length === task.order.length
          : task.kind === 'samples' ? rock !== null && task.rocks[rock].clean
            : task.kind === 'signal' ? channel !== null && task.channels[channel].pulses.every((pulse,i)=>pulse===task.cadence[i])
              : task.kind === 'sort' ? task.batches.every((batch,i)=>sorted[i]===batch.keep) : cell === task.goal

    if (!ready) {
      const clue = task.kind === 'aim' ? (value < task.target ? 'Go a little higher.' : 'Go a little lower.')
        : task.kind === 'switches' ? 'Check the instruction and try changing a switch.'
          : task.kind === 'sequence' ? fieldMission ? 'Run all four controls in the order shown.' : 'Connect every part in the order shown above.'
            : task.kind === 'sort' ? 'Sort every batch. Only ice and ice-bearing regolith go into the water collector.'
              : task.kind === 'signal' ? 'Check the order and height of every pulse.'
                : task.kind === 'samples' ? 'Read the inspection notes and match the item to your objective.' : 'Reach the marked finish first.'
      setFeedback(clue)
      return
    }
    setFeedback('')
    setStatus('complete')
    onSound?.('accept')
    onComplete()
  }

  function step(index: number) {
    if (task.kind !== 'sequence' || sequence.includes(index)) return
    if (task.order[sequence.length] === index) {
      onSound?.('scan')
      setSequence(previous => [...previous, index])
      setFeedback('')
    } else {
      setFeedback(`Next step: ${task.steps[task.order[sequence.length]]}.`)
    }
  }

  function move(index: number) {
    if (task.kind !== 'route' || index === cell) return
    const neighbors = Math.abs(index % 4 - cell % 4) + Math.abs(Math.floor(index / 4) - Math.floor(cell / 4)) === 1
    if (!neighbors || task.blocked.includes(index)) {
      setFeedback(!neighbors ? 'Move to a square directly next to the crew.' : 'That square is unsafe. Follow the marked route.')
      return
    }
    setFeedback('')
    setCell(index)
  }

  const reading = task.kind === 'aim' ? Math.max(0, Math.round(100 - Math.abs(value - task.target) / task.max * 170)) : 0

  return <dialog className="station-task" ref={dialog} aria-labelledby="station-task-name" onCancel={event => {
    event.preventDefault()
    onClose()
  }}>
    <div className="task-window">
      <div className="task-header">
        <div>
          <p className="eyebrow">{fieldMission ? 'Field mission' : 'Shift task'}{status === 'complete' ? ' · complete' : ''}</p>
          <h2 id="station-task-name" ref={heading} tabIndex={-1}>{status === 'complete' ? 'Task complete!' : task.title}</h2>
        </div>
        <button className="icon-button" onClick={onClose} aria-label="Close task"><X size={21} aria-hidden="true" /></button>
      </div>

      {status === 'complete' ? <div className="task-complete">
        <Check size={22} aria-hidden="true" />
        <div><strong>{task.title}</strong><p>{task.result}</p><strong>{reward}</strong></div>
      </div> : <>
        <p className="task-instruction">{task.instruction}</p>
        <div className={`task-console task-${task.kind}`}>
          {task.kind === 'aim' && <>
            <div className={`task-dial-visual ${task.unit === ' s' ? 'radio' : ''}`} aria-hidden="true">
              {task.unit === ' s'
                ? <><span>Moon</span><div><i style={{ left: `${value / task.max * 100}%` }} /></div><span>Earth</span></>
                : <><span className="training-sun" /><span className="panel-mast" />
                  <span className="training-panel" style={{ transform: `translate(-50%, -50%) rotate(${-value}deg)` }} /></>}
            </div>
            <div className="task-dial-heading">
              <div><strong>{dialValue(task, value)}</strong><span>Current setting</span></div>
              <div><strong>{reading}%</strong><span>{task.signal}</span></div>
            </div>
            <div className="task-dial-controls">
              <button type="button" aria-label={task.controls[0]} onClick={() => { setValue(old => Math.max(0, old - dialStep(task))); setFeedback('') }}><Minus size={19} aria-hidden="true" /></button>
              <input type="range" min={0} max={task.max} step={dialStep(task)} value={value} aria-label="Adjust setting"
                aria-valuetext={dialValue(task, value)} onChange={event => { setValue(Number(event.target.value)); setFeedback('') }} />
              <button type="button" aria-label={task.controls[1]} onClick={() => { setValue(old => Math.min(task.max, old + dialStep(task))); setFeedback('') }}><Plus size={19} aria-hidden="true" /></button>
            </div>
            <div className="task-signal" role="meter" aria-label={task.signal} aria-valuemin={0} aria-valuemax={100} aria-valuenow={reading}>
              <span style={{ width: `${reading}%` }} />
            </div>
          </>}
          {task.kind === 'switches' && task.switches.map((item, index) => <button key={item.label} type="button" className="task-control"
            aria-pressed={switches.has(index)} onClick={() => {
              onSound?.('scan')
              setSwitches(previous => {
                const next = new Set(previous)
                if (next.has(index)) next.delete(index)
                else next.add(index)
                return next
              })
              setFeedback('')
            }}>
            <span><strong>{item.label}</strong><small>{item.readout}</small></span><span className="task-indicator">{switches.has(index) ? 'On' : 'Off'}</span>
          </button>)}
          {task.kind === 'sequence' && task.steps.map((name, index) => <button key={name} type="button" className="task-control" disabled={sequence.includes(index)} onClick={() => step(index)}>
            <span><strong>{name}</strong></span><span className="task-indicator">{sequence.includes(index) ? `Step ${sequence.indexOf(index) + 1}` : fieldMission ? 'Run' : 'Connect'}</span>
          </button>)}
          {task.kind === 'sort' && task.batches.map((batch,i)=><div className="task-sorting" key={batch.label}>
            <strong>{batch.label}</strong><div><button type="button" aria-label={`Collect ${batch.label}`} aria-pressed={sorted[i]===true} onClick={()=>{setSorted({...sorted,[i]:true});setFeedback('')}}>Collect</button>
            <button type="button" aria-label={`Discard ${batch.label}`} aria-pressed={sorted[i]===false} onClick={()=>{setSorted({...sorted,[i]:false});setFeedback('')}}>Discard</button></div>
          </div>)}
          {task.kind === 'signal' && <div className="task-signals"><div className="signal-reference"><strong>Sent from Shackleton</strong><Pulse pulses={task.cadence}/></div>
            {task.channels.map((item,i)=><button key={item.name} type="button" className="task-control" aria-pressed={channel===i} onClick={()=>{setChannel(i);setFeedback('');onSound?.('scan')}}><strong>{item.name}</strong><Pulse pulses={item.pulses}/></button>)}
          </div>}
          {task.kind === 'samples' && <>
            <div className="task-samples" role="group" aria-label="Items to inspect">{task.rocks.map((item,index)=><button type="button" key={item.label} className="task-control" aria-pressed={rock===index} onClick={()=>{setRock(index);setFeedback('');onSound?.('scan')}}><span className={`sample-silhouette sample-shape-${index}`} aria-hidden="true"/><strong>{item.label}</strong></button>)}</div>
            <p role="status">{rock===null?'Choose an item to inspect.':task.rocks[rock].reading}</p>
          </>}
          {task.kind === 'route' && <>
            <div className="task-route" role="group" aria-label="Task route">
              {task.cells.map((name, index) => <button key={index} type="button" className={task.blocked.includes(index) ? 'exposed' : ''}
                aria-label={`Row ${Math.floor(index / 4) + 1}, column ${index % 4 + 1}, ${name}${cell === index ? ', crew here' : ''}`}
                aria-current={cell === index ? 'location' : undefined} onClick={() => move(index)}>
                {cell === index ? <Crosshair size={17} aria-hidden="true" /> : index === task.goal ? <Flag size={17} aria-hidden="true" /> : <Circle size={13} aria-hidden="true" />}
                {name}
              </button>)}
            </div>
            <p className="task-coordinate" role="status">Position · Row {Math.floor(cell / 4) + 1}, column {cell % 4 + 1}</p>
          </>}
        </div>
        <p className="task-feedback" role="status">{feedback}</p>
      </>}

      <details className="task-science">
        <summary>NASA field reading <strong>{data.value}</strong></summary>
        {task.data === 'illumination' && <figure className="task-map">
          <img src={`${import.meta.env.BASE_URL}mission/lro-illumination.jpg`} width={1214} height={1214} alt="Black-and-white NASA illumination map with a dark Shackleton crater floor and lighter surrounding ridges" />
          <figcaption>NASA / GSFC / Arizona State University</figcaption>
        </figure>}
        <p>{data.note} <a href={data.source.url} target="_blank" rel="noreferrer">{data.source.title} <ArrowUpRight size={13} aria-hidden="true" /></a></p>
      </details>

      <div className="task-footer">
        {status === 'playing' && <span>{reward}</span>}
        {status === 'complete'
          ? <button className="primary-button" onClick={onClose}>Return to the mission <ArrowRight size={17} aria-hidden="true" /></button>
          : <button className="primary-button" onClick={submit}>{task.kind === 'samples' ? 'Collect item' : fieldMission && task.kind === 'sort' ? 'Send to collector' : fieldMission ? 'Secure core' : 'Check setup'} <Check size={17} aria-hidden="true" /></button>}
      </div>
    </div>
  </dialog>
}

function Pulse({ pulses }: { pulses: readonly number[] }) {
  return <span className="task-pulse" aria-label={pulses.join(', ')}>{pulses.map((pulse,i)=><i key={i} style={{height:pulse*9}}/>)}</span>
}
