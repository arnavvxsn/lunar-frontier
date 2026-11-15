import { AnimationClip, MathUtils, Quaternion, QuaternionKeyframeTrack, Vector3, VectorKeyframeTrack } from 'three'
import type { Group, Object3D } from 'three'

const sides = ['Left', 'Right'] as const
const bones = ['Hips', 'Spine02', 'Spine01', 'Head', ...sides.flatMap(side => [
  `${side}UpLeg`, `${side}Leg`, `${side}Foot`, `${side}Arm`, `${side}ForeArm`, `${side}Hand`,
])]
const xAxis = new Vector3(1, 0, 0)
const yAxis = new Vector3(0, 1, 0)
const tau = Math.PI * 2

type Point = readonly [number, number, number]
type Limb = readonly [number, number, number, number?]
type Pose = {
  hips?: Point
  lean?: number
  look?: Point
  leftFoot?: Limb
  rightFoot?: Limb
  leftHand?: Point
  rightHand?: Point
  down?: boolean
}

const stand: Pose = {
  leftFoot: [.225, .166, -.021], rightFoot: [-.228, .147, -.018],
  leftHand: [.354, .991, .001], rightHand: [-.356, .988, .005],
}
const reach: Pose = {
  hips: [0, -.06, .015], lean: .16, look: [.15, -.2, 0],
  leftHand: [.31, 1.04, .21], rightHand: [-.162, 1.17, .456],
}
const crouch: Pose = {
  hips: [0, -.205, -.09], lean: .44, look: [.21, 0, 0],
  leftFoot: [.236, .166, .10], rightFoot: [-.219, .147, -.126],
  leftHand: [.255, .75, .41], rightHand: [-.237, .77, .42],
}
const scoop: Pose = {
  hips: [-.03, -.257, -.106], lean: .49, look: [.22, -.15, 0],
  leftFoot: [.24, .166, .12], rightFoot: [-.213, .147, -.12],
  leftHand: [.117, .762, .37], rightHand: [-.19, .58, .43],
}
const stow: Pose = {
  hips: [0, -.075, -.03], lean: .19, look: [.27, -.2, 0],
  leftHand: [.095, 1.092, .37], rightHand: [-.114, 1.075, .41],
}
const flight: Pose = {
  hips: [0, -.10, -.017], lean: .09, look: [-.08, 0, 0],
  leftFoot: [.208, .25, .13, -.15], rightFoot: [-.209, .25, -.20, .30],
  leftHand: [.36, 1.128, .28], rightHand: [-.39, 1.11, .23],
}
const crawl: Pose = {
  hips: [0, -.52, -.19], lean: .92, look: [-.18, 0, 0], down: true,
  leftFoot: [.16, .165, -.256], rightFoot: [-.173, .151, -.372, .34],
  leftHand: [.26, .27, .324], rightHand: [-.244, .25, .326],
}

function walking(phase: number): Pose {
  const stride = (step: number, x: number, sole: number): Limb => {
    const cycle = step % 1
    if (cycle < .61) return [x, sole, MathUtils.lerp(.35, -.35, cycle / .61)]
    const swing = (cycle - .61) / .39
    return [x, sole + Math.sin(swing * Math.PI) * .145, MathUtils.lerp(-.35, .35, MathUtils.smoothstep(swing, 0, 1)), Math.sin(swing * tau) * .26]
  }
  const sway = Math.sin(phase * tau)
  return {
    hips: [sway * .031, -.026 + .023 * Math.sin(phase * tau) ** 2, 0],
    lean: .045,
    look: [0, sway * .045, 0],
    leftFoot: stride(phase, .213, .166), rightFoot: stride(phase + .5, -.212, .147),
    leftHand: [.342, .994 - sway * .018, .030 + sway * .155],
    rightHand: [-.341, .992 + sway * .018, .030 - sway * .155],
  }
}

