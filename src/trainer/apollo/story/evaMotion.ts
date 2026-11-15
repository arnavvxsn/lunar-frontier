import { MathUtils } from 'three'
import { eagleHeading, ladderPadZ } from '../surface'
import { cabinFloor, canStep, ladderAnchor, ladderFace, lunarGravity } from './evaSite'
import type { EvaSite, Point } from './evaSite'
import type { AstronautMotion } from './AstronautCharacter'

export type Phase = 'oxygen' | 'pack' | 'hatch' | 'egress' | 'sample' | 'scoop' | 'bag' | 'cache' | 'carry' | 'align' | 'return' | 'ingress' | 'stow' | 'done'
export type Move = 'forward' | 'back' | 'left' | 'right' | 'fast' | 'hop'
export type Look = { yaw: number; pitch: number }
export type Player = {
  x: number; y: number; z: number; yaw: number
  vx: number; vy: number; vz: number
  airborne: boolean; landing: number; stride: number; printSide: number; printTime: number
}

export const noMovement: Record<Move, boolean> = { forward: false, back: false, left: false, right: false, fast: false, hop: false }
export const evaTime = 11.45
const stand: Point = [.02, cabinFloor, .41]
const stepOff: Point = [0, 0, ladderPadZ + .93]
const footpad: Point = [0, .185, ladderPadZ + .16]
const crouch: Point = [-.024, 3.345, .50]
const porch: Point = [0, 3.26, 1.88]

export function isOutside(phase: Phase) {
  return phase === 'sample' || phase === 'scoop' || phase === 'bag' || phase === 'cache' || phase === 'carry' || phase === 'align' || phase === 'return'
}

export function canWalk(phase: Phase) {
  return isOutside(phase) && phase !== 'scoop' && phase !== 'align' && phase !== 'bag'
}

function mixPoint(a: Point, b: Point, t: number): Point {
  return [MathUtils.lerp(a[0], b[0], t), MathUtils.lerp(a[1], b[1], t), MathUtils.lerp(a[2], b[2], t)]
}

export function ladderSequence(seconds: number, ascending: boolean): { point: Point; yaw: number; motion: AstronautMotion } {
  const t = MathUtils.clamp(ascending ? evaTime - seconds : seconds, 0, evaTime)
  const ease = (start: number, end: number) => MathUtils.smoothstep(t, start, end)
  if (t < .65) return { point: stand, yaw: eagleHeading, motion: ascending ? 'idle' : 'reach' }
  if (t < 1.18) return { point: mixPoint(stand, crouch, ease(.65, 1.18)), yaw: ladderFace, motion: ascending ? 'crawl-in' : 'crawl' }
  if (t < 2.59) return { point: mixPoint(crouch, porch, (t - 1.18) / 1.41), yaw: ladderFace, motion: ascending ? 'crawl-in' : 'crawl' }
  if (t < 3.38) return { point: mixPoint(porch, ladderAnchor(8), ease(2.59, 3.38)), yaw: ladderFace, motion: ascending ? 'ladder' : 'ladder-down' }
  if (t < 9.38) {
    const rungTime = (t - 3.38) / .75
    const rung = 8 - Math.floor(rungTime) - MathUtils.smoothstep(rungTime % 1, 0, 1)
    return { point: ladderAnchor(rung), yaw: ladderFace, motion: ascending ? 'ladder' : 'ladder-down' }
  }
  if (t < 10.15) return { point: mixPoint(ladderAnchor(0), footpad, ease(9.38, 10.15)), yaw: ladderFace, motion: 'hop' }
  if (t < 10.73) return { point: footpad, yaw: ladderFace, motion: 'land' }
  if (t < 11.27) return { point: mixPoint(footpad, stepOff, ease(10.73, 11.27)), yaw: MathUtils.lerp(ladderFace, eagleHeading, ease(10.73, 11.27)), motion: 'walk' }
  return { point: stepOff, yaw: eagleHeading, motion: 'idle' }
}

export function onMoon(point: Point): Player {
  return { x: point[0], y: point[1], z: point[2], yaw: eagleHeading, vx: 0, vy: 0, vz: 0,
    airborne: false, landing: 0, stride: 0, printSide: 1, printTime: 0 }
}

export function walkEva(player: Player, inputs: Record<Move, boolean>, look: Look, site: EvaSite, dt: number, mobileForward = 0, mobileSide = 0) {
  const fb = Number(inputs.forward) - Number(inputs.back) + mobileForward
  const lr = Number(inputs.right) - Number(inputs.left) + mobileSide
  const scale = (inputs.fast ? 2.3 : 1.25) / Math.max(1, Math.hypot(fb, lr))
  const x = (Math.sin(look.yaw) * fb - Math.cos(look.yaw) * lr) * scale
  const z = (Math.cos(look.yaw) * fb + Math.sin(look.yaw) * lr) * scale
  const traction = player.airborne ? 1.25 : fb || lr ? 7.6 : 10.6
  player.vx = MathUtils.damp(player.vx, x, traction, dt)
  player.vz = MathUtils.damp(player.vz, z, traction, dt)
  if (inputs.hop && !player.airborne) {
    player.airborne = true
    player.vy = 1.76
  }
  inputs.hop = false
  if (player.airborne) player.vy -= lunarGravity * dt
  player.y += player.vy * dt
  const nx = player.x + player.vx * dt, nz = player.z + player.vz * dt
  if (canStep(site, nx, player.z, player.y)) player.x = nx
  else player.vx = 0
  if (canStep(site, player.x, nz, player.y)) player.z = nz
  else player.vz = 0
  const ground = site.ground(player.x, player.z)
  if (player.y <= ground || !player.airborne) {
    if (player.airborne) player.landing = .26
    player.airborne = false
    player.vy = 0
    player.y = ground
  }
  player.landing = Math.max(0, player.landing - dt)
  if (Math.hypot(x, z) > .08) {
    const facing = Math.atan2(x, z)
    const turn = Math.atan2(Math.sin(facing - player.yaw), Math.cos(facing - player.yaw))
    player.yaw += turn * (1 - Math.exp(-dt * 11.8))
  }
}

export function clipCamera(site: EvaSite, focus: Point, candidate: Point) {
  let safe = 1
  for (let index = 1; index <= 12; index++) {
    const t = index / 12
    const [x, y, z] = mixPoint(focus, candidate, t)
    const blocked = y < site.ground(x, z) + .22 || site.disks.some(disk =>
      y < site.ground(disk.x, disk.z) + disk.h + .09 && Math.hypot(x - disk.x, z - disk.z) < disk.r + .12)
    if (blocked) {
      safe = Math.max(.06, (index - 1) / 12)
      break
    }
  }
  return mixPoint(focus, candidate, safe)
}
