import type { ScienceTaskId } from './scienceLog'

export const sourceLinks = {
  architecture: 'https://www.nasa.gov/architecture/',
  power: 'https://www.nasa.gov/wp-content/uploads/2024/12/acr24-mars-surface-power-decision.pdf',
  habitat: 'https://www.nasa.gov/humans-in-space/chapea/habitat/',
  oxygen: 'https://science.nasa.gov/mission/mars-2020-perseverance/science-instruments/',
  delta: 'https://science.nasa.gov/resource/detailed-panorama-of-mars-jezero-crater-delta/',
  planet: 'https://science.nasa.gov/mars/facts/',
  gravity: 'https://ssd.jpl.nasa.gov/planets/phys_par.html',
  lander: 'https://ntrs.nasa.gov/citations/20170008283',
} as const

export type MarsTaskId = 'solar' | 'oxygen' | 'sample'
export type MarsStationId = MarsTaskId | ScienceTaskId | 'habitat' | 'rover'
export type MarsInput = { keys: Set<string>; move: [number, number]; look: [number, number]; jump: boolean }
export type MarsPose = { x: number; y: number; z: number; yaw: number; pitch: number; inside: boolean }
export type MarsRover = { x: number; z: number; yaw: number; speed: number; boarded: boolean }
type StationPosition = { title: string; short: string; x: number; z: number; reach: number; hint: string }

export const gravity = 3.71
export const solMinutes = 24 * 60 + 39
export const daylightSeconds = 810
export const spawn = { x: 0, z: 16, yaw: 0 }
export const landingPad = [14, 17] as const
export const habitat = { x: 0, z: -12, width: 18, depth: 9, height: 3.65, doorWidth: 2.1 }
export const bounds = { minX: -53, maxX: 54, minZ: -70, maxZ: 42 }
export const newRover = (): MarsRover => ({ x: -8, z: 8, yaw: 0, speed: 0, boarded: false })
export const newPose = (): MarsPose => ({ ...spawn, y: groundAt(spawn.x, spawn.z), pitch: 0, inside: false })

export const stations: Record<MarsStationId, StationPosition> = {
  habitat: { title: 'Crew habitat', short: 'Habitat', x: 0, z: -11, reach: 3, hint: 'Walk through the front hatch to refill your suit and check in.' },
  solar: { title: 'Auxiliary solar array', short: 'Solar', x: -14, z: -3, reach: 3.55, hint: 'Sweep dust off the cells to recover backup power.' },
  oxygen: { title: 'Oxygen plant', short: 'Oxygen', x: 13, z: -5, reach: 3.55, hint: 'Balance the intake and heater to start making oxygen from Martian air.' },
  sample: { title: 'Delta field bench', short: 'Delta', x: 31, z: -34, reach: 3.5, hint: 'Read the core textures to work out how the rocks formed.' },
  survey: { title: 'Bright Angel', short: 'Bright Angel', x: -25, z: -24, reach: 3.35, hint: 'Scan the rock face and capture the spots and veins.' },
  context: { title: 'Neretva Channel', short: 'Neretva', x: 22, z: -26, reach: 3.25, hint: 'Read the river layers and compare another way to make the spots.' },
  core: { title: 'Sapphire Ridge', short: 'Core cache', x: 36, z: -35, reach: 3.3, hint: 'Drill steadily, seal the tube, and log where it came from.' },
  rover: { title: 'Expedition rover', short: 'Rover', x: -8, z: 8, reach: 3.8, hint: 'Drive between the science sites or follow the trail on foot.' },
}

export const obstacles: { x: number; z: number; radius: number }[] = [
  { x: -14, z: -3.9, radius: 1.75 },
  { x: -18, z: -6, radius: 1.7 },
  { x: 13, z: -6, radius: 1.53 },
  { x: 31, z: -35.5, radius: 1.25 },
  { x: landingPad[0], z: landingPad[1], radius: 5.4 },
  { x: 21, z: -15, radius: 1.8 },
  { x: -25, z: -26.55, radius: 1.05 },
  { x: 22, z: -27.65, radius: .92 },
  { x: 36, z: -37, radius: 1.15 },
  { x: -29, z: -32, radius: 2.35 },
  { x: -22, z: -32, radius: 1.75 },
  { x: 20.75, z: -34, radius: 2.5 },
  { x: 39.7, z: -42.45, radius: 2.4 },
]

export function groundAt(x: number, z: number) {
  const r = Math.hypot(x * .77, (z + 5) * .6)
  const relief = Math.min(1, Math.max(0, (r - 14) / 19))
  const ridge = Math.sin(x * .095 + z * .066) * .55 + Math.sin(x * .18 - z * .145) * .22
  const cut = Math.exp(-(((x - 19 + (z + 32) * .23) / 7) ** 2)) * Math.exp(-(((z + 39) / 24) ** 2))
  const pad = Math.hypot(x - landingPad[0], z - landingPad[1])
  const apron = Math.min(1, Math.max(0, (pad - 7.2) / 2))
  return relief * apron * (ridge - cut * 1.28)
}

export const taskIds: readonly MarsTaskId[] = ['solar', 'oxygen', 'sample']
