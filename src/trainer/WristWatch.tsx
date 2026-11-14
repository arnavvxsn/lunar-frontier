import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, BatteryCharging, ClipboardList, Grid2X2, Radio, Rocket, Shield, Watch, Wind, X } from 'lucide-react'
import { scenarios } from './mission'
import type { Mission } from './mission'
import './watch.css'

const screens = [
  { id: 'briefing', label: 'Briefing', icon: Radio },
  { id: 'status', label: 'Outpost status', icon: Shield },
  { id: 'plan', label: 'Mission plan', icon: ClipboardList },
  { id: 'apps', label: 'Tools', icon: Grid2X2 },
] as const

export default function WristWatch({ operation, hint, mission, open, onClose, status, plan, apps, detail, onBack, onTasks, children }: {
  operation?: string; hint: string; mission: Mission; open: boolean; onClose: () => void
  detail: { title: string; content: ReactNode } | null; onBack: () => void
  onTasks: () => void; status: ReactNode; plan: ReactNode; apps: ReactNode; children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const [screen, setScreen] = useState<(typeof screens)[number]['id']>('briefing')
  const scenario = scenarios[mission.scenario]
  const active = screens.find(item => item.id === screen)!
  const shift = Math.min(mission.log.length + 1, scenario.order.length)

  useEffect(() => {
    const node = dialog.current
    if (!node) return
    if (open && !node.open) {
      node.showModal()
      title.current?.focus()
    } else if (!open && node.open) node.close()
  }, [open])

  useEffect(() => { content.current?.scrollTo(0, 0) }, [screen, detail?.title])

  return <dialog className="mission-tablet wrist-watch" ref={dialog} aria-labelledby="tablet-title" onCancel={event => {
    event.preventDefault()
    onClose()
  }}>
    <div className="tablet-device">
      <header className="tablet-toolbar">
        <div className="tablet-title"><span><Watch size={21} aria-hidden="true" /></span><h2 id="tablet-title" ref={title} tabIndex={-1}>Wrist watch</h2></div>
        <div className="tablet-telemetry" aria-label="Outpost resources">
          <span><BatteryCharging size={15} aria-hidden="true" /><strong>{mission.resources.power}</strong> power</span>
          <span><Wind size={15} aria-hidden="true" /><strong>{mission.resources.oxygen}</strong> air</span>
          <span><Radio size={15} aria-hidden="true" /><strong>{mission.samples}</strong> samples</span>
        </div>
        <button className="tablet-close" type="button" aria-label="Lower watch" onClick={onClose}><X size={21} aria-hidden="true" /><kbd>Esc</kbd></button>
      </header>
      <div className="tablet-layout">
        <nav className="tablet-navigation" aria-label="Watch apps">
          <div className="tablet-mission"><Rocket size={16} aria-hidden="true" /><div><strong>{operation ?? scenario.title}</strong><span>{operation ? 'Current operation' : `Shift ${shift} / ${scenario.order.length}`}</span></div></div>
          <button type="button" onClick={onTasks}><ClipboardList size={18} aria-hidden="true"/><span>Station tasks</span></button>
          {screens.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-current={!detail && screen === id ? 'page' : undefined}
            onClick={() => { setScreen(id); onBack() }}><Icon size={18} aria-hidden="true" /><span>{label}</span></button>)}
        </nav>
        <div className="tablet-screen" ref={content}>
          <aside className="watch-buddy" aria-label="Buddy guidance">
            <span aria-hidden="true" className="buddy-avatar"><i /><i /></span>
            <div><strong>Buddy</strong><p>{hint}</p></div>
          </aside>
          {detail ? <section className="tablet-detail">
            <button type="button" className="text-button" onClick={onBack}><ArrowLeft size={15} aria-hidden="true" /> Back to {active.label}</button>
            <h3>{detail.title}</h3>
            {detail.content}
          </section> : <>
            <div className="tablet-screen-label"><active.icon size={15} aria-hidden="true" /> {active.label}</div>
            {screen === 'briefing' ? children : screen === 'status' ? status : screen === 'plan' ? plan : apps}
          </>}
        </div>
      </div>
      <div className="watch-calibration" aria-hidden="true"><i /><i /><i /></div>
    </div>
  </dialog>
}
