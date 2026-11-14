import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Fingerprint, X } from 'lucide-react'
import { stations } from './views'
import type { Station } from './views'
import { isRoom } from './helmet'
import type { Room } from './helmet'

export default function StationAccess({ station, room, taskReady, onClose, onEnter, onExit, onTask, onBriefing, onSound, hint }: {
  station: Station; room: Room | null; taskReady: boolean; onClose: () => void; onEnter: (room: Room) => void
  hint?: { name: string; line: string }; onSound: () => void; onExit: () => void; onTask: () => void; onBriefing: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [authorized, setAuthorized] = useState(false)
  const canEnter = isRoom(station)
  useEffect(() => {
    const node = dialog.current
    node?.showModal()
    return () => node?.close()
  }, [])

  return <dialog className="station-access" ref={dialog} aria-labelledby="station-access-title" onCancel={event => { event.preventDefault(); onClose() }}>
    <div className="dialog-body">
      <header className="dialog-header"><h2 id="station-access-title">{stations[station].title}</h2>
        <button className="icon-button" aria-label="Close station controls" autoFocus onClick={onClose}><X size={20} /></button>
      </header>
      <p>{stations[station].description}</p>
      {hint && <blockquote className="crew-transmission"><strong>{hint.name}</strong><p>{hint.line}</p></blockquote>}
      {canEnter && !room && !authorized && <p>Use the suit’s simulated fingerprint to open the airlock.</p>}
      {authorized && <p role="status">Crew access verified.</p>}
      <div className="station-access-actions">
        {canEnter && !room && (authorized
          ? <button className="primary-button" onClick={() => onEnter(station)}>Enter {station} <ArrowRight size={16} /></button>
          : <button className="primary-button" onClick={() => { onSound(); setAuthorized(true) }}><Fingerprint size={17} /> Scan suit ID</button>)}
        {room && <button className="primary-button" onClick={onExit}>Exit to surface <ArrowRight size={16} /></button>}
        {taskReady && <button className="secondary-button" onClick={onTask}>{station === 'lander' ? 'Route backup power' : 'Open equipment task'}</button>}
        <button className="secondary-button" onClick={onBriefing}>Open mission tablet</button>
      </div>
    </div>
  </dialog>
}
