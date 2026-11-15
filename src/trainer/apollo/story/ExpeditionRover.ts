import { MathUtils } from 'three'
import type { Rig } from '../../campaign/types'
import { canStep } from './evaSite'
import type { EvaSite, Point } from './evaSite'
import type { Move } from './evaMotion'

const trailerWidth = .91
const wheelbase = 1.143
const chassis: readonly Point[] = [[trailerWidth,0,-wheelbase],[-trailerWidth,0,-wheelbase],[trailerWidth,0,wheelbase],[-trailerWidth,0,wheelbase]]

export function roverOrigin(site: EvaSite) {
  if (site.number === 15) return site.fieldPoints[0]
  const [x,,z] = site.fromLocal([-7.4,0,1.72])
  return [x,site.ground(x,z),z] as Point
}

export function roverAtSite(site: EvaSite): Rig {
  const [x,,z] = roverOrigin(site)
  const [tx,,tz] = site.fieldPoints[site.number === 15 ? 1 : 0] ?? [x,0,z-1]
  return { x, z, yaw: Math.atan2(x-tx,z-tz), pitch: 0, roll: 0, speed: 0 }
}

export function relativeRover(rig: Rig, [x,y,z]: Point): Point {
  const cos = Math.cos(rig.yaw), sin = Math.sin(rig.yaw)
  return [rig.x + cos*x + sin*z, y + Math.sin(rig.roll)*x - Math.sin(rig.pitch)*z, rig.z + cos*z - sin*x]
}

export function roverShellContains(rig: Rig, x: number, z: number) {
  const dx = x - rig.x, dz = z - rig.z
  const cos = Math.cos(rig.yaw), sin = Math.sin(rig.yaw)
  return Math.abs(dx*cos - dz*sin) < 1.12 && Math.abs(dx*sin + dz*cos) < 1.59
}

function slopes(rig: Rig, site: EvaSite) {
  const [ax,,az] = relativeRover(rig,[0,0,-wheelbase])
  const [bx,,bz] = relativeRover(rig,[0,0,wheelbase])
  const [rx,,rz] = relativeRover(rig,[trailerWidth,0,0])
  const [lx,,lz] = relativeRover(rig,[-trailerWidth,0,0])
  const pitch = Math.atan2(site.ground(ax,az)-site.ground(bx,bz),wheelbase*2)
  const roll = Math.atan2(site.ground(rx,rz)-site.ground(lx,lz),trailerWidth*2)
  return { pitch, roll }
}

export function driveExpeditionRover(rig: Rig, site: EvaSite, controls: Record<Move, boolean>, stick: {forward:number;side:number}, dt: number) {
  const drive = MathUtils.clamp(Number(controls.forward) - Number(controls.back) + stick.forward,-1,1)
  const turn = MathUtils.clamp(Number(controls.left) - Number(controls.right) - stick.side,-1,1)
  rig.speed = MathUtils.damp(rig.speed,drive * (drive >= 0 ? controls.fast ? 4.3 : 3.45 : 1.29), drive ? 2.8 : 4.1, dt)
  const steer = turn * (rig.speed < -.24 ? -1 : 1)
  const next = { ...rig, yaw: rig.yaw + steer * (.56 + Math.min(.6, Math.abs(rig.speed) * .24)) * dt }
  next.x -= Math.sin(next.yaw) * rig.speed * dt
  next.z -= Math.cos(next.yaw) * rig.speed * dt
  const hitsGround = chassis.some(anchor => {
    const [x,,z] = relativeRover(next,anchor)
    return !canStep(site,x,z,site.ground(x,z)+.21)
  })
  if (hitsGround) rig.speed *= -.13
  else {
    rig.x = next.x
    rig.z = next.z
    rig.yaw = next.yaw
  }
  const aim = slopes(rig,site)
  rig.pitch = MathUtils.damp(rig.pitch,aim.pitch,8,dt)
  rig.roll = MathUtils.damp(rig.roll,aim.roll,8,dt)
}

export function roverExit(rig: Rig, site: EvaSite): Point {
  for (const side of [-1, 1, -1.5, 1.5]) {
    const [x,,z] = relativeRover(rig,[side*1.45,0,.2])
    const y = site.ground(x,z)
    if (canStep(site,x,z,y)) return [x,y,z]
  }
  const [x,,z] = relativeRover(rig,[0,0,2.06])
  return [x,site.ground(x,z),z]
}
