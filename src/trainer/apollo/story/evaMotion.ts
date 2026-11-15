import { MathUtils } from 'three'
import { eagleHeading, ladderPadZ } from '../surface'
import { cabinFloor, canStep, ladderFace, lunarGravity } from './evaSite'
import type { EvaSite, Point } from './evaSite'
import type { AstronautMotion } from './AstronautCharacter'
import { ladderDuration, ladderRank } from './assets/a7lMotion'
import { lunarModuleLadder, lunarModuleRung } from '../../campaign/antares/layout'

export type Phase = 'oxygen' | 'pack' | 'hatch' | 'egress' | 'sample' | 'scoop' | 'bag' | 'cache' | 'carry' | 'align' | 'field' | 'field-work' | 'return' | 'photo' | 'ingress' | 'stow' | 'done'
export type Move = 'forward' | 'back' | 'left' | 'right' | 'fast' | 'hop'
export type Look = { yaw: number; pitch: number }
export type Player = {
  x: number; y: number; z: number; yaw: number
  vx: number; vy: number; vz: number
  airborne: boolean; pushOff: number; landing: number; stride: number
}

export const noMovement: Record<Move, boolean> = { forward: false, back: false, left: false, right: false, fast: false, hop: false }
export const jumpSpeed = 1.76
export const pushOffTime = .115
export const landingTime = .33
export const evaTime = 13.19
export const ingressTime = 12.27
export const ingressApproachTime = .92
const doorOpening = .59
const tuckClear = 1.70
const porchClear = 3.32
const ladderStart = 4.18
const ladderEnd = ladderStart + ladderDuration
const footpadLand = ladderEnd + .855
const footpadExit = 11.40
const groundStep = 12.51
const stand: Point = [.11, cabinFloor, .47]
export const stowPoint: Point = [-.18, cabinFloor, .35]
export const stowYaw = eagleHeading + .75
const clearOfHinge: Point = [.13, cabinFloor, -.055]
const stepOff: Point = [0, 0, ladderPadZ + .93]
const footpad: Point = [0, .187, ladderPadZ + .226]
const crouch: Point = [.023, 3.355, .43]
const porch: Point = [.018, 3.262, 2.13]
const clearInside: Point = [.16, 3.355, .24]
const entryPad = 1.48
const entryLadder = 2.57
const entryRungTime = ladderDuration / 4
const entryRail = entryLadder + ladderDuration - entryRungTime
const entryPorch = entryRail + .86
const entryCabin = entryPorch + 1.62
const entryStraighten = entryCabin + .37
const entryStand = entryStraighten + 1.57

export function ladderGroundBlend(seconds: number, ascending: boolean) {
  return ascending ? 1 - MathUtils.smoothstep(seconds, ingressApproachTime, entryPad - .20) : MathUtils.smoothstep(seconds, footpadExit + .53, groundStep - .10)
}

export function isOutside(phase: Phase) {
  return phase === 'sample' || phase === 'scoop' || phase === 'bag' || phase === 'cache' || phase === 'carry' || phase === 'align' || phase === 'field' || phase === 'field-work' || phase === 'return' || phase === 'photo'
}

export function canWalk(phase: Phase) {
  return isOutside(phase) && phase !== 'scoop' && phase !== 'align' && phase !== 'bag' && phase !== 'field-work' && phase !== 'photo'
}

function mixPoint(a: Point, b: Point, t: number): Point {
  return [MathUtils.lerp(a[0], b[0], t), MathUtils.lerp(a[1], b[1], t), MathUtils.lerp(a[2], b[2], t)]
}

function ladderAnchor(rung: number): Point {
  const [x, y, z] = lunarModuleRung(rung)
  return [x, y, z + lunarModuleLadder.standOff]
}

function hatchTravel(t: number): Point {
  const point = mixPoint(crouch,porch,MathUtils.smoothstep(t, 0, 1))
  // Backpack clearance drops as the torso approaches the jamb and rises only after clearing it.
  point[1] = 3.355 - .093 * MathUtils.smoothstep(t, (3.04 - tuckClear) / (porchClear - tuckClear), 1) +
    .065 * Math.exp(-(((t - .714) / .094) ** 2))
  return point
}

type LadderPose = { point: Point; yaw: number; motion: AstronautMotion; poseTime: number }

