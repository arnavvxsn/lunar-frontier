import { useCallback, useMemo, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, Object3D, PerspectiveCamera, Vector3 } from 'three'
import type { Group } from 'three'
import { AntaresVehicle } from '../../campaign/antares/AntaresVehicle'
import { PanelMark } from '../../campaign/antares/FlightInstruments'
import { Plate } from '../../outpost/models'
import { eagleHeading } from '../surface'
import { AstronautCharacter } from './AstronautCharacter'
import type { AstronautMotion } from './AstronautCharacter'
import { bootSupports, evaStride } from './assets/a7lMotion'
import type { SurfaceBoots } from './assets/a7lMotion'
import { InstrumentCase, LaserReflector, SampleBag, SampleSampler } from './EvaEquipment'
import { Bootprints, StoryLunarTerrain } from './StoryLunarTerrain'
import type { Bootprint } from './StoryLunarTerrain'
import { cabinFloor, canStep } from './evaSite'
import type { EvaQuality, EvaSite, Point } from './evaSite'
import { canWalk, clipCamera, evaTime, hatchShot, ingressApproachTime, ingressTime, isOutside, jumpSpeed, ladderGroundBlend, ladderSequence, landingTime, onMoon, pushOffTime, stowPoint, stowYaw, walkEva } from './evaMotion'
import type { Look, Move, Phase, Player } from './evaMotion'
import type { Expedition } from './ExpeditionCatalog'
import type { Rig } from '../../campaign/types'
import { ExpeditionWorld } from './ExpeditionWorld'
import { driveExpeditionRover, relativeRover, roverAtSite, roverExit, roverShellContains } from './ExpeditionRover'

export type EvaGoal = { name: string; point: Point; reach: number }
export type EvaTelemetry = {
  distance: number; siteDistance: number; angle: number; available: boolean; x: number; z: number
  roverDistance?: number; roverSpeed?: number
}

function CabinFixtures() {
  return <>
    <pointLight position={[.44,2.07,-.09]} intensity={2.8} color="#fff1cc" distance={3.8}/>
    <pointLight position={[-.42,1.14,.42]} intensity={1.65} color="#e8edfa" distance={2.1}/>
    <Plate at={[-.62,.49,.57]} size={[.39,.064,.29]} color="#978f78" finish="alloy" radius={.012}/>
    <Plate at={[-.62,.55,.71]} size={[.39,.143,.032]} color="#777e70" finish="alloy" radius={.014}/>
    <PanelMark at={[-.62,.58,.687]} text="SAMPLE STOWAGE" size={[.35,.042]} turn={[0,Math.PI,0]} />
  </>
}

const clipState = { motion: 'idle' as AstronautMotion, pace: 1 }
const shortTimeScale = 2.6
const cameraUp = new Vector3(0, 1, 0)

type SceneProps = {
  site: EvaSite; quality: EvaQuality; phase: Phase; reduced: boolean
  goal: EvaGoal | null; first: boolean; resumed: boolean
  hasReflector: boolean; sampleSecured: boolean; level: number; aim: number
  expedition?: Expedition; fieldIndex?: number; fieldWork?: number; fieldDial?: number; fieldFill?: number
  photoFraming?: { axis: 'pan' | 'tilt'; value: number }
  reflectorSetup?: boolean
  roverMounted?: boolean; roverReady?: boolean
  keys: RefObject<Record<Move, boolean>>; view: RefObject<Look>; stick: RefObject<{forward:number;side:number}>
  onMarker: (x: number, y: number, visible: boolean) => void
  consumeSkip: () => boolean; scoopHeld: RefObject<boolean>
  consumePhotoRequest: () => boolean; onPhoto: (image: string | null) => void
  onReady: () => void; onArrive: () => void; onTelemetry: (state: EvaTelemetry) => void; onFoot: () => void
}

