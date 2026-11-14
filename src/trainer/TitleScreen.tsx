import { useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, Orbit, Radio } from 'lucide-react'
import { scenarios } from './mission'
import type { ScenarioId } from './mission'
import { archiveRecord, eventTime, loadDonkiRecord, weatherArchive } from './weather/archive'
import type { SolarRecord, WeatherId } from './weather/archive'
import './title-screen.css'

type Observation = { record: SolarRecord; fromApi: boolean }

export default function TitleScreen({ scenario, onSelect, onStart }: {
  scenario: ScenarioId; onSelect: (scenario: ScenarioId) => void; onStart: (observation?: Observation) => void
}) {
  const selected = scenarios[scenario]
  const event = selected.event
  const entry = event ? weatherArchive[event] : null
  const [records, setRecords] = useState<Partial<Record<WeatherId, Observation>>>({})
  const [unavailable, setUnavailable] = useState<Partial<Record<WeatherId, boolean>>>({})
  const observation = event ? records[event] : undefined
  const record = observation?.record ?? (event ? archiveRecord(event) : null)

  useEffect(() => {
    if (!event || !('window' in weatherArchive[event]) || records[event] || unavailable[event]) return
    const controller = new AbortController()
    const timeout = window.setTimeout(() => {
      controller.abort()
      setUnavailable(previous => ({ ...previous, [event]: true }))
    }, 6500)
    loadDonkiRecord(event, controller.signal).then(value => {
      if (value && !controller.signal.aborted) setRecords(current => ({ ...current, [event]: { record: value, fromApi: true } }))
    }).catch(() => {
      if (!controller.signal.aborted) setUnavailable(previous => ({ ...previous, [event]: true }))
    }).finally(() => window.clearTimeout(timeout))
    return () => { window.clearTimeout(timeout); controller.abort() }
  }, [event, records, unavailable])

  return <main className="game-title-screen">
    <div className="game-title-content archive-title">
      <div className="game-title-mark"><Orbit size={24} aria-hidden="true" /><span>NASA Space Apps Challenge 2026</span></div>
      <div>
        <p className="game-title-location">Shackleton Outpost / Lunar South Pole</p>
        <h1>Lunar<br />Frontier</h1>
        <p className="game-title-brief">Take command of a Moon base. Protect your crew, keep the lights on, and send three research samples to Earth.</p>
      </div>
      <div className="archive-board">
        <fieldset className="game-title-missions">
          <legend>Choose your mission</legend>
          {Object.values(scenarios).map(mission => <label key={mission.id}>
            <input type="radio" name="start-scenario" checked={scenario === mission.id} onChange={() => onSelect(mission.id)} />
            <span><strong>{mission.title}</strong><small>{mission.event ? weatherArchive[mission.event].date : 'Training scenario'}</small></span>
          </label>)}
        </fieldset>
        <section className="archive-preview" aria-label="Mission details">
          <p className="archive-source"><Radio size={15} aria-hidden="true" /> {entry?.era ?? 'Training mission'}</p>
          <h2>{selected.title}</h2>
          <p>{selected.description}</p>
          {record && <><strong>{eventTime(record.time)}</strong><p>{record.instrument}</p>
            <p role="status">{observation ? 'Historical record retrieved from NASA’s API' : event && unavailable[event] ? 'Using the bundled NASA record' : 'Checking NASA’s archive · bundled record ready'}</p></>}
          {entry && 'evidence' in entry && <p>{entry.evidence}</p>}
          {entry && <a href={record?.url ?? entry.source} target="_blank" rel="noreferrer">Open NASA record <ArrowUpRight size={14} aria-hidden="true" /></a>}
        </section>
      </div>
      <button className="launch-mission" type="button" onClick={() => onStart(record ? { record, fromApi: !!observation } : undefined)}>Start mission <ArrowRight size={20} aria-hidden="true" /></button>
    </div>
  </main>
}