function cabinEntry(t: number): LadderPose {
  const ease = (start: number, end: number) => MathUtils.smoothstep(t, start, end)
  const face = ladderFace
  if (t < ingressApproachTime) return { point: stepOff, yaw: face, motion: 'ladder-approach', poseTime: t }
  if (t < entryPad) {
    const point = mixPoint(stepOff, footpad, ease(ingressApproachTime, entryPad))
    point[1] = footpad[1] * ease(ingressApproachTime, entryPad - .21)
    return { point, yaw: face, motion: 'pad-on', poseTime: t - ingressApproachTime }
  }
  if (t < entryLadder) {
    const spring = ease(entryPad + .31, entryLadder - .24)
    const point = mixPoint(footpad, ladderAnchor(2), spring)
    point[1] += Math.sin(spring * Math.PI) * .16
    return { point, yaw: face, motion: 'ladder-mount', poseTime: t - entryPad }
  }
  if (t < entryRail) {
    const poseTime = entryRungTime + t - entryLadder
    return { point: ladderAnchor(ladderRank(poseTime, false)), yaw: face, motion: 'ladder', poseTime }
  }
  if (t < entryPorch) {
    const point = mixPoint(ladderAnchor(8), porch, ease(entryRail+.14, entryPorch))
    point[1] = MathUtils.lerp(ladderAnchor(8)[1], porch[1], ease(entryRail, entryPorch-.14))
    return { point, yaw: face, motion: 'ladder-to-hatch', poseTime: .90 * (t - entryRail) / (entryPorch - entryRail) }
  }
  if (t < entryCabin) {
    const amount = (t - entryPorch) / (entryCabin - entryPorch)
    return { point: hatchTravel(1 - amount), yaw: face, motion: 'hatch-pass-in', poseTime: 1.25 * amount }
  }
  if (t < entryStraighten) return { point: mixPoint(crouch, clearInside, ease(entryCabin, entryStraighten)), yaw: face,
    motion: 'hatch-pass-in', poseTime: 1.25 }
  if (t < entryStand) return { point: mixPoint(clearInside, stowPoint, ease(entryStraighten + .24, entryStand)), yaw: face,
    motion: 'cabin-rise', poseTime: t - entryStraighten }
  return { point: stowPoint, yaw: MathUtils.lerp(face, stowYaw, ease(entryStand, ingressTime)), motion: 'come-about', poseTime: .78 * (t - entryStand) / (ingressTime - entryStand) }
}

export function ladderSequence(seconds: number, ascending: boolean): LadderPose {
  if (ascending) return cabinEntry(MathUtils.clamp(seconds, 0, ingressTime))
  const t = MathUtils.clamp(seconds, 0, evaTime)
  const ease = (start: number, end: number) => MathUtils.smoothstep(t, start, end)
  if (t < doorOpening) return { point: mixPoint(stand,clearOfHinge,ease(0,doorOpening)), yaw: eagleHeading, motion: 'back-step', poseTime: t }
  if (t < tuckClear) {
    const amount = Math.min(.999, (t - doorOpening) / (1.43 - doorOpening))
    return { point: mixPoint(clearOfHinge,crouch,ease(1.44,tuckClear)), yaw: MathUtils.lerp(eagleHeading,ladderFace,ease(doorOpening,1.43)),
      motion: 'hatch-tuck', poseTime: amount * .92 }
  }
  if (t < porchClear) {
    const amount = (t - tuckClear) / (porchClear - tuckClear)
    return { point: hatchTravel(amount), yaw: ladderFace, motion: 'hatch-pass', poseTime: amount * 1.25 }
  }
  if (t < ladderStart) return { point: mixPoint(porch,ladderAnchor(8),ease(porchClear,ladderStart)), yaw: ladderFace,
    motion: 'hatch-to-ladder', poseTime: (t - porchClear) / (ladderStart - porchClear) * .90 }
  if (t < ladderEnd) {
    const poseTime = t - ladderStart
    return { point: ladderAnchor(ladderRank(poseTime, true)), yaw: ladderFace, motion: 'ladder-down', poseTime }
  }
  if (t < footpadLand) {
    const point = mixPoint(ladderAnchor(0),footpad,ease(ladderEnd,footpadLand))
    const fall = (t - ladderEnd) / (footpadLand - ladderEnd)
    point[1] = MathUtils.lerp(ladderAnchor(0)[1],footpad[1],fall * fall)
    return { point, yaw: ladderFace, motion: 'ladder-dismount', poseTime: .76 * fall }
  }
  if (t < footpadExit) return { point: footpad, yaw: ladderFace, motion: 'ladder-dismount', poseTime: .76 }
  if (t < groundStep) {
    const point = mixPoint(footpad,stepOff,ease(footpadExit,groundStep))
    point[1] = footpad[1] * (1 - ease(footpadExit + .53, groundStep - .10))
    return { point, yaw: ladderFace, motion: 'pad-off', poseTime: .77 * (t - footpadExit) / (groundStep - footpadExit) }
  }
  return { point: stepOff, yaw: MathUtils.lerp(ladderFace,eagleHeading,ease(groundStep,evaTime)),
    motion: 'come-about', poseTime: .78 * (t - groundStep) / (evaTime - groundStep) }
}

