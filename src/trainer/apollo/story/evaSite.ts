import { apolloGround } from '../flight'
import { atEagle, eagleHeading, ladderPadZ } from '../surface'
import { antaresDimensions } from '../../campaign/antares/layout'
import { random } from '../../outpost/materials'

export type Landing = { x: number; z: number }
export type Point = [number, number, number]
export type EvaQuality = 'low' | 'medium' | 'high'

export const lunarGravity = 1.62
export const cabinFloor = antaresDimensions.floor + .048
export const ladderTop = 3.096
export const ladderBottom = .756
export const ladderBaseZ = ladderPadZ - .147
const ladderLength = ladderPadZ - 2.225
export const ladderFace = eagleHeading + Math.PI
const radius = 76

export function ladderAnchor(rung: number): Point {
  const proportion = rung / 8
  return [0, ladderBottom + proportion * (ladderTop - ladderBottom), ladderBaseZ - proportion * ladderLength + .315]
}

const craterPattern = [
  [-11, 8, 2.8, .31], [-16, -19, 3.1, .30], [20, -11, 5.1, .70], [18, 15, 5.7, .91],
  [-19, 25, 3.6, .51], [37, -15, 7, 1.28], [34, 26, 12, 1.8], [-33, 30, 10.3, 1.0],
  [-37, -45, 11.6, .9], [59, 0, 16.5, 3.5], [62, 39, 15, 3], [-51, 66, 22, 3.5],
  [84, -60, 24, 3.4], [-106, 70, 24, 2.1], [107, 112, 31, 3.1],
] as const

function lunarCrater(dx: number, dz: number, width: number, depth: number) {
  const r = Math.hypot(dx, dz) / width
  if (r > 1.5) return 0
  const well = Math.max(0, 1 - r * r)
  return depth * (.17 * Math.exp(-((r - 1) ** 2) / .022) - well * well)
}

export function createEvaSite(landing: Landing) {
  const { x: originX, z: originZ } = landing
  const elevation = apolloGround(originX, originZ)
  const ground = (x: number, z: number) => {
    const dx = x - originX, dz = z - originZ
    const range = Math.hypot(dx, dz)
    const merge = Math.min(1, Math.max(0, (range - 4.85) / 3))
    if (!merge) return elevation
    const undulation = .058 * Math.sin(x * .67 + z * .43) + .041 * Math.cos(x * .42 - z * .83)
    const craters = craterPattern.reduce((height, [cx, cz, width, depth]) => height + lunarCrater(dx - cx, dz - cz, width, depth), 0)
    return elevation + (apolloGround(x, z) - elevation + undulation + craters) * merge * merge * (3 - 2 * merge)
  }
  const fromLocal = ([lx, ly, lz]: Point): Point => {
    const [x, z] = atEagle(originX, originZ, lx, lz)
    return [x, elevation + ly, z]
  }
  const onGround = (x: number, z: number): Point => [x, ground(x, z), z]
  const localGround = (x: number, z: number) => {
    const [wx, wz] = atEagle(originX, originZ, x, z)
    return onGround(wx, wz)
  }
  const sample = localGround(.65, ladderPadZ + 3.08)
  const cache = localGround(2.63, 1.7)
  const reflector = onGround(originX + 3.3, originZ + 19.7)
  const observe = onGround(originX + 44.8, originZ + 7.1)
  const foot = localGround(0, ladderPadZ + .93)
  const disks = [
    { x: originX, z: originZ, r: 2.13, h: 5.4 },
    ...[0, Math.PI / 2, Math.PI, -Math.PI / 2].map(angle => {
      const [x, z] = atEagle(originX, originZ, Math.sin(angle) * ladderPadZ, Math.cos(angle) * ladderPadZ)
      return { x, z, r: .53, h: .7 }
    }),
  ]
  const next = random(437)
  const stones = Array.from({ length: 910 }, (_, i) => {
    const angle = i * 2.39996323
    const distance = 7 + 128 * next() ** 1.33
    const x = originX + distance * Math.sin(angle), z = originZ + distance * Math.cos(angle)
    const nearAction = [sample, cache, reflector, foot, observe].some(point => Math.hypot(x - point[0], z - point[2]) < 2.3)
    const size = nearAction ? .045 + next() * .12 : .048 + next() ** 7 * (distance > 12 ? 1.21 : .48)
    const height = size * (.42 + next() * .45)
    const yaw = next() * Math.PI * 2
    return { x, z, y: ground(x, z), size, height, yaw, tone: next(), solid: i < 265 && size > .48 && distance < 78 }
  })
  for (const stone of stones) {
    if (stone.solid) disks.push({ x: stone.x, z: stone.z, r: stone.size * 1.15, h: stone.height * 1.3 })
  }
  return { landing, elevation, fromLocal, ground, sample, cache, reflector, observe, foot, stones, disks, radius }
}

export type EvaSite = ReturnType<typeof createEvaSite>

export function canStep(site: EvaSite, x: number, z: number, y: number) {
  const { landing, disks } = site
  if (Math.hypot(x - landing.x, z - landing.z) > radius) return false
  for (const disk of disks) {
    if (y < site.ground(disk.x, disk.z) + disk.h && Math.hypot(x - disk.x, z - disk.z) < disk.r + .24) return false
  }
  return true
}
