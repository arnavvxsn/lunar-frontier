import { useState } from 'react'
import { ArrowRight, Circle, Check, Gauge, Wrench } from 'lucide-react'
import { engineDelay, exitSpeed, repairJobs, roverSeats } from './drive'
import type { RepairJob, RoverState } from './drive'
import './rover.css'

const colors = [{name:'Cyan',hex:'#379da9'},{name:'Amber',hex:'#d18b34'},{name:'Violet',hex:'#9870bd'},{name:'Rose',hex:'#d46179'}]
const order = [2,0,3,1]

export function RepairControls({ job, onComplete }: { job: RepairJob; onComplete: () => void }) {
  const meta = repairJobs.find(item=>item.id===job)!
  const [wire,setWire]=useState<number|null>(null)
  const [connected,setConnected]=useState<number[]>([])
  const [step,setStep]=useState(0)
  const [message,setMessage]=useState('')
  const [level,setLevel]=useState(1)
  const [completed,setCompleted]=useState(false)
  function finish(){ if(!completed){setCompleted(true);onComplete()} }
  function connect(i:number){
    if(wire===i){ const next=[...connected,i];setConnected(next);setWire(null);setMessage('');if(next.length===4)finish() }
    else setMessage('Choose a loose end on the left, then match its color on the right.')
  }
  return <div className="repair-controls"><h4>{meta.title}</h4>
    {completed ? <p role="status">Repair complete. Rover restored up to {meta.amount} health.</p> : <>
    {job==='wires' && <><p>Match each wire to the socket of the same color.</p><div className="wire-board">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{connected.map(i=><path key={i} d={`M 6 ${12.5+25*i} C 39 ${12.5+25*i},61 ${12.5+25*order.indexOf(i)},94 ${12.5+25*order.indexOf(i)}`} fill="none" stroke={colors[i].hex} strokeWidth="3" vectorEffect="non-scaling-stroke"/>)}</svg>
      <div>{colors.map((item,i)=><button key={i} style={{borderColor:item.hex}} type="button" disabled={connected.includes(i)} aria-pressed={wire===i} onClick={()=>setWire(i)}>{item.name} wire</button>)}</div>
      <div>{order.map(i=><button key={i} style={{borderColor:colors[i].hex}} type="button" disabled={connected.includes(i)} onClick={()=>connect(i)}>{colors[i].name} socket</button>)}</div>
    </div></>}
    {job==='fuse' && <><p>The motor slot needs a 30 A fuse. Remove the blown fuse and fit the correct replacement.</p>{!step ? <button className="secondary-button" onClick={()=>setStep(1)}>Remove blown fuse</button> : <div className="repair-options">{[15,30,50].map(amp=><button className="secondary-button" key={amp} onClick={()=>amp===30?finish():setMessage('Read the 30 A mark on the slot.')}>{amp} A</button>)}</div>}</>}
    {job==='coolant' && <><p>Set the reservoir to the green range of 65–75%.</p><label>Coolant level <strong>{level}%</strong><input aria-label="Coolant level" type="range" min={0} max={100} value={level} onChange={e=>setLevel(+e.target.value)}/></label><button className="secondary-button" onClick={()=>level>=65&&level<=75?finish():setMessage('Bring the reservoir into the marked range.')}>Seal reservoir</button></>}
    {job==='tire' && <><p>Seal the split by tightening opposite clamps in order. Start at 1.</p><div className="repair-options">{[1,3,4,2].map((bolt,i)=><button className="secondary-button" key={bolt} disabled={i<step} onClick={()=>i!==step?setMessage(`Tighten clamp ${[1,3,4,2][step]} next.`):step===3?finish():setStep(step+1)}>Clamp {bolt}</button>)}</div></>}
    {message&&<p role="status">{message}</p>}</>}
  </div>
}

export function RoverHud({ state, driving, driverOccupied, passengers, ownSeat, onExit, onTablet }: { state: RoverState; driving: boolean; driverOccupied: boolean; passengers: readonly number[]; ownSeat: number; onExit:()=>void; onTablet:()=>void }) {
  const health = state.health
  const waiting = state.direction && state.warm < engineDelay(state.direction)
  return <aside className="rover-hud" aria-label="Rover dashboard">
    <div className="rover-gauge"><Gauge size={21}/><strong>{Math.round(Math.abs(state.speed)*3.6)} km/h</strong><span>{health===0?'Motor offline':waiting?`${state.direction>0?'Forward':'Reverse'} in ${Math.max(0,engineDelay(state.direction)-state.warm).toFixed(1)}s`:health<25?'Traction critical':driving?'Driver':'Passenger'}</span></div>
    <div className="rover-health" data-level={health<30?'red':health<68?'yellow':'green'}><label htmlFor="rover-health">Rover health · {health}%</label><meter id="rover-health" min={0} max={100} value={health}>{health}%</meter></div>
    <SeatList driver={driverOccupied} passengers={passengers} ownSeat={ownSeat}/>
    <div className="rover-actions"><button onClick={onTablet}><Wrench size={15}/> Garage tablet</button><button onClick={onExit} disabled={Math.abs(state.speed)>exitSpeed || state.airborne}>Exit rover <ArrowRight size={15}/></button></div>
  </aside>
}

export function SeatList({ driver, passengers, ownSeat }: { driver: boolean; passengers: readonly number[]; ownSeat?: number | null }) {
  return <div className="rover-seats" aria-label="Rover seats">{roverSeats.map((name, i)=>{
    const taken = i===0?driver:passengers.includes(i)||ownSeat===i
    return <span key={name} title={`${name} · ${taken?'Occupied':'Open'}`} aria-label={`${name} ${taken?'occupied':'open'}`}>{taken?<Check size={12}/>:<Circle size={12}/>} {i===0?'D':i}</span>
  })}</div>
}
