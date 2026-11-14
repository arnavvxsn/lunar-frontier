import { useEffect, useMemo, useRef } from 'react'
import type { MutableRefObject } from 'react'
import type { RoverRuntime } from '../rover/RoverWorld'
import { cabinScale, exitHeading } from './roomLayout'
import { fieldSites } from '../rover/drive'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, CanvasTexture, Color, Group, MathUtils, Mesh, MeshBasicMaterial, PerspectiveCamera, SpotLight, SRGBColorSpace, TextureLoader, Vector3 } from 'three'
import type { Sprite } from 'three'
import type { Impact } from '../impact/physics'
import { MOON_GRAVITY } from '../impact/physics'
import { blocksWalking, craterDepthAt, doors, earthDirection, HELMET_EYE_HEIGHT, interiorPassable, nearestStation, spawn, spawnPitch, sunDirection, takeInput, terrainHeight } from './helmet'
import type { Pilot, Room, SuitFix } from './helmet'
import { Block, MissionBadge, Plate, Tube } from './models'
import { Display, Fittings } from './hardware'
import { CabinShell, CockpitEquipment, LivingModule } from './Interiors'

type Controls = {
  avionics: boolean; pilot: MutableRefObject<Pilot>; room: Room | null; lamp: boolean; paused: boolean; cameraHeld: boolean; watchOpen: boolean; reduceMotion: boolean
  rover: MutableRefObject<RoverRuntime>; riding: number | null
  onFix: (fix: SuitFix) => void; onStep: () => void; impacts: readonly Impact[]
}

