import { useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { Activity, ArrowUpRight, BatteryCharging, Flashlight, Headphones, Moon, ScanLine, Sun, Thermometer, VolumeX, Wind } from 'lucide-react'
import { stations } from './views'
import type { Cue, Position, Station } from './views'
import type { Mission } from '../mission'
import { nearCabinExit } from './roomLayout'
import type { Room, SuitFix } from './helmet'
import './suit.css'

type Props = {
  fix: SuitFix; mission: Mission; room: Room | null; objective: Station | null; objectiveText?: string; objectivePosition?: Position; guided: boolean
  cue: Cue | null
  night: boolean; lamp: boolean; breathing: boolean; elapsed: number; suitActive: boolean
  onMove: (move: [number, number]) => void; onDrag: (x: number, y: number) => void; onHop: () => void; onRun: (run: boolean) => void
  onExitRoom: () => void
  onInteract: () => void; onRetry: () => void; onLamp: () => void; onNight: () => void; onAudio: () => void
}

export function SuitHud({ fix, mission, room, objective, objectiveText, objectivePosition, guided, cue, night, lamp, breathing, elapsed, suitActive, onMove, onDrag, onHop, onRun, onExitRoom, onInteract, onRetry, onLamp, onNight, onAudio }: Props) {
  const distance = room ? 0 : Math.round(Math.hypot(fix.x, fix.z))
  const oxygen = Math.max(5, Math.round(Math.min(100, mission.resources.oxygen + 35) - elapsed * .065))
  const power = Math.max(5, Math.round(Math.min(100, mission.resources.power + 39) - elapsed * (lamp ? .095 : .033)))
  const target = objective && stations[objective]
  const position = objectivePosition ?? (target && target.position)
  const distanceToObjective = position && Math.round(Math.hypot(position[0] - fix.x, position[2] - fix.z))
  const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(fix.heading / 45) % 8]
  const objectiveBearing = position && (Math.atan2(position[0] - fix.x, fix.z - position[2]) * 180 / Math.PI - fix.heading)
  const byExit = room && nearCabinExit(room, fix.z)
  const nearest = !byExit && fix.nearest && stations[fix.nearest]
  return <>
    <div className="suit-visor" aria-hidden="true">
      <div className="visor-sweep" />
      <div className="visor-reflection" style={{ '--visor-shift': `${Math.sin(fix.heading * Math.PI / 180) * 40}px` } as CSSProperties} />
    </div>
    <div className="suit-crosshair" aria-hidden="true"><i /><i /><i /><i /><b /></div>
    <div className="suit-hud">
      <div className="suit-orientation">
        <div className="suit-compass-tape" aria-hidden="true">
          {[-2, -1, 0, 1, 2].map(mark => {
            const bearing = (360 + Math.round(fix.heading / 15) * 15 + mark * 15) % 360
            return <span key={mark} className={mark === 0 ? 'current' : ''}><i />{bearing % 90 === 0 ? ['N', 'E', 'S', 'W'][bearing / 90] : String(bearing).padStart(3, '0')}</span>
          })}
        </div>
        <span>{room ? stations[room].title : `${compass} · ${String(fix.heading % 360).padStart(3, '0')}°`}</span>
        {room === 'lander' ? <strong>{mission.landerReady ? 'Backup power online' : 'Walk to the backup power console'}</strong>
        : target && <strong className={guided || objective === 'shelter' ? 'tracked-objective' : undefined}><span className="suit-bearing" aria-hidden="true" style={{ transform: `rotate(${objectiveBearing}deg)` }}>↑</span> {objectiveText ?? target.title} · {distanceToObjective} m</strong>}
        {!target && objectiveText && <strong>{objectiveText}</strong>}
        {guided && target && !room && !nearest && <small className="surface-route-hint">Follow the amber trail</small>}
        {byExit && <button type="button" className="room-door-prompt" onClick={onExitRoom}>Exit airlock <kbd>E</kbd></button>}
      </div>
      {!room && <div className="suit-radar" aria-hidden="true">
        <div className="suit-radar-map">
          {Object.entries(stations).filter(([id]) => id !== 'crew').map(([id, station]) => {
            const [x, , z] = id === objective && position ? position : station.position
            return <i key={id} className={id === objective ? 'target' : undefined} style={{
              left: `${Math.max(5, Math.min(95, 50 + x * 1.4))}%`, top: `${Math.max(5, Math.min(95, 50 + z * 1.4))}%`,
            }} />
          })}
          <b style={{ left: `${Math.max(4, Math.min(96, 50 + fix.x * 1.4))}%`,
            top: `${Math.max(4, Math.min(96, 50 + fix.z * 1.4))}%`,
            transform: `translate(-50%, -50%) rotate(${fix.heading}deg)`,
          }} />
        </div>
        <span>BASE <strong>{distance} m</strong></span>
      </div>}
      <div className="suit-readouts" aria-label="Simulated suit telemetry">
        <div className="suit-resource">
          <span><Wind size={13} aria-hidden="true" /> Oxygen <strong>{oxygen}%</strong></span>
          <div className="suit-meter" role="meter" aria-label="Suit oxygen" aria-valuemin={0} aria-valuemax={100} aria-valuenow={oxygen}>
            <i style={{ width: `${oxygen}%` }} />
          </div>
        </div>
        <div className="suit-resource battery">
          <span><BatteryCharging size={13} aria-hidden="true" /> Battery <strong>{power}%</strong></span>
          <div className="suit-meter" role="meter" aria-label="Suit battery" aria-valuemin={0} aria-valuemax={100} aria-valuenow={power}>
            <i style={{ width: `${power}%` }} />
          </div>
        </div>
        <div className="suit-environment">
          <span><Activity size={12} aria-hidden="true" /> Radiation <strong>{room ? 'Shielded' : mission.resources.safety < 45 ? 'Elevated' : 'Low'}</strong></span>
          <span><Thermometer size={12} aria-hidden="true" /> Suit temp <strong>{room ? 21 : night ? 16 : 23}°C</strong></span>
          <span>Base <strong>{distance} m</strong></span>
          <span>Height <strong>{fix.altitude.toFixed(1)} m</strong></span>
        </div>
      </div>
      <div className="suit-actions">
        {nearest && <button type="button" onClick={onInteract}><ScanLine size={17} aria-hidden="true" />
          Interact · {room ? 'Room controls' : nearest.title === 'Crew' ? 'Talk to crew' : nearest.title} <kbd>E</kbd></button>}
      </div>
      {cue && <p className="suit-action-caption" role="status" key={cue.key}>{cue.caption}</p>}
      <div className="suit-buttons" aria-label="Suit controls">
        <button type="button" onClick={onLamp} aria-pressed={lamp}><Flashlight size={16} aria-hidden="true" /> Lamp</button>
        <button type="button" onClick={onNight}>{night ? <Sun size={16} /> : <Moon size={16} />}{night ? 'Day' : 'Night'} drill</button>
        <button type="button" onClick={onAudio} aria-pressed={breathing} aria-label="Suit and equipment sounds">{breathing ? <Headphones size={16} /> : <VolumeX size={16} />}</button>
        <button type="button" onClick={room ? onExitRoom : onRetry} aria-label={room ? "Exit to surface" : "Return to airlock"}><ArrowUpRight size={16} /> {room ? "Exit" : "Airlock"}</button>
      </div>
    </div>
    {suitActive && <TouchControls onMove={onMove} onDrag={onDrag} onHop={onHop} onRun={onRun} />}
  </>
}

