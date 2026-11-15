import { apolloGround } from '../flight'
import { atEagle, eagleHeading, ladderPadZ } from '../surface'
import { antaresDimensions, lunarModuleLadder, lunarModuleRung } from '../../campaign/antares/layout'
import { random } from '../../outpost/materials'
import { MathUtils } from 'three'
import type { Expedition } from './ExpeditionCatalog'
import { lunarRelief, lunarTopography } from './lunarTopography'

export type Landing = { x: number; z: number }
export type Point = [number, number, number]
export type EvaQuality = 'low' | 'medium' | 'high'

export const lunarGravity = 1.62
export const cabinFloor = antaresDimensions.floor + .048
export const ladderFace = eagleHeading + Math.PI
const radius = 76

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

export function createEvaSite(landing: Landing, expedition?: Expedition) {
  const { x: originX, z: originZ } = landing
  const elevation = apolloGround(originX, originZ)
  const style = expedition?.style
  const survey = lunarTopography[expedition?.number ?? 11]
  const craters = style?.craters ?? craterPattern
  const ground = (x: number, z: number) => {
    const dx = x - originX, dz = z - originZ
    const range = Math.hypot(dx, dz)
    const merge = Math.min(1, Math.max(0, (range - 4.85) / 3))
    if (!merge) return elevation
    const undulation = .058 * Math.sin(x * .67 + z * .43) + .041 * Math.cos(x * .42 - z * .83)
    const bowls = craters.reduce((height, [cx, cz, width, depth]) => height + lunarCrater(dx - cx, dz - cz, width, depth), 0)
    const highlands = style?.highlands.reduce((height, [cx, cz, wx, wz, summit]) => {
      const offset = ((dx - cx) / wx) ** 2 + ((dz - cz) / wz) ** 2
      const shape = .96 + Math.sin(dx * .057 + dz * .035 + cx) * .045 + Math.sin(dx * .108 - dz * .077 + cz) * .019
      return height + summit * Math.exp(-offset * 1.84) * shape
    }, 0) ?? 0
    const channel = style?.rille ? -15 * Math.exp(-(((dx + 70 + 9 * Math.sin(dz / 25)) / 11) ** 2)) : 0
    const wandering = .031 * Math.sin(dx * .31 + dz * .24 + Math.cos(dz * .37)) +
      .027 * Math.sin(dx * .19 - dz * .31 + Math.sin(dx * .42))
    const base = style ? wandering + .16 * Math.sin(dx * .15) * Math.cos(dz * .06) : apolloGround(x, z) - elevation + undulation
    const nearSurvey = MathUtils.clamp(lunarRelief(survey.local, dx, dz) * .34, -1.35, 1.35)
      * (1 - MathUtils.smoothstep(Math.max(Math.abs(dx), Math.abs(dz)), 68, 95))
    // Compress the surrounding kilometer-scale landscape into view beyond the authored traverse.
    const surveyScale = range > 80 ? 1 + (range - 80) * 8.5 / range : 1
    const regional = lunarRelief(survey.regional, dx * surveyScale, dz * surveyScale) * .145
    const distanceBlend = MathUtils.smoothstep(range, 66, 157)
    const surface = MathUtils.lerp(base + bowls + highlands + channel + nearSurvey, regional, distanceBlend)
    return elevation + surface * merge * merge * (3 - 2 * merge)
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
  const fieldPoints = expedition?.stations.map(({ x, z }) => onGround(originX + x, originZ + z)) ?? []
  const disks = [
    { x: originX, z: originZ, y: elevation, r: 2.13, h: 5.4 },
    ...[0, Math.PI / 2, Math.PI, -Math.PI / 2].map(angle => {
      const [x, z] = atEagle(originX, originZ, Math.sin(angle) * ladderPadZ, Math.cos(angle) * ladderPadZ)
      return { x, z, y: elevation, r: .53, h: .7 }
    }),
  ]
  if (expedition?.number === 12) {
    const [x,y,z] = fieldPoints[1]
    disks.push({ x, y, z, r: .83, h: 2.6 })
    for (let i = 0; i < 3; i++) {
      const angle = i * Math.PI * 2 / 3 - .32
      const px = x + Math.sin(angle) * 1.77, pz = z + Math.cos(angle) * 1.77
      disks.push({ x: px, y: ground(px,pz), z: pz, r: .275, h: .36 })
      for (const part of [.57,.76,.9]) {
        const cx = x + (px - x) * part, cz = z + (pz - z) * part
        disks.push({ x: cx, y: ground(cx,cz), z: cz, r: .19, h: .91 - .71 * part })
      }
    }
  }
  if (expedition?.number === 14) {
    const [sx,,sz] = fieldPoints[1]
    const x = sx - .02, z = sz - .98
    disks.push({ x, y: ground(x,z), z, r: .92, h: 1.12 })
  }
  const cameraGear = [0, Math.PI / 2, Math.PI, -Math.PI / 2].flatMap(angle =>
    Array.from({ length: 10 }, (_, index) => {
      const t = index / 9
      const z = ladderPadZ - t * (ladderPadZ - 1.64)
      const point = fromLocal([Math.sin(angle) * z, .24 + t * 2.62, Math.cos(angle) * z])
      return { point, radius: .31 + t * .15 }
    })
  )
  for (let rung = 0; rung <= lunarModuleLadder.count - 1; rung += .5) {
    cameraGear.push({ point: fromLocal(lunarModuleRung(rung)), radius: .46 })
  }
  const next = random(style?.seed ?? 437)
  const stones = Array.from({ length: 910 }, (_, i) => {
    const angle = i * 2.39996323
    const distance = 7 + 128 * next() ** 1.33
    const x = originX + distance * Math.sin(angle), z = originZ + distance * Math.cos(angle)
    const nearAction = [sample, cache, reflector, foot, observe, ...fieldPoints].some(point => Math.hypot(x - point[0], z - point[2]) < (style ? 2.8 : 2.3))
    const size = nearAction ? .045 + next() * .12 : .048 + next() ** 7 * (distance > 12 ? 1.21 : .48)
    const height = size * (.42 + next() * .45)
    const yaw = next() * Math.PI * 2
    return { x, z, y: ground(x, z), size, height, yaw, tone: next(), solid: i < 265 && size > .48 && distance < (style?.radius ?? 78) }
  })
  for (const stone of stones) {
    if (stone.solid) disks.push({ x: stone.x, z: stone.z, y: stone.y, r: stone.size * 1.15, h: stone.height * 1.3 })
  }
  return { landing, elevation, fromLocal, ground, sample, cache, reflector, observe, foot, stones, disks, cameraGear, radius: style?.radius ?? radius, fieldPoints, style, number: expedition?.number }
}

export type EvaSite = ReturnType<typeof createEvaSite>

export function canStep(site: EvaSite, x: number, z: number, y: number) {
  const { landing, disks } = site
  if (Math.hypot(x - landing.x, z - landing.z) > site.radius) return false
  for (const disk of disks) {
    if (y < disk.y + disk.h && Math.hypot(x - disk.x, z - disk.z) < disk.r + .24) return false
  }
  return true
}
