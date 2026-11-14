import type { Impact } from '../impact/physics'
import { stations } from './views'
import type { Position, Station } from './views'

export type Room = 'habitat' | 'greenhouse' | 'lander'
export type SuitFix = { x: number; z: number; heading: number; altitude: number; nearest: Station | null }
export type Pilot = {
  keys: Set<string>
  move: [number, number]
  look: [number, number]
  jump: boolean
  run: boolean
  doorway: Room | { exit: Room } | null
  reset: boolean
  face: Position | null
}
export const HELMET_EYE_HEIGHT = 1.71
export const spawn = { x: -7.8, z: 8.3, yaw: -.63 }
export const spawnPitch = -.027
export const doors = { habitat: [0, 2.55], greenhouse: [5.5, 2], lander: [-2.9, 11] } as const
export const initialFix: SuitFix = { x: spawn.x, z: spawn.z, heading: 36, altitude: 0, nearest: null }

const access = Object.keys(stations) as Station[]
export function nearestStation(x: number, z: number): Station | null {
  let closest: Station | null = null
  let distance = 2.8
  for (const id of access) {
    const [sx, , sz] = stations[id].position
    const [px, pz] = isRoom(id) ? doors[id] : [sx, sz]
    const delta = Math.hypot(px - x, pz - z)
    if (delta >= distance) continue
    distance = delta
    closest = id
  }
  return closest
}

export function isRoom(station: Station): station is Room {
  return station === 'habitat' || station === 'greenhouse' || station === 'lander'
}

export function blocksWalking(x: number, z: number) {
  if (Math.abs(x + 8.75) < .79 && Math.abs(z - .8) < .68 ||
      Math.abs(x - 8.8) < .73 && Math.abs(z + 1.1) < .72 ||
      Math.abs(x + 11.6) < .83 && Math.abs(z - 3.4) < .55) return true
  return (['lander', 'habitat', 'greenhouse', 'oxygen', 'shelter', 'lab', 'rover', 'radio', 'solar'] as const).some(id => {
    const [sx, , sz] = stations[id].position
    const halfWidth = id === 'lander' ? 1.9 : id === 'solar' || id === 'habitat' ? 2.45 : id === 'greenhouse' ? 1.98 : 1.48
    return Math.abs(x - sx) < halfWidth && Math.abs(z - sz) < (id === 'lander' ? 1.8 : 1.34)
  })
}

export function interiorPassable(room: Room, x: number, z: number) {
  const side = Math.abs(x)
  if (room === 'lander') return side < (z < .65 ? 1.54 : z < 1.3 ? 1.63 : 1.56) && z > -1.76
  if (room === 'greenhouse') return (side < 1.51 || z < -2.28 || z > 2.1) && (z > -2.65 || side > 1.36)
  const edge = x < 0 ? 1.55 : 1.51
  return (side < edge || z < -1.55 || z > 1.7) && (z > -2.69 || side > 1.37)
}

export function terrainHeight(x: number, z: number) {
  const distanceToRim = Math.hypot((x + 1) * .89, z + 43)
  const rim = Math.exp(-(((distanceToRim - 25) / 5.6) ** 2))
  const texture = Math.sin(x * .7 + z * .46) * Math.cos(z * .92 - x * .12)
  const broken = Math.sin(x * 1.64 + z * .6) * Math.cos(z * 1.23 + x * .18)
  const t = Math.max(0, Math.min(1, (Math.hypot(x * .75, z) - 8.5) / 7))
  const edge = t * t * (3 - 2 * t)
  const bowl = Math.max(0, 1 - Math.hypot(x - 14, z + 4) / 4)
  const ridges = Math.sin(x * .16 + z * .27) * Math.cos(z * .19) * 1.2
  const escarpment = Math.max(0, Math.min(1, (-z - 34) / 29)) * (2.4 + Math.sin(x * .212 + z * .112) * 2.08 + Math.cos(x * .056) * 3.4)
  const basin = Math.max(0, 1 - Math.hypot((x + 20) * .83, z - 14) / 6.5)
  const lip = Math.max(0, 1 - Math.abs(Math.hypot((x + 20) * .83, z - 14) - 6.5) / 1.6)
  return -.055 + edge * (texture * .41 + broken * .15 + ridges + escarpment + lip * .79 - basin * 2.08 + rim * (2.7 + Math.sin(x * .31) + .39 * Math.sin(x * .88 + z * .63)) - bowl * 1.25)
}


export function craterDepthAt(x: number, z: number, impacts: readonly Impact[], scale = 1) {
  let depth = 0
  for (const impact of impacts) {
    const radius = Math.min(8, impact.craterDiameter * .5 * scale)
    const distance = Math.hypot(x - impact.x, z - impact.z)
    if (distance < radius) depth = Math.max(depth, Math.min(2.5, impact.depth * scale) * (1 - (distance / radius) ** 2) ** 2)
  }
  return depth
}

export function takeInput(pilot: Pilot, paused: boolean): Pilot {
  const snapshot = { ...pilot }
  pilot.reset = false
  pilot.doorway = null
  pilot.face = null
  if (!paused) {
    pilot.jump = false
    pilot.look = [0, 0]
  }
  return snapshot
}

export const sunPosition: Position = [36, 18.5, -66]
