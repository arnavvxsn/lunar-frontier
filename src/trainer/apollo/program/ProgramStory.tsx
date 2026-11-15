import { Component, lazy, Suspense, useCallback, useState } from 'react'
import type { ReactNode } from 'react'
import Apollo from '../Apollo'
import CampaignEntry from '../../campaign/CampaignEntry'
import type { GraphicsQuality, LandingSite } from '../story/progress'
import type { EvaObjective } from '../story/progress'
import { chapters, nextMission } from './chapters'
import type { ProgramEvent, ProgramProgress } from './progress'
import '../story/story.css'

const Cinema = lazy(() => import('../story/StoryCinema'))
const FirstMoonwalk = lazy(() => import('../story/StoryEva'))
const Expedition = lazy(() => import('../story/ExpeditionEva'))

class SceneBoundary extends Component<{ children: ReactNode; onBack: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (this.state.failed) return <main className="story-interstitial">
      <div><h1>Scene could not load</h1><p>You can reopen your checkpoint from the timeline.</p>
        <button className="program-primary" onClick={this.props.onBack}>Back to timeline</button></div>
    </main>
    return this.props.children
  }
}

export default function ProgramStory({ progress, replay, quality, onAdvance, onBack }: {
  progress: ProgramProgress
  replay: boolean
  quality: GraphicsQuality
  onAdvance: (event: ProgramEvent) => ProgramProgress
  onBack: () => void
}) {
  const [phase, setPhase] = useState(progress.phase)
  const { mission, landing, eva, systems } = progress
  const chapter = chapters[mission]
  const cinemaMission = mission === 11 ? undefined : mission
  const next = nextMission(mission)
  const cinemaNext = next === 11 ? undefined : next

  const finishLaunch = useCallback(() => { setPhase(onAdvance({ type: 'launched' }).phase) }, [onAdvance])
  const finishApproach = useCallback(() => { setPhase(onAdvance({ type: 'approached' }).phase) }, [onAdvance])
  const landed = useCallback((site: LandingSite) => { onAdvance({ type: 'landed', landing: site }) }, [onAdvance])
  const openEva = useCallback(() => setPhase('surface'), [])
  const saveEva = useCallback((checkpoint: number) => { onAdvance({ type: 'eva', checkpoint }) }, [onAdvance])
  const firstStep = useCallback(() => saveEva(1), [saveEva])
  const firstObjective = useCallback((id: EvaObjective) => saveEva(id === 'sample' ? 2 : 3), [saveEva])
  const finishEva = useCallback(() => { setPhase(onAdvance({ type: 'stowed' }).phase) }, [onAdvance])
  const recordRecovery = useCallback(() => {
    if (!replay) onAdvance({ type: 'recovered' })
  }, [onAdvance, replay])
  const finishReturn = useCallback(() => {
    if (replay || !next) {
      recordRecovery()
      onBack()
    } else setPhase(onAdvance({ type: 'recovered' }).phase)
  }, [next, onAdvance, onBack, recordRecovery, replay])
  const continueStory = useCallback(() => setPhase(onAdvance({ type: 'advance' }).phase), [onAdvance])
  const saveSystems = useCallback((stage: number, finished: boolean) => {
    onAdvance({ type: 'systems', stage, finished })
  }, [onAdvance])
  const finishSystems = useCallback(() => {
    if (replay && mission === 13) onBack()
    else setPhase(onAdvance({ type: 'finish-systems' }).phase)
  }, [mission, onAdvance, onBack, replay])

  return <SceneBoundary onBack={onBack}><Suspense fallback={<main className="story-interstitial" role="status">Loading mission scene…</main>}>
    <div className="story-sequence" key={`${mission}-${phase}`} data-story={phase} data-mission={mission}>
      {phase === 'launch' && <Cinema sequence="launch" mission={cinemaMission} segment={mission === 12 ? 'launch' : undefined}
        quality={quality} onDone={finishLaunch} onBack={onBack}/>}
      {phase === 'approach' && <Cinema sequence="launch" mission={cinemaMission} segment="approach" quality={quality} onDone={finishApproach} onBack={onBack}/>}
      {phase === 'systems' && <CampaignEntry id={mission === 13 ? 'lifeboat' : 'lightning'} onBack={onBack} resume={{
        stage: systems.stage, report: systems.finished, onCheckpoint: saveSystems, onComplete: finishSystems, quality,
        initialPlay: mission === 12 && systems.stage === 1,
        deferEndingPhotos: mission === 12,
        reportTitle: mission === 13 ? 'All three astronauts home' : 'Earth orbit checkout complete',
        completeLabel: mission === 12 ? 'Continue to the Moon' : replay ? 'Return to timeline' : 'Continue to Apollo 14',
      }}/>}
      {phase === 'descent' && mission !== 13 && <Apollo mission={{ number: mission, ...chapter }}
        onBack={onBack} onContinue={onBack} onStoryLanded={landed} onStoryEva={openEva} storyQuality={quality}/>}
      {phase === 'surface' && landing && mission === 11 && <FirstMoonwalk landing={landing} quality={quality}
        progress={{ sample: eva >= 2, reflector: eva >= 3 }} resumeSurface={eva > 0} onFirstStep={firstStep}
        onObjective={firstObjective} onReboarded={finishEva} onBack={onBack}/>}
      {phase === 'surface' && landing && mission !== 11 && mission !== 13 && <Expedition mission={mission} landing={landing} quality={quality}
        checkpoint={eva} onCheckpoint={saveEva} onReboarded={finishEva} onBack={onBack}/>}
      {phase === 'return' && <Cinema sequence="return" mission={cinemaMission} nextMission={cinemaNext} landing={landing ?? undefined}
        quality={quality} replay={replay} onRecovery={recordRecovery} onDone={finishReturn} onBack={onBack}/>}
      {phase === 'handoff' && <Cinema sequence="handoff" mission={cinemaMission} nextMission={cinemaNext}
        quality={quality} onDone={continueStory} onBack={onBack}/>}
    </div>
  </Suspense></SceneBoundary>
}
