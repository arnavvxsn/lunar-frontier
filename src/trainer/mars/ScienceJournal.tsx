import { useState } from 'react'
import type { DragEvent, ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, Check, Clock, Fingerprint, FlaskConical, Images, Layers3, MapPin, Radio, ScanLine } from 'lucide-react'
import { canTransmit, checkedOn, scienceGoals, scienceIds, scienceSources } from './scienceLog'
import type { Conclusion, ScienceProgress, ScienceStatus, ScienceTaskId } from './scienceLog'
import './science-journal.css'
import image from './ScienceTask-Cheyava.jpg'

const types = { survey: Images, context: Layers3, core: FlaskConical }
const conclusions: Record<Conclusion, string> = {
  candidate: 'Possible biosignature. More study is needed.',
  tooStrong: 'These measurements are enough to confirm ancient microbes.',
}

export function StatusChip({ status }: { status: ScienceStatus }) {
  return <span className="science-status" data-status={status}>{status === 'Research' ? 'Ongoing research' : status}</span>
}

type ScienceJournalProps = {
  science: ScienceProgress
  now: number
  onPin: (id: ScienceTaskId) => void
  onSend: (value: Conclusion) => void
  onReply: () => void
  onRevise: () => void
}

export function ScienceJournal({ science, now, onPin, onSend, onReply, onRevise }: ScienceJournalProps) {
  const [draft, setDraft] = useState<Conclusion | null>(null)
  const [dropped, setDropped] = useState(false)
  const count = scienceIds.filter(id => !!science.records[id]).length
  const remaining = science.message ? Math.max(0, Math.ceil((science.message.due - now) / 1000)) : 0
  const accepted = science.message?.conclusion === 'candidate'
  const ready = canTransmit(science)
  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDropped(false)
    const item = scienceIds.find(id => id === event.dataTransfer.getData('text/plain'))
    if (item && !science.pinned.includes(item)) onPin(item)
  }
  return <section className="science-journal" aria-labelledby="evidence-title">
    <header className="science-intro">
      <div><h3 id="evidence-title">Evidence board</h3><p>Pin your observations to compare three kinds of evidence.</p></div>
      <StatusChip status="Simulated" />
    </header>
    <div className="science-inventory" aria-label="Recorded observations">
      {scienceIds.map(id => {
        const goal = scienceGoals[id]
        const Icon = types[id]
        const data = science.records[id]
        const pinned = science.pinned.includes(id)
        return <button type="button" key={id}
          className="science-clue" disabled={!data || !!science.message} aria-pressed={pinned}
          aria-label={`${pinned ? 'Unpin' : 'Pin'} ${goal.entry}`}
          draggable={!!data && !science.message}
          onDragStart={event => event.dataTransfer.setData('text/plain', id)}
          onClick={() => onPin(id)}>
          <Icon size={19} aria-hidden="true" />
          <span><strong>{goal.entry}</strong><small>{data ? goal.kind : 'Visit the field station'}</small></span>
          {pinned ? <Check size={16} aria-hidden="true" /> : <MapPin size={16} aria-hidden="true" />}
        </button>
      })}
    </div>
    <div className="science-board" data-drag={dropped}
      onDragOver={event => { event.preventDefault(); setDropped(true) }} onDragLeave={() => setDropped(false)} onDrop={drop}>
      <div className="science-board-title"><strong>Evidence pinned</strong><span>{science.pinned.length} / 3 types</span></div>
      <div className="science-cards">
        {scienceIds.map(id => {
          const goal = scienceGoals[id]
          const record = science.records[id]
          const Icon = types[id]
          return record && science.pinned.includes(id) ? <article key={id} className="science-pinned">
            <header><Icon size={15} /><strong>{goal.kind}</strong></header>
            {id === 'survey' && <img src={image} alt="Perseverance WATSON close-up showing bright veins and dark-rimmed spots" />}
            <p>{goal.clue}</p>
            {id !== 'context' && <small>{goal.note}</small>}
            <small>{id === 'core' ? `Tube BA-01 · Sol ${record.sol} · Handling ${record.quality}%` : `Recorded on Sol ${record.sol}`}</small>
            <a href={goal.source} target="_blank" rel="noreferrer">{id === 'survey' ? 'Image · NASA/JPL-Caltech' : 'NASA field record'} <ArrowUpRight size={12} /></a>
          </article> : <div className="science-placeholder" key={id}><Icon size={18}/><span>{goal.kind}</span></div>
        })}
      </div>
      {science.records.context && science.pinned.includes('context') && <p className="science-alternative"><Fingerprint size={17} /> {scienceGoals.context.note}</p>}
    </div>
    {science.message ? <div className="science-radio" role="status">
      <Radio size={22} />
      <div><strong>{remaining ? 'Report in flight' : accepted ? 'Review from Earth received' : 'Earth requested a revision'}</strong>
        <p>{remaining ? 'You can keep exploring while the reply travels back.' : accepted ? 'The team filed your candidate for further study.' : 'The images and core still leave room for non-biological explanations.'}</p>
      </div>
      {remaining > 0 ? <time aria-label="Time until response">{remaining} s</time> : <>
        <button type="button" onClick={onReply}>{science.reel ? 'Replay debrief' : 'View debrief'} <ArrowRight size={16} /></button>
        {!accepted && science.reel && <button type="button" onClick={() => { setDraft(null); onRevise() }}>Revise report</button>}
      </>}
    </div> : <section className="science-submit" aria-label="Send findings to Earth">
      <strong><Radio size={16} /> Report to Earth</strong>
      {ready ? <>
        <p>What do these observations support?</p>
        <fieldset>
          <legend className="science-visually-hidden">Choose your conclusion</legend>
          {(Object.keys(conclusions) as Conclusion[]).map(id => <label key={id}>
            <input type="radio" name="mars-conclusion" checked={draft === id} onChange={() => setDraft(id)} />
            <span>{conclusions[id]}</span>
          </label>)}
        </fieldset>
        <button type="button" className="mars-primary" disabled={!draft} onClick={() => { if (draft) onSend(draft) }}>Transmit report <Radio size={16} /></button>
        <small><Clock size={13} /> Radio delay is compressed for play.</small>
      </> : <p>{count < scienceIds.length ? `Visit all three field stations. ${count} of 3 observations recorded.` : 'Pin all three observations to unlock the report.'}</p>}
    </section>}
  </section>
}

