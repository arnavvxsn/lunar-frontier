import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, Camera, Check, Crosshair, Drill, FlaskConical, Layers, ScanLine, Thermometer, X } from 'lucide-react'
import cheyava from './ScienceTask-Cheyava.jpg'
import type { ScienceTaskId } from './scienceLog'
import './science-task.css'

type Finish = (quality: number) => void

const modules = {
  survey: {
    name: 'Survey Cheyava Falls',
    station: 'Bright Angel · Field optics',
    icon: ScanLine,
    note: 'Perseverance’s WATSON camera photographed Cheyava Falls. The rover’s instruments found minerals arranged in dark rings surrounding lighter spots. NASA describes the sample as a potential biosignature that needs further study.',
    link: 'https://www.jpl.nasa.gov/news/nasa-says-mars-rover-discovered-potential-biosignature-last-year/',
    linkLabel: 'Read NASA’s assessment',
  },
  context: {
    name: 'Compare the river layers',
    station: 'Neretva channel · Stratigraphy',
    icon: Layers,
    note: 'Bright Angel is an outcrop along an ancient river valley. Reactions between water and rock can make organic molecules and change minerals without life. Scientists compare where the minerals appear and consider whether the rock was heated. These reference strips are simplified training models.',
    link: 'https://www.nasa.gov/missions/mars-2020-perseverance/perseverance-rover/nasas-perseverance-rover-scientists-find-intriguing-mars-rock/',
    linkLabel: 'Explore the evidence at Bright Angel',
  },
  core: {
    name: 'Collect and seal a core',
    station: 'Delta cache · Sample handling',
    icon: Drill,
    note: 'Perseverance takes a core with a rotary-percussive drill, photographs the sample, and seals it inside an airtight titanium tube. The drill feed, heat scale and seal controls here are training settings.',
    link: 'https://www.nasa.gov/missions/mars-2020-perseverance/the-extraordinary-sample-gathering-system-of-nasas-perseverance-mars-rover/',
    linkLabel: 'See how Perseverance handles samples',
  },
} as const

export default function ScienceTask({ task, onClose, onComplete }: { task: ScienceTaskId; onClose: () => void; onComplete: Finish }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const titleId = useId()
  const job = modules[task]
  const Icon = job.icon

  useEffect(() => {
    const node = dialog.current
    if (node && !node.open) node.showModal()
    heading.current?.focus({ preventScroll: true })
    return () => node?.close()
  }, [])

  return <dialog ref={dialog} className="life-task" aria-labelledby={titleId} onCancel={event => {
    event.preventDefault()
    onClose()
  }}>
    <header className="life-task-head">
      <Icon size={24} aria-hidden="true" />
      <div><p>{job.station}</p><h2 id={titleId} ref={heading} tabIndex={-1}>{job.name}</h2></div>
      <button type="button" className="life-task-close" aria-label="Close expedition task" onClick={onClose}><X size={20} aria-hidden="true" /></button>
    </header>
    <div className="life-task-body" key={task}>
      {task === 'survey' && <SurveyBench finish={onComplete} />}
      {task === 'context' && <ContextBench finish={onComplete} />}
      {task === 'core' && <CoreBench finish={onComplete} />}
      <details className="life-task-source">
        <summary>Science behind this task</summary>
        <p>{job.note}</p>
        <a href={job.link} target="_blank" rel="noreferrer">{job.linkLabel} <ArrowUpRight size={13} aria-hidden="true" /></a>
      </details>
    </div>
  </dialog>
}

const targets = [
  { name: 'Pale vein', key: 'V', x: 18, y: 29, reading: 'A pale calcium sulfate vein crosses the rock. Water once moved through cracks and left minerals behind.' },
  { name: 'Leopard spots', key: 'R', x: 43, y: 59, reading: 'Pale patches with dark rims mark places where minerals changed. Their origin is still being studied.' },
  { name: 'Rust-colored band', key: 'M', x: 56, y: 24, reading: 'The red rock around the spots is a reference. Iron-bearing minerals such as hematite give rock this rusty color.' },
] as const

