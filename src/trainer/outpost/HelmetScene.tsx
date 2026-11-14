import { useEffect, useMemo, useRef } from 'react'
import type { MutableRefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { CanvasTexture, Color, Group, MathUtils, Mesh, MeshBasicMaterial, PerspectiveCamera, SpotLight, SRGBColorSpace, Vector3 } from 'three'
import type { Impact } from '../impact/physics'
import { MOON_GRAVITY } from '../impact/physics'
import { blocksWalking, craterDepthAt, doors, HELMET_EYE_HEIGHT, nearestStation, spawn, spawnPitch, sunPosition, takeInput, terrainHeight } from './helmet'
import type { Pilot, Room, SuitFix } from './helmet'
import { Block, Decal, Ring, Tube } from './models'

type Controls = {
  avionics: boolean; pilot: MutableRefObject<Pilot>; room: Room | null; lamp: boolean; paused: boolean; reduceMotion: boolean
  onFix: (fix: SuitFix) => void; onStep: () => void; impacts: readonly Impact[]
}

export function HelmetScene({ avionics, pilot, room, lamp, paused, reduceMotion, onFix, onStep, impacts }: Controls) {
  const glance = useRef<{ yaw: number; pitch: number } | null>(null)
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
  }, [room, paused, avionics, invalidate])

  useFrame((scene, frame) => {
    const state = position.current
    const input = pilot.current
    const dt = Math.min(frame, .04)
    const { reset, doorway, face, jump, move, look, keys, run } = takeInput(input, paused)
    if (reset) {
      glance.current = null
      Object.assign(state, spawn, { y: 0, v: 0, pitch: spawnPitch, report: 1 })
    }
    if (doorway) {
      glance.current = null
      if (typeof doorway === 'object') {
        const [x, z] = doors[doorway.exit]
        Object.assign(state, { x, z: z + .15, yaw: Math.PI, pitch: 0 })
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
      const nextX = MathUtils.clamp(state.x + dx, room ? -2.55 : -34, room ? 2.55 : 34)
      const nextZ = MathUtils.clamp(state.z + dz, room ? -2.7 : -34, room ? 2.55 : 34)
      const canWalk = (x: number, z: number) => room
        ? room !== 'lander' || z > 1.3 || Math.abs(x) < 1.53 || z >= .65 && Math.abs(x) < 1.63
        : !blocksWalking(x, z)
      if (canWalk(nextX, state.z)) state.x = nextX
      if (canWalk(state.x, nextZ)) state.z = nextZ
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
    camera.position.set(state.x, height + bob, state.z).lerp(consoleEye, consoleFocus.current)
    camera.rotation.set(state.pitch, state.yaw, 0, 'YXZ')
    if (consoleFocus.current > .004) {
      cameraTarget.set(-Math.sin(state.yaw), Math.sin(state.pitch), -Math.cos(state.yaw))
        .add(camera.position).lerp(target.set(0, 1.67, -2.51), consoleFocus.current)
      camera.lookAt(cameraTarget)
    }
    if (flashlight.current) {
      flashlight.current.position.copy(camera.position)
      target.set(0, -.1, -9).applyQuaternion(camera.quaternion).add(camera.position)
      flashlight.current.target.position.copy(target)
      flashlight.current.target.updateMatrixWorld()
    }
    state.report += dt
    if (state.report > .12) {
      state.report = 0
      const heading = Math.round(((360 - MathUtils.radToDeg(state.yaw)) % 360 + 360) % 360)
      onFix({ x: state.x, z: state.z, heading, altitude: state.y, nearest: room === 'lander' && state.z > -.56 ? null : room ?? nearestStation(state.x, state.z) })
    }
    if (!paused || Math.abs(consoleFocus.current - focus) > .004 || state.report < dt + .01) invalidate()
  })

  return <>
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
  const map = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    if (ctx) {
      const blue = ctx.createLinearGradient(0, 0, 0, 128)
      blue.addColorStop(0, '#e1eaff'); blue.addColorStop(.27, '#367bd0'); blue.addColorStop(.67, '#1e52a0'); blue.addColorStop(1, '#dbe4f0')
      ctx.fillStyle = blue; ctx.fillRect(0, 0, 256, 128)
      ctx.fillStyle = '#71967b'
      for (const points of [[[29,29],[72,32],[83,46],[68,67],[60,56],[41,61]],[[75,65],[98,70],[102,90],[85,108],[80,78]],[[127,35],[169,24],[217,41],[201,58],[172,54],[166,74],[148,89],[131,68]],[[203,83],[228,78],[237,94],[210,99]]]) {
        ctx.beginPath()
        points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
        ctx.fill()
      }
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = 'rgba(241,249,255,.35)'
        ctx.beginPath(); ctx.ellipse(i * 47 % 256, 13 + i * 23 % 103, 8 + i % 6 * 4, 2 + i % 3, -.31, 0, Math.PI * 2); ctx.fill()
      }
    }
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    return texture
  }, [])
  useEffect(() => () => map.dispose(), [map])
  return <mesh position={[30, 10, -65]} rotation={[.08, .6, 0]}>
    <sphereGeometry args={[2.5, 28, 18]} />
    <meshBasicMaterial map={map} color={new Color('#e4eaff')} />
  </mesh>
}

