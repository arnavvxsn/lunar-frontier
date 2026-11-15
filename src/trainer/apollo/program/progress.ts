import { nextMission, order } from './chapters'
import type { MissionNumber } from './chapters'
import { readStory } from '../story/progress'
import type { LandingSite } from '../story/progress'

const key = 'solarepoch.story.v2'
const phases = ['launch', 'systems', 'approach', 'descent', 'surface', 'return', 'handoff', 'complete'] as const
export type ProgramPhase = typeof phases[number]
export type ProgramProgress = {
  version: 2
  mission: MissionNumber
  phase: ProgramPhase
  landing: LandingSite | null
  eva: number
  systems: { stage: number; finished: boolean }
}

export type ProgramEvent =
  | { type: 'launched' | 'approached' | 'stowed' | 'recovered' | 'advance' | 'finish-systems' }
  | { type: 'landed'; landing: LandingSite }
  | { type: 'eva'; checkpoint: number }
  | { type: 'systems'; stage: number; finished: boolean }

export const phaseLabels: Record<ProgramPhase, string> = {
  launch: 'Launch', systems: 'Flight systems', approach: 'Approaching the Moon', descent: 'Lunar descent',
  surface: 'Moonwalk', return: 'Return to Earth', handoff: 'Next chapter', complete: 'Campaign complete',
}

export function newProgram(mission: MissionNumber = 11): ProgramProgress {
  return { version: 2, mission, phase: 'launch', landing: null, eva: 0, systems: { stage: 0, finished: false } }
}

export function completed(progress: ProgramProgress, mission: MissionNumber) {
  return progress.mission > mission || (progress.mission === mission && (progress.phase === 'handoff' || progress.phase === 'complete'))
}

export function validLanding(value: unknown): value is LandingSite {
  return !!value && typeof value === 'object' && 'x' in value && 'z' in value &&
    typeof value.x === 'number' && typeof value.z === 'number' && Math.abs(value.x) <= 500 && Math.abs(value.z) <= 500
}

export function advanceProgram(state: ProgramProgress, event: ProgramEvent): ProgramProgress {
  switch (event.type) {
    case 'launched':
      if (state.phase !== 'launch') return state
      if (state.mission === 12) return { ...state, phase: 'systems', systems: { stage: 1, finished: false } }
      return { ...state, phase: state.mission === 13 ? 'systems' : 'descent' }
    case 'approached':
      return state.phase === 'approach' ? { ...state, phase: 'descent' } : state
    case 'landed':
      return state.phase === 'descent' && validLanding(event.landing) ? { ...state, phase: 'surface', landing: event.landing } : state
    case 'eva':
      return state.phase === 'surface' && event.checkpoint === state.eva + 1 && event.checkpoint <= 3
        ? { ...state, eva: event.checkpoint } : state
    case 'stowed':
      return state.phase === 'surface' && state.eva === 3 ? { ...state, phase: 'return' } : state
    case 'recovered':
      return state.phase === 'return' ? { ...state, phase: nextMission(state.mission) ? 'handoff' : 'complete' } : state
    case 'advance': {
      const next = nextMission(state.mission)
      return state.phase === 'handoff' && next ? newProgram(next) : state
    }
    case 'systems': {
      if (state.phase !== 'systems' || state.systems.finished) return state
      const last = state.mission === 12 ? 2 : 4
      if (event.finished && event.stage === last && state.systems.stage === last) return { ...state, systems: { stage: last, finished: true } }
      return !event.finished && event.stage === state.systems.stage + 1 && event.stage <= last
        ? { ...state, systems: { stage: event.stage, finished: false } } : state
    }
    case 'finish-systems':
      return state.phase === 'systems' && state.systems.finished
        ? { ...state, phase: state.mission === 12 ? 'approach' : 'handoff' } : state
  }
}

function migrateProgram(): ProgramProgress {
  const old = readStory()
  if (old.checkpoint === 'apollo12') {
    const state = newProgram(12)
    if (old.apollo12 === 'preview-complete') return { ...state, phase: 'approach', systems: { stage: 2, finished: true } }
    const stage = old.apollo12 === 'orbit' ? 2 : old.apollo12 === 'lightning' ? 1 : 0
    return { ...state, phase: 'systems', systems: { stage, finished: false } }
  }
  const eva = old.eva.reflector && old.eva.sample ? 3 : old.eva.sample ? 2 : old.firstStep ? 1 : 0
  return { ...newProgram(), phase: old.checkpoint, landing: old.landing, eva }
}

export function readProgram(): ProgramProgress {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<ProgramProgress> | null
    if (saved?.version !== 2 || !saved.mission || !order.includes(saved.mission)) return migrateProgram()
    const state = newProgram(saved.mission)
    if (!saved.phase || !phases.includes(saved.phase)) return state
    const eva = typeof saved.eva === 'number' && Number.isInteger(saved.eva) && saved.eva >= 0 && saved.eva <= 3 ? saved.eva : 0
    const landing = validLanding(saved.landing) ? saved.landing : null
    const last = saved.mission === 12 ? 2 : 4
    const index = saved.systems?.stage ?? 0
    const stage = Number.isInteger(index) && index >= 0 && index <= last ? index : 0
    const finished = stage === last && saved.systems?.finished === true
    let phase = saved.phase
    if (saved.mission === 13 && !['launch', 'systems', 'handoff'].includes(phase)) return state
    if (phase === 'systems' && saved.mission !== 12 && saved.mission !== 13) return state
    if (phase === 'approach' && saved.mission !== 12) return state
    if (phase === 'complete' && saved.mission !== 17) return state
    if (phase === 'handoff' && saved.mission === 17) phase = 'complete'
    if ((phase === 'handoff' || phase === 'complete') && saved.mission !== 13 && (!landing || eva < 3)) phase = 'return'
    if (['surface', 'return'].includes(phase) && !landing) phase = 'descent'
    if (phase === 'return' && eva < 3) phase = 'surface'
    return { ...state, phase, landing, eva, systems: { stage, finished } }
  } catch { return migrateProgram() }
}

export function saveProgram(progress: ProgramProgress) {
  try { localStorage.setItem(key, JSON.stringify(progress)) } catch { /* Keep the current run in memory. */ }
}
