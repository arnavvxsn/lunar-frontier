import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { ArrowRight, Check, Crosshair, X } from 'lucide-react'
import type { Align, Exercise, Keys, Probe, Route, Sequence } from './exercises'
import { SealBench, SortBench, TraceBoard, WaveBench } from './Mechanics'
import { inTarget } from './exercises'
import './equipment.css'

type Progress = { onSolved: () => void; onAction?: (good:boolean) => void }
type Position = [number,number]
const channels=['#77cedd','#ffc68a','#c4e4a3','#f3a8b3']
const keypad=['VERB','7','8','9','NOUN','4','5','6','CLR','1','2','3','ENTER','0']
const clamp = (value:number) => Math.max(0,Math.min(100,Math.round(value)))

export default function EquipmentPanel({ exercise, title, onClose, onAction, onSolved }: Progress & {
  exercise:Exercise; title:string; onClose:()=>void
}) {
  const ref=useRef<HTMLDialogElement>(null)
  const heading=useRef<HTMLHeadingElement>(null)
  const [done,setDone]=useState(false)
  const prior=useRef<HTMLElement|null>(null)
  useEffect(()=>{
    const node=ref.current
    prior.current=document.activeElement instanceof HTMLElement?document.activeElement:null
    if(node&&!node.open)node.showModal()
    heading.current?.focus()
    return ()=>{
      node?.close()
      prior.current?.focus({preventScroll:true})
    }
  },[])

  useEffect(()=>{
    if(!done)return
    const delay=window.setTimeout(onSolved,410)
    return ()=>window.clearTimeout(delay)
  },[done,onSolved])

  const complete=()=>{onAction?.(true);setDone(true)}
  const props={onSolved:complete,onAction}

  return <dialog ref={ref} className="equipment" aria-labelledby="equipment-title"
    onCancel={event=>{event.preventDefault();onClose()}}>
    <div className="equipment-head">
      <h2 ref={heading} tabIndex={-1} id="equipment-title">{title}</h2>
      <button type="button" className="equipment-close" onClick={onClose} aria-label="Close equipment"><X size={20}/></button>
    </div>
    <p className="equipment-instruction">{exercise.instruction}</p>
    <div className="equipment-face">
      {done?<div className="equipment-success" role="status"><Check size={26}/> Check complete</div>:<>
        {exercise.type==='probe'&&<Readouts data={exercise} {...props}/>}
        {exercise.type==='keys'&&<Keyboard data={exercise} {...props}/>}
        {exercise.type==='sequence'&&<Actions data={exercise} {...props}/>}
        {exercise.type==='route'&&<Connections data={exercise} {...props}/>}
        {exercise.type==='align'&&<Alignment data={exercise} {...props}/>}
        {exercise.type==='trace'&&<TraceBoard data={exercise} {...props}/>}
        {exercise.type==='seal'&&<SealBench data={exercise} {...props}/>}
        {exercise.type==='wave'&&<WaveBench data={exercise} {...props}/>}
        {exercise.type==='sort'&&<SortBench data={exercise} {...props}/>}
      </>}
    </div>
    <details className="equipment-fact"><summary>What this part does</summary><p>{exercise.note}</p></details>
  </dialog>
}

function Readouts({data,onSolved,onAction}:Progress & {data:Probe}) {
  const [selected,setSelected]=useState<number[]>([])
  const [error,setError]=useState('')
  const goal=data.items.filter(item=>item.select).length
  function pick(index:number){
    if(!data.items[index].select){
      onAction?.(false)
      setError('That reading is outside this check. Compare the labels and try again.')
      return
    }
    if(selected.includes(index))return
    const next=[...selected,index]
    setSelected(next)
    setError('')
    if(next.length===goal)onSolved()
    else onAction?.(true)
  }
  return <>
    <div className="equipment-gauges">
      {data.items.map((item,i)=><button type="button" key={item.label} onClick={()=>pick(i)} aria-pressed={selected.includes(i)}>
        <span>{item.label}</span>
        <svg viewBox="0 0 86 39" aria-hidden="true">
          <path d="M10 35A33 33 0 0 1 76 35" fill="none" stroke="#648691" strokeWidth="2"/>
          {[0,1,2,3,4,5,6,7,8].map(n=><path key={n} d="M43 4v5" stroke="#a6bbc0" transform={`rotate(${n*22.5-90} 43 35)`}/>)}
          <path d="M43 34V12" stroke="#ffc894" strokeWidth="2" transform={`rotate(${item.needle*1.65-82.5} 43 35)`}/>
          <circle cx="43" cy="35" r="2.7" fill="#a6bbc0"/>
        </svg>
        <strong>{item.value}</strong>
      </button>)}
    </div>
    <p className="equipment-feedback" role="status">{error||`${selected.length} / ${goal} marked`}</p>
  </>
}