export function Interior({ room, landerReady, avionics, paused, reduced }: { room: Room; landerReady: boolean; avionics: boolean; paused: boolean; reduced: boolean }) {
  const fan = useRef<Group>(null)
  useFrame((_, delta) => { if (fan.current && !paused && !reduced) fan.current.rotation.z += delta * 4 })
  const greenhouse = room === 'greenhouse'
  if (room === 'lander') return <LanderCabin ready={landerReady} avionics={avionics} fan={fan} />
  return <group>
    <ambientLight intensity={1.35} />
    <pointLight position={[0, 2.7, -1.5]} intensity={20} color={greenhouse ? '#e8c2ff' : '#c8e4ff'} />
    <Block at={[0, -.09, 0]} size={[6, .18, 6.3]} color="#586980" />
    <Block at={[0, 3.05, 0]} size={[6, .15, 6.3]} color="#74809a" />
    {[-2.96, 2.96].map(x => <Block key={x} at={[x, 1.5, 0]} size={[.16, 3.1, 6.3]} color="#657790" />)}
    {[-3.1, 3.1].map(z => <Block key={z} at={[0, 1.5, z]} size={[6, 3.1, .16]} color="#7888a0" />)}
    <Block at={[0, 1.19, 2.99]} size={[1.55, 2.38, .11]} color="#26384e" />
    <Block at={[0, 2.38, 2.92]} size={[1.23, .13, .09]} color="#95edbe" glow="#95edbe" />
    {[-1.9, 1.9].map(x => <group key={x}>
      <Block at={[x, .42, -.32]} size={[.94, .84, 3.4]} color="#283b4a" />
      <Block at={[x, .87, -.32]} size={[.99, .13, 3.48]} color={greenhouse ? '#526e59' : '#aab6c4'} />
      <Block at={[x, 2.86, -.32]} size={[.13, .11, 3.2]} color={greenhouse ? '#e3c4ff' : '#b7dcff'} glow={greenhouse ? '#d79dff' : '#75b8ff'} />
      {greenhouse && [0, 1, 2, 3, 4].map(i => <mesh key={i} position={[x, 1.03, .8 - i * .59]}>
        <icosahedronGeometry args={[.25, 0]} /><meshStandardMaterial color={i % 2 ? '#77a759' : '#5b965b'} />
      </mesh>)}
    </group>)}
    <Block at={[0, 1.58, -2.93]} size={[2.25, 1.1, .1]} color="#23334e" />
    <Block at={[-.45, 1.67, -2.87]} size={[1.04, .37, .05]} color="#9be8e7" glow="#47a9be" />
    <group ref={fan} position={[.65, 1.55, -2.84]}>
      {[0, 1, 2, 3].map(i => <Block key={i} at={[0, 0, 0]} size={[.54, .067, .05]} turn={[0, 0, i * Math.PI / 4]} color="#9db7d1" />)}
      <Tube at={[0, 0, .06]} radius={.085} length={.08} turn={[Math.PI / 2, 0, 0]} color="#d9e4ef" />
    </group>
  </group>
}

