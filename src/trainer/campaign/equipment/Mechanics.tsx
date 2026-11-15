import { useState } from 'react'
import { Check, ChevronRight, RotateCcw, RotateCw } from 'lucide-react'
import type { Seal, Sort, Trace, Wave } from './exercises'

type Actions={onSolved:()=>void;onAction?:(good:boolean)=>void}
const labels=['A','B','C']
const slotSize=90

export function TraceBoard({data,onSolved,onAction}:Actions & {data:Trace}) {
  const [path,setPath]=useState([data.start])
  const [message,setMessage]=useState('')
  const current=path[path.length-1]
  const reachable=(a:number,b:number)=>data.links.some(([x,y])=>x===a&&y===b||x===b&&y===a)
  const usedLink=(a:number,b:number)=>path.some((node,i)=>i>0&&(path[i-1]===a&&node===b||path[i-1]===b&&node===a))
  function move(next:number){
    if(next===current)return
    if(next===path[path.length-2]){setPath(path.slice(0,-1));setMessage('');return}
    if(data.blocked.includes(next)||!reachable(current,next)||path.includes(next)){
      setMessage(data.terrain ? 'Choose a connected waypoint that stays clear of the terrain.' : 'Follow a connected lead from the active point.');onAction?.(false);return
    }
    if(next===data.finish&&!path.includes(data.checkpoint)){
      setMessage(data.terrain ? 'Pass through the valley floor before turning toward the landing site.' : 'Pass through the relay before reaching the destination.');onAction?.(false);return
    }
    setPath([...path,next])
    setMessage('')
    if(next===data.finish)onSolved()
    else onAction?.(true)
  }
  const coord=(i:number)=>[(i%4+.5)*slotSize,(Math.floor(i/4)+.5)*slotSize]
  return <>
    <div className="equipment-trace">
      <svg viewBox="0 0 360 270" aria-hidden="true">
        {data.terrain && <g fill="#665b49" opacity=".5">
          <path d="M0 17 70 23 108 98 72 175 16 201 0 187Z M318 92 360 51 360 211 321 198 281 144Z"/>
          <circle cx="318" cy="36" r="29" fill="none" stroke="#c3ad88" strokeWidth="6"/>
        </g>}
        {data.links.map(([a,b])=>{
          const [x1,y1]=coord(a),[x2,y2]=coord(b)
          return <line key={`${a}-${b}`} x1={x1} y1={y1} x2={x2} y2={y2}
            stroke={usedLink(a,b)?'#b5dfab':'#5c777d'} strokeWidth={usedLink(a,b)?5:3}/>
        })}
      </svg>
      {Array.from({length:12},(_,i)=>{
        const label=data.labels[i], unavailable=!data.links.some(edge=>edge.includes(i)), blocked=data.blocked.includes(i)
        return <div key={i}>{!unavailable&&<button type="button" data-current={i===current} data-wired={path.includes(i)}
          data-blocked={blocked} onClick={()=>move(i)} aria-label={`${label??'Junction '+(i+1)}${blocked?(data.terrain?' · avoid':' · failed'):''}`}>
          <strong>{blocked&&!data.terrain?'×':label??`${i+1}`}</strong>
        </button>}</div>
      })}
    </div>
    <div className="equipment-trace-footer"><p className="equipment-feedback" role="status">{message||`${data.terrain?'Route ends at':'Signal at'} ${data.labels[current]??'junction '+(current+1)}`}</p>
      <button type="button" onClick={()=>{setPath([data.start]);setMessage('')}} aria-label={data.terrain?'Reset approach route':'Reset signal route'}><RotateCcw size={16}/></button></div>
  </>
}

