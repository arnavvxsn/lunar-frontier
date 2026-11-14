import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, Compass, Ellipsis, HeartPulse, Watch, X } from 'lucide-react'
import './watch.css'

const screens = [
  { id: 'goal', label: 'Next step', icon: Compass },
  { id: 'crew', label: 'Crew', icon: HeartPulse },
  { id: 'apps', label: 'More', icon: Ellipsis },
] as const

export function WatchBuddy({ hint }: { hint: string }) {
  return <aside className="watch-buddy" aria-label="Buddy guidance">
    <span aria-hidden="true" className="buddy-avatar"><i/><i/></span>
    <div><strong>Buddy</strong><p>{hint}</p></div>
  </aside>
}

export default function WristWatch({ context, open, urgent, onClose, status, apps, detail, onBack, children }: {
  context: string; open: boolean; urgent: boolean; onClose: () => void
  detail: { title: string; content: ReactNode } | null; onBack: () => void
  status: ReactNode; apps: ReactNode; children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const [screen, setScreen] = useState<(typeof screens)[number]['id']>('goal')
  const active = urgent ? 'goal' : screen

  useEffect(() => {
    const node = dialog.current
    if (!node) return
    if (open) {
      if (!node.open) {
        returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
        node.showModal()
      }
      delete node.dataset.closing
      title.current?.focus({ preventScroll: true })
      return
    }
    if (!node.open) return
    const immediate = window.matchMedia('(prefers-reduced-motion: reduce)').matches || !!document.querySelector('dialog[open]:not(.mission-tablet)')
    if (!immediate) node.dataset.closing = 'true'
    const timer = window.setTimeout(() => {
      node.close()
      delete node.dataset.closing
      setScreen('goal')
      if (!document.querySelector('dialog[open]')) {
        const target = returnFocus.current?.closest('.outpost-viewer') ? returnFocus.current : document.querySelector<HTMLElement>('.outpost-viewer')
        target?.focus({ preventScroll: true })
      }
    }, immediate ? 0 : 165)
    return () => window.clearTimeout(timer)
  }, [open])

  useEffect(() => {
    content.current?.scrollTo(0, 0)
  }, [active, context, detail?.title])

  const returnToGoal = () => { setScreen('goal'); onBack() }
  return <dialog className="mission-tablet wrist-watch" ref={dialog} aria-labelledby="tablet-title" onCancel={event => {
    event.preventDefault()
    onClose()
  }}>
    <div className="tablet-device">
      <header className="tablet-toolbar">
        <div className="tablet-title"><span><Watch size={21} aria-hidden="true"/></span><div>
          <h2 id="tablet-title" ref={title} tabIndex={-1}>Wrist watch</h2>
          <p>{context}</p>
        </div></div>
        <button className="tablet-close" type="button" aria-label="Lower watch" onClick={onClose}><X size={21} aria-hidden="true"/><kbd>Esc</kbd></button>
      </header>
      <nav className="tablet-navigation" aria-label="Watch views">
        {screens.filter(item => !urgent || item.id === 'goal').map(({ id, label, icon: Icon }) => <button key={id} type="button"
          aria-current={!detail && active === id ? 'page' : undefined} onClick={() => { setScreen(id); onBack() }}><Icon size={17} aria-hidden="true"/>{label}</button>)}
      </nav>
      <div className="tablet-screen" ref={content}>
        {detail ? <section className="tablet-detail" key={detail.title}>
          <button type="button" className="text-button" onClick={returnToGoal}><ArrowLeft size={15} aria-hidden="true" /> Next step</button>
          <h3>{detail.title}</h3>
          {detail.content}
        </section> : active === 'goal' ? children : active === 'crew' ? status : apps}
      </div>
    </div>
    <div className="watch-projector" aria-hidden="true"/>
  </dialog>
}
