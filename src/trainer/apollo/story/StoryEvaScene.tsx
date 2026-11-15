import { useMemo, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, Object3D, PerspectiveCamera, Vector3 } from 'three'
import type { Group } from 'three'
import { AntaresVehicle } from '../../campaign/antares/AntaresVehicle'
import { AttitudeDirector, ConsoleFrame, DskyConsole, PanelMark } from '../../campaign/antares/FlightInstruments'
import { Block } from '../../outpost/models'
import { eagleHeading } from '../surface'
import { AstronautCharacter } from './AstronautCharacter'
import type { AstronautMotion } from './AstronautCharacter'
import { InstrumentCase, LaserReflector, SampleBag, SampleSampler } from './EvaEquipment'
import { Bootprints, StoryLunarTerrain } from './StoryLunarTerrain'
import type { Bootprint } from './StoryLunarTerrain'
import { cabinFloor } from './evaSite'
import type { EvaQuality, EvaSite, Point } from './evaSite'
import { canWalk, clipCamera, evaTime, isOutside, ladderSequence, onMoon, walkEva } from './evaMotion'
import type { Look, Move, Phase, Player } from './evaMotion'

export type EvaGoal = { name: string; point: Point; reach: number }
export type EvaTelemetry = { distance: number; siteDistance: number; angle: number; available: boolean; x: number; z: number }

function CabinFixtures({ checked, pressure }: { checked: boolean; pressure: boolean }) {
  return <>
    <pointLight position={[.44,2.07,-.09]} intensity={2.8} color="#fff1cc" distance={3.8}/>
    <pointLight position={[-.42,1.14,.42]} intensity={1.65} color="#e8edfa" distance={2.1}/>
    <group position={[-.69,1.108,1.176]} rotation-y={Math.PI}>
      <ConsoleFrame at={[0,0,0]} size={[.67,.358,.091]} edges={[.31,.158]}/>
      <PanelMark at={[0,.123,.051]} size={[.546,.051]} text="O₂  /  CABIN PRESSURE"/>
      <DskyConsole at={[0,-.037,.083]} read={() => ({ program: '00', verb: '16', noun: '02', rows: [pressure ? '+00000' : '+00048', '+10000', checked ? '+00001' : '+00000'] })}/>
    </group>
    <group position={[.69,1.206,1.14]} rotation-y={Math.PI}>
      <ConsoleFrame at={[0,0,0]} size={[.61,.37,.1]} edges={[.28,.16]}/>
      <AttitudeDirector at={[.04,-.009,.059]} read={() => ({pitch:0,roll:0})} reduced />
      <Block at={[-.165,.012,.063]} size={[.092,.042,.023]} glow={checked ? '#8ec69b' : '#bc9f61'} color={checked ? '#9dc6a2' : '#b4a273'}/>
      <PanelMark at={[0,.133,.061]} size={[.466,.041]} text="PORTABLE LIFE SUPPORT"/>
    </group>
  </>
}

const clipState = { motion: 'idle' as AstronautMotion, pace: 1 }
const shortTimeScale = 2.6

type SceneProps = {
  site: EvaSite; quality: EvaQuality; phase: Phase; reduced: boolean
  goal: EvaGoal | null; first: boolean; resumed: boolean
  hasReflector: boolean; sampleSecured: boolean; level: number; aim: number
  keys: RefObject<Record<Move, boolean>>; view: RefObject<Look>; stick: RefObject<{forward:number;side:number}>
  marker: RefObject<HTMLDivElement | null>; skip: RefObject<boolean>; scoopHeld: RefObject<boolean>
  onArrive: () => void; onTelemetry: (state: EvaTelemetry) => void; onFoot: () => void
}

