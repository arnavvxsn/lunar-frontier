import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Camera, Check, ChevronRight, Crosshair, Hammer, Link2, SlidersHorizontal } from 'lucide-react'
import type { ActivityScale, EvaActivity } from './evaActivities'

type Props = {
  task: EvaActivity
  label: string
  value: number
  disabled: boolean
  onAdjust: (value: number) => void
  onProgress: (progress: number) => void
  onFinish: () => void
  onTool: (success: boolean) => void
}

function InstrumentScale({ scale, value, disabled, onAdjust }: Pick<Props, 'value' | 'disabled' | 'onAdjust'> & { scale: ActivityScale }) {
  const percent = (n: number) => (n - scale.min) / (scale.max - scale.min) * 100
  const inRange = value >= scale.lower && value <= scale.upper
  return <label className="eva-tool-scale">
    <span><b>{scale.label}</b><output data-ready={inRange}>{value}{scale.unit} · {inRange ? 'In range' : 'Adjust'}</output></span>
    <span className="eva-tool-gauge" aria-hidden="true">
      <i className="eva-tool-target" style={{ left: `${percent(scale.lower)}%`, width: `${percent(scale.upper) - percent(scale.lower)}%` }}/>
      <i className="eva-tool-needle" style={{ left: `${percent(value)}%` }}/>
    </span>
    <input type="range" step="1" min={scale.min} max={scale.max} value={value} disabled={disabled}
      aria-label={scale.label} aria-valuetext={`${value}${scale.unit ?? ''}, ${inRange ? 'in range' : 'adjust'}`}
      onChange={event => onAdjust(event.currentTarget.valueAsNumber)}/>
  </label>
}

