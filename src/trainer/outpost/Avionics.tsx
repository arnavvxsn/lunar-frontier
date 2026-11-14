import { useState } from 'react'
import { ArrowLeft, BatteryCharging, Check, Power, Zap } from 'lucide-react'
import { LANDER_STORM_SUPPORT } from '../mission'

const steps = [
  { id: 'battery', title: 'Battery disconnect', description: 'Connect the backup power source.' },
  { id: 'bus', title: 'Main bus', description: 'Send power to the distribution bus.' },
  { id: 'cabin', title: 'Cabin essentials', description: 'Bring the instruments and lamps online.' },
]

export default function Avionics({ ready, onReady, onBack, onSound }: {
  ready: boolean; onReady: () => void; onBack: () => void; onSound: (kind: 'scan' | 'accept') => void
}) {
  const [count, setCount] = useState(ready ? steps.length : 0)
  const [feedback, setFeedback] = useState('')
  function connect(index: number) {
    if (index !== count) {
      setFeedback(`Connect ${steps[count].title.toLowerCase()} first.`)
      return
    }
    const next = count + 1
    setCount(next)
    setFeedback('')
    onSound(next === steps.length ? 'accept' : 'scan')
    if (next === steps.length) onReady()
  }
  return <section className="avionics-console" aria-labelledby="avionics-title">
    <header><span><Zap size={17} aria-hidden="true" /> LANDER AVIONICS</span>
      <button type="button" autoFocus onClick={onBack}><ArrowLeft size={15} aria-hidden="true" /> Look away <kbd>Esc</kbd></button></header>
    <div className="avionics-body">
      <h2 id="avionics-title">Route backup power</h2>
      <p>{ready ? 'Instrument bus is powered. Cabin essentials are online.' : 'Trace power from the battery to the main bus, then to the cabin.'}</p>
      <div className="avionics-telemetry"><span>Power bus <strong>{count===0?'ISOLATED':count===1?'RESERVE':count===2?'DISTRIBUTING':'ONLINE'}</strong></span><span>Circuits <strong>{count} / {steps.length}</strong></span></div>
      <ol className="avionics-bus">
        {steps.map((step, index) => <li key={step.id}>
          <button type="button" disabled={index < count} onClick={() => connect(index)}>
            {index < count ? <Check size={19} aria-hidden="true" /> : index === 0 ? <BatteryCharging size={19} aria-hidden="true" /> : <Power size={19} aria-hidden="true" />}
            <span><strong>{step.title}</strong><small>{step.description}</small></span><span>{index < count ? 'Online' : 'Connect'}</span>
          </button>
        </li>)}
      </ol>
      <p className="avionics-feedback" role="status">{ready ? 'Backup power online' : feedback || `${count} / 3 circuits online`}</p>
      <small>Outpost reserves gain {LANDER_STORM_SUPPORT} power if backup is online during the solar alert.</small>
    </div>
  </section>
}