export function HelmetScene({ avionics, pilot, room, lamp, paused, cameraHeld, watchOpen, rover, riding, reduceMotion, onFix, onStep, impacts }: Controls) {
  const glance = useRef<{ yaw: number; pitch: number } | null>(null)
  const gloveRig = useRef<Group>(null)
  const gloves = useRef<(Group | null)[]>([])
  const wristLift = useRef(0)
  const swing = useRef(0)
  const riderLook = useRef({yaw:0,pitch:0})
  const position = useRef({ ...spawn, y: 0, pitch: spawnPitch, v: 0, stride: 0, report: 0, print: 0, dustAge: 99, bounced: false })
  const tracks = useRef<(Mesh | null)[]>([])
  const boot = useMemo(() => {
    const bitmap = document.createElement('canvas')
    bitmap.width = 32
    bitmap.height = 64
    const ctx = bitmap.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#272536'
      ctx.beginPath()
      ctx.roundRect(5, 2, 22, 37, 8)
      ctx.roundRect(7, 42, 18, 19, 5)
      ctx.fill()
      ctx.globalCompositeOperation = 'destination-out'
      for (let y = 8; y < 62; y += 7) ctx.fillRect(6, y, 20, 2)
    }
    const texture = new CanvasTexture(bitmap)
    texture.colorSpace = SRGBColorSpace
    return texture
  }, [])
  useEffect(() => () => boot.dispose(), [boot])
  const dust = useRef<(Mesh | null)[]>([])
  const prints = useRef(0)
  const flashlight = useRef<SpotLight>(null)
  const { camera, invalidate } = useThree()
  const target = useMemo(() => new Vector3(), [])
  const consoleFocus = useRef(0)
  const cameraTarget = useMemo(() => new Vector3(), [])
  const consoleEye = useMemo(() => new Vector3(0, 1.67, -.66), [])

  const ground = (x: number, z: number) => terrainHeight(x, z) - craterDepthAt(x, z, impacts)

  function footstep(x: number, z: number, yaw: number) {
    onStep()
    const step = tracks.current[prints.current % tracks.current.length]
    const side = prints.current % 2 ? .14 : -.14
    prints.current++
    if (!step) return
    step.position.set(x + Math.cos(yaw) * side, ground(x, z) + .019, z - Math.sin(yaw) * side)
    step.rotation.set(-Math.PI / 2, 0, yaw)
    step.visible = true
  }

  useEffect(() => {
    invalidate()
  }, [room, paused, avionics, cameraHeld, watchOpen, invalidate])

  function poseGloves(visible: boolean, height: number, stride: number) {
    if (!gloveRig.current) return
    gloveRig.current.visible = visible
    gloveRig.current.position.copy(camera.position)
    gloveRig.current.quaternion.copy(camera.quaternion)
    gloves.current.forEach((hand,i) => {
      if (!hand) return
      const side = i ? 1 : -1
      const wave = reduceMotion ? 0 : Math.sin(stride * 5.7 + i * Math.PI) * swing.current
      const lift = i === 0 ? wristLift.current : 0
      hand.position.set(side * .4 + lift * .105, -.385 + wave * .038 + Math.min(height,1.3)*.019 + lift * .185, -.69 + wave*.029 + lift*.085)
      hand.rotation.set(wave*.2 + lift*.08, lift*.28, lift*.62)
    })
  }


  useFrame((scene, frame) => {
    if (cameraHeld) return
    const state = position.current
    const input = pilot.current
    const dt = Math.min(frame, .04)
    const wristTarget = watchOpen ? 1 : 0
    wristLift.current = reduceMotion ? wristTarget : MathUtils.damp(wristLift.current, wristTarget, 13, dt)
    const scale = room ? cabinScale[room] : null
    const { reset, doorway, face, jump, move, look, keys, run, dismount } = takeInput(input, paused)
    if (reset) {
      glance.current = null
      Object.assign(state, spawn, { y: 0, v: 0, pitch: spawnPitch, report: 1 })
    }
    if (dismount) {
      glance.current = null
      Object.assign(state, dismount, { y: 0, v: 0, pitch: spawnPitch, report: 1 })
    }
    if (riding !== null) {
      const car = rover.current.rig
      const side = [-.49,.49,-.58,0,.58][riding], along = riding < 2 ? .5 : -.58
      const shake = reduceMotion ? 0 : car.shake * Math.sin(scene.clock.elapsedTime * 28)
      camera.position.set(car.x + Math.cos(car.yaw) * side + Math.sin(car.yaw) * along, car.y + 1.64 + shake * .12, car.z - Math.sin(car.yaw) * side + Math.cos(car.yaw) * along)
      if (!paused) { riderLook.current.yaw = MathUtils.clamp(riderLook.current.yaw - look[0] * .003,-1.55,1.55); riderLook.current.pitch = MathUtils.clamp(riderLook.current.pitch - look[1] * .003,-.65,.63) }
      camera.rotation.set(-.09 + riderLook.current.pitch + car.pitch * .39, car.yaw + Math.PI + riderLook.current.yaw + shake * .07, -car.roll * .42, 'YXZ')
      if (scene.camera instanceof PerspectiveCamera && scene.camera.fov !== 61) { scene.camera.fov = 61; scene.camera.updateProjectionMatrix() }
      poseGloves(watchOpen,0,0)
      state.report += dt
      if (state.report > .12) { state.report = 0; onFix({ x:car.x, z:car.z, heading:Math.round((540 - car.yaw * 180 / Math.PI) % 360), altitude:0, nearest:'rover' }) }
      if (!paused || Math.abs(wristLift.current - wristTarget) > .004) invalidate()
      return
    }
    riderLook.current.yaw = riderLook.current.pitch = 0
    if (doorway) {
      glance.current = null
      if (typeof doorway === 'object') {
        const [x, z] = doors[doorway.exit]
        Object.assign(state, { x: x - (doorway.exit === 'lander' ? .22 : 0), z: z + (doorway.exit === 'lander' ? 0 : .15), yaw: exitHeading[doorway.exit], pitch: 0 })
      } else {
        Object.assign(state, { x: 0, z: 2.18, yaw: 0, pitch: -.03 })
      }
      state.y = state.v = 0
      state.report = 1
    }

    if (face) {
      const dx = face[0] - state.x, dz = face[2] - state.z
      if (Math.hypot(dx, dz) > .4) {
        glance.current = { yaw: Math.atan2(-dx, -dz), pitch: .02 }
      }
    }

    if (!paused) {
      if (look[0] || look[1]) glance.current = null
      if (glance.current) {
        const turn = Math.atan2(Math.sin(glance.current.yaw - state.yaw), Math.cos(glance.current.yaw - state.yaw))
        const blend = reduceMotion ? 1 : 1 - Math.exp(-10 * dt)
        state.yaw += turn * blend
        state.pitch = MathUtils.lerp(state.pitch, glance.current.pitch, blend)
        if (Math.abs(turn) < .012 || reduceMotion) glance.current = null
      }
      state.yaw -= look[0] * .003
      state.pitch = MathUtils.clamp(state.pitch - look[1] * .003, -1.33, 1.33)
      const key = (a: string, b?: string) => Number(keys.has(a) || !!b && keys.has(b))
      let forward = key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown') - move[1]
      let strafe = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft') + move[0]
      const length = Math.max(1, Math.hypot(forward, strafe))
      forward /= length
      strafe /= length
      const pace = (key('ShiftLeft', 'ShiftRight') || run) && !room ? 5.2 : 2.85
      const dx = (Math.cos(state.yaw) * strafe - Math.sin(state.yaw) * forward) * dt * pace
      const dz = (-Math.sin(state.yaw) * strafe - Math.cos(state.yaw) * forward) * dt * pace
      const oldX = state.x, oldZ = state.z
      const nextX = MathUtils.clamp(state.x + dx / (scale?.[0] ?? 1), room ? -2.55 : -34, room ? 2.55 : 34)
      const nextZ = MathUtils.clamp(state.z + dz / (scale?.[2] ?? 1), room ? -2.7 : -34, room ? 2.55 : 34)
      const canWalk = (x: number, z: number) => room ? interiorPassable(room, x, z) : !blocksWalking(x, z)
      if (canWalk(nextX, state.z)) state.x = nextX
      if (canWalk(state.x, nextZ)) state.z = nextZ
      swing.current = MathUtils.damp(swing.current, Math.min(1, Math.hypot(forward, strafe)) * (pace > 3 ? 1 : .55), 7, dt)
      const wasAirborne = state.y > 0
      if (jump && !wasAirborne && !room) {
        state.v = 2.08
        state.bounced = false
      }
      if (state.v || wasAirborne) {
        state.v -= MOON_GRAVITY * dt
        state.y = Math.max(0, state.y + state.v * dt)
        if (state.y === 0) {
          state.v = 0
          if (wasAirborne) {
            footstep(state.x, state.z, state.yaw)
            if (!state.bounced && !reduceMotion) {
              state.v = .36
              state.bounced = true
            }
            state.dustAge = 0
            dust.current.forEach((mesh, index) => {
              if (mesh) mesh.position.set(state.x + Math.cos(index * 1.6) * .22, ground(state.x, state.z) + .04, state.z + Math.sin(index * 1.6) * .22)
            })
          }
        }
      }
      if (!state.y) {
        state.stride += Math.hypot(state.x - oldX, state.z - oldZ)
        if (state.stride - state.print >= .67) {
          if (room) onStep()
          else footstep(state.x, state.z, state.yaw)
          state.print = state.stride
        }
      }
      state.dustAge += dt
      dust.current.forEach((mesh, index) => {
        if (!mesh) return
        mesh.visible = state.dustAge < .8
        if (!mesh.visible) return
        mesh.position.y += dt * Math.max(0, .33 - state.dustAge * .4)
        mesh.position.x += dt * Math.cos(index * 1.6) * .29
        mesh.position.z += dt * Math.sin(index * 1.6) * .29
        mesh.scale.setScalar(.7 + state.dustAge * 1.55)
        const material = mesh.material as MeshBasicMaterial
        material.opacity = Math.max(0, .34 - state.dustAge * .45)
      })
    }
    const height = (room ? 0 : ground(state.x, state.z)) + HELMET_EYE_HEIGHT + state.y
    const bob = reduceMotion || paused ? 0 : Math.sin(state.stride * 8) * .027
    const focus = avionics ? 1 : 0
    consoleFocus.current = reduceMotion ? focus : MathUtils.damp(consoleFocus.current, focus, 10, dt)
    const fov = MathUtils.lerp(53, 40, consoleFocus.current)
    if (scene.camera instanceof PerspectiveCamera && Math.abs(scene.camera.fov - fov) > .02) {
      scene.camera.fov = fov
      scene.camera.updateProjectionMatrix()
    }
    camera.position.set(state.x * (scale?.[0] ?? 1), height + bob, state.z * (scale?.[2] ?? 1))
    if (scale) {
      target.set(consoleEye.x * scale[0], consoleEye.y * scale[1], consoleEye.z * scale[2] + .42)
      camera.position.lerp(target, consoleFocus.current)
    }
    camera.rotation.set(state.pitch, state.yaw, 0, 'YXZ')
    if (consoleFocus.current > .004 && scale) {
      cameraTarget.set(-Math.sin(state.yaw), Math.sin(state.pitch), -Math.cos(state.yaw))
        .add(camera.position).lerp(target.set(0, 1.67 * scale[1], -2.5 * scale[2]), consoleFocus.current)
      camera.lookAt(cameraTarget)
    }
    poseGloves(!avionics,state.y,state.stride)
    if (flashlight.current) {
      flashlight.current.position.copy(camera.position)
      target.set(0, -.1, -9).applyQuaternion(camera.quaternion).add(camera.position)
      flashlight.current.target.position.copy(target)
      flashlight.current.target.updateMatrixWorld()
    }
    state.report += dt
    if (state.report > .12) {
      state.report = 0
      const nearby = nearestStation(state.x,state.z)
      const nearRover = Math.hypot(rover.current.rig.x-state.x,rover.current.rig.z-state.z)<2.75
      const field = nearby && Object.hasOwn(fieldSites,nearby)
      const heading = Math.round(((360 - MathUtils.radToDeg(state.yaw)) % 360 + 360) % 360)
      onFix({ x: state.x, z: state.z, heading, altitude: state.y, nearest: room === 'lander' && state.z > -.56 ? null : room ?? (nearRover && !field ? 'rover' : nearby) })
    }
    if (!paused || Math.abs(wristLift.current - wristTarget) > .004 || Math.abs(consoleFocus.current - focus) > .004 || state.report < dt + .01) invalidate()
  })

  return <>
    {!cameraHeld && <group ref={gloveRig}>{[-1,1].map((side,i)=><group key={side} ref={node=>{gloves.current[i]=node}}><Glove side={side} projecting={watchOpen}/></group>)}</group>}
    <spotLight ref={flashlight} intensity={lamp ? 95 : 0} color="#dce7ff" distance={19} angle={.43} penumbra={.75} />
    {!room && Array.from({ length: 48 }, (_, index) => <mesh key={index} ref={node => { tracks.current[index] = node }} visible={false}>
      <planeGeometry args={[.15, .27]} />
      <meshBasicMaterial map={boot} transparent opacity={.58} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>)}
    {!room && Array.from({ length: 12 }, (_, index) => <mesh key={index} ref={node => { dust.current[index] = node }} visible={false}>
      <dodecahedronGeometry args={[.055, 0]} />
      <meshBasicMaterial color="#b4acb1" transparent opacity={0} depthWrite={false} />
    </mesh>)}
  </>
}