function Keyboard({data,onSolved,onAction}:Progress & {data:Keys}) {
  const [entered,setEntered]=useState<string[]>([])
  const [error,setError]=useState('')
  const expected=data.program[entered.length]
  const press=useCallback((key:string)=>{
    if(key==='CLR'){setEntered([]);setError('Entry cleared.');return}
    if(key!==expected){
      setError('Entry rejected. Start again from the beginning of the procedure strip.')
      setEntered([])
      onAction?.(false)
      return
    }
    const next=[...entered,key]
    setEntered(next)
    setError('')
    if(next.length===data.program.length)onSolved()
    else onAction?.(true)
  },[data.program.length,entered,expected,onAction,onSolved])

  useEffect(()=>{
    function onKey(event:KeyboardEvent){
      if(event.repeat||event.altKey||event.ctrlKey||event.metaKey||!(event.target instanceof HTMLElement))return
      if(!event.target.closest('dialog.equipment') || (event.key==='Enter' && event.target instanceof HTMLButtonElement))return
      const char=event.key.toUpperCase()
      const key=char==='V'?'VERB':char==='N'?'NOUN':char==='BACKSPACE'||char==='DELETE'?'CLR':char
      if(!keypad.includes(key))return
      event.preventDefault()
      press(key)
    }
    window.addEventListener('keydown',onKey)
    return ()=>window.removeEventListener('keydown',onKey)
  },[press])
  return <>
    <div className="equipment-program" aria-label="Procedure strip">{data.program.map((key,i)=>
      <span key={i} data-passed={i<entered.length} aria-current={i===entered.length?'step':undefined}>{key}</span>)}</div>
    <output className="equipment-segments" aria-label="Computer entry">{entered.join(' ')||'STANDBY'}</output>
    <div className="equipment-keypad">{keypad.map(key=><button key={key} type="button" onClick={()=>press(key)}>{key}</button>)}</div>
    <p className="equipment-feedback" role="status">{error||`${entered.length} / ${data.program.length} keys entered`}</p>
    <p className="equipment-key-hint">Keyboard · V for Verb, N for Noun, digits and Enter</p>
  </>
}

function Actions({data,onSolved,onAction}:Progress & {data:Sequence}) {
  const [done,setDone]=useState(0)
  const [warning,setWarning]=useState('')
  function take(index:number){
    if(index!==done){
      setWarning(`Check the strip. Next up is “${data.steps[done]}.”`)
      onAction?.(false)
      return
    }
    setDone(done+1)
    setWarning('')
    if(done+1===data.steps.length)onSolved()
    else onAction?.(true)
  }
  return <>
    <ol className="equipment-checklist" aria-label="Procedure strip">{data.steps.map((step,i)=>
      <li key={step} data-passed={i<done}><span>{i<done?<Check size={13}/>:i+1}</span>{step}</li>)}</ol>
    <div className="equipment-actions">{data.layout.map(index=>
      <button key={index} type="button" disabled={index<done} onClick={()=>take(index)}>{data.steps[index]}</button>)}</div>
    <p className="equipment-feedback" role="status">{warning||`${done} / ${data.steps.length} actions done`}</p>
  </>
}

