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
  dismount: { x: number; z: number; yaw: number } | null
}
export const HELMET_EYE_HEIGHT = 1.71
export const spawn = { x: -7.8, z: 8.3, yaw: -.63 }
export const spawnPitch = -.027
export const doors = { habitat: [0, 2.55], greenhouse: [5.5, 2], lander: [-3.24, 10.8] } as const
export const initialFix: SuitFix = { x: spawn.x, z: spawn.z, heading: 36, altitude: 0, nearest: null }

const access = Object.keys(stations) as Station[]
export function nearestStation(x: number, z: number): Station | null {
  let closest: Station | null = null
  let distance = 2.8
  for (const id of access) {
    if (id === 'rover') continue
    const [sx, , sz] = stations[id].position
    const [px, pz] = id === 'shelter' ? [sx, sz + 1.5] : isRoom(id) ? doors[id] : [sx, sz]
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
  return (['lander', 'habitat', 'greenhouse', 'oxygen', 'shelter', 'lab', 'radio', 'solar', 'drill', 'ice'] as const).some(id => {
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

export const naturalCraters = [
  { x: 14.2, z: -4, radius: 4.2, depth: .82, rim: .28 },
  { x: -20, z: 10, radius: 6.7, depth: 1.45, rim: .44 },
  { x: 17.8, z: 7.5, radius: 2.25, depth: .42, rim: .13 },
  { x: 5.8, z: -17.6, radius: 7.5, depth: 1.75, rim: .53 },
  { x: 27.2, z: 18.8, radius: 4.43, depth: 1.03, rim: .28 },
  { x: -1.2, z: 21.2, radius: 1.55, depth: .24, rim: .095 },
] as const

export function terrainHeight(x: number, z: number) {
  const d = Math.hypot(x * .8, z)
  const a = Math.max(0, Math.min(1, (d - 9.5) / 15))
  const edge = a * a * (3 - 2 * a)
  const ridges = .55 * Math.sin(x * .104 + z * .155) * Math.cos(z * .13) + .18 * Math.sin(x * .184 - z * .13)
  const horizon = Math.exp(-(((Math.hypot((x + 1) * .89, z + 58) - 26) / 7.1) ** 2)) * (2.15 + .43 * Math.sin(x * .21))
  let height = -.055 + edge * (ridges + horizon)
  for (const crater of naturalCraters) {
    const r = Math.hypot(x - crater.x, z - crater.z) / crater.radius
    if (r > 1.5) continue
    const floor = Math.max(0, 1 - r * r)
    const rim = Math.exp(-(((r - .92) / .19) ** 2)) * Math.min(1, (1.5 - r) * 7)
    height += crater.rim * rim - crater.depth * floor * floor
  }
  return height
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
  pilot.dismount = null
  if (!paused) {
    pilot.jump = false
    pilot.look = [0, 0]
  }
  return snapshot
}

export const sunPosition: Position = [60, 1.58, -17]
export const earthDirection: Position = [Math.sin(.31) * 310, 31.0, -Math.cos(.31) * 310]
export const sunDirection: Position = [298.0, 7.60, -84.43]