export function Earth() {
  const sprite = useRef<Sprite>(null)
  const invalidate = useThree(state=>state.invalidate)
  useEffect(()=>{
    let disposed=false
    const image = new TextureLoader().load(`${import.meta.env.BASE_URL}mission/blue-marble.jpg`,texture=>{
      if(disposed)return
      texture.colorSpace=SRGBColorSpace
      if(sprite.current){
        sprite.current.material.map=texture
        sprite.current.material.needsUpdate=true
        sprite.current.material.opacity=1
      }
      invalidate()
    },undefined,()=>{})
    return ()=>{disposed=true;image.dispose()}
  },[invalidate])
  return <sprite ref={sprite} position={earthDirection} scale={[14,10.5,1]}>
    <spriteMaterial opacity={0} transparent fog={false} color={new Color('#e0edff')} toneMapped={false} blending={AdditiveBlending} depthWrite={false} />
  </sprite>
}

export function Interior({ room, landerReady, avionics, paused, reduced }: { room: Room; landerReady: boolean; avionics: boolean; paused: boolean; reduced: boolean }) {
  const fan = useRef<Group>(null)
  useFrame((_, delta) => { if (fan.current && !paused && !reduced) fan.current.rotation.z += delta * 4 })
  return room === 'lander' ? <LanderCabin ready={landerReady} avionics={avionics} fan={fan} />
    : <LivingModule room={room} paused={paused} reduced={reduced} />
}