export function SealBench({data,onSolved,onAction}:Actions & {data:Seal}) {
  const [rings,setRings]=useState(data.rings.map(ring=>ring.start))
  const aligned=data.rings.every((ring,i)=>ring.stop===rings[i])
  function rotate(index:number,offset:number){
    setRings(values=>values.map((v,i)=>i===index?(v+offset+8)%8:v))
    onAction?.(true)
  }
  return <>
    <div className="equipment-seals">
      {data.rings.map((ring,i)=><div key={ring.label}>
        <strong>{ring.label}</strong>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="51" fill="#1c2a30" stroke="#70888c" strokeWidth="2"/>
          <circle cx="60" cy="60" r="36" fill="#31434b" stroke="#6a8788" strokeWidth="2"/>
          {Array.from({length:8},(_,step)=><path key={step} d="M60 15v7" stroke="#8ca0a2"
            transform={`rotate(${45*step} 60 60)`}/>)}
          <path d="M60 2l-5 11h10z" fill="#c9eac5" transform={`rotate(${ring.stop*45} 60 60)`}/>
          <path d="M60 26v17" stroke={ring.tint} strokeWidth="6" strokeLinecap="round" transform={`rotate(${rings[i]*45} 60 60)`}/>
          <circle cx="60" cy="60" r="17" fill="#14222a"/>
        </svg>
        <div className="equipment-turns">
          <button type="button" aria-label={`${ring.label} counterclockwise`} onClick={()=>rotate(i,-1)}><RotateCcw size={17}/></button>
          <span>{rings[i]===ring.stop?'Aligned':`Mark ${rings[i]+1} of 8`}</span>
          <button type="button" aria-label={`${ring.label} clockwise`} onClick={()=>rotate(i,1)}><RotateCw size={17}/></button>
        </div>
        {rings[i]!==ring.stop&&<small>Target mark {ring.stop+1}</small>}
      </div>)}
    </div>
    <button className="equipment-commit" type="button" disabled={!aligned} onClick={onSolved}>{data.check} <ChevronRight size={17}/></button>
  </>
}

export function WaveBench({data,onSolved}:Actions & {data:Wave}) {
  const [dial,setDial]=useState([...data.start])
  const [amplitude,phase]=dial
  const aligned=Math.abs(amplitude-data.target[0])<5&&Math.abs(phase-data.target[1])<5
  const points=(a:number,p:number)=>Array.from({length:75},(_,i)=>{
    const x=i*4,y=56-(7+a*.48)*Math.sin(i*.234+p*.073)
    return `${i===0?'M':'L'}${x} ${y.toFixed(2)}`
  }).join('')
  return <>
    <svg className="equipment-wave" viewBox="0 0 296 112" aria-label="Signal scope">
      <path d="M0 56H296 M0 28H296 M0 84H296 M74 0V112 M148 0V112 M222 0V112" stroke="#3b535b"/>
      <path d={points(...data.target)} fill="none" stroke="#c6dbd6" strokeDasharray="5 3" strokeWidth="2"/>
      <path d={points(amplitude,phase)} fill="none" stroke={aligned?'#c4e7b3':'#f1c086'} strokeWidth="2.4"/>
    </svg>
    <div className="equipment-wave-legend"><span>Reference · dashed</span><strong>Live trace · solid</strong></div>
    <div className="equipment-axis">{data.labels.map((label,i)=><label key={label}>{label}
      <input type="range" value={dial[i]} min="0" max="100" onChange={event=>{
        const level=Number(event.target.value)
        setDial(values=>values.map((v,pos)=>pos===i?level:v))
      }}/>
      <span>{dial[i]}</span>
    </label>)}</div>
    <p className="equipment-feedback" role="status">{aligned?'Trace matched.':'Adjust the solid trace over the dashed line.'}</p>
    <details className="equipment-calibration"><summary>Calibration marks</summary>{data.labels.map((label,i)=><span key={label}>{label} {data.target[i]}</span>)}</details>
    <button className="equipment-commit" type="button" disabled={!aligned} onClick={onSolved}>Record trace <ChevronRight size={17}/></button>
  </>
}

export function SortBench({data,onSolved,onAction}:Actions & {data:Sort}) {
  const [selected,setSelected]=useState<number|null>(null)
  const [stored,setStored]=useState<number[]>([])
  const [message,setMessage]=useState('')
  function put(bin:number){
    if(selected===null)return
    if(data.pieces[selected].bin!==bin){setMessage('That item belongs in another compartment.');onAction?.(false);return}
    setStored([...stored,selected]);setSelected(null);setMessage('');onAction?.(true)
  }
  return <>
    <div className="equipment-supply">
      {data.pieces.map((piece,i)=><button type="button" key={piece.name} aria-pressed={selected===i}
        disabled={stored.includes(i)} onClick={()=>{setSelected(i);setMessage('')}}>{stored.includes(i)&&<Check size={14}/>}{piece.name}</button>)}
    </div>
    <div className="equipment-bins">{data.bins.map((bin,i)=><button key={bin} type="button" disabled={selected===null} onClick={()=>put(i)}>
      <span>{labels[i]}</span><strong>{bin}</strong><small>{stored.filter(j=>data.pieces[j].bin===i).length} packed</small>
    </button>)}</div>
    <p className="equipment-feedback" role="status">{message||`${stored.length} / ${data.pieces.length} stowed`}</p>
    <button type="button" className="equipment-commit" disabled={stored.length!==data.pieces.length} onClick={onSolved}>Secure the load <Check size={16}/></button>
  </>
}