function SurveyBench({ finish }: { finish: Finish }) {
  const [selected, setSelected] = useState(1)
  const [reading, setReading] = useState<number | null>(null)
  const [recorded, setRecorded] = useState<number[]>([])
  const [scanning, setScanning] = useState<number | null>(null)
  const complete = recorded.length === targets.length

  useEffect(() => {
    if (scanning === null) return
    const timer = window.setTimeout(() => {
      setRecorded(positions => [...positions, scanning])
      setReading(scanning)
      setScanning(null)
    }, 690)
    return () => window.clearTimeout(timer)
  }, [scanning])

  return <>
    <p className="life-task-instruction">Aim at each of the three targets on the rover photo. Sweep the optics to record what you see.</p>
    <figure className="life-scope">
      <div className="life-scope-image" data-scanning={scanning !== null} style={{ '--scan-x': `${targets[selected].x}%` } as CSSProperties}>
        <img src={cheyava} alt="Cheyava Falls rock with pale mineral veins and dark rings on a rusty red band" width={960} height={699} />
        <i className="life-scope-sweep" aria-hidden="true" />
        {targets.map((target, position) => <button key={target.key} type="button" className="life-scope-point"
          style={{ left: `${target.x}%`, top: `${target.y}%` }}
          aria-label={`Aim at ${target.name.toLowerCase()}`} aria-pressed={selected === position} disabled={scanning !== null}
          data-recorded={recorded.includes(position)} onClick={() => setSelected(position)}>
          <span aria-hidden="true">{recorded.includes(position) ? <Check size={12} /> : target.key}</span>
        </button>)}
      </div>
      <figcaption>
        <span><Camera size={13} aria-hidden="true" /> WATSON · Cheyava Falls</span>
        <a href="https://science.nasa.gov/resource/perseverance-finds-a-rock-with-leopard-spots/" target="_blank" rel="noreferrer">NASA/JPL-Caltech <ArrowUpRight size={11} aria-hidden="true" /></a>
      </figcaption>
    </figure>
    <div className="life-readout" role="status">
      <Crosshair size={17} aria-hidden="true" />
      <div>
        <strong>{scanning === null ? targets[selected].name : 'Sweeping target…'}</strong>
        <p>{scanning !== null ? 'Hold the optics steady.' : reading === selected || recorded.includes(selected) ? targets[selected].reading : 'Target in frame. Sweep the optics to read this area.'}</p>
      </div>
      <span>{recorded.length} / {targets.length}</span>
    </div>
    <button type="button" className="life-action" disabled={scanning !== null || !complete && recorded.includes(selected)}
      onClick={() => complete ? finish(100) : setScanning(selected)}>
      {complete ? 'Save field image' : scanning === null ? 'Sweep optics' : 'Sweeping optics…'}
      {complete ? <Check size={18} aria-hidden="true" /> : <ScanLine size={18} aria-hidden="true" />}
    </button>
  </>
}

const checks = [
  { label: 'Water + minerals', icon: FlaskConical, result: 'Water moving through rock can change minerals and leave distinct boundaries.' },
  { label: 'Heat + minerals', icon: Thermometer, result: 'Heating can change minerals too. Scientists would need clues about when and how much this rock warmed.' },
] as const

function LayerStrip({ shifted = 0, reference = false }: { shifted?: number; reference?: boolean }) {
  return <svg viewBox="0 0 350 76" role="img" aria-label={reference ? 'Reference strip with an adjustable marker' : 'Field rock with a light sediment band'}>
    <rect width="350" height="76" fill="#734E44" />
    <path fill="#96655b" d="M0 0H350V21l-47-2-36 7-40-7-39 5-40-7-34 8-68-5L0 26Z" />
    <path fill="#654845" d="M0 55l37-13 44 6 43-12 38 10 40-7 38 10 41-5 35 4 34-8v36H0Z" />
    <g fill="none" strokeLinecap="round">
      <path d="M-10 38q53-25 106-8t117-2q48-8 149 5" stroke="#ad7f69" strokeWidth="4"/>
      <path d="M-10 60q70-16 108-7t89-2q87-16 173-4" stroke="#ad7f69" strokeWidth="5"/>
      <path d="M33 76q39-11 55-6t61-3q102-21 203-8" stroke="#bc8f71" strokeWidth="2" opacity=".64"/>
    </g>
    <g transform={`translate(${shifted} 0)`}>
      <path d="m205 0-9 13 6 9-10 12 12 11-4 12 11 9-4 10" stroke="#d1aa90" strokeWidth="11" fill="none"/>
      <path d="m204 0-8 13 6 9-10 12 12 11-4 12 11 9-4 10" stroke="#edd7b2" strokeWidth="2.5" fill="none"/>
      <line x1="199" x2="199" y1="0" y2="76" stroke="#c5f1d6" strokeDasharray="3 3" />
    </g>
  </svg>
}