function LanderCabin({ ready, avionics, fan }: { ready: boolean; avionics: boolean; fan: MutableRefObject<Group | null> }) {
  const accent = ready ? '#92f4cd' : '#ffc889'
  const consoleColor = ready ? '#183d42' : '#473d39'
  return <group>
    <ambientLight intensity={ready ? .81 : .68} />
    <pointLight position={[0, 2.62, 1.67]} intensity={21} color="#e2efd7" />
    <pointLight position={[.33, 2.48, -1.86]} intensity={ready ? 15 : 11} color={accent} />
    <CabinShell room="lander" accent="#bdd7d3" />
    <CockpitEquipment ready={ready} />
    <MissionBadge at={[0,2.49,-2.773]} size={.34} />
    {[-1.3, 0, 1.3].map((x, index) => <group key={x} position={[x, 2.2, -2.899]}>
      <Tube at={[0, 0, 0]} radius={index === 1 ? .52 : .43} length={.106} turn={[Math.PI / 2, 0, 0]} color="#a2adc2" />
      <Tube at={[0, 0, .059]} radius={index === 1 ? .43 : .343} length={.032} turn={[Math.PI / 2, 0, 0]} color="#141d31" />
      <mesh position={[.06, -.02, .08]} scale={[1, .86, .06]}><sphereGeometry args={[.245, 24, 12]} />
        <meshStandardMaterial color={index === 1 ? '#334e73' : '#2c3b52'} roughness={.23} metalness={.55} /></mesh>
      {[-1, 1].map(side => <Block key={side} at={[side * .39, -.36, .053]} size={[.066, .077, .032]} color="#405570" />)}
    </group>)}
    <Plate at={[0, 1.11, -2.58]} size={[2.77, .91, .58]} color="#4c5957" radius={.125} />
    <Plate at={[0, 1.67, -2.62]} size={[1.38, .84, .17]} color="#2d3939" radius={.073} finish="alloy" />
    <Block at={[0, 1.67, -2.526]} size={[1.22, .7, .014]} color={avionics ? '#11262c' : consoleColor} />
    <Fittings pieces={[-1,1].flatMap(side=>Array.from({length:6},(_,i)=>({at:[side*.75,1.38+i*.106,-2.491],size:[.048,.041,.028],color:i===3?accent:'#667873'})))}/>
    <Plate at={[0,2.13,-2.53]} size={[1.33,.077,.13]} color="#61928e" finish="alloy" />
    <Display at={[0,1.02,-2.263]} size={[.5,.117]} label="DESCENT BUS" value={ready?'ACTIVE':'ISOLATED'} tint={accent} mode="scope" />
    {!avionics && <Display at={[0, 1.67, -2.512]} size={[1.16, .65]} label="LANDER AVIONICS" value={ready ? 'BACKUP ONLINE' : 'BACKUP OFFLINE'} tint={accent} mode="grid" />}
    {[-.65, .65].map(x => <group key={x} position={[x, 1.67, -2.506]}>
      {[-.38, .38].map(y => <Tube key={y} at={[0, y, 0]} radius={.023} length={.02} turn={[Math.PI / 2, 0, 0]} color="#a8b9c6" />)}
    </group>)}
    {[-1.09, 1.09].map(x => <group key={x} position={[x, 1.61, -2.5]}>
      <Plate at={[0, 0, 0]} size={[.65, .62, .19]} color="#3f4e4d" radius={.052} />
      {Array.from({ length: 5 }, (_, index) => <Block key={index} at={[-.2 + index * .1, -.014, .106]}
        size={[.032, .024, .022]} color={index === 0 || ready ? accent : '#53675f'} glow={index === 0 || ready ? accent : undefined} />)}
      {[-.18, 0, .18].map(knob => <Tube key={knob} at={[knob, -.13, .11]} radius={.051} length={.066} turn={[Math.PI / 2, 0, 0]} color="#9babc1" />)}
    </group>)}
    {[-.76, .76].map(x => <group key={x} position={[x, 0, 0]}>
      <Tube at={[0, .89, -1.83]} radius={.072} length={.49} color="#919fb4" />
      <Block at={[0, 1.117, -1.834]} size={[.33, .15, .36]} color="#243960" />
      <Block at={[0, 1.46, -2.195]} size={[.24, .132, .27]} color="#60799e" turn={[-.2, 0, 0]} />
      <Tube at={[.03, 1.53, -2.197]} radius={.056} length={.04} color={accent} />
    </group>)}
    <Fittings pieces={Array.from({ length: 24 }, (_, i) => ({ at: [(i % 12 - 5.5) * .134, 1.2 - Math.floor(i / 12) * .095, -2.274], size: [.078, .056, .031], color: i % 6 === 0 ? accent : i % 3 ? '#778379' : '#aaac93' }))} />
    <group ref={fan} position={[1.89, 1.64, -2.89]}>
      {[0, 1, 2].map(index => <Block key={index} at={[0, 0, 0]} size={[.53, .044, .051]}
        turn={[0, 0, index * Math.PI / 3]} color="#98a9bf" />)}
    </group>
  </group>
}

