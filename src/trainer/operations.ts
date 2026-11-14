import { fieldTasks, recorderTask } from './tasks/catalog'

export const baseChecks = [
  { id: 'oxygen', name: 'Oxygen', action: 'Refill air tanks', detail: 'Give the crew enough air for the day.' },
  { id: 'food', name: 'Food', action: 'Pack crew meals', detail: 'Get four meals ready for the return trip.' },
  { id: 'habitat', name: 'Habitat', action: 'Seal the airlock', detail: 'Keep the cabin pressurized while you’re out.' },
] as const

export type BaseCheck = (typeof baseChecks)[number]['id']

export const fieldDays = [
  {
    task: fieldTasks.drill,
    title: 'Bring back a Moon core',
    story: 'The crew just moved in. The first job is to find out what’s under the lunar dust.',
    instruction: 'At the drilling rig, run the four controls in order. Bring back the layers the drill cuts out.',
    reward: 'Moon core',
    result: 'The core’s layers are intact. The lab can use them to study how the ground formed.',
    parking: { x: 20.8, z: 8.3 },
    trailhead: { x: 23, z: 13.65 },
  },
  {
    task: fieldTasks.ice,
    title: 'Bring back water ice',
    story: 'The lab is ready for its next delivery. The crew found a patch of icy material worth checking.',
    instruction: 'At the ice station, choose the two batches that contain water.',
    reward: 'Water ice',
    result: 'You separated the useful material. The recycler can turn the recovered ice into water.',
    parking: { x: 21.4, z: -8.4 },
    trailhead: { x: 25, z: -9.4 },
  },
  {
    task: recorderTask,
    title: 'Recover the flight recorder',
    story: 'A cargo lander came down hard nearby. Its recorder could tell Mission Control what happened.',
    instruction: 'At the debris field, inspect the fragments and retrieve the recorder with an intact data port.',
    reward: 'Flight recorder',
    result: 'You brought back the intact recorder. Mission Control can read its data before the next delivery.',
    parking: { x: -19, z: 15.7 },
    trailhead: { x: -21, z: 21.65 },
  },
] as const

type BaseDay = {
  index: number
  checks: BaseCheck[]
  phase: 'prep' | 'field' | 'recap'
  reserves: Record<BaseCheck, number>
}

type DayAction = { type: 'check'; check: BaseCheck } | { type: 'leave' | 'recover' | 'next' }

const service = { oxygen: 34, food: 32, habitat: 21 }
const usePerDay = { oxygen: 28, food: 24, habitat: 16 }

export const firstDay: BaseDay = {
  index: 0, checks: [], phase: 'prep', reserves: { oxygen: 44, food: 46, habitat: 55 },
}

export function advanceBaseDay(day: BaseDay, action: DayAction): BaseDay {
  if (action.type === 'check' && day.phase === 'prep' && !day.checks.includes(action.check)) {
    const key = action.check
    return { ...day, checks: [...day.checks, key], reserves: { ...day.reserves, [key]: Math.min(100, day.reserves[key] + service[key]) } }
  }
  if (action.type === 'leave' && day.phase === 'prep' && day.checks.length === baseChecks.length) return { ...day, phase: 'field' }
  if (action.type === 'recover' && day.phase === 'field') return { ...day, phase: 'recap', reserves: {
    oxygen: day.reserves.oxygen - usePerDay.oxygen,
    food: day.reserves.food - usePerDay.food,
    habitat: day.reserves.habitat - usePerDay.habitat,
  } }
  if (action.type === 'next' && day.phase === 'recap' && day.index + 1 < fieldDays.length) {
    return { ...day, index: day.index + 1, checks: [], phase: 'prep' }
  }
  return day
}
