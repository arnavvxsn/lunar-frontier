import { useEffect, useMemo, useRef } from 'react'
import type { MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, DoubleSide, MeshBasicMaterial, Object3D } from 'three'
import type { Group, InstancedMesh, Mesh, SpotLight } from 'three'
import { Astronaut, Block, Decal, MissionBadge, Plate, Rover, Tube } from '../outpost/models'
import { Cable, Display, Fittings, Hatch } from '../outpost/hardware'
import { blocksWalking, craterDepthAt, terrainHeight } from '../outpost/helmet'
import type { Pilot } from '../outpost/helmet'
import { damageFromImpact, fieldDeliveryRadius, fieldSites, stepRover, treadOpacity } from './drive'
import type { RoverState } from './drive'
import type { Impact } from '../impact/physics'

export type RoverRuntime = { rig: RoverState; driving: boolean; remote: boolean; passengers: number[]; arrivalSites: Set<string> }
const trackCount = 896
const crewSeats = [[-.45,.68,.53],[.45,.68,.53],[-.53,.68,-.48],[0,.68,-.48],[.53,.68,-.48]] as const
const noRig = () => {}

function treadMap() {
  const canvas = document.createElement('canvas'); canvas.width = 64; canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#28241eb8'
    ctx.fillRect(6, 0, 52, 64)
    ctx.strokeStyle = '#9a8b6d9f'; ctx.lineWidth = 4
    for (let y = -12; y < 68; y += 15) { ctx.beginPath(); ctx.moveTo(9,y); ctx.lineTo(32,y+9); ctx.lineTo(55,y); ctx.stroke() }
  }
  return new CanvasTexture(canvas)
}