type Reference = { title: string; status: ScienceStatus; body: ReactNode; source: string; agency: string; verified?: boolean }
const references: Reference[] = [
  { title: 'Cheyava Falls · Perseverance', status: 'Research', agency: 'NASA/JPL', source: scienceSources.bright,
    body: 'The Sapphire Canyon sample from Jezero contains possible biosignatures. Researchers are still investigating how they formed.' },
  { title: 'Rosalind Franklin · Oxia Planum', status: 'Planned', agency: 'ESA', source: scienceSources.exomars, verified: true,
    body: 'ESA is targeting a 2028 launch and 2030 arrival at the clay-rich Oxia Planum site. The rover is designed to drill up to 2 m for protected samples.' },
  { title: 'Ares landing vehicle', status: 'Concept', agency: 'NASA', source: 'https://ntrs.nasa.gov/citations/20170008283',
    body: 'A NASA study modeled a 10 m crewed lander. The Ares vehicle is a fictional rendering based on that design envelope.' },
  { title: 'CHAPEA · Mars Dune Alpha', status: 'Simulated', agency: 'NASA', source: scienceSources.chapea, verified: true,
    body: 'Four volunteers finished NASA’s second yearlong Mars habitat simulation on October 31, 2026, at Johnson Space Center on Earth.' },
]

export function ScienceReferences() {
  return <>
    {references.map(fact => <article className="science-reference" key={fact.title}>
      <StatusChip status={fact.status}/>
      <h3>{fact.title}</h3>
      <p>{fact.body}</p>
      {fact.verified && <small>Last verified <time dateTime={checkedOn}>November 15, 2026</time></small>}
      <a href={fact.source} target="_blank" rel="noreferrer">{fact.agency} reference <ArrowUpRight size={13} /></a>
    </article>)}
  </>
}

export function DiscoveryCard({ id, ready, onSelect }: { id: ScienceTaskId; ready: boolean; onSelect: () => void }) {
  const goal = scienceGoals[id]
  const Icon = types[id]
  return <button className="science-job" type="button" onClick={onSelect}>
    <Icon size={21} aria-hidden="true"/>
    <span><strong>{goal.title}</strong><small>{goal.kind}</small></span>
    {ready ? <Check size={18} aria-label="Evidence recorded" /> : <ScanLine size={18} aria-hidden="true" />}
  </button>
}