export function SurfaceSun() {
  const glow = useMemo(() => {
    const surface = document.createElement('canvas')
    surface.width = surface.height = 128
    const ctx = surface.getContext('2d')
    if (ctx) {
      const gradient = ctx.createRadialGradient(64, 64, 2, 64, 64, 64)
      gradient.addColorStop(0, '#fffce8')
      gradient.addColorStop(.10, '#fff7ce')
      gradient.addColorStop(.125, '#ffdc8765')
      gradient.addColorStop(.5, '#ffd07b2b')
      gradient.addColorStop(1, '#ffd07b00')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, 128, 128)
    }
    const texture = new CanvasTexture(surface)
    texture.colorSpace = SRGBColorSpace
    return texture
  }, [])
  useEffect(() => () => glow.dispose(), [glow])

  return <sprite position={sunDirection} scale={[23, 23, 1]}>
    <spriteMaterial map={glow} transparent depthWrite={false} toneMapped={false} fog={false} />
  </sprite>
}

function Glove({ side, projecting }: { side: number; projecting: boolean }) {
  return <group rotation={[.28, side * -.27, side * -.22]}>
    <Plate at={[0,-.045,.037]} size={[.164,.168,.39]} color="#d1d1c2" finish="fabric" radius={.074} />
    <Plate at={[0,-.02,-.074]} size={[.177,.175,.119]} color="#414e50" finish="rubber" radius={.05} />
    <Plate at={[0,0,-.182]} size={[.155,.092,.155]} color="#afb9b5" finish="fabric" radius={.043} />
    <Fittings pieces={Array.from({length:4},(_,i)=>({at:[(i-1.5)*.035,.003,-.256],size:[.03,.054,.071],turn:[.28,0,(i-1.5)*.12],color:'#7f8b8b'}))}/>
    <Plate at={[-side*.084,-.015,-.166]} size={[.055,.065,.12]} turn={[.11,side*.48,0]} color="#9ba9a7" finish="fabric" radius={.027} />
    {side===-1 && <group position={[0,.083,-.066]}>
      <Plate at={[0,0,0]} size={[.173,.064,.139]} color="#638a93" finish="alloy" radius={.028} />
      <Plate at={[0,.033,0]} size={[.116,.016,.083]} color="#244750" />
      <Block at={[0,.043,0]} size={[.083,.007,.045]} color="#a9f4ed" glow="#7bdedc" />
      {projecting && <group position={[-.02,.09,0]}>
        <mesh position={[0,.067,0]}><cylinderGeometry args={[.064,.034,.13,24,1,true]} /><meshBasicMaterial color="#8ff9f2" transparent opacity={.16} depthWrite={false} /></mesh>
        <mesh rotation={[-Math.PI/2,0,0]} position={[0,.115,0]}><ringGeometry args={[.054,.063,32]}/><meshBasicMaterial color="#9cf9f4" transparent opacity={.72} depthWrite={false}/></mesh>
      </group>}
      {[-.062,.062].map(x=><Block key={x} at={[x,.033,0]} size={[.015,.009,.061]} color="#89b8b8" />)}
    </group>}
  </group>
}
