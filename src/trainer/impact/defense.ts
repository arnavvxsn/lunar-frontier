import { defaultMeteoroid, impactAt } from './physics'
import type { Impact, Meteoroid } from './physics'
import { stations } from '../outpost/views'

export const repairs = {
  habitat: { name: 'Habitat leak', power: 0, oxygen: 7, parts: 2 },
  solar: { name: 'Cracked solar panels', power: 7, oxygen: 0, parts: 2 },
  oxygen: { name: 'Water recycler fault', power: 0, oxygen: 4, parts: 1 },
  greenhouse: { name: 'Greenhouse damage', power: 4, oxygen: 0, parts: 1 },
  rover: { name: 'Rover drive damage', power: 0, oxygen: 0, parts: 1 },
} as const
export type Damage = keyof typeof repairs
type Response = 'shelter' | 'wall' | 'rover'
export const responses = {
  shelter: { name: 'Evacuate crew to shelter', cost: 2 },
  wall: { name: 'Reinforce the outpost', cost: 4 },
  rover: { name: 'Move the rover out of range', cost: 2 },
} satisfies Record<Response, { name: string; cost: number }>

export const upgrades = {
  radar: { name: 'Wide-field radar', cost: 1, description: 'Gives extra warning and narrows the predicted landing zone.' },
  wall: { name: 'Shield wall', cost: 2, description: 'Reinforcement prevents training damage from the detected strike.' },
  skin: { name: 'Self-sealing skin', cost: 2, description: 'Automatically seals a newly punctured habitat after the strike.' },
} as const
type Upgrade = keyof typeof upgrades
export type RadarState = {
  seed: number
  parts: number
  research: number
  upgrades: readonly Upgrade[]
  responses: readonly Response[]
  damage: readonly Damage[]
  repaired: Damage | null
  impacts: readonly Impact[]
  injuries: number
  safeAlerts: number
}

export function startRadar(seed: number): RadarState {
  return { seed, parts: 4, research: 0, upgrades: [], responses: [], damage: [], repaired: null, impacts: [], injuries: 0, safeAlerts: 0 }
}

export function alertAt(shift: number, seed: number) {
  const rock: Meteoroid = { ...defaultMeteoroid, angle: 47, direction: seed * 37 % 360 }
  switch (shift) {
    case 1: return { title: 'Near-base approach', hours: 18, tracks: [{ ...rock, diameter: .28, x: -1.7, z: -2.6 }] }
    case 2: return { title: 'Debris stream · wave one', hours: 30, tracks: [{ ...rock, diameter: .022, x: -7, z: 8 }, { ...rock, diameter: .017, x: 9, z: 4 }] }
    case 3: return { title: 'Debris stream · wave two', hours: 9, tracks: [{ ...rock, diameter: .043, x: -8.3, z: -5 }, { ...rock, diameter: .02, x: 7, z: 8 }] }
    case 4: return seed % 4 === 0 ? { title: 'Rare iron strike', hours: 6, tracks: [{ ...rock, material: 'iron' as const, diameter: .44, speed: 27, x: 5.9, z: 1.6 }] } : null
    default: return null
  }
}

export type Alert = NonNullable<ReturnType<typeof alertAt>>

export function planResponse(radar: RadarState, response: Response): RadarState {
  return { ...radar, responses: radar.responses.includes(response)
    ? radar.responses.filter(item => item !== response) : [...radar.responses, response] }
}

export function buyUpgrade(radar: RadarState, upgrade: Upgrade): RadarState {
  const { cost } = upgrades[upgrade]
  if (radar.research < cost || radar.upgrades.includes(upgrade) || upgrade !== 'radar' && !radar.upgrades.includes('radar')) return radar
  return { ...radar, research: radar.research - cost, upgrades: [...radar.upgrades, upgrade] }
}

export function scheduleRepair(radar: RadarState, damage: Damage): RadarState {
  if (!radar.damage.includes(damage) || radar.repaired || radar.parts < repairs[damage].parts) return radar
  return { ...radar, repaired: damage, parts: radar.parts - repairs[damage].parts }
}

export function resolveRadar(radar: RadarState, shift: number) {
  const alert = alertAt(shift, radar.seed)
  const strikes = alert?.tracks.map((track, index) => impactAt(track, shift * 10 + index)) ?? []
  const wall = radar.responses.includes('wall')
  const wallScale = wall ? radar.upgrades.includes('wall') ? 0 : .51 : 1
  const activeDamage = radar.damage.filter(damage => damage !== radar.repaired)
  const hit = (station: keyof typeof stations) => strikes.some(strike => {
    const [x, , z] = stations[station].position
    return Math.hypot(x - strike.x, z - strike.z) <= strike.damageRadius * wallScale
  })
  const newDamage = (Object.keys(repairs) as Damage[]).filter(station =>
    hit(station) && !(station === 'habitat' && radar.upgrades.includes('skin')) && !(station === 'rover' && radar.responses.includes('rover')))
  const baseHit = strikes.some(strike => Math.hypot(strike.x, strike.z) <= strike.damageRadius)
  const injuries = baseHit && !radar.responses.includes('shelter') ? 1 : 0
  const damage = [...new Set([...activeDamage, ...newDamage])]
  const repairPower = radar.repaired ? 2 : 0
  const responsePower = alert ? radar.responses.reduce((total, response) => total + responses[response].cost, 0) : 0
  const power = repairPower + responsePower + damage.reduce((total, item) => total + repairs[item].power, 0)
  const oxygen = damage.reduce((total, item) => total + repairs[item].oxygen, 0)
  const notes = [
    ...(alert ? [`${strikes.length} impact${strikes.length === 1 ? '' : 's'} recorded`] : []),
    ...newDamage.map(item => repairs[item].name),
    ...(injuries ? ['One crew member injured'] : alert ? ['Crew clear'] : []),
    ...(radar.repaired ? [`${repairs[radar.repaired].name} repaired`] : []),
  ]
  return {
    power, oxygen, safety: injuries * 13, notes, strikes, damage, samplesLost: damage.includes('rover') ? 1 : 0,
    next: {
      ...radar, damage, impacts: [...radar.impacts, ...strikes], responses: [], repaired: null,
      injuries: radar.injuries + injuries, safeAlerts: radar.safeAlerts + Number(!!alert && injuries === 0),
      research: radar.research + Number(!!alert),
    } satisfies RadarState,
  }
}