function ContextBench({ finish }: { finish: Finish }) {
  const [offset, setOffset] = useState(21)
  const [aligned, setAligned] = useState(false)
  const [running, setRunning] = useState<number | null>(null)
  const [done, setDone] = useState<number[]>([])
  const target = 62
  const near = Math.abs(target - offset) <= 3

  useEffect(() => {
    if (running === null) return
    const timer = window.setTimeout(() => {
      setDone(previous => [...previous, running])
      setRunning(null)
    }, 850)
    return () => window.clearTimeout(timer)
  }, [running])

  return <>
    <p className="life-task-instruction">{aligned
      ? 'Run both model tests. Compare how each process could change the minerals.'
      : 'Slide the reference strip until its pale band lines up with the field strip. A matching layer gives you a place to compare the minerals.'}
    </p>
    {!aligned ? <>
      <div className="life-layers" data-aligned={near}>
        <div><span>Field strip</span><LayerStrip /></div>
        <div><span>Reference strip</span><LayerStrip reference shifted={(offset - target) * 2.5} /></div>
      </div>
      <RangeControl label="Move the reference strip" min={0} max={100} value={offset} low={target - 3} high={target + 3} onChange={setOffset} />
      <p className="life-task-note" role="status">{near ? 'Pale bands aligned.' : 'Match the pale bands or line up the slider with the marked range.'}</p>
      <button type="button" className="life-action" disabled={!near} onClick={() => setAligned(true)}>Lock alignment <Crosshair size={18} aria-hidden="true" /></button>
    </> : <>
      <div className="life-models">
        {checks.map((check, position) => {
          const Icon = check.icon
          const finished = done.includes(position)
          return <div key={check.label} className="life-model" data-running={running === position} data-done={finished}>
            <button type="button" disabled={running !== null || finished} onClick={() => setRunning(position)}>
              <Icon size={21} aria-hidden="true" /> <strong>{check.label}</strong>
              {finished ? <Check size={16} aria-hidden="true" /> : <ArrowRight size={16} aria-hidden="true" />}
            </button>
            <div className="life-model-light" aria-hidden="true"><i/></div>
            <p>{finished ? check.result : running === position ? 'Checking the model…' : 'Run model test'}</p>
          </div>
        })}
      </div>
      <p className="life-task-note" role="status">{done.length === checks.length
        ? 'Both models give you explanations to investigate. More evidence is needed to tell which fits this rock.'
        : `${done.length} / ${checks.length} models compared`}</p>
      <button type="button" className="life-action" disabled={done.length !== checks.length} onClick={() => finish(100)}>Log comparison <Check size={18} aria-hidden="true" /></button>
    </>}
  </>
}

function RangeControl({ label, min, max, value, low, high, onChange, unit = '', disabled = false }: {
  label: string; min: number; max: number; low: number; high: number; value: number; onChange: (value: number) => void; unit?: string; disabled?: boolean;
}) {
  return <label className="life-task-range">
    <span><strong>{label}</strong><output>{value}{unit}</output></span>
    <input type="range" min={min} max={max} value={value} disabled={disabled} onChange={event => onChange(Number(event.target.value))}
      style={{ '--low': `${(low - min) * 100 / (max - min)}%`, '--high': `${(high - min) * 100 / (max - min)}%` } as CSSProperties}
      aria-label={label} aria-valuetext={`${value}${unit}, aligned range ${low} to ${high}${unit}`} />
  </label>
}

const drillDepth = 5
const stableFeed = [35, 55] as const
type DrillState = { depth: number; heat: number; running: boolean; jammed: boolean; jams: number }
const freshDrill: DrillState = { depth: 0, heat: 18, running: false, jammed: false, jams: 0 }

function turnBit(drill: DrillState, feed: number): DrillState {
  if (drill.jammed || drill.depth >= drillDepth) return drill
  if (!drill.running) return drill.heat > 18 ? { ...drill, heat: Math.max(18, drill.heat - 2.4) } : drill
  const fast = feed > stableFeed[1]
  const stride = fast ? .23 : feed < stableFeed[0] ? feed * .003 : .17
  const heat = drill.heat + (fast ? 3.7 + (feed - stableFeed[1]) * .22 : feed > 0 ? .45 : -.45)
  if (heat >= 100) return { ...drill, heat: 100, running: false, jammed: true, jams: drill.jams + 1 }
  const depth = Math.min(drillDepth, drill.depth + stride)
  return { ...drill, depth, heat: Math.max(18, heat), running: depth < drillDepth }
}