function TouchControls({ onMove, onDrag, onHop, onRun }: Pick<Props, 'onMove' | 'onDrag' | 'onHop' | 'onRun'>) {
  const [stick, setStick] = useState([0, 0])
  const pad = useRef<{ id: number; x: number; y: number } | null>(null)
  const joystick = useRef<number | null>(null)

  function setMovement(event: PointerEvent<HTMLDivElement>) {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - left - width / 2) / (width / 2)
    const y = (event.clientY - top - height / 2) / (height / 2)
    const multiplier = 1 / Math.max(1, Math.hypot(x, y))
    const next: [number, number] = [x * multiplier, y * multiplier]
    onMove(next)
    setStick(next)
  }

  return <div className="suit-touch">
    <div className="suit-joystick" role="group" aria-label="Move joystick" onPointerDown={event => {
      joystick.current = event.pointerId
      event.currentTarget.setPointerCapture(event.pointerId)
      setMovement(event)
    }} onPointerMove={event => {
      if (joystick.current === event.pointerId) setMovement(event)
    }} onLostPointerCapture={() => {
      joystick.current = null
      onMove([0, 0])
      setStick([0, 0])
    }}><span style={{ transform: `translate(${stick[0] * 21}px, ${stick[1] * 21}px)` }} />Move</div>
    <div className="suit-look-pad" role="group" aria-label="Drag to look" onPointerDown={event => {
      pad.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
      event.currentTarget.setPointerCapture(event.pointerId)
    }} onPointerMove={event => {
      if (pad.current?.id !== event.pointerId) return
      onDrag(event.clientX - pad.current.x, event.clientY - pad.current.y)
      pad.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    }} onLostPointerCapture={() => { pad.current = null }}>Look</div>
    <div className="suit-hop">
      <button type="button" onClick={onHop}>Hop</button>
      <button type="button" onPointerDown={event => {
        event.currentTarget.setPointerCapture(event.pointerId)
        onRun(true)
      }} onLostPointerCapture={() => { onRun(false) }}>Run</button>
    </div>
  </div>
}

