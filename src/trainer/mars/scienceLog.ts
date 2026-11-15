export const checkedOn = '2026-11-15'

export const scienceSources = {
  bright: 'https://www.jpl.nasa.gov/news/nasa-says-mars-rover-discovered-potential-biosignature-last-year/',
  image: 'https://science.nasa.gov/resource/perseverance-finds-a-rock-with-leopard-spots/',
  core: 'https://science.nasa.gov/mission/mars-2020-perseverance/mars-rock-samples/',
  river: 'https://science.nasa.gov/mars/the-mars-report/2025-september-special-edition/',
  chapea: 'https://www.nasa.gov/centers-and-facilities/johnson/chapea-mission-2-crew-reflects-after-378-days-on-simulated-mars/',
  exomars: 'https://www.esa.int/missions/about-us/directorates/human-and-robotic-exploration/mars/exomars/rosalind-franklin-rover',
} as const

export type ScienceStatus = 'Confirmed' | 'Research' | 'Planned' | 'Simulated' | 'Concept'
export type ScienceTaskId = 'survey' | 'context' | 'core'
export type ScienceFilmId = ScienceTaskId | 'review' | 'revise'

export const scienceIds: readonly ScienceTaskId[] = ['survey', 'context', 'core']

export const scienceGoals = {
  survey: {
    title: 'The leopard spots', kind: 'Image and minerals', entry: 'Bright Angel survey', source: scienceSources.image,
    clue: 'Pale centers, dark rings and white veins appear together. Use the close-up and mineral readings to compare them.',
    note: 'A candidate is a clue that could come from life. Its origin is still uncertain.',
    banner: 'Patterns in the rock',
    caption: 'Perseverance imaged pale patches with dark rims at Cheyava Falls. The spots are millimeters across.',
  },
  context: {
    title: 'Follow the ancient river', kind: 'Geological context', entry: 'Neretva comparison', source: scienceSources.river,
    clue: 'The discovery site sits in an ancient river valley. Minerals can change as water flows through sediment.',
    note: 'Water-rock reactions can make patterns without biology. The comparison leaves that possibility open.',
    banner: 'A river beneath the dust',
    caption: 'An ancient river cut Neretva Vallis. Look at the outcrop around the rock to tell how its layers relate.',
  },
  core: {
    title: 'Cache the core', kind: 'Preserved specimen', entry: 'Sealed training core', source: scienceSources.core,
    clue: 'The tube preserves a physical sample for future checks. Keep the seal and its field notes attached.',
    note: 'Perseverance collected a 6.2 cm core called Sapphire Canyon. This game’s tube is a simulated specimen.',
    banner: 'Leave evidence for the next team',
    caption: 'Photograph the rock and preserve the core so another scientist can check your observations.',
  },
} satisfies Record<ScienceTaskId, { title: string; kind: string; entry: string; source: string; clue: string; note: string; banner: string; caption: string }>

export const radioSeconds = 15
export type Conclusion = 'candidate' | 'tooStrong'
export type Evidence = { quality: number; sol: number }
export type ScienceProgress = {
  records: Partial<Record<ScienceTaskId, Evidence>>
  pinned: ScienceTaskId[]
  message: { conclusion: Conclusion; due: number } | null
  reel: boolean
}

export const emptyScience = (): ScienceProgress => ({ records: {}, pinned: [], message: null, reel: false })

export function readScience(value: Partial<ScienceProgress> | undefined): ScienceProgress {
  const progress = emptyScience()
  for (const id of scienceIds) {
    const raw = value?.records?.[id]
    if (raw && Number.isFinite(raw.quality) && Number.isInteger(raw.sol) && raw.sol >= 1) {
      progress.records[id] = { quality: Math.round(Math.min(100, Math.max(0, raw.quality))), sol: raw.sol }
    }
  }
  progress.pinned = Array.isArray(value?.pinned) ? scienceIds.filter(id => progress.records[id] && value.pinned?.includes(id)) : []
  const message = value?.message
  if (canTransmit(progress) && message && (message.conclusion === 'candidate' || message.conclusion === 'tooStrong') && Number.isFinite(message.due)) {
    progress.message = message
    progress.reel = !!value?.reel
  }
  return progress
}

export function canTransmit(progress: ScienceProgress) {
  return scienceIds.every(id => !!progress.records[id] && progress.pinned.includes(id))
}

export function fileEvidence(progress: ScienceProgress, id: ScienceTaskId, sol: number, quality: number): ScienceProgress {
  if (progress.records[id]) return progress
  return { ...progress, records: { ...progress.records, [id]: { sol, quality: Math.round(Math.min(100, Math.max(0, quality))) } } }
}

export function toggleEvidence(progress: ScienceProgress, id: ScienceTaskId): ScienceProgress {
  if (!progress.records[id] || progress.message) return progress
  return { ...progress, pinned: progress.pinned.includes(id) ? progress.pinned.filter(item => item !== id) : [...progress.pinned, id] }
}

export function transmit(progress: ScienceProgress, conclusion: Conclusion, now: number): ScienceProgress {
  if (!canTransmit(progress) || progress.message) return progress
  return { ...progress, message: { conclusion, due: now + radioSeconds * 1000 }, reel: false }
}