// A stroke travels half a pair of rungs. The contact limbs stay at the rung while the body shifts.
function climbing(phase: number, down: boolean): Pose {
  const stroke = (offset: number, base: number, reach: number) => {
    const cycle = (phase + offset) % 1
    const direction = down ? 1 : -1
    if (cycle < .59) {
      const relative = direction * (cycle - .295)
      return { y: base + .30 * relative, z: reach + .26 * relative }
    }
    const transfer = (cycle - .59) / .41
    const relative = direction * .295 * Math.cos(transfer * Math.PI)
    return {
      y: base + .30 * relative,
      z: reach + .26 * relative - Math.sin(transfer * Math.PI) * .12,
    }
  }
  const leftFoot = stroke(0, .17, .225), rightFoot = stroke(.5, .153, .225)
  const leftHand = stroke(.5, .68, .771), rightHand = stroke(0, .68, .771)
  return {
    hips: [Math.sin(phase * tau) * .022, -.425, .114], lean: .72,
    look: [down ? -.23 : -.42, Math.sin(phase * tau) * .06, 0],
    leftFoot: [.22, leftFoot.y, leftFoot.z, -.17], rightFoot: [-.22, rightFoot.y, rightFoot.z, -.17],
    leftHand: [.226, leftHand.y, leftHand.z], rightHand: [-.226, rightHand.y, rightHand.z],
  }
}

type Keyframe = readonly [number, Pose]
const samples = (count: number, duration: number, pose: (phase: number) => Pose): Keyframe[] => (
  Array.from({length: count + 1}, (_, index) => [index * duration / count, pose(index / count)])
)

const motions = {
  idle: samples(10, 4.6, phase => ({
    ...stand, hips: [.018 * Math.sin(phase * tau), -.019 + .008 * Math.sin(phase * tau), 0],
    lean: .025, look: [0, .13 * Math.sin(phase * tau), 0],
  })),
  walk: samples(24, 1, walking),
  hop: [[0, stand], [.13, flight], [.61, flight], [.85, stand]],
  land: [[0, flight], [.13, {...crouch, hips: [0, -.13, 0], lean: .21}], [.39, stand]],
  ladder: samples(18, .75, phase => climbing(phase, false)),
  'ladder-down': samples(18, .75, phase => climbing(phase, true)),
  crawl: [[0, {...crouch, down: true}], [.53, crawl], [1.2, {...crawl, rightHand: [-.235, .268, .435]}], [1.95, climbing(.25, true)]],
  'crawl-in': [[0, climbing(.25, false)], [.7, crawl], [1.4, {...crawl, leftHand: [.28, .30, .47]}], [1.95, crouch]],
  reach: [[0, stand], [.43, reach], [.65, reach]],
  scoop: [[0, crouch], [.40, scoop], [.73, {...scoop, rightHand: [-.14, .65, .36]}], [1.05, stow], [1.25, stand]],
  deploy: [[0, stand], [.44, crouch], [.78, {...crouch, leftHand: [.16, .66, .49], rightHand: [-.18, .62, .52]}], [1.25, crouch]],
  carry: samples(24, 1, phase => ({...walking(phase), lean: .07, leftHand: stow.leftHand, rightHand: stow.rightHand})),
} satisfies Record<string, Keyframe[]>

export type AstronautMotion = keyof typeof motions
export const onceMotions = new Set<AstronautMotion>(['hop', 'land', 'crawl', 'crawl-in', 'reach', 'scoop', 'deploy'])

function point(object: Object3D) {
  return object.getWorldPosition(new Vector3())
}

function rotateInWorld(bone: Object3D, orientation: Quaternion) {
  const parentWorld = bone.parent!.getWorldQuaternion(new Quaternion())
  bone.quaternion.copy(parentWorld.invert().multiply(orientation))
  bone.updateWorldMatrix(false, true)
}

function alignBone(bone: Object3D, child: Object3D, destination: Vector3) {
  const origin = point(bone)
  const from = point(child).sub(origin).normalize()
  const to = destination.clone().sub(origin).normalize()
  const rotation = new Quaternion().setFromUnitVectors(from, to)
  rotateInWorld(bone, rotation.multiply(bone.getWorldQuaternion(new Quaternion())))
}

function solveLimb(upper: Object3D, lower: Object3D, end: Object3D, target: Point, pole: Point) {
  const base = point(upper)
  const joint = point(lower)
  const wrist = point(end)
  const upperLength = joint.distanceTo(base)
  const lowerLength = wrist.distanceTo(joint)
  const goal = new Vector3(...target).sub(base)
  const length = MathUtils.clamp(goal.length(), Math.abs(upperLength - lowerLength) + .001, upperLength + lowerLength - .001)
  const toward = goal.normalize()
  const elbowDirection = new Vector3(...pole)
  elbowDirection.addScaledVector(toward, -elbowDirection.dot(toward)).normalize()
  const along = (length * length + upperLength * upperLength - lowerLength * lowerLength) / (2 * length)
  const offset = Math.sqrt(Math.max(0, upperLength * upperLength - along * along))
  alignBone(upper, lower, base.clone().addScaledVector(toward, along).addScaledVector(elbowDirection, offset))
  alignBone(lower, end, base.addScaledVector(toward, length))
}