export function RoverWorld({ rover, pilot, impacts, paused, reduced, riding, driverOccupied, lights, onUpdate, onSound }: {
  rover: MutableRefObject<RoverRuntime>; pilot: MutableRefObject<Pilot>; impacts: readonly Impact[]; paused: boolean; reduced: boolean
  riding: number | null; driverOccupied: boolean; lights: boolean
  onUpdate: (state: RoverState) => void; onSound: (name: 'impact' | 'motor', volume?: number) => void
}) {
  const headlampAim = useRef<Object3D>(null)
  const headlamp = useRef<SpotLight>(null)
  useEffect(() => {
    if (!lights || !headlamp.current || !headlampAim.current) return
    headlamp.current.target = headlampAim.current
  }, [lights])
  const group = useRef<Group>(null), wheels = useRef<(Group | null)[]>([]), effects = useRef<(Mesh | null)[]>([])
  const dust = useRef<Mesh>(null), dents = useRef<Group>(null)
  const tracks = useRef<InstancedMesh>(null)
  const markTimes = useRef(new Float64Array(trackCount).fill(-Infinity))
  const cursor = useRef(0), interval = useRef(0), motor = useRef(0), stride = useRef(0), crash = useRef(0)
  const seen = useRef(new Set<Impact>())
  const transform = useMemo(() => new Object3D(), [])
  const map = useMemo(() => treadMap(), [])
  const fade = useMemo(() => new Float32Array(trackCount), [])
  const material = useMemo(() => {
    const mat = new MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: DoubleSide })
    mat.onBeforeCompile = shader => {
      shader.vertexShader = 'attribute float treadAlpha; varying float vTread;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTread = treadAlpha;')
      shader.fragmentShader = 'varying float vTread;\n' + shader.fragmentShader.replace('#include <alphatest_fragment>', 'diffuseColor.a *= vTread;\n#include <alphatest_fragment>')
    }
    return mat
  }, [map])
  useEffect(() => () => { map.dispose(); material.dispose() }, [map, material])
  const ground = (x: number, z: number) => terrainHeight(x, z) - craterDepthAt(x, z, impacts)

  useFrame(({ invalidate }, delta) => {
    const dt = Math.min(delta, .1)
    const runtime = rover.current
    const state = runtime.rig, { keys, move } = pilot.current
    for (const strike of runtime.remote ? [] : impacts) {
      if (seen.current.has(strike)) continue
      seen.current.add(strike)
      damageFromImpact(state, strike)
    }
    const throttle = runtime.driving && !paused ? Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown')) - move[1] : 0
    const steer = runtime.driving && !paused ? Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')) + move[0] : 0
    if (!runtime.remote) for (let remaining = dt; remaining > .0001; remaining -= .016) stepRover(state, throttle, steer, Math.min(remaining, .016), ground, blocksWalking)
    if (runtime.driving || runtime.remote) for (const [site, [x,,z]] of Object.entries(fieldSites)) if (Math.hypot(state.x - x, state.z - z) <= fieldDeliveryRadius) runtime.arrivalSites.add(site)
    const time = performance.now() / 1000
    if (group.current) {
      group.current.position.set(state.x, state.y + (reduced ? 0 : Math.sin(time * 20) * state.shake * .11), state.z)
      group.current.rotation.set(state.pitch, state.yaw, state.roll + (reduced ? 0 : Math.sin(time * 18) * state.shake * .11), 'YXZ')
    }
    wheels.current.forEach(wheel => { if (wheel) wheel.rotation.x += (state.speed * 2.62 + (state.direction && state.warm < .8 && state.health > 0 ? Math.sin(time * 25) * .045 : 0)) * dt })
    const dustMaterial = dust.current?.material as MeshBasicMaterial | undefined
    if (dustMaterial) dustMaterial.opacity = state.dust * .52
    if (dents.current) dents.current.visible = state.health < 72
    if (state.crash !== crash.current) { crash.current = state.crash; onSound('impact'); onUpdate({ ...state }) }
    motor.current -= dt
    if (throttle && state.health > 0 && motor.current <= 0) { motor.current = 1.1; onSound('motor', .33 + Math.min(1, state.warm / (throttle > 0 ? 2 : 4)) * .61) }
    interval.current += dt
    if (interval.current > .12) { interval.current = 0; onUpdate({ ...state }) }
    const moving = Math.abs(state.speed) > .08
    if (moving && !state.airborne) {
      stride.current += Math.abs(state.speed) * dt
      if (stride.current >= .39) {
        stride.current %= .39
        for (const side of [-1.02, 1.02]) {
          const x = state.x + Math.cos(state.yaw) * side - Math.sin(state.yaw) * 1.1
          const z = state.z - Math.sin(state.yaw) * side - Math.cos(state.yaw) * 1.1
          const index = cursor.current++ % trackCount
          markTimes.current[index] = time
          transform.position.set(x, ground(x,z) + .026, z)
          transform.rotation.set(-Math.PI / 2, 0, state.yaw)
          transform.updateMatrix()
          tracks.current?.setMatrixAt(index, transform.matrix)
          if (tracks.current) tracks.current.instanceMatrix.needsUpdate = true
        }
      }
    }
    let visibleTrack = false
    markTimes.current.forEach((at, i) => { fade[i] = treadOpacity(time - at); if (fade[i]) visibleTrack = true })
    if (tracks.current) tracks.current.geometry.attributes.treadAlpha.needsUpdate = true
    effects.current.forEach((particle, i) => {
      if (!particle) return
      const puff = (time * (i < 7 ? 2.4 : .55) + i / 9) % 1
      const bright = i < 4 && (state.shake > .1 || state.health < 23 && moving)
      const smoke = i >= 7 && state.health < 24
      particle.visible = !reduced && (bright || smoke || state.shake > .14 || moving && !state.airborne && i >= 4 && i < 7)
      particle.position.set(Math.sin(i * 4.1) * (.64 + puff), .24 + puff * (smoke ? 1.7 : .66), -.8 - puff * (moving ? 1.3 : .39))
      particle.scale.setScalar(bright ? .48 : .53 + puff * 1.66)
      const mat = particle.material as MeshBasicMaterial
      mat.color.set(bright ? '#ffb464' : smoke ? '#757878' : '#b9a994')
      mat.opacity = (1 - puff) * (bright ? .94 : .46)
    })
    if (moving || throttle || state.shake || state.airborne || visibleTrack || runtime.driving || state.health < 24) invalidate()
  })

  const occupied = [...rover.current.passengers, ...(driverOccupied ? [0] : [])].filter(slot=>slot!==riding)
  return <>
    <instancedMesh ref={tracks} args={[undefined, material, trackCount]} frustumCulled={false}>
      <planeGeometry args={[.32,.48]}><instancedBufferAttribute attach="attributes-treadAlpha" args={[fade, 1]} /></planeGeometry>
    </instancedMesh>
    <group ref={group} position={[rover.current.rig.x, terrainHeight(rover.current.rig.x, rover.current.rig.z), rover.current.rig.z]} rotation={[0, rover.current.rig.yaw, 0]}>
      {lights && <>
        <object3D ref={headlampAim} position={[0,-.46,11]}/>
        <spotLight ref={headlamp} position={[0,1.56,1.14]} intensity={rover.current.rig.health > 0 ? 48 : 0}
          distance={22} angle={.49} penumbra={.55} color="#ebdab6"/>
      </>}
      <Rover powered wheels={(index, node) => { wheels.current[index] = node }} />
      <mesh position={[0,.48,1.87]} ref={dust}><boxGeometry args={[1.7,.39,.023]} /><meshBasicMaterial color="#9b886d" transparent opacity={0} depthWrite={false} /></mesh>
      <group ref={dents} visible={false}>
        <HoodDamage />
      </group>
      {occupied.map(seat => <group key={seat} position={[...crewSeats[seat]]} scale={[.81,.65,.81]}><Astronaut index={Math.max(0, seat - 1)} rig={noRig} seated /></group>)}
      {Array.from({length:12},(_,i)=><mesh key={i} visible={false} ref={node=>{effects.current[i]=node}}><icosahedronGeometry args={[.075,0]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>)}
    </group>
  </>
}