function CoreBench({ finish }: { finish: Finish }) {
  const [feed, setFeed] = useState(43)
  const [drill, setDrill] = useState(freshDrill)
  const [seal, setSeal] = useState(1)
  const [documented, setDocumented] = useState(false)
  const sealMark = 5
  const reached = drill.depth >= drillDepth
  const aligned = seal === sealMark
  const quality = Math.max(65, 100 - drill.jams * 10)
  const hot = drill.heat >= 70

  useEffect(() => {
    if (reached || drill.jammed) return
    const timer = window.setInterval(() => setDrill(previous => turnBit(previous, feed)), 100)
    return () => window.clearInterval(timer)
  }, [drill.jammed, feed, reached])

  return reached ? <>
    <p className="life-task-instruction">Line up the two marks on the cap. Photograph the tube before you seal it.</p>
    <div className="life-seal" data-photographed={documented}>
      <div className="life-seal-wheel" data-aligned={aligned} aria-hidden="true">
        <div className="life-seal-fixed" style={{ transform: `rotate(${sealMark * 45}deg)` }}><span/></div>
        <div className="life-seal-cap" style={{ transform: `rotate(${seal * 45}deg)` }}><span/></div>
        <div className="life-seal-hub" />
      </div>
      <div className="life-turn" aria-label="Rotate sample tube seal">
        <button type="button" aria-label="Turn cap left" onClick={() => setSeal(previous => (previous + 7) % 8)}><ArrowLeft size={19} aria-hidden="true" /></button>
        <p role="status">{aligned ? 'Seal marks aligned' : `Cap mark ${seal + 1} · Target ${sealMark + 1}`}</p>
        <button type="button" aria-label="Turn cap right" onClick={() => setSeal(previous => (previous + 1) % 8)}><ArrowRight size={19} aria-hidden="true" /></button>
      </div>
    </div>
    <button type="button" className="life-secondary" disabled={documented} onClick={() => setDocumented(true)}>
      {documented ? <Check size={17} aria-hidden="true" /> : <Camera size={17} aria-hidden="true" />}
      {documented ? 'Tube photo saved' : 'Photograph sample tube'}
    </button>
    <button type="button" className="life-action" disabled={!aligned || !documented} onClick={() => finish(quality)}>Seal and label tube <ArrowDownToLine size={18} aria-hidden="true" /></button>
  </> : <>
    <p className="life-task-instruction">Keep the feed in the marked range while drilling 5 cm. Pause to cool the bit if the heat climbs.</p>
    <div className="life-drill" data-running={drill.running} data-hot={hot} style={{ '--depth': `${Math.floor(drill.depth * 11)}px` } as CSSProperties} aria-hidden="true">
      <div className="life-drill-head"><span/></div>
      <div className="life-drill-rock" />
      <div className="life-drill-dust" />
    </div>
    <div className="life-drill-metrics">
      <div><label htmlFor="science-drill-depth">Core depth <strong>{drill.depth.toFixed(1)} / {drillDepth} cm</strong></label>
        <meter id="science-drill-depth" min={0} max={drillDepth} value={drill.depth} /></div>
      <div data-hot={hot}><label htmlFor="science-drill-heat">Bit heat <strong>{Math.round(drill.heat)}%</strong></label>
        <meter id="science-drill-heat" min={0} max={100} value={drill.heat} /></div>
    </div>
    <RangeControl label="Drill feed" min={0} max={100} value={feed} low={stableFeed[0]} high={stableFeed[1]} onChange={setFeed} unit="%" disabled={drill.jammed}/>
    <p className="life-task-note" role="status">{drill.jammed ? 'Bit jammed from heat. Clear it and lower the feed before restarting.'
      : hot ? 'The bit is hot. Pause to cool it.'
      : drill.running && feed > stableFeed[1] ? 'Feed is high. Bring it back to the marked range.'
      : 'Steady feed uses 35–55%.'}</p>
    <button type="button" className="life-action" disabled={!drill.jammed && !drill.running && feed === 0} onClick={() => setDrill(previous => previous.jammed
      ? { ...previous, jammed: false, depth: Math.max(0, previous.depth - .7), heat: 34 }
      : { ...previous, running: !previous.running })}>
      {drill.jammed ? 'Clear drill jam' : drill.running ? 'Pause drill' : 'Run drill'} <Drill size={18} aria-hidden="true" />
    </button>
  </>
}