function HoldTool({ label, disabled, onProgress, onFinish, onTool, task }: Pick<Props, 'label' | 'disabled' | 'onProgress' | 'onFinish' | 'onTool'> & {
  task: Extract<EvaActivity,{kind:'hold'}>
}) {
  const [progress, setProgress] = useState(0)
  const frame = useRef(0)
  const active = useRef(false)
  const enabled = useRef(!disabled)
  useLayoutEffect(() => { enabled.current = !disabled }, [disabled])

  const cancel = useCallback(() => {
    if (!active.current) return
    active.current = false
    cancelAnimationFrame(frame.current)
    setProgress(0)
    onProgress(0)
  }, [onProgress])

  useEffect(() => {
    window.addEventListener('blur', cancel)
    return () => {
      window.removeEventListener('blur', cancel)
      cancelAnimationFrame(frame.current)
    }
  }, [cancel])

  function start() {
    if (disabled || active.current) return
    active.current = true
    const began = performance.now()
    onTool(true)
    const tick = (now: number) => {
      if (!active.current) return
      if (!enabled.current) { cancel(); return }
      const fraction = Math.min(1, (now - began) / task.duration)
      setProgress(fraction)
      onProgress(fraction)
      if (fraction >= 1) {
        active.current = false
        onFinish()
      } else frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }

  return <>
    <div className="eva-tool-progress">
      <span>{task.active}<strong>{Math.round(progress * 100)}%</strong></span>
      <progress aria-label={task.active} max={1} value={progress}/>
    </div>
    <button type="button" className="eva-action eva-scoop" disabled={disabled}
      onContextMenu={event => event.preventDefault()}
      onPointerDown={event => {
        if (event.button !== 0) return
        event.preventDefault()
        event.currentTarget.focus()
        event.currentTarget.setPointerCapture(event.pointerId)
        start()
      }} onPointerUp={cancel} onPointerCancel={cancel} onLostPointerCapture={cancel}
      onKeyDown={event => {
        if (event.key !== ' ' && event.key !== 'Enter') return
        event.preventDefault()
        start()
      }} onKeyUp={event => {
        if (event.key !== ' ' && event.key !== 'Enter') return
        event.preventDefault()
        cancel()
      }} onBlur={cancel}>{label}</button>
  </>
}

export default function EvaWorkbench({ task, label, value, disabled, onAdjust, onProgress, onFinish, onTool }: Props) {
  const [note, setNote] = useState('')
  const [count, setCount] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [paired, setPaired] = useState<number[]>([])
  const [switches, setSwitches] = useState(() => task.kind === 'switches' ? task.controls.map(control => control.initial) : [])
  const nextPress = useRef(0)
  const scale = 'scale' in task ? task.scale : undefined
  const inRange = !scale || value >= scale.lower && value <= scale.upper
  const Icon = task.kind === 'frame' ? Camera : task.kind === 'pair' ? Link2 : task.kind === 'press' ? Hammer : SlidersHorizontal
  const steps = task.kind === 'sequence' ? task.order : []
  const sequenceReady = count === steps.length
  const pairReady = task.kind === 'pair' && paired.length === task.items.length
  const strikeReady = task.kind === 'press' && count === task.count
  const switchesReady = task.kind === 'switches' && task.controls.every((control,index) => control.target === switches[index])

  function feedback(message: string) {
    setNote(message)
    onTool(!message)
  }

  function runStep(index: number) {
    if (task.kind !== 'sequence') return
    if (index !== count) { feedback(task.retry); return }
    setCount(count + 1)
    onProgress((count + 1) / task.order.length)
    feedback('')
  }

  function connect(index: number) {
    if (task.kind !== 'pair' || selected === null || paired.includes(index)) return
    if (selected !== index) { feedback(task.retry); return }
    setPaired([...paired, index])
    setSelected(null)
    feedback('')
  }

  function strike() {
    if (task.kind !== 'press' || strikeReady || performance.now() < nextPress.current) return
    const next = count + 1
    nextPress.current = performance.now() + 270
    setCount(next)
    onProgress(next / task.count)
    onTool(true)
  }

  function choose(error?: string) {
    if (error) feedback(error)
    else onFinish()
  }

  const ready = task.kind === 'sequence' ? sequenceReady : task.kind === 'pair' ? pairReady : task.kind === 'press' ? strikeReady : task.kind === 'switches' ? switchesReady : inRange
  return <fieldset className="eva-workbench" data-activity={task.kind} disabled={disabled}>
    <legend><Icon size={14} aria-hidden="true"/>{label}</legend>
    {scale && <InstrumentScale scale={scale} value={value} disabled={disabled} onAdjust={onAdjust}/>}
    {task.kind === 'frame' && <div className="eva-viewfinder-guide" role="status">
      <Crosshair size={16}/>{inRange ? 'Subject framed' : 'Move the slider until the subject is framed'}
    </div>}
    {task.kind === 'adjust' && <p className="eva-tool-status" role="status">{inRange ? task.success : 'Move the indicator into the marked band.'}</p>}
    {task.kind === 'hold' && <HoldTool task={task} label={label} disabled={disabled || !inRange} onProgress={onProgress} onFinish={onFinish} onTool={onTool}/>}
    {task.kind === 'choice' && <div className="eva-task-buttons">
      {task.options.map(({ label: option, error }) =>
        <button type="button" key={option} onClick={() => choose(error)}>{option}</button>)}
    </div>}
    {task.kind === 'switches' && <>
      <div className="eva-task-buttons eva-tool-switches">
        {task.controls.map((control,index) => <button type="button" key={control.label} role="switch" aria-checked={switches[index]}
          aria-label={control.label} onClick={() => {
            setSwitches(states => states.map((state,idx) => idx === index ? !state : state))
            onTool(true)
          }}>
          <span>{control.label}</span><b>{switches[index] ? 'ON' : 'OFF'}</b>
        </button>)}
      </div>
      <p className="eva-tool-status" role="status">{switchesReady ? task.success : task.instructions}</p>
    </>}
    {task.kind === 'sequence' && <>
      <ol className="eva-task-positions" aria-label={`${count} of ${steps.length} steps complete`}>
        {steps.map((step,index) => <li key={step} data-checked={index < count}>{index < count ? <Check size={12}/> : index + 1}</li>)}
      </ol>
      <div className="eva-task-buttons">
        {steps.map((_,index) => (index + 1) % steps.length).map(index =>
          <button type="button" key={steps[index]} disabled={index < count} data-step={index < count ? 'complete' : undefined}
            onClick={() => runStep(index)}>{index < count && <Check size={14}/>}{steps[index]}</button>)}
      </div>
    </>}
    {task.kind === 'pair' && <>
      <div className="eva-pairing">
        <div aria-label="Tools">
          {task.items.map(([item],index) => <button key={item} type="button" aria-pressed={selected === index}
            disabled={paired.includes(index)} data-linked={paired.includes(index)} onClick={() => { setSelected(index); setNote('') }}>
            {paired.includes(index) ? <Check size={14}/> : <i aria-hidden="true"/>}{item}
          </button>)}
        </div>
        <div aria-label="Connections">
          {[...task.items].reverse().map(([,receiver],reversed) => {
            const index = task.items.length - reversed - 1
            return <button key={receiver} type="button" disabled={selected === null || paired.includes(index)}
              data-linked={paired.includes(index)} onClick={() => connect(index)}>{receiver}{paired.includes(index) ? <Check size={14}/> : <i aria-hidden="true"/>}</button>
          })}
        </div>
      </div>
      <p className="eva-tool-status" role="status">{note || (pairReady ? 'Both connections secure.' : selected === null ? 'Select an item on the left.' : 'Select its match on the right.')}</p>
    </>}
    {task.kind === 'press' && <>
      <div className="eva-tool-progress">
        <span>{task.progress}<strong>{count} / {task.count}</strong></span>
        <progress max={task.count} value={count} aria-label={task.progress}/>
      </div>
      <button type="button" className="eva-strike" disabled={strikeReady} onClick={strike}><Hammer size={15}/>{task.control}</button>
    </>}
    {note && task.kind !== 'pair' && <p className="eva-tool-retry" role="status">{note}</p>}
    {task.kind !== 'hold' && task.kind !== 'choice' && <button type="button" className="eva-action" disabled={!ready} onClick={onFinish}>
      {task.kind === 'frame' ? <Camera size={15}/> : <ChevronRight size={15}/>}
      {task.kind === 'frame' ? 'Take photograph' : label}
    </button>}
  </fieldset>
}