function HoodDamage() {
  return <group position={[.73,.67,-1.05]}>
    <Plate at={[.12,0,0]} size={[.05,.35,.5]} color="#4b473d" turn={[0,-.31,.23]} />
    <Cable points={[[.12,.1,.22],[.24,.08,.09],[.27,-.11,-.17]]} radius={.024} color="#cc8f55" />
    <Fittings pieces={Array.from({length:5},(_,i)=>({at:[.146,.083-i*.038,.14-i*.08],size:[.025,.021,.19],turn:[.28,0,0],color:'#797565'}))}/>
  </group>
}

export function FieldMachines() {
  return <>{Object.entries(fieldSites).map(([id,[x,,z]]) => <group key={id} position={[x,terrainHeight(x,z),z]}>
    <Plate at={[0,.11,0]} size={[3.2,.22,2.65]} color="#6d7672" finish="alloy" />
    <Plate at={[0,.251,.019]} size={[2.69,.153,1.24]} color="#4a575a" finish="alloy"/>
    <Plate at={[0,.56,.01]} size={[2.24,.71,1.04]} color={id==='ice'?'#76a2ac':id==='drill'?'#95825f':'#778986'} finish="alloy"/>
    <Plate at={[0,.613,.534]} size={[2.10,.53,.088]} color="#435659" radius={.05}/>
    <Hatch at={[-.537,.432,.585]} size={[.703,.201]} color="#7e8980"/>
    <MissionBadge at={[.098,.398,.588]} size={.137}/>
    <Fittings shape="hex" pieces={[-1.043,1.043].flatMap(x=>[.43,.805].map(y=>({
      at:[x,y,.584], size:[.055,.037,.055], turn:[Math.PI/2,0,0],
    })))}/>
    <Fittings pieces={Array.from({length:12},(_,i)=>({
      at:[(i-5.5)*.216,.225,1.133], size:[.139,.024,.055], color:i%2?'#585650':'#bc9a5a',
    }))}/>
    <Decal at={[-.47,.65,.585]} size={[.79,.23]} title={id==='drill'?'CORE DRILL':id==='ice'?'ICE SEPARATOR':'SAMPLE LOCKER'} />
    <Display at={[.57,.719,.587]} size={[.55,.37]} label="FIELD TERMINAL" value={id==='drill'?'CORE DEPTH':id==='ice'?'COLD TRAP':'CATALOG'} />
    {id==='drill' ? <>
      {[-.83,.83].map(side=><Tube key={side} at={[side,1.56,-.41]} radius={.065} length={2.83} color="#9da9aa" finish="alloy" />)}
      <Plate at={[0,2.86,-.41]} size={[2,.22,.42]} color="#b4a174" finish="alloy"/>
      <Plate at={[0,2.991,-.416]} size={[.893,.157,.34]} color="#4b5a5a" finish="alloy"/>
      <Cable points={[[.58,2.943,-.34],[.78,2.52,-.24],[.8,1.3,-.19],[.55,.942,-.034]]} radius={.035} color="#c49a56"/>
      {[-.887,.887].map(x=><group key={x}>
        <Plate at={[x,.36,-.72]} size={[.37,.31,.37]} color="#a58c5c" finish="alloy"/>
        <Tube at={[x,.707,-.71]} radius={.053} length={.74} color="#bdc5ba" finish="alloy"/>
        <Tube at={[x,.168,-.71]} radius={.242} length={.091} color="#5e6158" finish="alloy"/>
      </group>)}
      <Fittings pieces={[-1.019,1.019].flatMap(x=>Array.from({length:7},(_,i)=>({
        at:[x,1.14+i*.234,-.485],size:[.264,.035,.188],color:i%2?'#999689':'#526362',
      })))}/>
      <Tube at={[0,1.38,-.47]} radius={.157} length={2.32} color="#7d8786" finish="alloy" />
      <Tube at={[0,.38,-.47]} radius={.01} end={.19} length={.37} color="#c4b38b" />
      <Fittings pieces={Array.from({length:8},(_,i)=>({at:[0,.62+i*.21,-.47],size:[.36,.08,.31],turn:[.22,i*.66,0],color:'#acb1a4'}))}/>
    </> : id==='ice' ? [-.63,.63].map(side=><group key={side} position={[side,0,-.36]}>
      <Tube at={[0,1.42,0]} radius={.44} end={.32} length={1.34} color="#9db4b9" finish="alloy" />
      <Tube at={[0,1.52,0]} radius={.462} length={.055} color="#58abbc" glow="#498b9b" />
      <Tube at={[0,1.087,0]} radius={.436} length={.059} color="#3b6269" finish="alloy"/>
      <Tube at={[0,2.111,0]} radius={.11} length={.135} color="#c7c7b3" finish="alloy"/>
      <Plate at={[0,1.241,.449]} size={[.34,.331,.073]} color="#506c71" radius={.034}/>
      <Decal at={[0,1.247,.493]} size={[.265,.093]} title={side > 0 ? 'ICE FRACTION' : 'FEED HOPPER'} accent="#436575"/>
      <Cable points={[[0,2.12,0],[.34,2.19,-.14],[.52,1.39,-.25],[.39,.75,.14]]} radius={.037} />
    </group>) : <Fittings pieces={[-.84,0,.84].map((k,i)=>({at:[k,.86,-.54],size:[.58,.24,.4],turn:[0,i*.24,0],color:'#b2a48a'}))}/>}
    {id==='samples' && <>
      <Plate at={[.43,.207,-1.68]} size={[.72,.31,.53]} color="#4a6567" finish="alloy" turn={[.08,.61,.03]}/>
      <Plate at={[.43,.381,-1.68]} size={[.602,.09,.449]} color="#926957" finish="alloy" turn={[.08,.61,.03]}/>
      <MissionBadge at={[.389,.341,-1.391]} size={.122} turn={[0,.61,0]}/>
      <Cable points={[[.57,.24,-1.62],[.96,.121,-1.53],[1.22,.132,-1.47],[1.68,.63,-1.91]]} radius={.029} color="#a28152"/>
      <Plate at={[1.52,.25,-1.73]} size={[1.43,.23,1.07]} color="#827b72" turn={[.18,.58,.17]} finish="foil" />
      <Cable points={[[1.43,.38,-1.57],[1.68,.63,-1.91],[2.11,.15,-1.42]]} color="#bc8351" />
      <Plate at={[-1.65,.21,-1.7]} size={[.8,.29,.57]} color="#ae7c63" turn={[.21,-.24,.29]} finish="alloy"/>
      <Plate at={[-1.66,.38,-1.66]} size={[.45,.02,.29]} color="#4a6262" turn={[.21,-.24,.29]} />
    </>}
    <Tube at={[-1.31,1.17,.64]} radius={.043} length={2.18} color="#b1aa8a" />
    <Block at={[-1.31,2.27,.64]} size={[.16,.13,.16]} color="#85cdc9" glow="#6fcdca" />
  </group>)}</>
}