export default function StoryEvaScene(props: SceneProps) {
  const { site, quality, phase, reduced, goal, first, resumed, hasReflector, sampleSecured, level, aim, keys,
    view, stick, onMarker, consumeSkip, scoopHeld, consumePhotoRequest, onPhoto, onReady, onArrive, onTelemetry, onFoot,
    expedition, fieldIndex = 0, fieldWork = 0, fieldDial = 21, fieldFill = 0, photoFraming, reflectorSetup = false, roverMounted = false, roverReady = false } = props
  const actor = useRef<Group>(null)
  const aldrin = useRef<Group>(null)
  const ladderPose = useRef<{ motion: AstronautMotion; time: number } | null>(null)
  const buddyLadderPose = useRef<{ motion: AstronautMotion; time: number } | null>(null)
  const surfaceBoots = useRef<SurfaceBoots | null>(null)
  const buddyBoots = useRef<SurfaceBoots | null>(null)
  const previousHatchSide = useRef<'inside' | 'outside' | null>(null)
  const hand = useRef<Object3D | null>(null)
  const sampleTool = useRef<Group>(null)
  const stowBag = useRef<Group>(null)
  const assignHand = useCallback((socket: Object3D | null) => { hand.current = socket }, [])
  const player = useRef<Player>(onMoon(resumed ? site.foot : site.fromLocal([0, cabinFloor, .41])))
  const fieldRig = useRef<Rig>({ x: site.foot[0], z: site.foot[2], speed: 0, yaw: eagleHeading, pitch: 0, roll: 0 })
  const roverRig = useRef<Rig>(expedition ? roverAtSite(site) : { x: 0, z: 0, speed: 0, yaw: 0, pitch: 0, roll: 0 })
  const wasRiding = useRef(false)
  const fieldPose = useRef({ work: 0, time: 0 })
  const fieldPoint = site.fieldPoints[fieldIndex]
  const cartPosition = useRef<[number,number]>(expedition?.number === 14 ? [site.fieldPoints[0][0],site.fieldPoints[0][2]] : [0,0])
  const trackCart = useCallback((x: number,z: number) => { cartPosition.current = [x,z] }, [])
  const [clip, setClip] = useState(clipState)
  const [buzzClip, setBuzzClip] = useState<AstronautMotion>('idle')
  const runtime = useRef({ phase, elapsed: 0, completed: false, total: 0, buzz: resumed && sampleSecured ? 20 : 0, sampleTime: 0 })
  const entryStart = useRef({ point: new Vector3(), yaw: eagleHeading })
  const seen = useRef<EvaTelemetry | null>(null)
  const prints = useRef<Bootprint[]>([])
  const printBoot = useCallback((x: number, y: number, z: number) => {
    prints.current.push({ x, y, z, yaw: player.current.yaw, time: runtime.current.total })
    if (prints.current.length > 84) prints.current.shift()
    onFoot()
  }, [onFoot])
  const position = useMemo(() => new Vector3(), [])
  const target = useMemo(() => new Vector3(), [])
  const desired = useMemo(() => new Vector3(), [])
  const aimAt = useMemo(() => new Vector3(), [])
  const handAt = useMemo(() => new Vector3(), [])
  const projection = useMemo(() => new Vector3(), [])
  const ready = useRef(false)
  const eyeView = useRef(false)
  const sent = useRef(0)
  const pressurized = phase === 'oxygen' || phase === 'pack' || phase === 'hatch' && fieldFill === 0 || phase === 'done'
  const doorOpen = isOutside(phase) || phase === 'egress' || phase === 'ingress' || phase === 'stow' && fieldFill < 2 / 3
  const flying = phase === 'egress' || phase === 'ingress'
  const sceneDuration = phase === 'ingress' ? ingressTime : evaTime
  const walked = isOutside(phase)
  const low = quality === 'low'
  const base = site.fromLocal([0, cabinFloor, .41])

  useFrame(({ camera, gl, scene, size }, delta) => {
    const dt = Math.min(delta, .065)
    const control = runtime.current
    if (control.phase !== phase) {
      if (!canWalk(phase)) player.current.pushOff = 0
      control.phase = phase
      control.elapsed = 0
      control.completed = false
      seen.current = null
      if (phase === 'ingress') {
        const { x, y, z, yaw } = player.current
        entryStart.current.point.set(x, y, z)
        entryStart.current.yaw = yaw
      }
    }
    control.total += dt
    control.elapsed += reduced && flying ? dt * shortTimeScale : dt
    if (flying && consumeSkip()) control.elapsed = sceneDuration

    const rover = roverRig.current
    if (wasRiding.current && !roverMounted) player.current = onMoon(roverExit(rover,site))
    wasRiding.current = roverMounted
    const p = player.current
    let next: AstronautMotion = 'idle'
    let pace = 1
    let helmetMotion = 0
    ladderPose.current = null
    buddyLadderPose.current = null
    surfaceBoots.current = null
    buddyBoots.current = null
    if (flying) {
      const move = ladderSequence(control.elapsed, phase === 'ingress')
      const [x, y, z] = site.fromLocal(move.point)
      position.set(x,y + (site.foot[1] - site.elevation) * ladderGroundBlend(control.elapsed,phase === 'ingress'),z)
      ladderPose.current = { motion: move.motion, time: move.poseTime }
      p.yaw = move.yaw
      next = move.motion
      pace = reduced ? shortTimeScale : 1
      if (phase === 'ingress' && control.elapsed < ingressApproachTime) {
        const start = entryStart.current
        const dx = position.x - start.point.x, dz = position.z - start.point.z
        const turn = (from: number, to: number, t: number) => from + Math.atan2(Math.sin(to - from),Math.cos(to - from)) * t
        const along = MathUtils.smoothstep(control.elapsed, .14, ingressApproachTime - .12)
        if (Math.hypot(dx, dz) > .18) {
          const heading = Math.atan2(dx, dz)
          const steer = MathUtils.smoothstep(control.elapsed, 0, .26)
          const aligned = MathUtils.smoothstep(control.elapsed, .49, ingressApproachTime)
          p.yaw = turn(turn(start.yaw, heading, steer), move.yaw, aligned)
        } else {
          next = 'come-about'
          ladderPose.current = { motion: next, time: .78 * control.elapsed / ingressApproachTime }
          p.yaw = turn(start.yaw, move.yaw, along)
        }
        position.lerp(start.point, 1 - along)
      }
      if (control.elapsed >= sceneDuration && !control.completed) {
        control.completed = true
        if (phase === 'egress') player.current = onMoon(site.foot)
        else player.current = onMoon(base)
        onArrive()
      }
    } else if (walked) {
      if (!roverMounted && !p.airborne) surfaceBoots.current = { ground: site.ground }
      if (roverMounted) {
        driveExpeditionRover(rover,site,keys.current,stick.current,dt)
        const [x,y,z] = relativeRover(rover,[-.39,.143,.35])
        p.x = x
        p.z = z
        p.y = site.ground(rover.x,rover.z) + y
        p.yaw = rover.yaw + Math.PI
        next = 'rover-seated'
      } else if (canWalk(phase)) {
        const x = p.x, z = p.z, wasAirborne = p.airborne
        walkEva(p, keys.current, view.current, site, dt, stick.current.forward, stick.current.side)
        const roverHit = (roverReady || expedition?.number === 15) && roverShellContains(rover,p.x,p.z) && p.y < site.ground(rover.x,rover.z) + 1.6
        const cartHit = expedition?.number === 14 && Math.hypot(p.x-cartPosition.current[0], p.z-cartPosition.current[1]) < .84
        const muleyHit = expedition?.number === 16 && fieldIndex === 0 && fieldPoint &&
          Math.hypot(p.x-fieldPoint[0]-.13, p.z-fieldPoint[2]-.047) < .43
        if (roverHit || cartHit || muleyHit) {
          p.x = x
          p.z = z
          const floor = site.ground(x,z)
          if (!p.airborne || p.y < floor) p.y = floor
          p.vx = 0
          p.vz = 0
        }
        const speed = Math.hypot(p.vx, p.vz)
        surfaceBoots.current = p.airborne ? null : { ground: site.ground }
        if (p.airborne) {
          next = 'hop'
          const arc = MathUtils.clamp(.5 - .5 * p.vy / jumpSpeed,0,1)
          const closing = p.vy < 0 ? 1 - MathUtils.smoothstep(p.y-site.ground(p.x,p.z),.025,.45) : 0
          ladderPose.current = { motion: next, time: MathUtils.lerp(arc,1,closing) }
        } else if (p.pushOff > 0) {
          next = 'jump-push'
          const progress = 1 - p.pushOff / pushOffTime
          ladderPose.current = { motion: next, time: progress }
          helmetMotion = -.055 * Math.sin(Math.PI * progress)
        } else if (p.landing > 0) {
          next = 'land'
          const progress = 1 - p.landing / landingTime
          ladderPose.current = { motion: next, time: progress }
          if (wasAirborne) surfaceBoots.current = { ground:site.ground, planted:[true,true] }
          helmetMotion = -.075 * Math.sin(Math.PI * progress) * (1 - progress * .5)
        } else if (speed > .10) {
          const lope = phase !== 'carry' && speed > (clip.motion === 'lope' ? 1.37 : 1.59)
          next = phase === 'carry' ? 'carry' : lope ? 'lope' : 'walk'
          p.stride = (p.stride + Math.hypot(p.x-x,p.z-z)/evaStride[lope ? 'lope' : 'walk']) % 1
          ladderPose.current = { motion: next,time: p.stride }
          surfaceBoots.current = { ground: site.ground, planted: bootSupports(p.stride,lope) }
          helmetMotion = (Math.cos(p.stride * Math.PI * 4) - .35) * (lope ? .022 : .012)
        }
      }
      if (phase === 'scoop' || phase === 'bag' || phase === 'align' || reflectorSetup) {
        const station = phase === 'align' || reflectorSetup ? site.reflector : site.sample
        const face = Math.atan2(station[0] - p.x, station[2] - p.z)
        if (Math.hypot(station[0] - p.x, station[2] - p.z) > .12) p.yaw += MathUtils.euclideanModulo(face - p.yaw + Math.PI, Math.PI * 2) * (1 - Math.exp(-dt * 6)) - Math.PI * (1 - Math.exp(-dt * 6))
        if (phase === 'align' || reflectorSetup) next = 'deploy'
        if (phase === 'scoop' && scoopHeld.current) next = 'scoop'
        if (phase === 'bag' && control.elapsed < .5) next = 'reach'
      }
      if (phase === 'field-work' && fieldPoint) {
        const actions = expedition?.stations[fieldIndex]?.actions
        const face = Math.atan2(fieldPoint[0] - p.x, fieldPoint[2] - p.z)
        const yawDelta = Math.atan2(Math.sin(face - p.yaw),Math.cos(face - p.yaw))
        p.yaw += yawDelta * (1 - Math.exp(-dt * 6))
        if (fieldPose.current.work !== fieldWork) fieldPose.current = { work: fieldWork, time: control.total }
        if (fieldFill > 0) next = actions?.[fieldWork]?.pose ?? 'reach'
        else if (fieldWork > 0 && control.total - fieldPose.current.time < .85) next = actions?.[fieldWork - 1]?.pose ?? 'reach'
      } else fieldPose.current.work = 0
      position.set(p.x,p.y,p.z)
    } else {
      const cabin = site.fromLocal(phase === 'stow' || phase === 'done' ? stowPoint : [.11,cabinFloor,.47])
      position.set(...cabin)
      p.yaw = phase === 'stow' || phase === 'done' ? stowYaw : eagleHeading + (phase === 'pack' ? .36 : -.16)
      if ((phase === 'pack' || phase === 'done') && control.elapsed < .7) next = 'reach'
    }
    if (actor.current) {
      actor.current.position.copy(position)
      actor.current.rotation.set(roverMounted ? -rover.pitch : 0,p.yaw,roverMounted ? -rover.roll : 0,'YXZ')
      actor.current.visible = phase !== 'photo' && !photoFraming && (!first || !canWalk(phase) || reflectorSetup)
    }
    if (clip.motion !== next || clip.pace !== pace) setClip({ motion: next, pace })
    if (expedition) {
      const rig = fieldRig.current
      rig.x = p.x
      rig.z = p.z
      rig.yaw = p.yaw
      rig.speed = canWalk(phase) ? Math.hypot(p.vx, p.vz) : 0
    }

    if (sampleTool.current) {
      if (hand.current) {
        const socket = hand.current
        socket.getWorldPosition(handAt)
        sampleTool.current.position.copy(handAt)
        sampleTool.current.rotation.set(phase === 'scoop' ? .54 : .30, p.yaw, phase === 'carry' ? 0 : -.28)
        if (phase === 'carry') sampleTool.current.position.y -= .42
      } else {
        sampleTool.current.position.copy(position).add(handAt.set(.3,.83,.22))
      }
      sampleTool.current.visible = (phase === 'scoop' || phase === 'bag' || phase === 'carry') && (!first || reflectorSetup)
    }

    if (stowBag.current) {
      const secured = phase === 'done' ? MathUtils.smoothstep(control.elapsed, .2, .7) : 0
      stowBag.current.position.set(...site.fromLocal([-.07 - .55 * secured,cabinFloor + .76 - .228 * secured,.41 + .16 * secured]))
      stowBag.current.rotation.y = eagleHeading + secured * .44
    }

    let companion: AstronautMotion = 'idle'
    if (aldrin.current) {
      const backInCabin = phase === 'ingress' || phase === 'stow' || phase === 'done'
      let buddyPoint: Point = site.fromLocal(backInCabin ? [-.70,cabinFloor,-.34] : [-.65,cabinFloor,.31])
      let buddyYaw = eagleHeading + (backInCabin ? .66 : .9)
      if (walked && sampleSecured) {
        control.buzz += dt * (reduced ? 2 : 1)
        if (control.buzz < evaTime) {
          const beat = ladderSequence(control.buzz, false)
          buddyPoint = site.fromLocal(beat.point)
          buddyPoint[1] += (site.foot[1] - site.elevation) * ladderGroundBlend(control.buzz,false)
          buddyYaw = beat.yaw
          companion = beat.motion
          buddyLadderPose.current = { motion: beat.motion, time: beat.poseTime }
        } else {
          const progress = MathUtils.smoothstep(control.buzz, evaTime, evaTime + 3.5)
          const work = site.fromLocal([-2.11,0,6.97])
          buddyPoint = [MathUtils.lerp(site.foot[0],work[0],progress),0,MathUtils.lerp(site.foot[2],work[2],progress)]
          buddyPoint[1] = site.ground(buddyPoint[0], buddyPoint[2])
          buddyBoots.current = { ground:site.ground }
          if (progress < 1) {
            companion = 'walk'
            const dx = work[0]-site.foot[0], dz = work[2]-site.foot[2]
            const cycle = progress * Math.hypot(dx,dz) / evaStride.walk % 1
            buddyYaw = Math.atan2(dx,dz)
            buddyLadderPose.current = { motion:companion,time:cycle }
            buddyBoots.current.planted = bootSupports(cycle,false)
          } else buddyYaw = eagleHeading + .74
        }
      }
      if (roverMounted) {
        buddyPoint = relativeRover(rover,[.39,.14,.35])
        buddyPoint[1] += site.ground(rover.x,rover.z)
        buddyYaw = p.yaw
        companion = 'rover-seated'
      }
      aldrin.current.position.set(...buddyPoint)
      aldrin.current.rotation.set(roverMounted ? -rover.pitch : 0,buddyYaw,roverMounted ? -rover.roll : 0,'YXZ')
    }
    if (companion !== buzzClip) setBuzzClip(companion)

    const yaw = view.current.yaw, pitch = view.current.pitch
    const oldPhase = phase === 'oxygen' || phase === 'pack' || phase === 'hatch'
    const hatch = flying ? hatchShot(control.elapsed,phase === 'ingress') : null
    const insideShot = oldPhase || phase === 'stow' || phase === 'done' || hatch?.side === 'inside'
    const eyes = first && canWalk(phase)
    const portrait = size.height > size.width * 1.16
    const viewChanged = eyes !== eyeView.current
    eyeView.current = eyes
    if (hatch) {
      desired.set(...site.fromLocal(hatch.eye))
      if (hatch.target) {
        target.set(...site.fromLocal(hatch.target))
      } else {
        target.copy(position).add(aimAt.set(0,.72,0))
      }
    } else if (insideShot) {
      const closeOut = phase === 'stow' || phase === 'done'
      const intro = MathUtils.smoothstep(control.elapsed, 0, 1.3)
      desired.set(...site.fromLocal([.81 - intro * .12, cabinFloor + 1.61, -1.18]))
      const lookAt: Point = closeOut ? [-.23,cabinFloor + .96,.64] : phase === 'pack'
        ? [.32,cabinFloor + 1.16,.77] : phase === 'hatch'
          ? [-.09,cabinFloor + .86,1.06] : [-.15,cabinFloor + 1.01,.87]
      target.set(...site.fromLocal(lookAt))
    } else if (phase === 'photo') {
      desired.set(p.x, p.y + 1.62, p.z)
      const craterX = site.landing.x + 59, craterZ = site.landing.z
      target.set(craterX, site.ground(craterX,craterZ) + 1.46, craterZ)
    } else if (phase === 'scoop' || phase === 'bag' || phase === 'align' || reflectorSetup) {
      const focus = phase === 'align' || reflectorSetup ? site.reflector : site.sample
      if (portrait) {
        const midX = (focus[0] + p.x) * .5, midZ = (focus[2] + p.z) * .5
        const cameraX = midX + 3.28, cameraZ = midZ + 3.9
        target.set(midX, Math.max(p.y, focus[1]) + .22, midZ)
        desired.set(cameraX, Math.max(focus[1] + 1.95, site.ground(cameraX, cameraZ) + 1.55), cameraZ)
      } else {
        target.set(focus[0], focus[1] + .48, focus[2])
        desired.set(focus[0] + 2.04, focus[1] + 1.48, focus[2] + 1.47)
      }
    } else if (phase === 'field-work' && fieldPoint) {
      const [x,y,z] = fieldPoint
      const surveyorVista = expedition?.number === 12 && fieldIndex === 0
      const subject = surveyorVista ? site.fieldPoints[1] : fieldPoint
      const height = expedition?.number === 12 ? 1.1 : expedition?.number === 15 && fieldIndex === 0 ? .8 : .46
      if (surveyorVista) {
        target.set(subject[0],subject[1] + height,subject[2])
        desired.set(x + 1.45,Math.max(y + 2.75,site.ground(x+1.45,z+1.22)+1.52),z+1.22)
      } else if (photoFraming) {
        const extra = expedition?.number === 14 ? -.63 : 0
        const cameraX = x + 1.62, cameraZ = z + 2.7
        target.set(x + .13, y + .23, z + extra)
        desired.set(cameraX, Math.max(y + 1.7, site.ground(cameraX, cameraZ) + 1.55), cameraZ)
      } else {
        // Keep the suited operator and hardware apart in the frame, regardless of approach direction.
        const radial = Math.max(.12,Math.hypot(p.x-x,p.z-z))
        const ux = (p.x-x)/radial, uz = (p.z-z)/radial
        const wide = expedition?.number === 12 || expedition?.number === 15 && fieldIndex === 0
        const shoulder = (wide ? 4.8 : 3.42) * (portrait ? 1.58 : 1)
        const weight = portrait ? .5 : .38
        const framing: Point = [x + weight * (p.x-x), Math.max(p.y + (portrait ? .37 : .74), y+height), z + weight * (p.z-z)]
        const offset = (dir:number): Point => {
          const ex = x - .75*ux + dir*uz*shoulder, ez = z - .75*uz - dir*ux*shoulder
          return [ex,Math.max(y + (wide ? 2.55 : 1.89),site.ground(ex,ez)+.63),ez]
        }
        const first = offset(1), second = offset(-1)
        const better = Math.abs(site.ground(first[0],first[2])-y) < Math.abs(site.ground(second[0],second[2])-y) ? first : second
        target.set(...framing)
        desired.set(...better)
      }
    } else if (roverMounted) {
      const level = site.ground(rover.x,rover.z)
      if (eyes) {
        const [x,y,z] = relativeRover(rover,[-.39,1.46,.33])
        desired.set(x,level+y,z)
        const face = rover.yaw + Math.PI + .60 * Math.sin(yaw - eagleHeading)
        target.set(x + Math.sin(face)*10, level + y + Math.tan(pitch)*8, z + Math.cos(face)*10)
      } else {
        const [cx,cy,cz] = relativeRover(rover,[-.50 + Math.sin(yaw - eagleHeading)*1.45,3.4-pitch*2.1,5.68])
        const [tx,ty,tz] = relativeRover(rover,[.12,.84,-.88])
        const center: Point = [tx,level+ty,tz]
        target.set(...center)
        desired.set(...clipCamera(site,center,[cx,level+cy,cz]))
      }
    } else if (eyes) {
      const eyeHeight = p.y + 1.62 + (reduced ? 0 : helmetMotion)
      desired.set(p.x, eyeHeight,p.z)
      target.set(p.x + Math.sin(yaw) * 11, eyeHeight + 11 * Math.tan(pitch), p.z + Math.cos(yaw) * 11)
    } else {
      target.set(p.x,p.y+1.23,p.z)
      const distance = 4.45
      const targetPoint: Point = [p.x,p.y+1.23,p.z]
      const follow = (approach: number) => clipCamera(site, targetPoint, [
        p.x - Math.sin(approach) * distance - Math.cos(approach) * .66,
        p.y + 2.51 - distance * Math.sin(pitch),
        p.z - Math.cos(approach) * distance + Math.sin(approach) * .66,
      ])
      const depth = (point: Point) => Math.hypot(point[0] - p.x, point[2] - p.z)
      let unobstructed = follow(yaw)
      if (depth(unobstructed) < 3.72) {
        for (const side of [yaw - .64, yaw + .64, yaw - 1.12, yaw + 1.12]) {
          const shoulder = follow(side)
          if (depth(shoulder) > depth(unobstructed) + .3) unobstructed = shoulder
          if (depth(unobstructed) > 4.1) break
        }
      }
      desired.set(...unobstructed)
      target.add(aimAt.set(Math.sin(yaw) * .67, 2.15 * Math.sin(pitch) - (size.height > size.width * 1.16 ? .38 : 0), Math.cos(yaw) * .67))
    }
    if (photoFraming) {
      const heading = aimAt.copy(target).sub(desired)
      const angle = MathUtils.degToRad(photoFraming.value)
      if (photoFraming.axis === 'pan') heading.applyAxisAngle(cameraUp, angle)
      else heading.y += Math.hypot(heading.x, heading.z) * Math.tan(angle)
      target.copy(desired).add(heading)
    }
    const cleanCut = hatch !== null && hatch.side !== previousHatchSide.current &&
      (previousHatchSide.current !== null || phase === 'ingress')
    previousHatchSide.current = hatch?.side ?? null
    const stiffness = reduced ? 17 : eyes ? 20 : 8.4
    if (ready.current && !cleanCut && !viewChanged && !(phase === 'photo' && control.elapsed < .2)) camera.position.lerp(desired, 1 - Math.exp(-stiffness * dt))
    else camera.position.copy(desired)
    if (canWalk(phase) && !eyes && !roverMounted) {
      const proposed: Point = [camera.position.x,camera.position.y,camera.position.z]
      const clipped = clipCamera(site,[p.x,p.y+1.23,p.z],proposed)
      if (Math.hypot(clipped[0] - proposed[0],clipped[2] - proposed[2]) > .35) camera.position.copy(desired)
    }
    camera.lookAt(target)
    if (camera instanceof PerspectiveCamera) {
      const fov = hatch?.fov ?? (insideShot ? phase === 'stow' || phase === 'done' ? 68 : 65 : phase === 'photo' ? 48 : eyes ? 70 : phase === 'align' || phase === 'scoop' || phase === 'bag' ? 49 : 58)
      const nextFov = cleanCut ? fov : MathUtils.damp(camera.fov,fov,9,dt)
      if (Math.abs(camera.fov-nextFov) > .02) {
        camera.fov = nextFov
        camera.updateProjectionMatrix()
      }
    }
    if (!ready.current) onReady()
    ready.current = true
    if ((phase === 'photo' || phase === 'field-work' && control.elapsed > .38) && consumePhotoRequest()) {
      try {
        gl.render(scene, camera)
        onPhoto(gl.domElement.toDataURL('image/jpeg', .72))
      } catch {
        onPhoto(null)
      }
    }

    if (goal) {
      const dx = goal.point[0] - p.x, dz = goal.point[2] - p.z
      const distance = Math.hypot(dx, dz)
      let routeClear = true
      if (phase === 'return' && goal.point === site.foot && distance <= goal.reach) {
        for (let index = 1; index < 8; index++) {
          const x = p.x + dx * index / 8, z = p.z + dz * index / 8
          if (!canStep(site, x, z, site.ground(x, z))) {
            routeClear = false
            break
          }
        }
      }
      const pointing = roverMounted ? rover.yaw + Math.PI + (eyes ? .6 * Math.sin(yaw - eagleHeading) : 0) : yaw
      const relative = MathUtils.euclideanModulo(Math.atan2(dx, dz) - pointing + Math.PI, Math.PI * 2) - Math.PI
      camera.updateMatrixWorld()
      projection.set(goal.point[0],goal.point[1] + .99,goal.point[2]).project(camera)
      const reachable = distance <= goal.reach && routeClear
      const visible = projection.z < 1 && projection.z > -1 && Math.abs(projection.x) < .84 && Math.abs(projection.y) < .74 && !reachable
      onMarker(50 + projection.x * 50, 50 - projection.y * 50, visible)
      sent.current += dt
      if (sent.current >= .1) {
        sent.current = 0
        const data = {
          distance: Math.round(distance), angle: Math.round(relative * 180 / Math.PI),
          available: reachable && !p.airborne && !p.pushOff, siteDistance: Math.round(Math.hypot(p.x - site.landing.x,p.z - site.landing.z)),
          x: Math.round((p.x - site.landing.x) * 10) / 10, z: Math.round((p.z - site.landing.z) * 10) / 10,
          roverDistance: roverReady ? Math.round(Math.hypot(p.x - rover.x,p.z - rover.z)*10)*.1 : undefined,
          roverSpeed: roverReady ? Math.round(Math.abs(rover.speed)*10)*.1 : undefined,
        }
        const last = seen.current
        if (!last || last.distance !== data.distance || last.angle !== data.angle || last.available !== data.available || last.x !== data.x || last.z !== data.z ||
          last.roverDistance !== data.roverDistance || last.roverSpeed !== data.roverSpeed) {
          seen.current = data
          onTelemetry(data)
        }
      }
    } else onMarker(0, 0, false)
  }, -1)

  const cabinInterior = !walked
  const equipmentOffloaded = walked || phase === 'ingress' || phase === 'stow' || phase === 'done'
  const payload = equipmentOffloaded && (roverReady || (expedition?.number ?? 11) >= 14)
    ? 'unloaded' : equipmentOffloaded || phase === 'egress' ? 'accessible' : 'stowed'
  return <>
    <StoryLunarTerrain site={site} quality={quality}/>
    <group position={[site.landing.x,site.elevation,site.landing.z]} rotation-y={eagleHeading}>
      <AntaresVehicle name={expedition?.module.toUpperCase() ?? 'EAGLE'} mission={expedition?.number ?? 11}
        interior={cabinInterior} egress={doorOpen}
        payload={payload}
        flightDeck={{ mode: 'eva', reduced, postEva: phase === 'ingress' || phase === 'stow' || phase === 'done', oxygenChecked: phase !== 'oxygen',
          packChecked: phase !== 'oxygen' && phase !== 'pack', depressurized: !pressurized }}
        cabinProps={<CabinFixtures/>}/>
    </group>
    <group ref={actor}>
      <AstronautCharacter motion={clip.motion} pace={clip.pace} authoredPose={ladderPose} surface={surfaceBoots} onFootPlant={printBoot} onRightHand={assignHand} name={expedition?.commander}/>
    </group>
    <group ref={aldrin}><AstronautCharacter motion={buzzClip} authoredPose={buddyLadderPose} surface={buddyBoots} variant="aldrin" name={expedition?.partner}/></group>
    {sampleSecured && (phase === 'stow' || phase === 'done') && <group ref={stowBag}>
      <SampleBag mission={expedition?.number}/>
    </group>}
    {expedition ? <ExpeditionWorld site={site} expedition={expedition} fieldIndex={fieldIndex}
      work={fieldWork} fill={fieldFill} dial={fieldDial} reduced={reduced} player={fieldRig} rover={roverRig}
      equipmentOffloaded={equipmentOffloaded} mobileCart={canWalk(phase) || phase === 'field-work'} onCartMove={trackCart}/> : <>
      <group position={site.sample}>
      {!sampleSecured && !['scoop','bag'].includes(phase) && <group position={[.31,.58,.01]} rotation-z={.42}><SampleSampler/></group>}
      {!sampleSecured && <mesh position={[0,.022,0]} scale={[.24,.032,.17]} castShadow>
        <icosahedronGeometry args={[1,1]}/>
        <meshStandardMaterial color="#635d54" roughness={.98}/>
      </mesh>}
    </group>
    <group ref={sampleTool}>
      {(phase === 'scoop' || phase === 'bag') && <SampleSampler/>}
      {phase === 'carry' && (!reflectorSetup || fieldFill < 1 / 3) && <InstrumentCase carried/>}
    </group>
    {!hasReflector && phase !== 'carry' && phase !== 'align' && <group position={site.cache}><InstrumentCase/></group>}
    {reflectorSetup && fieldFill >= 1 / 3 && fieldFill < 2 / 3 && <group position={site.reflector}><InstrumentCase/></group>}
    {(phase === 'align' || hasReflector || reflectorSetup && fieldFill >= 2 / 3) && <group position={site.reflector}>
      <LaserReflector level={hasReflector ? 0 : level} aim={hasReflector ? 0 : aim} locked={hasReflector} raised={!reflectorSetup || fieldFill >= 1}/>
    </group>}
    </>}
    {!low && <Bootprints prints={prints}/>}
  </>
}