export default function StoryEvaScene(props: SceneProps) {
  const { site, quality, phase, reduced, goal, first, resumed, hasReflector, sampleSecured, level, aim, keys,
    view, stick, marker, skip, scoopHeld, onArrive, onTelemetry, onFoot } = props
  const actor = useRef<Group>(null)
  const aldrin = useRef<Group>(null)
  const hand = useRef<Object3D | null>(null)
  const sampleTool = useRef<Group>(null)
  const player = useRef<Player>(onMoon(resumed ? site.foot : site.fromLocal([0, cabinFloor, .41])))
  const [clip, setClip] = useState(clipState)
  const [buzzClip, setBuzzClip] = useState<AstronautMotion>('idle')
  const runtime = useRef({ phase, elapsed: 0, completed: false, total: 0, buzz: resumed && sampleSecured ? 20 : 0, sampleTime: 0 })
  const seen = useRef<EvaTelemetry | null>(null)
  const prints = useRef<Bootprint[]>([])
  const position = useMemo(() => new Vector3(), [])
  const target = useMemo(() => new Vector3(), [])
  const desired = useMemo(() => new Vector3(), [])
  const aimAt = useMemo(() => new Vector3(), [])
  const handAt = useMemo(() => new Vector3(), [])
  const projection = useMemo(() => new Vector3(), [])
  const ready = useRef(false)
  const sent = useRef(0)
  const pressurized = phase === 'oxygen' || phase === 'pack' || phase === 'hatch' || phase === 'stow' || phase === 'done'
  const doorOpen = isOutside(phase) || phase === 'egress' || phase === 'ingress'
  const flying = phase === 'egress' || phase === 'ingress'
  const walked = isOutside(phase)
  const low = quality === 'low'
  const base = site.fromLocal([0, cabinFloor, .41])

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, .065)
    const control = runtime.current
    if (control.phase !== phase) {
      control.phase = phase
      control.elapsed = 0
      control.completed = false
      seen.current = null
    }
    control.total += dt
    control.elapsed += reduced && flying ? dt * shortTimeScale : dt
    if (skip.current && flying) {
      control.elapsed = evaTime
      skip.current = false
    }

    const p = player.current
    let next: AstronautMotion = 'idle'
    let pace = 1
    if (flying) {
      const move = ladderSequence(control.elapsed, phase === 'ingress')
      position.set(...site.fromLocal(move.point))
      p.yaw = move.yaw
      next = move.motion
      pace = reduced ? shortTimeScale : 1
      if (phase === 'ingress' && control.elapsed < .6) {
        const t = MathUtils.smoothstep(control.elapsed, 0, .6)
        position.lerp(new Vector3(p.x, p.y, p.z), 1 - t)
      }
      if (control.elapsed >= evaTime && !control.completed) {
        control.completed = true
        if (phase === 'egress') player.current = onMoon(site.foot)
        else player.current = onMoon(base)
        onArrive()
      }
    } else if (walked) {
      if (canWalk(phase)) {
        walkEva(p, keys.current, view.current, site, dt, stick.current.forward, stick.current.side)
        const speed = Math.hypot(p.vx, p.vz)
        if (p.airborne) next = 'hop'
        else if (p.landing > 0) next = 'land'
        else if (speed > .1) next = phase === 'carry' ? 'carry' : 'walk'
        if (next === 'walk' || next === 'carry') {
          pace = Math.max(.32, Math.round(speed / 1.15 * 8) / 8)
          p.stride += speed * dt
          if (p.stride >= .58) {
            p.stride = 0
            p.printSide *= -1
            p.printTime = control.total
            const fx = p.x + .124 * p.printSide * Math.cos(p.yaw), fz = p.z - .124 * p.printSide * Math.sin(p.yaw)
            prints.current.push({ x: fx, y: site.ground(fx, fz), z: fz, yaw: p.yaw, time: p.printTime })
            if (prints.current.length > 84) prints.current.shift()
            onFoot()
          }
        }
      }
      if (phase === 'scoop' || phase === 'bag' || phase === 'align') {
        const station = phase === 'align' ? site.reflector : site.sample
        const face = Math.atan2(station[0] - p.x, station[2] - p.z)
        if (Math.hypot(station[0] - p.x, station[2] - p.z) > .12) p.yaw += MathUtils.euclideanModulo(face - p.yaw + Math.PI, Math.PI * 2) * (1 - Math.exp(-dt * 6)) - Math.PI * (1 - Math.exp(-dt * 6))
        if (phase === 'align') next = 'deploy'
        if (phase === 'scoop' && scoopHeld.current) next = 'scoop'
        if (phase === 'bag' && control.elapsed < .5) next = 'reach'
      }
      position.set(p.x,p.y,p.z)
    } else {
      const cabin = site.fromLocal(phase === 'stow' || phase === 'done' ? [-.18,cabinFloor,.35] : [.11,cabinFloor,.47])
      position.set(...cabin)
      p.yaw = phase === 'stow' || phase === 'done' ? eagleHeading + .75 : eagleHeading
      if (phase === 'pack' && control.elapsed < .7) next = 'reach'
    }
    if (actor.current) {
      actor.current.position.copy(position)
      actor.current.rotation.y = p.yaw
      actor.current.visible = !first || !canWalk(phase)
    }
    if (clip.motion !== next || clip.pace !== pace) setClip({ motion: next, pace })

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
      sampleTool.current.visible = (phase === 'scoop' || phase === 'bag' || phase === 'carry') && !first
    }

    let companion: AstronautMotion = 'idle'
    if (aldrin.current) {
      let buddyPoint: Point = site.fromLocal([-.64,cabinFloor,-.49])
      let buddyYaw = eagleHeading + .9
      if (walked && sampleSecured) {
        control.buzz += dt * (reduced ? 2 : 1)
        if (control.buzz < evaTime) {
          const beat = ladderSequence(control.buzz, false)
          buddyPoint = site.fromLocal(beat.point)
          buddyYaw = beat.yaw
          companion = beat.motion
        } else {
          const progress = MathUtils.smoothstep(control.buzz, evaTime, evaTime + 3.5)
          const work = site.fromLocal([-2.11,0,6.97])
          buddyPoint = [MathUtils.lerp(site.foot[0],work[0],progress),0,MathUtils.lerp(site.foot[2],work[2],progress)]
          buddyPoint[1] = site.ground(buddyPoint[0], buddyPoint[2])
          buddyYaw = eagleHeading + (progress < 1 ? -.72 : .74)
          if (progress < 1) companion = 'walk'
        }
      }
      aldrin.current.position.set(...buddyPoint)
      aldrin.current.rotation.y = buddyYaw
      aldrin.current.visible = phase !== 'ingress' || control.elapsed > evaTime - 2.1
    }
    if (companion !== buzzClip) setBuzzClip(companion)

    const yaw = view.current.yaw, pitch = view.current.pitch
    const oldPhase = phase === 'oxygen' || phase === 'pack' || phase === 'hatch'
    const outwardProgress = phase === 'ingress' ? evaTime - control.elapsed : control.elapsed
    const insideShot = oldPhase || phase === 'stow' || phase === 'done' || flying && outwardProgress < 2.45
    const eyes = first && canWalk(phase)
    if (insideShot) {
      const closeOut = phase === 'stow' || phase === 'done'
      const intro = MathUtils.smoothstep(control.elapsed, 0, 1.3)
      desired.set(...site.fromLocal([.82 - intro * .08, cabinFloor + 1.46, closeOut ? -.71 : -.96]))
      target.set(...site.fromLocal(closeOut ? [-.23,cabinFloor + .54,.64] : [-.06,cabinFloor+.75,1.13]))
    } else if (flying) {
      const c = MathUtils.smoothstep(outwardProgress, 2.45, evaTime)
      desired.set(...site.fromLocal([4.10 - c * .74, 4.68 - c * 1.89, 5.10 + c * 2.56]))
      target.copy(position).add(aimAt.set(0,.75 + c*.07,0))
    } else if (phase === 'scoop' || phase === 'bag' || phase === 'align') {
      const focus = phase === 'align' ? site.reflector : site.sample
      target.set(focus[0], focus[1] + .48, focus[2])
      desired.set(focus[0] + 2.04, focus[1] + 1.48, focus[2] + 1.47)
    } else if (eyes) {
      desired.set(p.x, p.y + 1.62,p.z)
      target.set(p.x + Math.sin(yaw) * 11, p.y + 1.62 + 11 * Math.tan(pitch), p.z + Math.cos(yaw) * 11)
    } else {
      target.set(p.x,p.y+1.23,p.z)
      const distance = 4.05
      const targetPoint: Point = [p.x,p.y+1.23,p.z]
      desired.set(...clipCamera(site, targetPoint, [
        p.x - Math.sin(yaw) * distance - Math.cos(yaw) * .42,
        p.y + 2.27 - distance * Math.sin(pitch),
        p.z - Math.cos(yaw) * distance + Math.sin(yaw) * .42,
      ]))
      target.x += Math.sin(yaw) * 1.29
      target.z += Math.cos(yaw) * 1.29
      target.y += 1.26 * Math.sin(pitch)
    }
    const cleanCut = flying && Math.abs(outwardProgress - 2.45) < (reduced ? .18 : .09)
    const stiffness = reduced ? 17 : eyes ? 20 : 8.4
    if (ready.current && !cleanCut) camera.position.lerp(desired, 1 - Math.exp(-stiffness * dt))
    else camera.position.copy(desired)
    camera.lookAt(target)
    if (camera instanceof PerspectiveCamera) {
      const fov = insideShot ? 61 : eyes ? 70 : flying ? 42 : phase === 'align' || phase === 'scoop' || phase === 'bag' ? 49 : 58
      const nextFov = MathUtils.damp(camera.fov,fov,9,dt)
      if (Math.abs(camera.fov-nextFov) > .02) {
        camera.fov = nextFov
        camera.updateProjectionMatrix()
      }
    }
    ready.current = true

    if (goal) {
      const dx = goal.point[0] - p.x, dz = goal.point[2] - p.z
      const distance = Math.hypot(dx, dz)
      const relative = MathUtils.euclideanModulo(Math.atan2(dx, dz) - yaw + Math.PI, Math.PI * 2) - Math.PI
      const hudMarker = marker.current
      if (hudMarker) {
        camera.updateMatrixWorld()
        projection.set(goal.point[0],goal.point[1] + .99,goal.point[2]).project(camera)
        const visible = projection.z < 1 && projection.z > -1 && Math.abs(projection.x) < .84 && Math.abs(projection.y) < .74 && distance > goal.reach
        hudMarker.style.visibility = visible ? 'visible' : 'hidden'
        if (visible) {
          hudMarker.style.left = `${50 + projection.x * 50}%`
          hudMarker.style.top = `${50 - projection.y * 50}%`
        }
      }
      sent.current += dt
      if (sent.current >= .1) {
        sent.current = 0
        const data = {
          distance: Math.round(distance), angle: Math.round(relative * 180 / Math.PI),
          available: distance <= goal.reach && !p.airborne, siteDistance: Math.round(Math.hypot(p.x - site.landing.x,p.z - site.landing.z)),
          x: Math.round((p.x - site.landing.x) * 10) / 10, z: Math.round((p.z - site.landing.z) * 10) / 10,
        }
        const last = seen.current
        if (!last || last.distance !== data.distance || last.angle !== data.angle || last.available !== data.available || last.x !== data.x || last.z !== data.z) {
          seen.current = data
          onTelemetry(data)
        }
      }
    } else if (marker.current) {
      marker.current.style.visibility = 'hidden'
    }
  })

  const cabinInterior = !walked
  return <>
    <StoryLunarTerrain site={site} quality={quality}/>
    <group position={[site.landing.x,site.elevation,site.landing.z]} rotation-y={eagleHeading}>
      <AntaresVehicle name="EAGLE" interior={cabinInterior} egress={doorOpen}
        cabinProps={<CabinFixtures checked={phase !== 'oxygen'} pressure={!pressurized}/>}/>
    </group>
    <group ref={actor}>
      <AstronautCharacter motion={clip.motion} pace={clip.pace} onRightHand={socket => { hand.current = socket }}/>
    </group>
    <group ref={aldrin}><AstronautCharacter motion={buzzClip} variant="aldrin"/></group>
    {sampleSecured && (phase === 'stow' || phase === 'done') && <group position={site.fromLocal([.24,cabinFloor+.44,.6])}>
      <SampleBag />
    </group>}
    <group position={site.sample}>
      {!sampleSecured && !['scoop','bag'].includes(phase) && <group position={[.31,.58,.01]} rotation-z={.42}><SampleSampler/></group>}
      {!sampleSecured && <mesh position={[0,.022,0]} scale={[.24,.032,.17]} castShadow>
        <icosahedronGeometry args={[1,1]}/>
        <meshStandardMaterial color="#685943" roughness={.98}/>
      </mesh>}
    </group>
    <group ref={sampleTool}>
      {(phase === 'scoop' || phase === 'bag') && <SampleSampler/>}
      {phase === 'carry' && <InstrumentCase carried/>}
    </group>
    {!hasReflector && phase !== 'carry' && phase !== 'align' && <group position={site.cache}><InstrumentCase/></group>}
    {(phase === 'align' || hasReflector) && <group position={site.reflector}>
      <LaserReflector level={hasReflector ? 0 : level} aim={hasReflector ? 0 : aim} locked={hasReflector}/>
    </group>}
    {!low && <Bootprints prints={prints}/>}
  </>
}
