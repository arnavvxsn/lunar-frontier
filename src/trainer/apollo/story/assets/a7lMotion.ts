import { AnimationClip, MathUtils, Matrix4, Quaternion, QuaternionKeyframeTrack, Vector3, VectorKeyframeTrack } from 'three'
import type { Group, Object3D, SkinnedMesh } from 'three'
import { lunarModuleLadder, lunarModuleRung } from '../../../campaign/antares/layout'

const sides = ['Left', 'Right'] as const
const bones = ['Hips', 'Spine02', 'Spine01', 'Head', ...sides.flatMap(side => [
  `${side}UpLeg`, `${side}Leg`, `${side}Foot`, `${side}Arm`, `${side}ForeArm`, `${side}Hand`,
])]
const xAxis = new Vector3(1, 0, 0)
const yAxis = new Vector3(0, 1, 0)
const tau = Math.PI * 2
export const suitScale = 1.85 / 1.90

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
  kneeLift?: number
}
type HatchPose = Required<Pose>

const stand: Pose = {
  leftFoot: [.225, .166, -.021], rightFoot: [-.228, .147, -.018],
  leftHand: [.354, .991, .001], rightHand: [-.356, .988, .005],
}
const reach: Pose = {
  hips: [0, -.06, .015], lean: .16, look: [.15, -.2, 0],
  leftHand: [.31, 1.04, .21], rightHand: [-.162, 1.17, .456],
}
const seated: Pose = {
  hips: [0, -.39, -.105], lean: -.12, look: [.075, 0, 0],
  leftFoot: [.199, .158, .533], rightFoot: [-.192, .153, .515],
  leftHand: [.193, .691, .297], rightHand: [-.198, .672, .301],
}
const roverSeat: Pose = {
  ...seated,
  leftFoot: [.195, .465, .576], rightFoot: [-.192, .460, .577],
  leftHand: [.205, .691, .221], rightHand: [-.201, .672, .316],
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
const pushOff: Pose = {
  ...stand, hips: [0, -.13, -.075], lean: .21, look: [.08, 0, 0],
  leftHand: [.358, .948, -.075], rightHand: [-.359, .946, -.079],
}
const landing: Pose = {
  ...stand, hips: [.008, -.10, -.037], lean: .15, look: [.06, 0, 0],
  leftFoot: [.222, .166, .05], rightFoot: [-.22, .147, -.09],
  leftHand: [.356, 1.025, .148], rightHand: [-.363, 1.008, .087],
}
const crawl: Pose = {
  hips: [0, -.52, -.19], lean: .92, look: [-.18, 0, 0], down: true,
  leftFoot: [.16, .165, -.256], rightFoot: [-.173, .151, -.372, .34],
  leftHand: [.26, .27, .324], rightHand: [-.244, .25, .326],
}

// The PLSS and helmet have to fit the LM's 32-inch forward hatch together.
const hatchTuck: HatchPose = {
  hips: [0, -.87, -.226], lean: 1.47, look: [-.52, 0, 0], down: true, kneeLift: 1,
  leftFoot: [.158, .253, -.537], rightFoot: [-.158, .246, -.595, -.08],
  leftHand: [.213, .127, .449], rightHand: [-.208, .132, .484],
}
const porchBrace: HatchPose = {
  ...hatchTuck, hips: [0, -.915, -.226], lean: 1.36, look: [-.37, 0, 0],
  leftFoot: [.174, .109, -.087], rightFoot: [-.158, .188, -.522, -.19],
  leftHand: [.209, .061, .450], rightHand: [-.216, .037, .503],
}
const hatchReach: HatchPose = {
  ...hatchTuck, hips: [0, -.885, -.221],
  leftFoot: [.158, .227, -.739, -.02], rightFoot: [-.157, .221, -.792, -.10],
}

const footpadBrace: Pose = {
  hips: [0, -.235, -.06], lean: .32, look: [-.33, 0, 0],
  leftFoot: [.208, .166, .019], rightFoot: [-.205, .147, -.064],
  leftHand: [.29, .99, .46], rightHand: [-.29, .97, .46],
}
const cabinKneel: Pose = {
  hips: [.026, -.55, -.10], lean: .69, look: [-.22, .11, 0], down: true, kneeLift: .65,
  leftFoot: [.182, .17, .20], rightFoot: [-.173, .2, -.46, -.37],
  leftHand: [.21, .28, .41], rightHand: [-.229, .20, .41],
}

export const evaStride = { walk: 1.16, lope: 1.92 } as const
const supportWindow = (lope: boolean) => lope ? .39 : .61

export function bootSupports(phase: number, lope: boolean): readonly [boolean, boolean] {
  const limit = supportWindow(lope)
  return [phase < limit, (phase + .5) % 1 < limit]
}

function walking(phase: number, lope = false): Pose {
  const stance = supportWindow(lope)
  const reach = evaStride[lope ? 'lope' : 'walk'] * stance / (2 * suitScale)
  const stride = (step: number, x: number, sole: number): Limb => {
    const cycle = step % 1
    if (cycle < stance) return [x, sole, MathUtils.lerp(reach, -reach, cycle / stance)]
    const swing = (cycle - stance) / (1 - stance)
    return [x, sole + Math.sin(swing * Math.PI) ** 1.45 * (lope ? .205 : .129),
      MathUtils.lerp(-reach, reach, MathUtils.smoothstep(swing, 0, 1)), Math.sin(swing * tau) * (lope ? .32 : .18)]
  }
  const sway = Math.sin(phase * tau)
  return {
    hips: [sway * .029, -.036 + (lope ? .044 : .022) * Math.sin(phase * tau + .24) ** 2, 0],
    lean: lope ? .13 : .045,
    look: [0, sway * .045, 0],
    leftFoot: stride(phase, .213, .166), rightFoot: stride(phase + .5, -.212, .147),
    leftHand: [.342, .994 - sway * .018, .030 + sway * (lope ? .215 : .155)],
    rightHand: [-.341, .992 + sway * .018, .030 - sway * (lope ? .215 : .155)],
  }
}

export const ladderDuration = 6
const topRung = lunarModuleLadder.count - 1

export function ladderRank(seconds: number, down: boolean) {
  const travel = MathUtils.clamp(seconds / ladderDuration, 0, 1) * topRung
  const rank = Math.floor(travel) + MathUtils.smoothstep(travel % 1, 0, 1)
  return down ? topRung - rank : rank
}

// Solve contact in ladder coordinates, then transform it into the moving suit's space.
// One boot stays planted for the full swing of the other.
function climbing(seconds: number, down: boolean): Pose {
  const travel = MathUtils.clamp(seconds / ladderDuration, 0, 1) * topRung
  const rung = Math.min(topRung - 1, Math.floor(travel))
  const cycle = travel - rung
  const start = down ? topRung - rung : rung
  const sign = down ? -1 : 1
  const [, rootY, rootZ] = lunarModuleRung(ladderRank(seconds, down))
  const size = 1 / suitScale
  const step = (first: boolean, offset = 0) => {
    const transfer = MathUtils.smoothstep(cycle, first ? .025 : .52, first ? .49 : .985)
    const arc = Math.sin(transfer * Math.PI)
    const rank = MathUtils.clamp(start + transfer * sign + offset, 0, topRung + (offset ? .62 : 0))
    const [, y, z] = lunarModuleRung(rank)
    return { y: (y - rootY) * size, z: (rootZ - z + lunarModuleLadder.standOff) * size, arc }
  }
  const leftFirst = rung % 2 === 0
  const leftFoot = step(leftFirst), rightFoot = step(!leftFirst)
  const leftHand = step(!leftFirst, 2), rightHand = step(leftFirst, 2)
  const grip = (side: number, contact: ReturnType<typeof step>): Point => [side * (.282 + contact.arc * .025), contact.y + .10, contact.z - .072 * contact.arc]
  const boot = (side: number, contact: ReturnType<typeof step>, sole: number): Limb => [side * .174,
    contact.y + sole + lunarModuleLadder.rungSize[1] * .5 * size + .09 * contact.arc, contact.z - .14 - .095 * contact.arc, -.09 * contact.arc]
  const sway = Math.sin(travel * Math.PI) * .026
  return {
    hips: [sway, -.28, .084], lean: .48,
    look: [down ? .07 : -.28, sway * 2, 0],
    leftFoot: boot(1, leftFoot, .166), rightFoot: boot(-1, rightFoot, .147),
    leftHand: grip(1, leftHand), rightHand: grip(-1, rightHand),
  }
}

type Keyframe = readonly [number, Pose]
const samples = (count: number, duration: number, pose: (phase: number) => Pose): Keyframe[] => (
  Array.from({length: count + 1}, (_, index) => [index * duration / count, pose(index / count)])
)

const entryKeys: Array<readonly [number, HatchPose]> = [
  [0, porchBrace],
  [.09, {...porchBrace, leftFoot: [.197,.253,-.101], leftHand: [.218,.083,.463]}],
  [.19, {...hatchReach, rightHand: [-.213, .079, .443]}],
  [.32, {...hatchReach, leftHand: [.206, .16, .514]}],
  [.56, {...hatchReach, look: [-.48, .045, 0], rightHand: [-.204, .145, .509]}],
  [.91, {...hatchTuck, leftHand: [.216, .034, .345], rightHand: [-.207, .078, .365]}],
  [1.25, hatchTuck],
]

function hatchEntryPose(phase: number): Pose {
  const time = phase * 1.25
  const index = entryKeys.findIndex(([at]) => at >= time)
  if (index === 0) return entryKeys[0][1]
  const [from, a] = entryKeys[index - 1]
  const [to, b] = entryKeys[index]
  const ratio = MathUtils.smoothstep(time, from, to)
  const mix = (start: number, end: number) => MathUtils.lerp(start, end, ratio)
  const point = (start: Point, end: Point): Point => [mix(start[0], end[0]), mix(start[1], end[1]), mix(start[2], end[2])]
  const boot = (start: Limb, end: Limb): Limb => [mix(start[0],end[0]), mix(start[1],end[1]), mix(start[2],end[2]), mix(start[3] ?? 0,end[3] ?? 0)]
  return { hips: point(a.hips, b.hips), lean: mix(a.lean, b.lean), look: point(a.look, b.look), kneeLift: 1, down: true,
    leftFoot: boot(a.leftFoot, b.leftFoot), rightFoot: boot(a.rightFoot, b.rightFoot),
    leftHand: point(a.leftHand, b.leftHand), rightHand: point(a.rightHand, b.rightHand) }
}

const motions = {
  idle: samples(10, 4.6, phase => ({
    ...stand, hips: [.018 * Math.sin(phase * tau), -.019 + .008 * Math.sin(phase * tau), 0],
    lean: .025, look: [0, .13 * Math.sin(phase * tau), 0],
  })),
  seated: samples(8, 4.6, phase => ({ ...seated, look: [.075, .07 * Math.sin(phase * tau), 0] })),
  'rover-seated': samples(8, 4.6, phase => ({ ...roverSeat, look: [.075, .05 * Math.sin(phase * tau), 0] })),
  walk: samples(48, 1, phase => walking(phase)),
  lope: samples(48, 1, phase => walking(phase, true)),
  'back-step': [[0, stand], [.155, {...stand, rightFoot: [-.207, .205, -.275]}],
    [.32, {...stand, rightFoot: [-.20, .147, -.169], leftFoot: [.213, .166, .225]}],
    [.46, {...stand, leftFoot: [.216, .201, -.226]}], [.59, stand]],
  'jump-push': [[0, stand], [.58, pushOff], [1, {...pushOff, hips: [0, -.04, 0], lean: .14,
    leftFoot: [.21, .234, -.03, .19], rightFoot: [-.21, .223, -.07, .22], leftHand: [.35,1.11,.09], rightHand: [-.35,1.10,.08]}]],
  hop: [[0, {...pushOff, hips: [0, -.04, 0], lean: .14, leftFoot: [.21, .234, -.03, .19], rightFoot: [-.21, .223, -.07, .22],
    leftHand: [.35,1.11,.09], rightHand: [-.35,1.10,.08]}], [.20, flight],
    [.49, {...flight, hips: [0, -.101, -.025], leftFoot: [.208, .31, .15, -.16], rightFoot: [-.209,.28,-.16,.15]}],
    [.76, {...flight, hips: [0, -.068, -.013], leftFoot: [.21, .225, .095], rightFoot: [-.21,.218,-.13,.08]}], [1, landing]],
  land: [[0, landing], [.24, {...landing, hips: [0, -.18, -.072], lean: .24}], [.56, {...landing, hips: [0, -.085, -.034], lean: .13}], [1, stand]],
  ladder: samples(192, ladderDuration, phase => climbing(phase * ladderDuration, false)),
  'ladder-down': samples(192, ladderDuration, phase => climbing(phase * ladderDuration, true)),
  crawl: [[0, {...crouch, down: true}], [.53, crawl], [1.2, {...crawl, rightHand: [-.235, .268, .435]}], [1.95, climbing(ladderDuration, true)]],
  'crawl-in': [[0, climbing(ladderDuration, false)], [.7, crawl], [1.4, {...crawl, leftHand: [.28, .30, .47]}], [1.95, crouch]],
  'hatch-tuck': [[0, stand], [.42, {...crouch, down: true}], [.92, hatchTuck]],
  'hatch-pass': [[0, hatchTuck], [.42, {...hatchTuck, leftFoot: [.152, .271, -.588], rightHand: [-.196, .151, .521]}],
    [.81, {...hatchTuck, rightFoot: [-.152, .274, -.551], leftHand: [.202, .144, .491]}], [1.25, hatchTuck]],
  'hatch-to-ladder': [[0, hatchTuck], [.33, {...hatchTuck, hips: [0, -.56, -.07], lean: 1.17}], [.90, climbing(0, true)]],
  'ladder-to-hatch': [[0, climbing(ladderDuration, false)], [.32, {...cabinKneel, hips: [0, -.51, .04], leftHand: [.26, .23, .42],
    leftFoot:[.184,.249,.133],rightFoot:[-.17,.263,-.394,-.22]}],
    [.63, {...porchBrace, leftHand: [.22, .122, .494]}], [.90, porchBrace]],
  'hatch-pass-in': samples(180, 1.25, hatchEntryPose),
  'cabin-rise': [[0, hatchTuck], [.39, cabinKneel], [.83, {...crouch, hips: [.022, -.29, -.065], lean: .33,
    leftFoot: [.211, .166, .13], rightFoot: [-.189, .152, -.209], leftHand: [.22, .59, .35], rightHand: [-.235, .61, .29]}],
    [1.21, {...stand, leftFoot: [.199, .166, .16], rightFoot: [-.211, .147, -.09]}], [1.57, stand]],
  'come-about': [[0, stand], [.21, {...stand, hips: [.03, -.035, 0], leftFoot: [.225,.176,-.021], rightFoot: [-.197, .24, .12]}],
    [.48, {...stand, hips: [-.02, -.035, .02], leftFoot: [.195, .222, -.041], rightFoot:[-.228,.154,-.018]}], [.78, stand]],
  'ladder-approach': [[0, stand], [.24, {...stand, hips: [-.03, -.03, 0], leftFoot: [.182, .245, .21]}],
    [.47, {...stand, leftFoot: [.184, .178, .142], rightFoot: [-.196, .158, -.139]}],
    [.69, {...stand, hips: [.027, -.018, 0], rightFoot: [-.197, .228, .123]}], [.92, stand]],
  'pad-on': [[0, stand], [.21, {...stand, hips: [.051, -.04, -.018], leftFoot: [.195, .36, .28]}],
    [.48, {...footpadBrace, rightFoot: [-.19, .26, -.16]}], [.56, footpadBrace]],
  'pad-off': [[0, footpadBrace], [.12, {...footpadBrace, hips: [-.011,-.187,-.054], lean:.24,
    leftFoot:[.207,.183,.046],rightFoot:[-.203,.174,-.176]}], [.29, {...footpadBrace, hips: [-.03, -.105, -.07], lean:.12,
    leftFoot: [.208,.202,.164], rightFoot: [-.197,.21,-.30]}], [.54, {...stand, hips: [-.017,-.064,.01],
    leftFoot:[.214,.210,.211],rightFoot:[-.211,.162,-.096]}], [.68,{...stand,rightFoot:[-.22,.159,-.035]}], [.77, stand]],
  'ladder-mount': [[0, footpadBrace], [.31, {...footpadBrace, hips: [0, -.365, -.09], lean: .47,
    leftHand: [.29, .82, .43], rightHand: [-.29, .91, .43]}],
    [.60, {...flight, hips: [0, -.32, .021], leftFoot: [.174, .38, .15], rightFoot: [-.174, .31, .09],
      leftHand: [.285, .93, .36], rightHand: [-.285, .96, .39], lean: .46}], [1.09, climbing(ladderDuration / 4, false)]],
  'ladder-dismount': [[0, climbing(ladderDuration, true)], [.29, {...flight, hips: [0, -.30, -.018], lean: .35,
    leftHand: [.283, .91, .37], rightHand: [-.283, .93, .39]}], [.76, footpadBrace]],
  reach: [[0, stand], [.43, reach], [.65, reach]],
  scoop: [[0, crouch], [.40, scoop], [.73, {...scoop, rightHand: [-.14, .65, .36]}], [1.05, stow], [1.25, stand]],
  deploy: [[0, stand], [.44, crouch], [.78, {...crouch, leftHand: [.16, .66, .49], rightHand: [-.18, .62, .52]}], [1.25, crouch]],
  carry: samples(48, 1, phase => ({...walking(phase), lean: .07, leftHand: stow.leftHand, rightHand: stow.rightHand})),
} satisfies Record<string, Keyframe[]>

export type AstronautMotion = keyof typeof motions
export const onceMotions = new Set<AstronautMotion>(['back-step', 'jump-push', 'hop', 'land', 'ladder', 'ladder-down', 'crawl', 'crawl-in',
  'hatch-tuck', 'hatch-pass', 'hatch-pass-in', 'hatch-to-ladder', 'ladder-to-hatch', 'cabin-rise', 'come-about',
  'pad-on', 'pad-off', 'ladder-approach', 'ladder-mount', 'ladder-dismount', 'reach', 'scoop', 'deploy'])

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

export type SurfaceBoots = {
  ground: (x: number, z: number) => number
  planted?: readonly [boolean, boolean]
}

/** Sample the rubber sole at the heel, midfoot and toe across the width of the boot. */
function measureSoles(model: Group, mesh: SkinnedMesh) {
  const { skinIndex, skinWeight } = mesh.geometry.attributes
  const vertex = new Vector3()
  const pitchSamples = [-.42,0,.42]
  return sides.map(side => {
    const ankle = model.getObjectByName(`${side}Foot`)!
    type Sample = { point: Vector3; vertex: number; flex: boolean }
    const lowest: Array<Sample | undefined> = Array(12 * pitchSamples.length)
    const flexible: Array<Sample | undefined> = Array(lowest.length)
    const sole: Sample[] = []
    let left = Infinity, right = -Infinity, heel = Infinity, toe = -Infinity
    for (let i = 0; i < skinIndex.count; i++) {
      const bone = mesh.skeleton.bones[skinIndex.getX(i)].name
      if (bone !== `${side}Foot` && !bone.startsWith(`${side}Toe`)) continue
      mesh.getVertexPosition(i,vertex).applyMatrix4(mesh.matrixWorld)
      const under = vertex.clone()
      sole.push({ point:under, vertex:i, flex:skinWeight.getX(i)<.80 })
      left = Math.min(left,under.x); right = Math.max(right,under.x)
      heel = Math.min(heel,under.z); toe = Math.max(toe,under.z)
    }
    for (const sample of sole) {
      const { x,y,z } = sample.point
      const across = Math.min(2,Math.floor((x-left)/(right-left)*3))
      const along = Math.min(3,Math.floor((z-heel)/(toe-heel)*4))
      const cell = across * 4 + along
      for (const [angle,pitch] of pitchSamples.entries()) {
        const index = cell * pitchSamples.length + angle
        const floor = lowest[index]
        const lower = (entry?: Sample) => !entry || y+pitch*z < entry.point.y+pitch*entry.point.z
        if (lower(floor)) lowest[index] = sample
        if (sample.flex && lower(flexible[index])) flexible[index] = sample
      }
    }
    return {
      points:[...new Set(lowest)].flatMap(sample => sample ? [ankle.worldToLocal(sample.point)] : []),
      flexible:[...new Set(flexible)].flatMap(sample => sample ? [sample.vertex] : []),
    }
  })
}

export function createSurfaceBootFitter(model: Group) {
  model.updateMatrixWorld(true)
  const mesh = model.getObjectByProperty('isSkinnedMesh',true) as SkinnedMesh
  const soles = measureSoles(model,mesh)
  const hips = model.getObjectByName('Hips')!
  const hipOriginal = new Vector3()
  const boots = sides.map((side,index) => ({
    thigh: model.getObjectByName(`${side}UpLeg`)!, shin: model.getObjectByName(`${side}Leg`)!, ankle: model.getObjectByName(`${side}Foot`)!,
    anchor: new Vector3(), original: [new Quaternion(),new Quaternion(),new Quaternion()], wasPlanted: false, freshPlant: false,
    sole: soles[index], target: new Vector3(), orientation: new Quaternion(),
  }))
  const origin = new Vector3(), forward = new Vector3(), across = new Vector3()
  const world = new Vector3(), scale = new Vector3(), joint = new Vector3(), foot = new Vector3()
  const heading = new Quaternion(), tilt = new Quaternion(), matrix = new Matrix4()
  let fitted = false
  function restore() {
    if (!fitted) return
    hips.position.copy(hipOriginal)
    for (const { thigh, shin, ankle, original } of boots) {
      thigh.quaternion.copy(original[0]); shin.quaternion.copy(original[1]); ankle.quaternion.copy(original[2])
    }
    fitted = false
  }
  function place(surface: SurfaceBoots | null, onPlant?: (x: number,y: number,z: number) => void) {
    if (!surface) {
      for (const boot of boots) boot.wasPlanted = false
      return
    }
    fitted = true
    hipOriginal.copy(hips.position)
    model.updateWorldMatrix(true, true)
    model.getWorldPosition(origin)
    model.getWorldQuaternion(heading)
    forward.set(0,0,1).applyQuaternion(heading)
    across.set(1,0,0).applyQuaternion(heading)
    const rootHeight = surface.ground(origin.x,origin.z)
    let pelvisDrop = 0
    for (const [index, boot] of boots.entries()) {
      boot.original[0].copy(boot.thigh.quaternion); boot.original[1].copy(boot.shin.quaternion); boot.original[2].copy(boot.ankle.quaternion)
      boot.ankle.getWorldPosition(boot.target)
      boot.ankle.getWorldQuaternion(boot.orientation)
      const target = boot.target
      const supported = !!surface.planted?.[index]
      boot.freshPlant = supported && !boot.wasPlanted
      if (boot.freshPlant) boot.anchor.copy(target)
      boot.wasPlanted = supported
      if (supported) {
        // The ankle stays fixed in world X/Z through stance. Limit the correction on quick turns.
        target.x += MathUtils.clamp(boot.anchor.x-target.x,-.12,.12)
        target.z += MathUtils.clamp(boot.anchor.z-target.z,-.12,.12)
      }
      const x = target.x + forward.x * .078, z = target.z + forward.z * .078
      const soleHeight = surface.ground(x,z)
      const near = surface.ground(x - forward.x*.128,z - forward.z*.128)
      const far = surface.ground(x + forward.x*.128,z + forward.z*.128)
      const incline = MathUtils.clamp(Math.atan2(far - near,.256), -.38, .38)
      const stance = supported || !surface.planted
      tilt.setFromAxisAngle(across,-incline * (stance ? 1 : .55))
      boot.orientation.premultiply(tilt)
      target.y += MathUtils.clamp(soleHeight-rootHeight,-.30,.30)
      boot.ankle.getWorldScale(scale)
      matrix.compose(target,boot.orientation,scale)
      let clearance = Infinity
      for (const sample of boot.sole.points) {
        world.copy(sample).applyMatrix4(matrix)
        clearance = Math.min(clearance,world.y-surface.ground(world.x,world.z))
      }
      if (stance || clearance < .003) target.y += MathUtils.clamp(.003-clearance,-.21,.21)
      if (stance) {
        boot.thigh.getWorldPosition(world)
        boot.shin.getWorldPosition(joint)
        boot.ankle.getWorldPosition(foot)
        const reach = world.distanceTo(joint) + joint.distanceTo(foot) - .015
        const horizontal = Math.hypot(target.x-world.x,target.z-world.z)
        pelvisDrop = Math.max(pelvisDrop,world.y-target.y-Math.sqrt(Math.max(0,reach*reach-horizontal*horizontal)))
      }
    }
    if (pelvisDrop > 0) {
      hips.getWorldPosition(world)
      world.y -= Math.min(.18,pelvisDrop)
      hips.position.copy(hips.parent!.worldToLocal(world))
      hips.updateWorldMatrix(false,true)
    }
    mesh.updateMatrixWorld(true)
    for (const [index,boot] of boots.entries()) {
      const { x,y,z } = boot.target
      const side = index === 0 ? .12 : -.12
      const knee: Point = [forward.x + across.x*side, 0, forward.z + across.z*side]
      solveLimb(boot.thigh,boot.shin,boot.ankle,[x,y,z],knee)
      rotateInWorld(boot.ankle,boot.orientation)
      // The heel's outer seam blends ankle and shin weights, so check it after bending the leg.
      let overlap = 0
      for (const vertex of boot.sole.flexible) {
        mesh.getVertexPosition(vertex,world).applyMatrix4(mesh.matrixWorld)
        overlap = Math.max(overlap,surface.ground(world.x,world.z)-world.y)
      }
      if (overlap > .003) {
        solveLimb(boot.thigh,boot.shin,boot.ankle,[x,y+Math.min(.028,overlap*1.55),z],knee)
        rotateInWorld(boot.ankle,boot.orientation)
      }
      if (boot.freshPlant && onPlant) {
        boot.ankle.getWorldPosition(world).addScaledVector(forward,.078)
        onPlant(world.x,surface.ground(world.x,world.z),world.z)
      }
    }
  }
  return { restore, place }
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
      const kneeLift = pose.kneeLift ?? 0
      solveLimb(get(`${side}UpLeg`), get(`${side}Leg`), footBone, [foot[0],foot[1],foot[2]],
        [MathUtils.lerp(.12, .04, kneeLift) * sign, kneeLift, MathUtils.lerp(1, .04, kneeLift)])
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
