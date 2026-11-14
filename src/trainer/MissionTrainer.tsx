import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowRight, ArrowUpRight, BatteryCharging, BookOpen, Check, CircleHelp,
  Clock3, FlaskConical, Moon, Orbit, Radio, RotateCcw, Shield, Sprout, Sun,
  TriangleAlert, Truck, Wind, X,
} from 'lucide-react'
import {
  baseBudget, commitChoice, completeTask, currentShift, forecast, LANDER_STORM_SUPPORT, scenarios, shifts, SIGNAL_DELAY_MS,
  sources, startMission, TARGET_SAMPLES, TASK_POWER_SAVINGS,
} from './mission'
import type { IconId, Mission, Outcome, ScenarioId, Source } from './mission'
import './trainer.css'
import OutpostViewer from './outpost/OutpostViewer'
import Tablet from './Tablet'
import TitleScreen from './TitleScreen'
import './game-screen.css'
import ShiftRecap from './ShiftRecap'
import { outcomeCue } from './outpost/views'
import type { Flight } from './outpost/views'
import StationTask from './tasks/StationTask'
import ImpactLab from './impact/ImpactLab'
import { alertAt, startRadar } from './impact/defense'
import type { Playback } from './impact/ImpactScene'
import { impactAt, readSandboxHistory, saveSandboxHistory } from './impact/physics'
import type { Impact } from './impact/physics'
import { useMissionAudio } from './outpost/sound'
import { archiveRecord, eventTime, weatherArchive } from './weather/archive'
import type { SolarRecord } from './weather/archive'
import { fieldData, tasks } from './tasks/catalog'

const icons: Record<IconId, typeof Moon> = {
  battery: BatteryCharging, wind: Wind, rover: Truck, shield: Shield,
  sprout: Sprout, lab: FlaskConical, radio: Radio, clock: Clock3, moon: Moon,
}

const resources = [
  { id: 'power', label: 'Power', icon: BatteryCharging },
  { id: 'oxygen', label: 'Oxygen', icon: Wind },
  { id: 'safety', label: 'Crew safety', icon: Shield },
] as const

type Panel = 'science' | 'help' | 'log' | 'missions' | 'field'
const panelTitles: Record<Panel, string> = {
  help: 'How to play', science: 'The science behind the mission', log: 'Mission log', missions: 'Choose a mission', field: 'NASA field data',
}

const formatChange = (value: number) => value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : '0'
const shiftNumber = (number: number) => String(number).padStart(2, '0')

function SourceLink({ source }: { source: Source }) {
  return <a className="source-link" href={source.url} target="_blank" rel="noreferrer">
    {source.title}<ArrowUpRight aria-hidden="true" size={14} />
  </a>
}

function ResourceChanges({ result }: { result: Outcome }) {
  const chips: { key: string; text: string; positive: boolean }[] = resources.filter(({ id }) => result.delta[id] !== 0).map(({ id, label }) => ({
    key: id, text: `${formatChange(result.delta[id])} ${label.toLowerCase()}`, positive: result.delta[id] > 0,
  }))
  if (result.samples) chips.push({ key: 'samples', text: `+${result.samples} ${result.samples === 1 ? 'sample' : 'samples'}`, positive: true })
  if (result.shift === 'radio' && !result.alert) {
    chips.push({ key: 'sent', text: `${result.sent} sent`, positive: result.sent > 0 })
  }

  return <span className="change-list">
    {chips.map(chip => <span className={`change ${chip.positive ? 'positive' : 'negative'}`} key={chip.key}>{chip.text}</span>)}
    {result.shield && <span className="change positive">Stronger shelter</span>}
    {result.crop && <span className="change positive">Greens for repair shift</span>}
    {result.alert && <span className="change critical"><TriangleAlert size={13} aria-hidden="true" /> Ends run</span>}
  </span>
}

