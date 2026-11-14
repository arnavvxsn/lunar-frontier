import { useState } from 'react'
import type { useCrewLink } from './crewLink'
import { roverSeats } from './drive'

export default function CrewConnection({ link }: { link: ReturnType<typeof useCrewLink> }) {
  const [seat,setSeat]=useState(1)
  const [input,setInput]=useState('')
  const [output,setOutput]=useState('')
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  async function run(action:()=>Promise<string|void>, label:string) {
    setBusy(true);setMessage('')
    try { const code=await action(); if(code)setOutput(code);setMessage(label) }
    catch(error){setMessage(error instanceof Error?error.message:'Could not connect this seat.')}
    finally{setBusy(false)}
  }
  return <details className="crew-link"><summary>Multiplayer seats {link.connected?'· connected':''}</summary>
    <p>Host one seat per friend. Send them an invite code. They paste it into their rover garage and send you the reply to connect.</p>
    <p>Peer-to-peer connection. If a network blocks the direct link, try the same Wi-Fi.</p>
    <div className="repair-options">
      <label>Passenger seat <select value={seat} onChange={e=>{setSeat(+e.target.value);setOutput('');setInput('')}}>{roverSeats.slice(1).map((label,i)=><option key={label} value={i+1}>{label}</option>)}</select></label>
      <button className="secondary-button" disabled={busy||link.role==='guest'} onClick={()=>void run(()=>link.invite(seat),'Send this invite to your passenger.')}>Create invite</button>
      {link.role && <button className="secondary-button" onClick={()=>{link.reset();setOutput('');setInput('');setMessage('Connection closed.')}}>Close crew link</button>}
    </div>
    <label>Paste an invite or reply<textarea value={input} onChange={e=>setInput(e.target.value)} rows={2}/></label>
    <div className="repair-options">
      <button className="secondary-button" disabled={busy||!input||link.role==='host'} onClick={()=>void run(()=>link.connect(input),'Send this reply back to the host.')}>Join from invite</button>
      <button className="secondary-button" disabled={busy||!input||link.role!=='host'} onClick={()=>void run(()=>link.accept(seat,input),'Waiting for the peer connection.')}>Connect passenger</button>
    </div>
    {output && <label>Copy this code<textarea readOnly value={output} rows={2} onFocus={e=>e.target.select()}/></label>}
    {message && <p role="status">{message}</p>}
  </details>
}