/** Compile local skeletal keyframes once from the asset's bind pose. World-space limits keep boots and gloves on their intended contact path. */
export function createA7LClips(scene: Group) {
  scene.updateMatrixWorld(true)
  const rig = new Map(bones.map(name => {
    const bone = scene.getObjectByName(name)
    if (!bone) throw new Error(`A7L astronaut is missing joint ${name}`)
    return [name, bone]
  }))
  const local = new Map([...rig].map(([name, bone]) => [name, {
    rotation: bone.quaternion.clone(), translation: bone.position.clone(), worldRotation: bone.getWorldQuaternion(new Quaternion()),
  }]))
  const get = (name: string) => rig.get(name)!
  const hips = get('Hips')
  const hipHeight = point(hips)
  const apply = (pose: Pose) => {
    for (const [name, bone] of rig) {
      const origin = local.get(name)!
      bone.quaternion.copy(origin.rotation)
      bone.position.copy(origin.translation)
    }
    scene.updateMatrixWorld(true)
    const [x, y, z] = pose.hips ?? [0, 0, 0]
    hips.position.copy(hips.parent!.worldToLocal(hipHeight.clone().add(new Vector3(x, y, z))))
    hips.updateWorldMatrix(false, true)
    for (const [name, scale] of [['Spine02', .56], ['Spine01', .44]] as const) {
      const bone = get(name)
      const bend = new Quaternion().setFromAxisAngle(xAxis, (pose.lean ?? 0) * scale)
      rotateInWorld(bone, bend.multiply(bone.getWorldQuaternion(new Quaternion())))
    }
    if (pose.look) {
      const head = get('Head')
      const [pitch, yaw] = pose.look
      const direction = new Quaternion().setFromAxisAngle(yAxis, yaw)
      direction.multiply(new Quaternion().setFromAxisAngle(xAxis, pitch))
      rotateInWorld(head, direction.multiply(head.getWorldQuaternion(new Quaternion())))
    }
    for (const side of sides) {
      const sign = side === 'Left' ? 1 : -1
      const foot = side === 'Left' ? pose.leftFoot ?? stand.leftFoot! : pose.rightFoot ?? stand.rightFoot!
      const hand = side === 'Left' ? pose.leftHand ?? stand.leftHand! : pose.rightHand ?? stand.rightHand!
      const footName = `${side}Foot`
      const footBone = get(footName)
      solveLimb(get(`${side}UpLeg`), get(`${side}Leg`), footBone, [foot[0],foot[1],foot[2]], [.12 * sign, 0, 1])
      rotateInWorld(footBone, new Quaternion().setFromAxisAngle(xAxis, foot[3] ?? 0).multiply(local.get(footName)!.worldRotation))
      solveLimb(get(`${side}Arm`), get(`${side}ForeArm`), get(`${side}Hand`), hand, [.6 * sign, -1, pose.down ? .33 : -.3])
    }
  }

  const clips = new Map<AstronautMotion, AnimationClip>()
  for (const name of Object.keys(motions) as AstronautMotion[]) {
    const frames: Keyframe[] = motions[name]
    const times = frames.map(([time]) => time)
    const positions: number[] = []
    const rotations = new Map(bones.map(name => [name, [] as number[]]))
    for (const [, pose] of frames) {
      apply(pose)
      positions.push(...hips.position.toArray())
      for (const [name, bone] of rig) rotations.get(name)!.push(...bone.quaternion.toArray())
    }
    const tracks = [
      new VectorKeyframeTrack('Hips.position', times, positions),
      ...[...rotations].map(([bone, values]) => new QuaternionKeyframeTrack(`${bone}.quaternion`, times, values)),
    ]
    clips.set(name, new AnimationClip(name, -1, tracks))
  }
  for (const [name, bone] of rig) {
    const origin = local.get(name)!
    bone.quaternion.copy(origin.rotation)
    bone.position.copy(origin.translation)
  }
  return clips
}