function MissionStatus({ mission }: { mission: Mission }) {
  const hasContact = mission.log.at(-1)?.shift === 'radio'
  const count = hasContact ? mission.sent : mission.samples
  return <section className="card status-card" aria-labelledby="outpost-status">
    <div className="section-top">
      <h2 id="outpost-status">Outpost status</h2>
      <span className="status-unit">OUT OF 100</span>
    </div>
    <div className="meters">
      {resources.map(({ id, label, icon: Icon }) => {
        const amount = mission.resources[id]
        return <div className={`meter meter-${id} ${amount <= 20 ? 'meter-low' : ''}`} key={id}>
          <span className="meter-icon"><Icon size={17} aria-hidden="true" /></span>
          <div className="meter-body">
            <div className="meter-caption"><label id={`meter-${id}`}>{label}</label><strong>{amount}</strong></div>
            <div className="meter-track" role="meter" aria-labelledby={`meter-${id}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={amount}>
              <span style={{ width: `${amount}%` }} />
            </div>
          </div>
        </div>
      })}
    </div>
    <div className="science-target">
      <div className="target-label"><FlaskConical size={17} aria-hidden="true" /> Samples {hasContact ? 'sent' : 'collected'}</div>
      <div className="target-value" aria-label={`${count} of ${TARGET_SAMPLES} needed`}>
        {Array.from({ length: TARGET_SAMPLES }, (_, index) => <span className={index < count ? 'filled' : ''} key={index} />)}
        <strong>{count}<span>/{TARGET_SAMPLES}</span></strong>
      </div>
    </div>
  </section>
}

function MissionPlan({ mission, reviewing, onLog }: { mission: Mission; reviewing: boolean; onLog: () => void }) {
  const last = mission.log.at(-1)
  const activeIndex = reviewing ? mission.log.length - 1 : last && last.status !== 'active' ? -1 : mission.log.length
  return <section className="card plan-card" aria-labelledby="mission-plan">
    <div className="section-top"><h2 id="mission-plan">Mission plan</h2>
      <button className="text-button" onClick={onLog}>View log <ArrowUpRight size={14} aria-hidden="true" /></button>
    </div>
    <ol className="shift-list">
      {scenarios[mission.scenario].order.map((id, index) => {
        const result = mission.log[index]
        const isCurrent = activeIndex === index
        return <li key={id} className={`shift-item${isCurrent ? ' current' : ''}${result ? ' finished' : ''}`} aria-current={isCurrent ? 'step' : undefined}>
          <span className="shift-marker">
            {result?.status === 'aborted' ? <X size={13} aria-label="Ended" /> : result ? <Check size={13} aria-label="Completed" /> : shiftNumber(index + 1)}
          </span>
          <span>{shifts[id].title}</span>
          {isCurrent && <span className="current-label">{reviewing ? 'Review' : 'Now'}</span>}
        </li>
      })}
    </ol>
  </section>
}

function replayHint(mission: Mission, outcome: Outcome) {
  if (outcome.status === 'partial') return mission.samples >= TARGET_SAMPLES
    ? 'The short check-in can carry at most two samples. Save enough power for a full or compressed report.'
    : 'Try making room in your power budget for the rover or rock lab before the Earth call.'
  if (outcome.status !== 'aborted') return null
  if (mission.resources.power === 0) return 'Try banking more power in sunlight or choosing a lower-power job in shadow.'
  if (mission.resources.oxygen === 0) return 'Try filling the air tanks earlier or choosing a faster upload.'
  return 'Try reinforcing the shelter ahead of the alert and keeping the crew inside during the storm.'
}

function MissionTrainer() {
  const [scenario, setScenario] = useState<ScenarioId>('gannon')
  const [run, setRun] = useState<Mission | null>(null)
  if (!run) return <TitleScreen scenario={scenario} onSelect={setScenario} onStart={observation => setRun(startMission(scenario, observation))} />
  return <Game initialMission={run} onTitle={() => setRun(null)} />
}

function Game({ initialMission, onTitle }: { initialMission: Mission; onTitle: () => void }) {
  const [mission, setMission] = useState(initialMission)
  const [arrival, setArrival] = useState(true)
  const finishArrival = useCallback(() => setArrival(false), [])
  const [viewerVersion, setViewerVersion] = useState(0)
  const [audioOn, setAudioOn] = useState(false)
  const play = useMissionAudio(audioOn)
  const [tabletOpen, setTabletOpen] = useState(false)
  const [choiceId, setChoiceId] = useState<string | null>(null)
  const [reviewing, setReviewing] = useState(false)
  const [recap, setRecap] = useState<'pending' | 'open' | 'dismissed'>('dismissed')
  const [replay, setReplay] = useState(0)
  const [sceneState, setSceneState] = useState<'loading' | 'ready' | 'unavailable'>('loading')
  const [transmission, setTransmission] = useState<Flight | null>(null)
  const [incoming, setIncoming] = useState<Playback[]>([])
  const [impactOpen, setImpactOpen] = useState(false)
  const [sandboxCraters, setSandboxCraters] = useState<Impact[]>(readSandboxHistory)
  const [taskOpen, setTaskOpen] = useState(false)
  const openTask = useCallback(() => setTaskOpen(true), [])
  const [panel, setPanel] = useState<Panel | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const viewerRef = useRef<HTMLElement>(null)
  const focusOnUpdate = useRef<'viewer' | 'briefing' | null>(null)

  const scenario = scenarios[mission.scenario]
  const historical = scenario.event ? weatherArchive[scenario.event] : null
  const observation: SolarRecord | undefined = mission.record ?? (scenario.event ? archiveRecord(scenario.event) ?? undefined : undefined)
  const stormSource = historical ? { title: historical.era, url: observation?.url ?? historical.source } : sources.particles
  const shift = currentShift(mission)
  const latest = mission.log.at(-1)
  const finished = !reviewing && !!latest && latest.status !== 'active'
  const hint = finished && latest ? replayHint(mission, latest) : null
  const displayShift = reviewing && latest ? shifts[latest.shift] : shift
  const displayIndex = Math.min(mission.log.length - (reviewing ? 1 : 0), scenario.order.length - 1)
  const budget = baseBudget(mission, shift)
  const selected = shift.choices.find(option => option.id === choiceId)
  const projected = selected ? forecast(mission, shift, selected) : null
  const task = !reviewing && !finished && !transmission ? tasks[shift.id] : null
  const taskDone = mission.tasks.includes(shift.id)
  const radarAlert = mission.radar && task ? alertAt(mission.log.length, mission.radar.seed) : null

  useEffect(() => { saveSandboxHistory(sandboxCraters) }, [sandboxCraters])

  useEffect(() => {
    const target = focusOnUpdate.current
    focusOnUpdate.current = null
    if (!target) return
    if (target === 'viewer' || !tabletOpen) viewerRef.current?.focus()
    else headingRef.current?.focus()
  }, [mission, reviewing, transmission, recap, tabletOpen])

  useEffect(() => {
    function openTablet(event: KeyboardEvent) {
      if (arrival || event.defaultPrevented || event.code !== 'KeyT' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target
      if (target instanceof HTMLElement && target.closest('input, select, textarea, [contenteditable]')) return
      if (document.querySelector('dialog[open]:not(.mission-tablet)')) return
      event.preventDefault()
      play('tablet')
      setTabletOpen(open => !open)
    }
    window.addEventListener('keydown', openTablet)
    return () => window.removeEventListener('keydown', openTablet)
  }, [arrival, play])

  useEffect(() => {
    if (!reviewing || !latest || recap !== 'pending' || impactOpen || tabletOpen) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduced && sceneState === 'loading') return
    const activity = outcomeCue(latest).activity
    const delay = reduced || sceneState === 'unavailable' ? 200 : incoming.length || activity === 'rover' || activity === 'shelter' ? 4900 : 3600
    const timer = window.setTimeout(() => setRecap('open'), delay)
    return () => window.clearTimeout(timer)
  }, [reviewing, latest, recap, replay, sceneState, impactOpen, incoming.length, tabletOpen])

  useEffect(() => {
    if (!transmission) return
    const timeout = window.setTimeout(() => {
      if (transmission.phase === 'request') {
        setTransmission({ choice: transmission.choice, phase: 'report' })
        return
      }
      setMission(previous => commitChoice(previous, transmission.choice))
      setReviewing(true)
      setRecap('pending')
      setChoiceId(null)
      setTransmission(null)
    }, SIGNAL_DELAY_MS)
    return () => window.clearTimeout(timeout)
  }, [transmission])

  function openPanel(next: Panel) {
    setTabletOpen(true)
    setPanel(next)
  }

  function showImpactLab() {
    setTabletOpen(false)
    setImpactOpen(true)
  }

  function launch(id: ScenarioId, impactDefense = false) {
    setPanel(null)
    setTabletOpen(false)
    focusOnUpdate.current = 'briefing'
    const entry = scenarios[id].event
    const record = entry ? archiveRecord(entry) : null
    const fresh = startMission(id, record ? { record, fromApi: false } : undefined)
    setViewerVersion(value => value + 1)
    setSceneState('loading')
    setArrival(true)
    setMission(impactDefense ? { ...fresh, radar: startRadar(Math.floor(Math.random() * 10000)) } : fresh)
    setChoiceId(null)
    setReviewing(false)
    setRecap('dismissed')
    setTransmission(null)
    setTaskOpen(false)
    setImpactOpen(false)
    setIncoming([])
  }

  function confirmChoice() {
    if (!selected || reviewing || finished || transmission || taskOpen) return
    focusOnUpdate.current = 'viewer'
    setTabletOpen(false)
    play('accept')
    if (radarAlert) {
      const start = performance.now()
      setIncoming(radarAlert.tracks.map((track, index) => ({
        key: mission.log.length * 10 + index,
        impact: impactAt(track, mission.log.length * 10 + index),
        started: start, duration: 1.4 + index * .38, rate: 1, replay: false,
      })))
    }
    if (selected.send && !projected?.alert) {
      setTransmission({ choice: selected.id, phase: selected.send === 'compact' ? 'request' : 'report' })
      return
    }
    setMission(previous => commitChoice(previous, selected.id))
    setReviewing(true)
    setRecap('pending')
    setChoiceId(null)
  }

  function advanceShift() {
    focusOnUpdate.current = 'viewer'
    setPanel(null)
    setTabletOpen(latest?.status !== 'active')
    setRecap('dismissed')
    setReviewing(false)
    setIncoming([])
  }

  return <>
    <button type="button" className="skip-link" onClick={() => setTabletOpen(true)}>Open mission tablet</button>
    <main className="game-screen" aria-label="Lunar Frontier">
          <OutpostViewer key={viewerVersion} mission={mission} arrival={arrival} onArrivalEnd={finishArrival} light={displayShift.light} outcome={reviewing ? latest ?? null : null}
            flight={transmission} viewerRef={viewerRef} incoming={incoming} replay={replay} task={task} taskDone={taskDone} paused={tabletOpen || taskOpen || impactOpen || recap === 'open'}
            audioOn={audioOn} playSound={play} onAudio={() => { if (!audioOn) play('accept', 1, true); setAudioOn(!audioOn) }}
            onLanderReady={() => setMission(previous => ({ ...previous, landerReady: true }))}
            onOpenTask={openTask}
            onReplay={() => setReplay(value => value + 1)}
            onBriefing={() => { if (reviewing) setRecap('open'); else { play('tablet'); setTabletOpen(true) } }} onSceneState={setSceneState} />

          <Tablet key={mission.scenario} mission={mission} open={tabletOpen}
            detail={panel && { title: panelTitles[panel], content: <>
        {panel === 'help' && <>
          <p>Mission Control put you in charge of four astronauts at Shackleton Outpost. Keep every meter above zero and send at least three samples to Earth.</p>
          <ol className="help-list">
            <li><strong>Read the shift briefing.</strong> It tells you what changed and what the crew needs.</li>
            <li><strong>Pick one action.</strong> The numbers show what you gain or lose, including power and air used that shift.</li>
            <li><strong>Confirm and see what happened.</strong> Each choice carries over into the next shift.</li>
          </ol>
          <p>Move with WASD or the arrow keys and drag to look around. Open the mission tablet with T, or press E near a station to interact. Ask the crew for a hint or board the lander to check its backup power. Use the headset button to turn on sound.</p>
          <p>Crew safety measures how much risk the crew can still take in this training mission. Shielding can soften a solar storm’s impact.</p>
        </>}
        {panel === 'field' && <>
          <p>Compare NASA observations and hardware specifications with the outpost’s practice readings.</p>
          <div className="field-data-list">
            {Object.values(fieldData).map(entry => <details className="field-data-detail" key={entry.name}>
              <summary>{entry.name} <strong>{entry.value}</strong></summary>
              <p>{entry.method}</p><p>{entry.note}</p><SourceLink source={entry.source} />
            </details>)}
          </div>
        </>}
        {panel === 'science' && <>
          <p>The outpost and shift budgets are fictional. Power, oxygen and crew safety are training scores from 0 to 100. Archived observations supply the historical reference for solar alerts. Alert timing, particle exposure and reserve changes are training settings.</p>
          <ul className="source-list">
            <li><strong>Solar storm</strong><p>NASA’s archive records the May 2024 solar storms. We use two times when the observed flow of protons above 10 MeV near Earth crossed 10 proton flux units. The game uses those events to trigger fictional Moon alerts.</p><SourceLink source={sources.weather} /><SourceLink source={sources.particles} /><SourceLink source={sources.storm} /></li>
            <li><strong>Sunlight and battery power</strong><p>Ridges cast long shadows near the south pole, changing when solar panels can charge batteries.</p><SourceLink source={sources.sunlight} /></li>
            <li><strong>Breathable air</strong><p>The space station’s oxygen generator uses electricity to split water.</p><SourceLink source={sources.oxygen} /></li>
            <li><strong>Food production</strong><p>NASA’s Veggie growth chamber uses LED lights, water and nutrients to grow fresh greens. The fictional outpost trades batteries for finishing a crop that can supplement meals.</p><SourceLink source={sources.crops} /></li>
            <li><strong>Radiation shielding</strong><p>Mass between the crew and incoming particles can reduce radiation exposure. Solar weather observations near Earth do not give the game a measured dose at the Moon.</p><SourceLink source={sources.shielding} /></li>
            <li><strong>Radio delay</strong><p>NASA estimates about 1.28 seconds for a one-way Moon–Earth signal. The trainer uses about 2.56 seconds for a reply at that distance. Asking Earth for instructions first requires an extra round trip.</p><SourceLink source={sources.radio} /></li>
          </ul>
          <p className="credits">The illustration and 3D model show a fictional design for Shackleton Outpost.</p>
        </>}
        {panel === 'log' && (mission.log.length === 0 ? <p>Your confirmed choices and their results will appear here.</p> :
          <ol className="decision-log">
            {mission.log.map((entry, index) => <li key={entry.shift}>
              <p className="eyebrow">Shift {shiftNumber(index + 1)} · {shifts[entry.shift].title}</p>
              <strong>{entry.title}</strong><p>{entry.message}</p>
              <ResourceChanges result={entry} />
            </li>)}
          </ol>
        )}
        {panel === 'missions' && <>
          <p>{mission.log.length || transmission ? 'Launching a mission starts a fresh run.' : 'Pick a scenario to train at Shackleton Outpost.'}</p>
          <div className="scenario-list">
            {Object.values(scenarios).map(option => <button className="scenario-choice" key={option.id} onClick={() => launch(option.id)}>
              {option.id === 'first-light' ? <Sun size={21} aria-hidden="true" /> : <TriangleAlert size={21} aria-hidden="true" />}
              <span><strong>{option.title}</strong><small>{option.description}</small></span>
              <ArrowRight size={19} aria-hidden="true" />
            </button>)}
          </div>
        </>}
            </> }}
            onBack={() => setPanel(null)}

            status={<MissionStatus mission={mission} />}
            plan={<MissionPlan mission={mission} reviewing={reviewing} onLog={() => openPanel('log')} />}
            apps={<div className="tablet-tools-grid">
              <button onClick={() => openPanel('missions')}><RotateCcw size={22} /><strong>Missions</strong><span>Choose a different scenario</span></button>
              <button onClick={showImpactLab}><Orbit size={22} /><strong>Impact lab</strong><span>Radar, sandbox and research</span></button>
              <button onClick={() => openPanel('field')}><FlaskConical size={22} /><strong>Field data</strong><span>NASA observations and records</span></button>
              <button onClick={() => openPanel('science')}><BookOpen size={22} /><strong>NASA science</strong><span>Explore the science behind the mission</span></button>
              <button onClick={() => openPanel('help')}><CircleHelp size={22} /><strong>How to play</strong><span>Controls and mission goals</span></button>
              <button onClick={onTitle}><Moon size={22} /><strong>Title screen</strong><span>End this run</span></button>
            </div>} onClose={() => {
            setTabletOpen(false)
            requestAnimationFrame(() => viewerRef.current?.focus({ preventScroll: true }))
          }}>
          <section className="card decision-card" id="briefing" aria-label="Mission decision" tabIndex={-1}>
            {transmission ? <div className="moment-card" key="transmission">
              <span className="moment-icon transmitting"><Radio size={25} aria-hidden="true" /></span>
              <p className="eyebrow">Earth contact</p>
              <h2 tabIndex={-1} ref={headingRef}>Waiting for Earth…</h2>
              <p role="status" key={transmission.phase}>
                {transmission.phase === 'request' ? 'Waiting for Earth to reply with a smaller way to pack the report.'
                  : transmission.choice === 'compact' ? 'Instructions received. Sending the smaller report and waiting for confirmation.'
                    : 'Sending the report and waiting for Earth to confirm it arrived.'}
              </p>
              <div className="signal-progress" aria-hidden="true" key={transmission.phase}><span style={{ animationDuration: `${SIGNAL_DELAY_MS}ms` }} /></div>
              <div className="signal-route"><span>Moon</span><span>2.56 s round trip</span><span>Earth</span></div>
            </div> : finished && latest ? <div className="moment-card" key="debrief">
              <span className={`moment-icon ${latest.status}`}>{latest.status === 'success' ? <Check size={25} aria-hidden="true" /> : <Radio size={25} aria-hidden="true" />}</span>
              <p className="eyebrow">Mission debrief</p>
              <h2 tabIndex={-1} ref={headingRef}>{latest.status === 'success' ? 'Mission complete!' : latest.status === 'partial' ? 'Crew safe. Goal still open.' : 'Mission called back.'}</h2>
              <p>{latest.status === 'aborted' ? latest.alert : `Your crew made it through all six shifts. Earth received ${mission.sent} ${mission.sent === 1 ? 'sample' : 'samples'}. Your target was ${TARGET_SAMPLES}.`}</p>
              {hint && <p>{hint}</p>}
              <div className="debrief-facts">
                <span><strong>{mission.log.length}/{scenario.order.length}</strong> shifts played</span>
                <span><strong>{mission.sent}/{TARGET_SAMPLES}</strong> samples sent</span>
                <span><strong>{mission.resources.safety}/100</strong> crew safety</span>
                <span><strong>{mission.tasks.length}/{scenario.order.length}</strong> station tasks</span>
                {mission.landerReady && <span><strong>Lander</strong> backup power ready</span>}
                {mission.radar && <span><strong>{mission.radar.safeAlerts * 10}</strong> defense score{mission.radar.safeAlerts >= 3 && mission.radar.injuries === 0 ? ' · All Clear earned' : ''}</span>}
              </div>
              <div className="moment-actions">
                <button className="primary-button" onClick={() => openPanel('missions')}>Play another mission <ArrowRight size={17} aria-hidden="true" /></button>
                <button className="secondary-button" onClick={() => openPanel('log')}>Review decisions</button>
              </div>
            </div> : reviewing && latest ? <div className="moment-card" key="outcome">
              <p className="eyebrow">Shift {shiftNumber(displayIndex + 1)} · {displayShift.title}</p>
              <h2 tabIndex={-1} ref={headingRef}>{latest.title}</h2>
              <p>{latest.message}</p>
              <ResourceChanges result={latest} />
              <div className="lesson">
                <BookOpen size={19} aria-hidden="true" />
                <div><strong>Mission science</strong><p>{displayShift.lesson}</p><SourceLink source={displayShift.id === 'storm' ? stormSource : displayShift.source} /></div>
              </div>
              <div className="moment-actions">
                <button className="primary-button" onClick={() => setRecap('open')}>Shift recap <ArrowRight size={17} aria-hidden="true" /></button>
              </div>
            </div> : <div className="briefing-content" key={shift.id}>
              <div className="briefing-kicker">
                <p className="eyebrow">Shift {shiftNumber(displayIndex + 1)} / {shiftNumber(scenario.order.length)}</p>
                <span>{shift.category}</span>
              </div>
              <h2 tabIndex={-1} ref={headingRef}>{shift.question}</h2>
              <p className="briefing-copy">{shift.briefing}</p>
              {shift.id === 'storm' && <div className="weather-note">
                <TriangleAlert aria-hidden="true" size={18} />
                <div><strong>{historical?.title ?? 'Archived space weather'} · {observation ? eventTime(observation.time) : scenario.particleDate}</strong>
                  <p>{observation ? observation.instrument : historical && 'evidence' in historical ? historical.evidence : 'A satellite near Earth detected more fast-moving particles from the Sun.'}</p>
                  {historical && <p>{mission.recordFromApi ? 'NASA API archive' : historical.era === 'NASA DONKI' ? 'Bundled NASA DONKI record' : historical.era} · lunar conditions are simulated</p>}
                  <p>{budget.landerSupport ? `Lander backup online · +${budget.landerSupport} power in the forecasts below`
                    : `Optional · Route backup power from the lander cockpit for +${LANDER_STORM_SUPPORT} power during the alert.`}</p>
                  <SourceLink source={stormSource} />
                </div>
              </div>}
              {(radarAlert || task && !!mission.radar?.damage.length) && <div className="weather-note">
                <TriangleAlert size={18} aria-hidden="true" /><div>
                  <strong>{radarAlert?.title ?? 'Outpost repairs available'}</strong>
                  {radarAlert && <p>{radarAlert.hours + (mission.radar?.upgrades.includes('radar') ? 12 : 0)} simulated hours to the predicted impact.</p>}
                  <button className="text-button" onClick={showImpactLab}>Open impact radar <ArrowUpRight size={14} /></button>
                </div>
              </div>}
              {task && <div className="briefing-task">
                <span>{taskDone ? `Station check complete · ${TASK_POWER_SAVINGS} power saved in the forecasts below` : `Optional station task · save ${TASK_POWER_SAVINGS} power`}</span>
                <button className="text-button" onClick={() => setTaskOpen(true)}>{taskDone ? 'Review task' : task.title} <ArrowUpRight size={14} aria-hidden="true" /></button>
              </div>}
              <div className="choice-instruction">
                <strong id="choices-label">Choose one action</strong>
                <span>Includes this shift’s power and air use.</span>
              </div>
              <div className="choices" role="group" aria-labelledby="choices-label">
                {shift.choices.map(choice => {
                  const Icon = icons[choice.icon]
                  const result = forecast(mission, shift, choice)
                  return <button className="choice" aria-pressed={choiceId === choice.id} key={choice.id} onClick={() => setChoiceId(choice.id)}>
                    <span className="choice-icon"><Icon size={19} strokeWidth={1.8} aria-hidden="true" /></span>
                    <span className="choice-title">{choice.title}</span>
                    <span className="choice-description">{choice.description}</span>
                    <ResourceChanges result={result} />
                    <span className="choice-radio" aria-hidden="true">{choiceId === choice.id && <Check size={12} />}</span>
                  </button>
                })}
              </div>
              <div className="decision-footer">
                <span className="projection" aria-live="polite">{projected ?
                  <><strong>After this shift</strong> · Power {projected.resources.power} · Oxygen {projected.resources.oxygen} · Safety {projected.resources.safety}</>
                  : budget.cropSavings > 0 ? `Fresh greens saved ${budget.cropSavings} power this shift.` : 'Review the gains and costs before you commit.'}</span>
                <button className="primary-button" disabled={!selected} onClick={confirmChoice}>Confirm choice <ArrowRight size={17} aria-hidden="true" /></button>
              </div>
            </div>}
          </section>
          </Tablet>
    </main>

    {reviewing && latest && <ShiftRecap mission={mission} outcome={latest} source={latest.shift === 'storm' ? stormSource : undefined} open={recap === 'open'} onReplay={() => {
      focusOnUpdate.current = 'viewer'
      setRecap('dismissed')
    }} onContinue={advanceShift} />}

    {impactOpen && <ImpactLab mission={mission} craters={sandboxCraters} canPlan={!transmission && !reviewing && !finished}
      onCrater={strike => setSandboxCraters(previous => [...previous, strike].slice(-60))}
      enable={() => launch(mission.scenario, true)}
      onRadar={radar => setMission(previous => previous.log.length === mission.log.length ? { ...previous, radar } : previous)}
      onClose={() => { setImpactOpen(false); setTabletOpen(true) }} />}

    {taskOpen && task && <StationTask task={task} onSound={play} alreadyComplete={taskDone}
      onComplete={() => setMission(previous => completeTask(previous, shift.id))}
      onClose={() => setTaskOpen(false)} />}

  </>
}

export default MissionTrainer