/** Two fixed-side shots keep the eye from traversing solid hatch framing during a cut. */
export function hatchShot(seconds: number, ascending: boolean): { side: 'inside' | 'outside'; eye: Point; target: Point | null; fov: number } {
  if (ascending) {
    if (seconds < entryPorch + .88) {
      const raised = MathUtils.smoothstep(seconds, entryPad, entryPorch)
      return { side: 'outside', eye: [3.7 - raised*.59, 3.02 + raised*1.12, 7.18 - raised*2.65], target: null, fov: 45 }
    }
    const inside = MathUtils.smoothstep(seconds, entryPorch + .88, ingressTime)
    const standing = MathUtils.smoothstep(seconds, entryStraighten, entryStand)
    return { side: 'inside', eye: [.88 - inside*.07, cabinFloor + 1.61, -1.17 - inside*.015],
      target: [-inside*.23, cabinFloor + .58 + .38 * standing, 1.10 - inside*.46], fov: 68 }
  }
  const time = seconds
  if (time < 2.9) return { side: 'inside', eye: [.63, cabinFloor + 1.43,-1.03],
    target: [.01, 3.79, 1.20], fov: 57 }
  const amount = MathUtils.smoothstep(time, 2.9, groundStep)
  return { side: 'outside', eye: [3.32 + amount*.37,4.49 - amount*1.46,4.64 + amount*2.64],
    target: null, fov: 45 }
}

export function onMoon(point: Point): Player {
  return { x: point[0], y: point[1], z: point[2], yaw: eagleHeading, vx: 0, vy: 0, vz: 0,
    airborne: false, pushOff: 0, landing: 0, stride: 0 }
}

export function walkEva(player: Player, inputs: Record<Move, boolean>, look: Look, site: EvaSite, dt: number, mobileForward = 0, mobileSide = 0) {
  const fb = Number(inputs.forward) - Number(inputs.back) + mobileForward
  const lr = Number(inputs.right) - Number(inputs.left) + mobileSide
  const scale = (inputs.fast ? 2.3 : 1.25) / Math.max(1, Math.hypot(fb, lr))
  const x = (Math.sin(look.yaw) * fb - Math.cos(look.yaw) * lr) * scale
  const z = (Math.cos(look.yaw) * fb + Math.sin(look.yaw) * lr) * scale
  const steered = Math.hypot(x, z) > .08
  if (inputs.hop && !player.airborne && !player.pushOff && player.landing < .08) player.pushOff = pushOffTime
  inputs.hop = false
  for (let remaining = dt; remaining > 1e-6;) {
    // Collision sampling stays bounded on slow displays; vertical integration is analytic.
    let step = Math.min(remaining, 1 / 90)
    const preparing = player.pushOff > 0
    if (preparing) step = Math.min(step, player.pushOff)
    remaining -= step
    const traction = player.airborne ? (steered ? .72 : 0) : steered ? 7.6 : 8.2
    const nxSpeed = MathUtils.damp(player.vx, x, traction, step)
    const nzSpeed = MathUtils.damp(player.vz, z, traction, step)
    const nx = player.x + (player.vx + nxSpeed) * .5 * step
    const nz = player.z + (player.vz + nzSpeed) * .5 * step
    if (player.airborne) {
      player.y += (player.vy - .5 * lunarGravity * step) * step
      player.vy -= lunarGravity * step
    }
    if (canStep(site, nx, player.z, player.y)) {
      player.x = nx
      player.vx = nxSpeed
    } else player.vx = 0
    if (canStep(site, player.x, nz, player.y)) {
      player.z = nz
      player.vz = nzSpeed
    } else player.vz = 0
    const ground = site.ground(player.x, player.z)
    player.landing = Math.max(0, player.landing - step)
    if (player.airborne && player.y <= ground) {
      player.landing = landingTime
      player.airborne = false
      player.vy = 0
    }
    if (!player.airborne) player.y = ground
    if (preparing) {
      player.pushOff = Math.max(0, player.pushOff - step)
      if (!player.pushOff) {
        player.airborne = true
        player.vy = jumpSpeed
        player.landing = 0
      }
    }
  }
  const moving = Math.hypot(player.vx,player.vz) > .13
  if (steered || moving) {
    const facing = moving ? Math.atan2(player.vx, player.vz) : Math.atan2(x, z)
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
      y < disk.y + disk.h + .09 && Math.hypot(x - disk.x, z - disk.z) < disk.r + .12) ||
      (Math.hypot(x - site.landing.x,z - site.landing.z) < 6 &&
        site.cameraGear.some(({ point, radius }) => Math.hypot(x - point[0], y - point[1], z - point[2]) < radius))
    if (blocked) {
      safe = Math.max(.06, (index - 1) / 12)
      break
    }
  }
  return mixPoint(focus, candidate, safe)
}
