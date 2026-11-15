import { daylightSeconds, solMinutes, taskIds } from './marsConfig'
import type { MarsTaskId } from './marsConfig'
import { emptyScience, readScience } from './scienceLog'
import type { ScienceProgress } from './scienceLog'

export type Expedition = {
  sol: number
  elapsed: number
  air: number
  samples: number
  done: MarsTaskId[]
  arrived: boolean
  science: ScienceProgress
}

const saveKey = 'solarepoche:ares-station:v1'
const localSolMinutes = 24 * 60
const dawnMinute = 8 * 60 + 20
export const initialExpedition = (): Expedition => ({ sol: 1, elapsed: 0, air: 94, samples: 0, done: [], arrived: false, science: emptyScience() })

export function loadExpedition(): Expedition {
  try {
    const value = JSON.parse(localStorage.getItem(saveKey) ?? 'null') as Partial<Expedition> | null
    if (!value || !Number.isInteger(value.sol) || Number(value.sol) < 1 || !Number.isInteger(value.samples) || Number(value.samples) < 0) return initialExpedition()
    const limit = duration()
    const done = Array.isArray(value.done) ? taskIds.filter(id => value.done?.includes(id)) : []
    return { sol: Number(value.sol), elapsed: Math.max(0, Math.min(limit - 1, Number(value.elapsed) || 0)),
      air: Math.max(16, Math.min(100, Number(value.air) || 94)), samples: Number(value.samples), done, arrived: value.arrived === true, science: readScience(value.science) }
  } catch {
    return initialExpedition()
  }
}

export function saveExpedition(run: Expedition) {
  try { localStorage.setItem(saveKey, JSON.stringify(run)) } catch { /* The current session still works without storage. */ }
}

function duration() {
  return daylightSeconds * solMinutes / localSolMinutes
}

export function localTime(elapsed: number) {
  const minute = Math.floor((dawnMinute + elapsed * localSolMinutes / duration()) % localSolMinutes)
  const hh = String(Math.floor(minute / 60)).padStart(2, '0')
  const mm = String(minute % 60).padStart(2, '0')
  return { minute, label: `${hh}:${mm}` }
}

const dustFront = { begins: 96, lasts: 62 }
export function conditions(run: Expedition) {
  const time = localTime(run.elapsed)
  const light = Math.max(.09, Math.sin((time.minute - 350) / 790 * Math.PI) * (time.minute < 1140 ? 1 : 0))
  const stormSol = run.sol % 3 === 2
  const countdown = stormSol ? Math.max(0, dustFront.begins - run.elapsed) : 0
  const transit = stormSol ? run.elapsed - dustFront.begins : -1
  const blowing = transit >= 0 && transit < dustFront.lasts
  const dust = blowing ? Math.min(.93, .16 + transit / 11, .16 + (dustFront.lasts - transit) / 14) : .10
  const auxiliary = (run.done.includes('solar') ? 1 : .45) * Math.max(0, light - .09) * (1 - dust * .82)
  return { time, light, dust, blowing, countdown, power: .68 + .32 * auxiliary }
}

export function advanceSol(run: Expedition): Expedition {
  return { ...run, sol: run.sol + 1, elapsed: 0, air: 100, done: [] }
}

export function tick(run: Expedition, inside: boolean): Expedition {
  if (!run.arrived) return run
  const elapsed = run.elapsed + 1
  if (elapsed >= duration()) return { ...advanceSol(run), air: run.air }
  const rate = inside ? run.done.includes('oxygen') ? 4.5 : 2 : conditions(run).blowing ? -.27 : -.16
  const air = Math.max(16, Math.min(100, run.air + rate))
  return { ...run, elapsed, air }
}

export function recordTask(run: Expedition, id: MarsTaskId): Expedition {
  if (run.done.includes(id)) return run
  return { ...run, done: [...run.done, id], samples: run.samples + Number(id === 'sample') }
}
