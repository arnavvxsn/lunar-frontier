import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight, ArrowUpRight, BatteryCharging, BookOpen, Check, ChevronRight, CircleHelp,
  Clock3, FlaskConical, Moon, Orbit, Radio, RotateCcw, Shield, Sprout, Sun,
  TriangleAlert, Truck, Wind, X,
} from 'lucide-react'
import {
  baseBudget, commitChoice, currentShift, forecast, scenarios, shifts, SIGNAL_DELAY_MS,
  sources, startMission, TARGET_SAMPLES,
} from './mission'
import type { IconId, Mission, Outcome, ScenarioId, Source } from './mission'
import './trainer.css'
import OutpostViewer from './outpost/OutpostViewer'
import ShiftRecap from './ShiftRecap'
import { outcomeCue } from './outpost/views'
import type { Flight } from './outpost/views'

const icons: Record<IconId, typeof Moon> = {
  battery: BatteryCharging, wind: Wind, rover: Truck, shield: Shield,
  sprout: Sprout, lab: FlaskConical, radio: Radio, clock: Clock3, moon: Moon,
}

const resources = [
  { id: 'power', label: 'Power', icon: BatteryCharging },
  { id: 'oxygen', label: 'Oxygen', icon: Wind },
  { id: 'safety', label: 'Crew safety', icon: Shield },
] as const

