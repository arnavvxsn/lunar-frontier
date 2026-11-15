import { useEffect, useId, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { Activity, ArrowDownToLine, ArrowUpRight, Check, CircuitBoard, Fan, FlaskConical, ScanLine, Sun, Thermometer, X } from 'lucide-react'
import type { MarsTaskId } from './marsConfig'
import './MarsTask.css'

type Action = (kind: 'scan' | 'accept') => void
type BenchProps = {onFinish: () => void; onSound?: Action}

const jobs = {
  solar: {
    title: 'Clear the solar array',
    station: 'Power station',
    fact: 'Dust shaded the panels on NASA’s InSight lander. The team let Martian wind carry away dust by sprinkling sand near an array. This training station has its own sweeping tool.',
    source: 'https://www.jpl.nasa.gov/news/nasas-insight-mars-lander-gets-a-power-boost/',
    sourceLabel: 'How InSight recovered power',
    icon: Sun,
  },
  oxygen: {
    title: 'Start oxygen production',
    station: 'Oxygen plant',
    fact: 'The real MOXIE used a filter, compressor, and a hot ceramic cell to separate oxygen from carbon dioxide. Perseverance’s instrument operated at about 800 °C. The airflow marks here belong to the training plant.',
    source: 'https://pds.nasa.gov/ds-view/pds/viewContext.jsp?identifier=urn%3Anasa%3Apds%3Acontext%3Ainstrument%3Amars2020.moxie&version=1.2',
    sourceLabel: 'NASA’s MOXIE instrument',
    icon: Fan,
  },
  sample: {
    title: 'Read the river rocks',
    station: 'Delta field lab',
    icon: FlaskConical,
  },
} as const

const sampleGoals = [
  {
    core: 1,
    instruction: 'Inspect the cores and log the one that tells you a fast river once carried pebbles here.',
    hint: 'Look for round pebbles set into the rock. Compare another core.',
    fact: 'Perseverance collected a real core named Otis Peak. It came from a conglomerate, a rock made of pebbles cemented together. Their round shapes and sizes helped scientists infer how ancient water moved.',
    source: 'https://science.nasa.gov/resource/meet-the-mars-samples-otis-peak-sample-20/',
    sourceLabel: 'Meet the real Otis Peak sample',
  },
  {
    core: 0,
    instruction: 'Inspect the cores and log the one that records fine grains settling in quiet water.',
    hint: 'Look for thin layers of tiny grains. A quiet lake lets these grains settle to the bottom.',
    fact: 'Perseverance found finely grained sedimentary rock at Wildcat Ridge in Jezero Crater. Scientists think it may have formed as the ancient lake evaporated.',
    source: 'https://science.nasa.gov/resource/perseverance-rock-cores-from-wildcat-ridge/',
    sourceLabel: 'See the real Wildcat Ridge cores',
  },
  {
    core: 2,
    instruction: 'Inspect the cores and log the one with crystals that could have grown as molten rock cooled.',
    hint: 'Look for sharp crystals that fit together like puzzle pieces. Crystals can grow when magma cools.',
    fact: 'Perseverance found rock rich in coarse olivine crystals on the Jezero Crater floor. Its texture suggests that the crystals grew as a body of magma slowly cooled underground.',
    source: 'https://ntrs.nasa.gov/citations/20220012767',
    sourceLabel: 'Read the rover team’s olivine study',
  },
] as const

export default function MarsTask({ task, sol = 1, onComplete, onClose, onSound }: {
  task: MarsTaskId; sol?: number; onComplete: () => void; onClose: () => void; onSound?: Action
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const titleId = useId()
  const goal = sampleGoals[(sol - 1) % sampleGoals.length]
  const content = task === 'sample' ? { ...jobs.sample, ...goal } : jobs[task]
  const Icon = content.icon

  useEffect(() => {
    const node = ref.current
    if (node && !node.open) node.showModal()
    heading.current?.focus({ preventScroll: true })
    return () => node?.close()
  }, [])

  function finish() {
    onSound?.('accept')
    onComplete()
  }

  return <dialog ref={ref} className="mars-task" aria-labelledby={titleId} onCancel={event => {
    event.preventDefault()
    onClose()
  }}>
    <header className="mars-task-head">
      <Icon size={22} aria-hidden="true" />
      <div>
        <span>{content.station}</span>
        <h2 id={titleId} ref={heading} tabIndex={-1}>{content.title}</h2>
      </div>
      <button type="button" className="mars-task-exit" aria-label="Close task" onClick={onClose}><X size={21} /></button>
    </header>

    <div className="mars-task-body">
      {task === 'solar' && <DustBench onFinish={finish} onSound={onSound} />}
      {task === 'oxygen' && <OxygenBench onFinish={finish} />}
      {task === 'sample' && <SampleBench key={goal.core} goal={goal} onFinish={finish} onSound={onSound} />}
      <details className="mars-task-fact">
        <summary>How it works on Mars</summary>
        <p>{content.fact}</p>
        <a href={content.source} target="_blank" rel="noreferrer">{content.sourceLabel} <ArrowUpRight size={13} aria-hidden="true" /></a>
      </details>
    </div>
  </dialog>
}

const tileCount = 9
const dustMask = (1 << tileCount) - 1

function DustBench({ onFinish, onSound }: BenchProps) {
  const [swept, setSwept] = useState(0)
  const brushed = useRef(0)
  const pointer = useRef<number | null>(null)
  const cleaned = Array.from({length: tileCount}, (_, index) => (swept & (1 << index)) !== 0)
  const count = cleaned.filter(Boolean).length
  const done = swept === dustMask

  function brush(index: number) {
    const mark = 1 << index
    if (brushed.current & mark) return
    brushed.current |= mark
    setSwept(brushed.current)
    onSound?.('scan')
  }

  function brushAt(event: PointerEvent<HTMLDivElement>, hit: Element | null) {
    const cell = hit?.closest<HTMLElement>('[data-panel-tile]')
    if (cell && event.currentTarget.contains(cell)) brush(Number(cell.dataset.panelTile))
  }

  return <>
    <p className="mars-task-instruction">Drag your brush across the dust or tap each panel section. Clean all nine sections to reconnect the array.</p>
    <div className="mars-task-solar" role="group" aria-label="Solar panel sections"
      onPointerDown={event => {
        if (event.button !== 0 || pointer.current !== null) return
        pointer.current = event.pointerId
        brushAt(event, event.target instanceof Element ? event.target : null)
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={event => {
        if (event.pointerId === pointer.current) brushAt(event, document.elementFromPoint(event.clientX, event.clientY))
      }}
      onLostPointerCapture={event => {
        if (pointer.current === event.pointerId) pointer.current = null
      }}>
      {cleaned.map((clear, index) => <button key={index} type="button" data-panel-tile={index}
        data-clean={clear} aria-label={`Section ${index + 1}, ${clear ? 'clean' : 'dusty'}`}
        onClick={() => brush(index)}>
        <span aria-hidden="true" />
        <small aria-hidden="true">{String(index + 1).padStart(2, '0')}</small>
        {clear && <Check size={17} aria-hidden="true" />}
      </button>)}
    </div>
    <div className="mars-task-level">
      <p role="status"><strong>{count} / {tileCount}</strong> sections clear</p>
      <meter value={count} min={0} max={tileCount} aria-label="Clean solar panel sections" />
    </div>
    <button type="button" className="mars-task-commit" disabled={!done} onClick={onFinish}>
      Reconnect array <CircuitBoard size={17} aria-hidden="true" />
    </button>
  </>
}

const gauges = [
  { label: 'Intake flow', min: 0, max: 100, step: 5, low: 55, high: 65, unit: '%', icon: Fan },
  { label: 'Cell temperature', min: 500, max: 900, step: 10, low: 790, high: 810, unit: ' °C', icon: Thermometer },
] as const

function OxygenBench({ onFinish }: BenchProps) {
  const [setting, setSetting] = useState<number[]>([25, 630])
  const stable = gauges.every((gauge, i) => setting[i] >= gauge.low && setting[i] <= gauge.high)
  return <>
    <p className="mars-task-instruction">Move both controls into their marked ranges. Then send Martian air through the hot cell.</p>
    <div className="mars-task-flow" data-stable={stable} aria-hidden="true">
      <span>CO₂ intake</span><i /><span>Hot cell</span><i /><span>O₂ outlet</span>
    </div>
    <div className="mars-task-gauges">
      {gauges.map((gauge, index) => {
        const Icon = gauge.icon
        const safe = setting[index] >= gauge.low && setting[index] <= gauge.high
        const range = `${gauge.low}–${gauge.high}${gauge.unit}`
        return <div className="mars-task-gauge" data-safe={safe} key={gauge.label}>
          <label><span><Icon size={16} aria-hidden="true" />{gauge.label}</span><strong>{setting[index]}{gauge.unit}</strong>
            <input type="range" min={gauge.min} max={gauge.max} step={gauge.step} value={setting[index]}
              aria-label={gauge.label} aria-valuetext={`${setting[index]}${gauge.unit}, target ${range}`}
              onChange={event => {
                const value = Number(event.target.value)
                setSetting(previous => previous.map((reading, i) => i === index ? value : reading))
              }}
              style={{ backgroundImage: safeBand(gauge) }} />
          </label>
          <p><span>Target {range}</span><strong>{safe ? 'In range' : setting[index] < gauge.low ? 'Too low' : 'Too high'}</strong></p>
        </div>
      })}
    </div>
    <button type="button" className="mars-task-commit" disabled={!stable} onClick={onFinish}>
      Start separation <Activity size={17} aria-hidden="true" />
    </button>
  </>
}

function safeBand({min, max, low, high}: typeof gauges[number]) {
  const start = (low - min) / (max - min) * 100
  const end = (high - min) / (max - min) * 100
  return `linear-gradient(90deg, #313233 ${start}%, #86ad98 ${start}% ${end}%, #313233 ${end}%)`
}

const cores = [
  { name: 'Core A', feature: 'Thin layers of fine grains.', clue: 'These fine layers may have built up slowly in quiet water.' },
  { name: 'Core B', feature: 'Round pebbles packed together.', clue: 'Fast-moving water can carry pebbles this big. Rolling and bumping wears their edges round.' },
  { name: 'Core C', feature: 'Sharp-edged mineral crystals.', clue: 'These crystals fit together like a puzzle. Some rocks form this way as melted rock cools.' },
] as const

function SampleBench({ goal, onFinish, onSound }: BenchProps & {goal: typeof sampleGoals[number]}) {
  const [sample, setSample] = useState<number | null>(null)
  const [feedback, setFeedback] = useState('')
  const reading = sample === null ? null : cores[sample]

  return <>
    <p className="mars-task-instruction">{goal.instruction}</p>
    <div className="mars-task-cores" role="group" aria-label="Rock core microscope">
      {cores.map((core, index) => <button type="button" key={core.name} aria-pressed={sample === index} onClick={() => {
        setSample(index)
        setFeedback('')
        onSound?.('scan')
      }}>
        <span className="mars-task-core" data-texture={index} aria-hidden="true"><i /></span>
        <strong>{core.name}</strong>
        <small>Inspect</small>
      </button>)}
    </div>
    <div className="mars-task-reading" role="status">
      <ScanLine size={17} aria-hidden="true" />
      {reading ? <div><strong>{reading.feature}</strong><p>{reading.clue}</p></div> : <p>Choose a core to magnify its texture.</p>}
    </div>
    {feedback && <p className="mars-task-feedback" role="status">{feedback}</p>}
    <button type="button" className="mars-task-commit" disabled={sample === null} onClick={() => {
      if (sample === goal.core) onFinish()
      else setFeedback(goal.hint)
    }}>Log this core <ArrowDownToLine size={17} aria-hidden="true" /></button>
  </>
}