type PointerTrack = { startX:number; startY:number; moved:boolean; source:number }
function Connections({data,onSolved,onAction}:Progress & {data:Route}) {
  const [selected,setSelected]=useState<number|null>(null)
  const [connected,setConnected]=useState<number[]>([])
  const [error,setError]=useState('')
  const [cursor,setCursor]=useState<Position|null>(null)
  const area=useRef<HTMLDivElement>(null)
  const pointer=useRef<PointerTrack|null>(null)
  const skipClick=useRef(false)
  const startY=(row:number)=>(row+.5)*100/data.slots.length

  function connect(source:number|null,target:number){
    if(source===null){setError('Pick up an item or lead on the left first.');return}
    if(connected.includes(source))return
    if(source!==target){setError('That fitting does not match. Try the port with the same mark.');onAction?.(false);return}
    const next=[...connected,source]
    setConnected(next)
    setSelected(null)
    setError('')
    if(next.length===data.slots.length)onSolved()
    else onAction?.(true)
  }

  function start(event:PointerEvent<HTMLButtonElement>,source:number){
    if(event.button!==0)return
    skipClick.current=false
    pointer.current={startX:event.clientX,startY:event.clientY,moved:false,source}
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function drag(event:PointerEvent<HTMLButtonElement>){
    const tracking=pointer.current
    const bounds=area.current?.getBoundingClientRect()
    if(!tracking||!bounds)return
    if(!tracking.moved&&Math.hypot(event.clientX-tracking.startX,event.clientY-tracking.startY)>6){
      tracking.moved=true
      setSelected(tracking.source)
    }
    if(tracking.moved)setCursor([100*(event.clientX-bounds.left)/bounds.width,100*(event.clientY-bounds.top)/bounds.height])
  }

  function drop(event:PointerEvent<HTMLButtonElement>){
    const tracking=pointer.current
    const port=document.elementFromPoint(event.clientX,event.clientY)?.closest<HTMLButtonElement>('[data-equipment-port]')
    if(tracking?.moved){
      skipClick.current=true
      if(port&&area.current?.contains(port))connect(tracking.source,Number(port.dataset.equipmentPort))
    }
    pointer.current=null
    setCursor(null)
  }

  return <>
    <div className="equipment-route" ref={area} data-variant={data.variant}>
      <div>{data.slots.map(({item,mark},i)=><button type="button" key={item} disabled={connected.includes(i)} aria-pressed={selected===i}
        onPointerDown={event=>start(event,i)} onPointerMove={drag} onPointerUp={drop}
        onPointerCancel={()=>{pointer.current=null;setCursor(null)}}
        onClick={event=>{
          if(event.detail===0||!skipClick.current){setSelected(i);setError('')}
          skipClick.current=false
        }}>
        <i style={{color:channels[i]}}>{mark}</i><span>{item}</span>
      </button>)}</div>
      <svg className="equipment-cables" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {connected.map(i=><path key={i} stroke={channels[i]} d={`M38 ${startY(i)}C48 ${startY(i)} 52 ${startY(data.layout.indexOf(i))} 62 ${startY(data.layout.indexOf(i))}`}/>)}
        {selected!==null&&cursor&&<path stroke={channels[selected]} d={`M38 ${startY(selected)}Q51 ${startY(selected)} ${cursor[0]} ${cursor[1]}`}/>}
      </svg>
      <div>{data.layout.map(i=><button key={i} type="button" data-equipment-port={i} disabled={connected.includes(i)} onClick={()=>connect(selected,i)}>
        <i style={{color:channels[i]}}>{connected.includes(i)?<Check size={17}/>:data.slots[i].mark}</i><span>{data.slots[i].socket}</span>
      </button>)}</div>
    </div>
    <p className="equipment-feedback" role="status">{error||`${connected.length} / ${data.slots.length} connected · Drag or tap each pair`}</p>
  </>
}

function ScopeArt({scope}:{scope:Align['scope']}){
  if(scope==='space')return <>
    {[[25,18],[64,69],[102,15],[126,85],[144,30],[195,117],[201,28],[235,96],[257,43],[280,82],[288,18]].map(([x,y])=><circle key={x} cx={x} cy={y} r="1" fill="#98adbb"/>)}
    <path d="M18 148C72 54 142 23 278 25" stroke="#467482" strokeWidth="2" fill="none"/>
  </>
  if(scope==='ground')return <>
    <path d="M0 62L48 44 87 58 120 32 139 39 174 40 203 30 231 55 300 53V150H0Z" fill="#5c5b54"/>
    <path d="M0 82L68 64 105 91 170 56 197 76 244 65 300 74V150H0Z" fill="#7f7869"/>
    <ellipse cx="66" cy="100" rx="35" ry="11" fill="#4d4a42" stroke="#9d906f"/>
    <ellipse cx="263" cy="124" rx="29" ry="9" fill="#4d4a42" stroke="#9d906f"/>
  </>
  if(scope==='tool')return <>
    <path d="M0 90Q43 73 89 93T211 106L300 93V150H0Z" fill="#746654"/>
    <path d="M0 118Q38 107 77 122T185 125 300 115V150H0Z" fill="#544b42"/>
    <path d="M85 0L134 80 120 88 65 8Z" fill="#798d92" stroke="#b6c4c0"/>
  </>
  return <path d="M0 84L23 84 40 80 57 86 69 98 83 62 97 84 121 82 135 83 160 72 174 85 194 86 215 80 237 85 300 84"
    stroke="#6aaba6" strokeWidth="2" fill="none"/>
}

function Alignment({data,onSolved,onAction}:Progress & {data:Align}) {
  const [position,setPosition]=useState<Position>([...data.start])
  const [engaged,setEngaged]=useState(false)
  const [elapsed,setElapsed]=useState(0)
  const running=useRef<number|null>(null)
  const pointer=useRef<number|null>(null)
  const calibrated=inTarget(data,position)
  const duration=data.steady??0
  const goodRef=useRef(calibrated)
  const fired=useRef(false)
  useEffect(()=>{goodRef.current=calibrated},[calibrated])
  useEffect(()=>{
    if(!engaged||!duration)return
    const timer=window.setInterval(()=>{
      if(document.hidden){running.current=null;setElapsed(0);return}
      if(!goodRef.current){running.current=null;setElapsed(0);return}
      const now=performance.now()
      running.current??=now
      const next=Math.min(duration,(now-running.current)/1000)
      setElapsed(next)
    },45)
    return ()=>{running.current=null;window.clearInterval(timer)}
  },[engaged,duration])

  useEffect(()=>{
    if(!duration||elapsed<duration||fired.current)return
    fired.current=true
    onSolved()
  },[duration,elapsed,onSolved])

  function steer(event:PointerEvent<SVGSVGElement>){
    const box=event.currentTarget.getBoundingClientRect()
    setPosition([clamp(100*(event.clientX-box.left)/box.width),clamp(100*(event.clientY-box.top)/box.height)])
  }

  const [x,y]=position
  const [targetX,targetY]=data.target
  return <>
    <svg className="equipment-scope" viewBox="0 0 300 150"
      aria-hidden="true" onPointerDown={event=>{
        if(event.button!==0)return
        pointer.current=event.pointerId;event.currentTarget.setPointerCapture(event.pointerId);steer(event)
      }} onPointerMove={event=>{if(pointer.current===event.pointerId)steer(event)}}
      onLostPointerCapture={()=>{pointer.current=null}}>
      <ScopeArt scope={data.scope}/>
      {[1,2,3,4,5,6,7,8,9].map(i=><path key={i} d={`M${i*30} 0v150M0 ${i*15}h300`} stroke="#77959b33"/>)}
      <rect x={(targetX-data.tolerance)*3} y={(targetY-data.tolerance)*1.5} width={data.tolerance*6} height={data.tolerance*3}
        fill="#97d6a72d" stroke="#9cdeb3" strokeDasharray="3 2"/>
      <path d={`M${x*3-11} ${y*1.5}h22M${x*3} ${y*1.5-9}v18`} fill="none" stroke={calibrated?'#d4ffdb':'#ffd2a1'} strokeWidth="2.5"/>
      <circle cx={x*3} cy={y*1.5} r="5" fill="none" stroke={calibrated?'#d4ffdb':'#ffd2a1'}/>
    </svg>
    <div className="equipment-axis">
      {[0,1].map(axis=><label key={axis}>{data.axes[axis]}
        <input type="range" min="0" max="100" value={position[axis]} aria-valuetext={`${position[axis]} of 100`}
          onChange={event=>setPosition(previous=>axis===0?[Number(event.target.value),previous[1]]:[previous[0],Number(event.target.value)])}/>
        <span>{position[axis]}</span>
      </label>)}
    </div>
    <p className="equipment-feedback" role="status">{calibrated?'Inside the marked band.':'Move the crosshair into the marked band.'}
      <span className="equipment-axis-reference"> Band center {targetX} / {targetY}</span>
    </p>
    {engaged?<progress value={elapsed} max={duration} aria-label="Stable reading"/>:
      <button className="equipment-commit" type="button" disabled={!calibrated} onClick={()=>{
        if(duration){setEngaged(true);onAction?.(true)}
        else onSolved()
      }}><Crosshair size={17}/> {duration?'Begin stability test':'Accept alignment'} <ArrowRight size={15}/></button>}
  </>
}