type Panel = 'science' | 'help' | 'log' | 'missions'
const panelTitles: Record<Panel, string> = {
  help: 'How to play', science: 'The science behind the mission', log: 'Mission log', missions: 'Choose a mission',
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
  const [mission, setMission] = useState(() => startMission('first-light'))
  const [choiceId, setChoiceId] = useState<string | null>(null)
  const [reviewing, setReviewing] = useState(false)
  const [recap, setRecap] = useState<'pending' | 'open' | 'dismissed'>('dismissed')
  const [replay, setReplay] = useState(0)
  const [sceneState, setSceneState] = useState<'loading' | 'ready' | 'unavailable'>('loading')
  const [transmission, setTransmission] = useState<Flight | null>(null)
  const [illustrationOnly, setIllustrationOnly] = useState(false)
  const [panel, setPanel] = useState<Panel | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const viewerRef = useRef<HTMLElement>(null)
  const focusOnUpdate = useRef<'viewer' | 'briefing' | null>(null)

  const scenario = scenarios[mission.scenario]
  const shift = currentShift(mission)
  const latest = mission.log.at(-1)
  const finished = !reviewing && !!latest && latest.status !== 'active'
  const hint = finished && latest ? replayHint(mission, latest) : null
  const displayShift = reviewing && latest ? shifts[latest.shift] : shift
  const displayIndex = Math.min(mission.log.length - (reviewing ? 1 : 0), scenario.order.length - 1)
  const budget = baseBudget(mission, shift)
  const selected = shift.choices.find(option => option.id === choiceId)
  const projected = selected ? forecast(mission, shift, selected) : null

  useEffect(() => {
    const target = focusOnUpdate.current
    focusOnUpdate.current = null
    if (!target || dialogRef.current?.open) return
    if (target === 'viewer' && !illustrationOnly && sceneState !== 'unavailable') viewerRef.current?.focus()
    else headingRef.current?.focus()
  }, [mission, reviewing, transmission, illustrationOnly, recap, sceneState])

  useEffect(() => {
    if (!reviewing || !latest || recap !== 'pending' || panel) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!illustrationOnly && !reduced && sceneState === 'loading') return
    const activity = outcomeCue(latest).activity
    const delay = illustrationOnly || reduced || sceneState === 'unavailable' ? 200 : activity === 'rover' || activity === 'shelter' ? 4900 : 3600
    const timer = window.setTimeout(() => setRecap('open'), delay)
    return () => window.clearTimeout(timer)
  }, [reviewing, latest, recap, panel, illustrationOnly, replay, sceneState])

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
    setPanel(next)
    dialogRef.current?.showModal()
  }

  function launch(id: ScenarioId) {
    dialogRef.current?.close()
    focusOnUpdate.current = 'briefing'
    setMission(startMission(id))
    setChoiceId(null)
    setReviewing(false)
    setRecap('dismissed')
    setTransmission(null)
  }

  function confirmChoice() {
    if (!selected || reviewing || finished || transmission) return
    focusOnUpdate.current = 'viewer'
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
    focusOnUpdate.current = 'briefing'
    setRecap('dismissed')
    setReviewing(false)
  }

  return <>
    <a className="skip-link" href="#briefing">Skip to the decision</a>
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="#top">
          <span className="brand-icon"><Orbit size={22} strokeWidth={1.7} aria-hidden="true" /></span>
          <span>Lunar Frontier<small>Junior astronaut trainer</small></span>
        </a>
        <nav aria-label="Mission tools">
          <button className="nav-button" onClick={() => openPanel('help')}><CircleHelp size={17} aria-hidden="true" /><span>How to play</span></button>
          <button className="nav-button" onClick={() => openPanel('science')}><BookOpen size={17} aria-hidden="true" /><span>NASA science</span></button>
          <button className="nav-button mission-switch" onClick={() => openPanel('missions')}><RotateCcw size={16} aria-hidden="true" /><span>Missions</span></button>
        </nav>
      </div>
    </header>

    <main className="mission-shell" id="top">
      <div className="page-intro">
        <div>
          <p className="eyebrow">NASA Space Apps Challenge 2026</p>
          <h1>Command the Moon.</h1>
          <p>Keep four astronauts safe for six shifts and send <strong>three research samples</strong> to Earth.</p>
        </div>
        <button className="mission-label" onClick={() => openPanel('missions')} aria-label={`Current mission: ${scenario.title}. Choose a mission`}>
          <Moon size={17} aria-hidden="true" /><span><small>Current mission</small>{scenario.title}</span><ChevronRight size={17} aria-hidden="true" />
        </button>
      </div>

      <div className="console-grid">
        <div className="main-column">
          <OutpostViewer mission={mission} light={displayShift.light} outcome={reviewing ? latest ?? null : null}
            flight={transmission} viewerRef={viewerRef} illustrationOnly={illustrationOnly} replay={replay}
            onReplay={() => setReplay(value => value + 1)}
            onBriefing={() => reviewing ? setRecap('open') : headingRef.current?.focus()} onSceneState={setSceneState}
            onChangeMode={mode => {
              setIllustrationOnly(mode)
              if (!mode) setSceneState('loading')
            }} />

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
                <div><strong>Mission science</strong><p>{displayShift.lesson}</p><SourceLink source={displayShift.source} /></div>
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
                <div><strong>Archived space weather · {scenario.particleDate}</strong>
                  <p>A satellite near Earth detected more fast-moving particles from the Sun.</p>
                  <SourceLink source={sources.particles} />
                </div>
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
        </div>

        <aside className="side-column" aria-label="Mission dashboard">
          <MissionStatus mission={mission} />
          <MissionPlan mission={mission} reviewing={reviewing} onLog={() => openPanel('log')} />
        </aside>
      </div>
      <footer className="site-footer">
        <span><Orbit size={17} aria-hidden="true" /> Lunar Frontier</span>
        <button className="text-button" onClick={() => openPanel('science')}>Data and credits <ArrowUpRight size={14} aria-hidden="true" /></button>
      </footer>
    </main>

    {reviewing && latest && <ShiftRecap mission={mission} outcome={latest} open={recap === 'open'} onReplay={() => {
      focusOnUpdate.current = 'viewer'
      setRecap('dismissed')
    }} onContinue={advanceShift} />}

    <dialog ref={dialogRef} onClose={() => setPanel(null)} aria-labelledby="dialog-title">
      {panel && <div className="dialog-body">
        <header className="dialog-header">
          <h2 id="dialog-title">{panelTitles[panel]}</h2>
          <button className="icon-button" aria-label="Close dialog" onClick={() => dialogRef.current?.close()} autoFocus><X size={22} aria-hidden="true" /></button>
        </header>
        {panel === 'help' && <>
          <p>Mission Control put you in charge of four astronauts at Shackleton Outpost. Keep every meter above zero and send at least three samples to Earth.</p>
          <ol className="help-list">
            <li><strong>Read the shift briefing.</strong> It tells you what changed and what the crew needs.</li>
            <li><strong>Pick one action.</strong> The numbers show what you gain or lose, including power and air used that shift.</li>
            <li><strong>Confirm and see what happened.</strong> Each choice carries over into the next shift.</li>
          </ol>
          <p>Use Explore in 3D to look around the base. Confirming an action takes the camera to the station where it happens. The shift recap shows what changed before you move on.</p>
          <p>Crew safety measures how much risk the crew can still take in this training mission. Shielding can soften a solar storm’s impact.</p>
          <button className="primary-button" onClick={() => dialogRef.current?.close()}>Back to the mission <ArrowRight size={17} aria-hidden="true" /></button>
        </>}
        {panel === 'science' && <>
          <p>The outpost and shift budgets are fictional. Power, oxygen and crew safety are training scores from 0 to 100. Archived observations supply the solar alert in each scenario.</p>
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
      </div>}
    </dialog>
  </>
}

export default MissionTrainer
