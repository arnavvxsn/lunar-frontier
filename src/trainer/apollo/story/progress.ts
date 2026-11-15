import { landingZone } from '../flight'

export type GraphicsQuality = 'low' | 'medium' | 'high'
export type LandingSite = { x: number; z: number }
export type EvaObjective = 'sample' | 'reflector'
export type EvaProgress = Record<EvaObjective, boolean>

const apollo12Steps = ['pad', 'lightning', 'orbit', 'preview-complete'] as const
const checkpoints = ['launch', 'descent', 'surface', 'return', 'handoff', 'apollo12'] as const
export type Apollo12Step = typeof apollo12Steps[number]
export type StoryCheckpoint = typeof checkpoints[number]

export type StoryProgress = {
  version: 1
  checkpoint: StoryCheckpoint
  landing: LandingSite | null
  firstStep: boolean
  eva: EvaProgress
  apollo12: Apollo12Step
}

export type StoryEvent =
  | { type: 'launched' }
  | { type: 'landed'; site: LandingSite }
  | { type: 'first-step' }
  | { type: 'objective'; id: EvaObjective }
  | { type: 'reboarded' }
  | { type: 'recovered' }
  | { type: 'continued' }
  | { type: 'apollo12'; step: Apollo12Step }

const storageKey = 'solarepoch.story.v1'
const qualityKey = 'solarepoch.story.graphics'

export const checkpointTitles: Record<StoryCheckpoint, string> = {
  launch: 'Before launch', descent: 'Approaching the Moon', surface: 'Tranquility Base', return: 'Returning to Earth',
  handoff: 'The next launch', apollo12: 'Lightning at Launch',
}

export function newStory(): StoryProgress {
  return { version: 1, checkpoint: 'launch', landing: null, firstStep: false, eva: { sample: false, reflector: false }, apollo12: 'pad' }
}

export function apollo11Complete(story: StoryProgress) {
  return story.checkpoint === 'handoff' || story.checkpoint === 'apollo12'
}

function isLanding(value: unknown): value is LandingSite {
  if (!value || typeof value !== 'object' || !('x' in value) || !('z' in value)) return false
  return typeof value.x === 'number' && typeof value.z === 'number' &&
    Math.hypot(value.x - landingZone.x, value.z - landingZone.z) <= landingZone.radius
}

export function advanceStory(story: StoryProgress, event: StoryEvent): StoryProgress {
  switch (event.type) {
    case 'launched':
      return story.checkpoint === 'launch' ? { ...story, checkpoint: 'descent' } : story
    case 'landed':
      return story.checkpoint === 'descent' && isLanding(event.site) ? { ...story, checkpoint: 'surface', landing: event.site } : story
    case 'first-step':
      return story.checkpoint === 'surface' && !story.firstStep ? { ...story, firstStep: true } : story
    case 'objective':
      return story.checkpoint === 'surface' && !story.eva[event.id]
        ? { ...story, firstStep: true, eva: { ...story.eva, [event.id]: true } } : story
    case 'reboarded':
      return story.checkpoint === 'surface' && story.eva.sample && story.eva.reflector ? { ...story, checkpoint: 'return' } : story
    case 'recovered':
      return story.checkpoint === 'return' ? { ...story, checkpoint: 'handoff' } : story
    case 'continued':
      return story.checkpoint === 'handoff' ? { ...story, checkpoint: 'apollo12' } : story
    case 'apollo12':
      return story.checkpoint === 'apollo12' && apollo12Steps.indexOf(event.step) > apollo12Steps.indexOf(story.apollo12)
        ? { ...story, apollo12: event.step } : story
  }
}

export function readStory(): StoryProgress {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Partial<StoryProgress> | null
    if (value?.version !== 1 || !value.checkpoint || !checkpoints.includes(value.checkpoint)) return newStory()
    if (value.checkpoint === 'launch' || value.checkpoint === 'descent') return { ...newStory(), checkpoint: value.checkpoint }
    if (!isLanding(value.landing)) return { ...newStory(), checkpoint: 'descent' }
    const eva = { sample: value.eva?.sample === true, reflector: value.eva?.reflector === true }
    const checkpoint = eva.sample && eva.reflector ? value.checkpoint : 'surface'
    const apollo12 = checkpoint === 'apollo12' && value.apollo12 && apollo12Steps.includes(value.apollo12) ? value.apollo12 : 'pad'
    return { version: 1, checkpoint, landing: value.landing,
      firstStep: value.firstStep === true || eva.sample || eva.reflector, eva, apollo12 }
  } catch {
    return newStory()
  }
}

export function saveStory(story: StoryProgress) {
  try { localStorage.setItem(storageKey, JSON.stringify(story)) } catch { /* Keep the in-memory checkpoint. */ }
}

export function readStoryQuality(): GraphicsQuality {
  try {
    const quality = localStorage.getItem(qualityKey)
    if (quality === 'low' || quality === 'high') return quality
  } catch { /* Medium works without storage. */ }
  return 'medium'
}

export function saveStoryQuality(quality: GraphicsQuality) {
  try { localStorage.setItem(qualityKey, quality) } catch { /* Keep the current selection for this visit. */ }
}
