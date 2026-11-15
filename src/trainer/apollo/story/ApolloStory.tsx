import { Component, lazy, Suspense, useCallback, useState } from 'react'
import type { ReactNode } from 'react'
import Apollo from '../Apollo'
import CampaignEntry from '../../campaign/CampaignEntry'
import type { EvaObjective, GraphicsQuality, LandingSite, StoryEvent, StoryProgress } from './progress'
import './story.css'

const StoryEva = lazy(() => import('./StoryEva'))
const StoryCinema = lazy(() => import('./StoryCinema'))
const lightningStages = ['pad', 'lightning', 'orbit'] as const

class StorySceneBoundary extends Component<{ children: ReactNode; onBack: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (this.state.failed) return <main className="story-interstitial">
      <div><h1>Scene could not load</h1><p>Your last checkpoint is available from the timeline.</p>
        <button className="launch-mission" onClick={this.props.onBack}>Back to timeline</button></div>
    </main>
    return this.props.children
  }
}

export default function ApolloStory({ progress, quality, replay, onAdvance, onBack }: {
  progress: StoryProgress; quality: GraphicsQuality; replay: boolean
  onAdvance: (event: StoryEvent) => StoryProgress; onBack: () => void
}) {
  const [phase, setPhase] = useState(progress.checkpoint)
  const finishLaunch = useCallback(() => {
    onAdvance({ type: 'launched' })
    setPhase('descent')
  }, [onAdvance])
  const landed = useCallback((site: LandingSite) => { onAdvance({ type: 'landed', site }) }, [onAdvance])
  const openEva = useCallback(() => setPhase('surface'), [])
  const firstStep = useCallback(() => { onAdvance({ type: 'first-step' }) }, [onAdvance])
  const completeObjective = useCallback((id: EvaObjective) => { onAdvance({ type: 'objective', id }) }, [onAdvance])
  const reboard = useCallback(() => {
    if (onAdvance({ type: 'reboarded' }).checkpoint === 'return') setPhase('return')
  }, [onAdvance])
  const recordRecovery = useCallback(() => {
    if (!replay) onAdvance({ type: 'recovered' })
  }, [onAdvance, replay])
  const recover = useCallback(() => {
    if (replay) { onBack(); return }
    recordRecovery()
    setPhase('handoff')
  }, [recordRecovery, onBack, replay])
  const continueToApollo12 = useCallback(() => {
    onAdvance({ type: 'continued' })
    setPhase('apollo12')
  }, [onAdvance])
  const advanceApollo12 = useCallback((index: number, report: boolean) => {
    const step = report ? 'preview-complete' : lightningStages[index]
    if (step) onAdvance({ type: 'apollo12', step })
  }, [onAdvance])

  return <StorySceneBoundary onBack={onBack}><Suspense fallback={<main className="story-interstitial" role="status">Loading mission scene…</main>}>
    <div className="story-sequence" data-story={phase} key={phase}>
      {phase === 'launch' && <StoryCinema sequence="launch" quality={quality} onDone={finishLaunch} onBack={onBack} />}
      {phase === 'descent' && <Apollo onBack={onBack} onContinue={onBack} onStoryLanded={landed} onStoryEva={openEva} storyQuality={quality} />}
      {phase === 'surface' && progress.landing && <StoryEva landing={progress.landing} progress={progress.eva}
        resumeSurface={progress.firstStep} onFirstStep={firstStep} quality={quality}
        onObjective={completeObjective} onReboarded={reboard} onBack={onBack} />}
      {phase === 'return' && <StoryCinema sequence="return" landing={progress.landing ?? undefined}
        quality={quality} replay={replay} onRecovery={recordRecovery} onDone={recover} onBack={onBack} />}
      {phase === 'handoff' && <StoryCinema sequence="handoff" quality={quality} onDone={continueToApollo12} onBack={onBack} />}
      {phase === 'apollo12' && <CampaignEntry id="lightning" onBack={onBack} resume={{
        stage: progress.apollo12 === 'preview-complete' ? 2 : lightningStages.indexOf(progress.apollo12),
        report: progress.apollo12 === 'preview-complete', onCheckpoint: advanceApollo12,
      }} />}
    </div>
  </Suspense></StorySceneBoundary>
}