function LanderCabin({ ready, avionics, fan }: { ready: boolean; avionics: boolean; fan: MutableRefObject<Group | null> }) {
  const accent = ready ? '#92f4cd' : '#ffc889'
  const consoleColor = ready ? '#183d42' : '#473d39'
  return <group>
    <ambientLight intensity={ready ? .97 : .67} />
    <pointLight position={[0, 2.66, 1.8]} intensity={15} color="#bbddff" />
    <pointLight position={[.4, 2.48, -1.97]} intensity={ready ? 12 : 8} color={accent} />
    <Block at={[0, -.07, 0]} size={[5.9, .14, 6.2]} color="#38465a" />
    <Block at={[0, 2.93, 0]} size={[5.9, .15, 6.2]} color="#485970" />
    {[-2.94, 2.94].map(x => <group key={x}>
      <Block at={[x, 1.43, 0]} size={[.16, 2.9, 6.1]} color="#68768b" />
      <Block at={[x * .91, 2.55, 0]} size={[.17, .59, 5.9]} turn={[0, 0, x > 0 ? .54 : -.54]} color="#859ab4" />
      <Block at={[x * .89, .3, 0]} size={[.52, .59, 5.6]} color="#2f4155" />
      <Block at={[x * .54, .012, 0]} size={[.045, .027, 5.8]} color="#c0ab6b" />
      <Block at={[x * .45, 2.83, -.13]} size={[.086, .08, 5.45]} color="#b3d9ff" glow="#7ab9ec" />
      <Tube at={[x * .86, 2.39, -.08]} radius={.043} length={5.6} turn={[Math.PI / 2, 0, 0]} color="#a78255" />
      {[-2.1, -.7, .7, 2.1].map(z => <Block key={z} at={[x * .981, 1.53, z]} size={[.16, 2.54, .11]} color="#9aa9bd" />)}
      <Block at={[x * .72, .57, 1.78]} size={[.73, .19, .98]} color="#526884" />
      <Block at={[x * .8, 1.06, 2.12]} size={[.19, .91, .71]} color="#415a79" />
      <Block at={[x * .78, .68, 1.74]} size={[.58, .13, .72]} color="#283952" />
      <Block at={[x * .76, 1.06, 2.12]} size={[.09, .72, .51]} color="#283952" />
      <Tube at={[x * .73, .96, 2.1]} radius={.025} length={.63} turn={[.22, 0, .23]} color="#c9a873" />
      <Block at={[x * .76, 1.53, -.65]} size={[.63, .77, 2.11]} color="#8497ae" />
      {[-1.28, -.67, -.06].map(z => <Block key={z} at={[x * .65, 1.53, z]} size={[.075, .055, .3]} color="#243850" />)}
    </group>)}
    <Block at={[0, 1.45, -3.04]} size={[5.8, 2.9, .16]} color="#435774" />
    {[-1.3, 0, 1.3].map((x, index) => <group key={x} position={[x, 2.2, -2.899]}>
      <Tube at={[0, 0, 0]} radius={index === 1 ? .52 : .43} length={.106} turn={[Math.PI / 2, 0, 0]} color="#a2adc2" />
      <Tube at={[0, 0, .059]} radius={index === 1 ? .43 : .343} length={.032} turn={[Math.PI / 2, 0, 0]} color="#141d31" />
      <mesh position={[.06, -.02, .08]} scale={[1, .86, .06]}><sphereGeometry args={[.245, 24, 12]} />
        <meshStandardMaterial color={index === 1 ? '#334e73' : '#2c3b52'} roughness={.23} metalness={.55} /></mesh>
      {[-1, 1].map(side => <Block key={side} at={[side * .39, -.36, .053]} size={[.066, .077, .032]} color="#405570" />)}
    </group>)}
    <Block at={[0, 1.45, 3.04]} size={[5.8, 2.9, .16]} color="#526883" />
    <Block at={[0, 1.19, 2.93]} size={[1.47, 2.29, .12]} color="#1d2d43" />
    <Ring at={[0, 1.43, 2.846]} radius={.58} turn={[0, 0, 0]} color="#708aaa" />
    <Tube at={[0, 1.43, 2.79]} radius={.075} length={.11} turn={[Math.PI / 2, 0, 0]} color="#9aa9bd" />
    {[-.34, .34].map(x => <Block key={x} at={[x, 1.43, 2.78]} size={[.28, .053, .08]} color="#97a9be" />)}
    <Block at={[0, 2.28, 2.87]} size={[1.2, .062, .06]} color="#81d8c4" glow="#81d8c4" />
    <Block at={[0, 1.11, -2.58]} size={[2.77, .91, .58]} color="#354864" />
    <Block at={[0, 1.67, -2.62]} size={[1.38, .84, .17]} color="#162535" />
    <Block at={[0, 1.67, -2.526]} size={[1.22, .7, .014]} color={avionics ? '#11262c' : consoleColor} />
    {!avionics && <Decal at={[0, 1.67, -2.512]} size={[1.02, .2]} title={ready ? 'BACKUP ONLINE' : 'BACKUP OFFLINE'} accent={ready ? '#226958' : '#8f633b'} />}
    {[-.65, .65].map(x => <group key={x} position={[x, 1.67, -2.506]}>
      {[-.38, .38].map(y => <Tube key={y} at={[0, y, 0]} radius={.023} length={.02} turn={[Math.PI / 2, 0, 0]} color="#a8b9c6" />)}
    </group>)}
    {[-1.09, 1.09].map(x => <group key={x} position={[x, 1.61, -2.5]}>
      <Block at={[0, 0, 0]} size={[.65, .62, .19]} color="#243852" />
      <Decal at={[0, .19, .105]} size={[.51, .12]} title={x < 0 ? 'FLIGHT COMMS' : 'CABIN SYSTEMS'} />
      {Array.from({ length: 5 }, (_, index) => <Block key={index} at={[-.2 + index * .1, .06, .106]}
        size={[.052, .053, .029]} color={index === 0 || ready ? accent : '#334b5d'} glow={index === 0 || ready ? accent : undefined} />)}
      {[-.18, 0, .18].map(knob => <Tube key={knob} at={[knob, -.13, .11]} radius={.051} length={.066} turn={[Math.PI / 2, 0, 0]} color="#9babc1" />)}
    </group>)}
    {[-.76, .76].map(x => <group key={x} position={[x, 0, 0]}>
      <Tube at={[0, .89, -1.83]} radius={.072} length={.49} color="#919fb4" />
      <Block at={[0, 1.117, -1.834]} size={[.33, .15, .36]} color="#243960" />
      <Block at={[0, 1.46, -2.195]} size={[.24, .132, .27]} color="#60799e" turn={[-.2, 0, 0]} />
      <Tube at={[.03, 1.53, -2.197]} radius={.056} length={.04} color={accent} />
    </group>)}
    {[-.04, .21, .47, .73, .99].map((x, index) => <Block key={x} at={[x, 1.21, -2.265]}
      size={[.1, .08, .02]} color={index < (ready ? 5 : 1) ? accent : '#526680'} glow={index < (ready ? 5 : 1) ? accent : undefined} />)}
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
      gradient.addColorStop(.16, '#fff7ce')
      gradient.addColorStop(.22, '#ffdc8790')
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

  return <sprite position={sunPosition} scale={[10, 10, 1]}>
    <spriteMaterial map={glow} transparent depthWrite={false} toneMapped={false} fog={false} />
  </sprite>
}
