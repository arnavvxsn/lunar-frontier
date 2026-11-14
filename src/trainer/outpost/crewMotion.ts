import { MathUtils } from 'three'
import type { Group } from 'three'

export type WalkState = { x: number; z: number; yaw: number; speed: number; phase: number; corner: number; stop: number }
export const startWalk = (x: number,z: number,yaw: number): WalkState => ({x,z,yaw,speed:0,phase:0,corner:0,stop:0})

export function walkTo(actor: WalkState, x: number, z: number, restHeading: number, dt: number, pace: number, clearance=.095) {
  const dx=x-actor.x,dz=z-actor.z, distance=Math.hypot(dx,dz)
  const destination=distance <= clearance
  const yaw = destination ? restHeading : Math.atan2(dx,dz)
  const turn = Math.atan2(Math.sin(yaw-actor.yaw),Math.cos(yaw-actor.yaw))
  actor.yaw += Math.max(-2.9*dt,Math.min(2.9*dt,turn))
  const wanted = destination ? 0 : Math.min(pace, distance*3.1) * MathUtils.clamp((1.15-Math.abs(turn))/.7,0,1)
  actor.speed = MathUtils.damp(actor.speed,wanted,wanted>actor.speed?4:7,dt)
  const stride = Math.min(actor.speed*dt, Math.max(0,distance-clearance))
  if (!destination) {
    const heading = Math.atan2(dx,dz)
    actor.x += Math.sin(heading)*stride
    actor.z += Math.cos(heading)*stride
  }
  actor.phase += stride * 10.2
  return destination && actor.speed < .09
}

export function poseCrew(joints: (Group | null)[], walk: WalkState, elapsed: number, index: number, reduced: boolean, working = false) {
  const [torso,head,leftArm,rightArm,leftElbow,rightElbow,leftLeg,rightLeg,leftKnee,rightKnee] = joints
  const speed = reduced ? 0 : Math.min(1,walk.speed / 1.25)
  const step = Math.sin(walk.phase)*speed
  const breath = reduced ? 0 : Math.sin(elapsed*1.8+index*.9)
  const busy = !reduced && working ? (Math.sin(elapsed*2.1)+1)*.22 : 0
  torso?.rotation.set(speed*.075+breath*.012,step*.055,step*.032+breath*.011)
  head?.rotation.set(busy*.32,breath*.142+step*.046,breath*.024)
  leftArm?.rotation.set(-step*.46-busy,0,.13)
  rightArm?.rotation.set(step*.46-busy*.6,0,-.11)
  if (leftElbow) leftElbow.rotation.x = -.16 - Math.max(0,step)*.27-busy
  if (rightElbow) rightElbow.rotation.x = -.15 - Math.max(0,-step)*.27-busy*.52
  if (leftLeg) leftLeg.rotation.x = step*.43
  if (rightLeg) rightLeg.rotation.x = -step*.43
  if (leftKnee) leftKnee.rotation.x = Math.max(0,-step)*.53
  if (rightKnee) rightKnee.rotation.x = Math.max(0,step)*.53
}
