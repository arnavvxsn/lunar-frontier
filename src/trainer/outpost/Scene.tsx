import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, OrbitControls, Stars } from '@react-three/drei'
import type { MutableRefObject, ReactNode } from 'react'
import type { OrbitControls as OrbitController } from 'three-stdlib'
import { Color, DodecahedronGeometry, Group, IcosahedronGeometry, MathUtils, Mesh, MeshBasicMaterial, Object3D, PerspectiveCamera, PlaneGeometry, Vector3 } from 'three'
import type { InstancedMesh } from 'three'
import { random, regolithMaps } from './materials'
import {
  Astronaut, Block, Connections, Greenhouse, Habitat, Lab, Lander, Oxygen, Platform, RadioMast, Ring, Rover, Shelter, Solar, StationModel, SurfaceEquipment,
} from './models'
import { stationHeight, stations } from './views'
import { Earth, HelmetScene, Interior, SurfaceSun } from './HelmetScene'
import { craterDepthAt, sunPosition, terrainHeight } from './helmet'
import type { Pilot, Room, SuitFix } from './helmet'
import { ImpactFlight, ImpactMark } from '../impact/ImpactScene'
import type { Playback } from '../impact/ImpactScene'
import type { Impact } from '../impact/physics'
import { ArrivalCamera } from './Arrival'
import type { Cue, Position, Station, WorldState } from './views'

type Light = 'Sunlight' | 'Ridge shadow' | 'Solar alert'
type View = { station: Station | null; revision: number }
const crewHomes: Position[] = [[-1.35, 0, -.43], [1.08, 0, -1.52], [2.20, 0, .56], [.15, 0, 1.62]]

type Props = {
  view: View; cue: Cue | null; replay: number; light: Light; world: WorldState; reduceMotion: boolean
  taskStation: Station | null
  arrival: boolean; onArrivalEnd: () => void; avionics: boolean
  helmet: boolean; room: Room | null; night: boolean; lamp: boolean; paused: boolean
  consoleContent: ReactNode; pilot: MutableRefObject<Pilot>; onFix: (fix: SuitFix) => void; onStep: () => void; impacts: readonly Impact[]; incoming: readonly Playback[]
  zoom: { distance: number; revision: number }; onSelect: (station: Station) => void; onUnavailable: () => void; onReady: () => void
}

const home: Position = [15.1, 14.3, 23.4]
const center: Position = [-.45, .95, -.45]
const cameraOffset = {
  lander: [6.8, 5.1, 9.5],
  solar: [4.6, 4.7, 10.7],
  crew: [1.4, 2.2, 7.15],
  habitat: [6.2, 4.6, 9.55],
  shelter: [-7.45, 5.05, 7.45],
  oxygen: [4.2, 3.65, 7.1],
  greenhouse: [4.9, 4.2, 8.35],
  rover: [6.4, 5.6, 9.1],
  lab: [4.4, 3.2, 7.2],
  radio: [5.35, 4.25, 7.3],
} satisfies Record<Station, Position>

function Camera({ view, zoom, reduceMotion, cue }: Pick<Props, 'view' | 'zoom' | 'reduceMotion' | 'cue'>) {
  const control = useRef<OrbitController>(null)
  const tween = useRef<{ eye: Vector3; target: Vector3 } | null>(null)
  const { camera, size, invalidate } = useThree()
  const lastZoom = useRef(zoom.revision)
  const trackingCrew = view.station === 'shelter' && cue?.activity === 'shelter'

  useEffect(() => {
    if (!control.current) return
    const narrow = Math.max(1, Math.min(1.45, 1.7 / (size.width / size.height)))
    if (trackingCrew) {
      const target = new Vector3(-4.9, .65, -2.8)
      tween.current = { target, eye: target.clone().add(new Vector3(-8.2, 9.2, 9.4).multiplyScalar(narrow)) }
    } else if (view.station) {
      const [x, , z] = stations[view.station].position
      const target = new Vector3(x + (view.station === 'crew' ? .55 : 0),
        view.station === 'crew' ? 1.02 : (view.station === 'radio' || view.station === 'lander' ? 1.7 : .95) * stationHeight[view.station], z)
      tween.current = { target, eye: target.clone().add(new Vector3(...cameraOffset[view.station]).multiplyScalar(narrow)) }
    } else {
      const target = new Vector3(...center)
      const eye = new Vector3(...home).sub(target).multiplyScalar(narrow).add(target)
      tween.current = { target, eye }
    }
    invalidate()
  }, [view, trackingCrew, size.width, size.height, invalidate, camera])

  useEffect(() => {
    const orbit = control.current
    if (!orbit || lastZoom.current === zoom.revision) return
    lastZoom.current = zoom.revision
    const offset = camera.position.clone().sub(orbit.target)
    offset.setLength(MathUtils.clamp(offset.length() * zoom.distance, 4, 78))
    tween.current = { target: orbit.target.clone(), eye: orbit.target.clone().add(offset) }
    invalidate()
  }, [zoom, camera, invalidate])

  useFrame((state, delta) => {
    if (state.camera instanceof PerspectiveCamera && state.camera.fov !== 37) {
      state.camera.fov = 37
      state.camera.updateProjectionMatrix()
    }
    const request = tween.current
    const orbit = control.current
    if (!request || !orbit) return
    const complete = reduceMotion || camera.position.distanceToSquared(request.eye) < .006 && orbit.target.distanceToSquared(request.target) < .006
    const blend = complete ? 1 : 1 - Math.exp(-7 * Math.min(delta, .07))
    camera.position.lerp(request.eye, blend)
    orbit.target.lerp(request.target, blend)
    orbit.update()
    if (complete) tween.current = null
    else invalidate()
  })

  return <OrbitControls ref={control} target={center} makeDefault enableDamping={!reduceMotion}
    enableZoom={false} enablePan={false} rotateSpeed={.62} maxPolarAngle={Math.PI * .47}
    onStart={() => { tween.current = null }} />
}

function LunarTerrain({ impacts }: { impacts: readonly Impact[] }) {
  const terrain = useMemo(() => {
    const geometry = new PlaneGeometry(142, 142, 142, 142)
    geometry.rotateX(-Math.PI / 2)
    const positions = geometry.attributes.position
    const colors: number[] = []
    const color = new Color()
    for (let index = 0; index < positions.count; index++) {
      const x = positions.getX(index)
      const z = positions.getZ(index)
      const distance = Math.hypot(x * .75, z)
      const rim = Math.max(0, 1 - Math.abs(Math.hypot(x + 1, z + 43) - 25) / 8)
      const powdered = Math.sin(x * .86 - z * .54) * Math.cos(z * .77 + x * .12)
      const grit = Math.sin(index * 27.642) * Math.sin(index * .374)
      positions.setY(index, terrainHeight(x, z) - craterDepthAt(x, z, impacts))
      const weathered = Math.sin(x * .22 + z * .31) * Math.cos(z * .26)
      const trail = Math.abs(z - 2.75 - Math.sin(x * .34) * .39) < 1.14 ? .022 * (1 - MathUtils.smoothstep(Math.abs(x), 6, 10)) : 0
      const shade = .335 + powdered * .028 + grit * .028 + weathered * .054 + rim * .048 - trail
      color.setRGB(shade * 1.04, shade * 1.01, shade * .96)
      if (distance > 21) color.multiplyScalar(.98 + weathered * .07)
      colors.push(color.r, color.g, color.b)
    }
    geometry.computeVertexNormals()
    return { geometry, colors: new Float32Array(colors) }
  }, [impacts])
  useEffect(() => () => terrain.geometry.dispose(), [terrain])

  const dust = useMemo(() => regolithMaps(), [])
  useEffect(() => () => { dust.diffuse.dispose(); dust.relief.dispose() }, [dust])

  return <>
    <mesh geometry={terrain.geometry} receiveShadow>
      <bufferAttribute attach="geometry-attributes-color" args={[terrain.colors, 3]} />
      <meshStandardMaterial map={dust.diffuse} bumpMap={dust.relief} bumpScale={.048} vertexColors roughness={1} />
    </mesh>
    <BoulderField impacts={impacts} />
    <Stars radius={105} depth={16} count={650} factor={2.4} saturation={0} fade speed={0} />
  </>
}

const rockPalette = ['#6a6862', '#555856', '#85817a', '#9c8f7e', '#494b4a']

function BoulderField({ impacts }: { impacts: readonly Impact[] }) {
  const large = useRef<InstancedMesh>(null)
  const pebbles = useRef<InstancedMesh>(null)
  const rock = useMemo(() => {
    const geometry = new DodecahedronGeometry(1, 1)
    const vertices = geometry.attributes.position
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i)
      const form = .82 + .19 * Math.sin(x * 4.5 + z * 3) * Math.sin(7 * y - z * 4)
      vertices.setXYZ(i, x * form, y * form + .065 * Math.sin(8 * x + y * 3), z * form)
    }
    geometry.computeVertexNormals()
    return geometry
  }, [])
  const pebble = useMemo(() => new IcosahedronGeometry(1, 0), [])
  useEffect(() => () => { rock.dispose(); pebble.dispose() }, [rock, pebble])
  const field = useMemo(() => {
    const next = random(214)
    const around = (count: number, near: number, far: number, small: boolean) => Array.from({ length: count }, (_, i) => {
      const angle = i * 2.39996 + next() * .62
      const radius = near + next() ** .77 * (far - near)
      const x = Math.cos(angle) * radius * 1.16, z = Math.sin(angle) * radius
      const size = small ? .019 + next() ** 2 * .11 : .16 + next() ** 2.75 * 1.19
      return { x, z, size, turn: next() * 6.28, stretch: .64 + next() * .58, tint: rockPalette[Math.floor(next() * rockPalette.length)] }
    })
    return [around(220, 10, 55, false).filter(({ x, z }) => Math.hypot(x + .8, z - 10.8) > 3.1 && Math.abs(x + 11.6) + Math.abs(z - 3.4) > 2), around(660, 2.8, 35, true)]
  }, [])

  useLayoutEffect(() => {
    const transform = new Object3D()
    const tint = new Color()
    for (const [i, mesh] of [large.current, pebbles.current].entries()) {
      if (!mesh) continue
      field[i].forEach(({ x, z, size, stretch, turn, tint: color }, index) => {
        transform.position.set(x, terrainHeight(x, z) + size * .23 - craterDepthAt(x, z, impacts), z)
        transform.rotation.set(.19 * Math.sin(turn), turn, .34 * Math.cos(turn))
        transform.scale.set(size * 1.36, size * stretch, size * .98)
        transform.updateMatrix()
        mesh.setMatrixAt(index, transform.matrix)
        mesh.setColorAt(index, tint.set(color))
      })
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.computeBoundingSphere()
    }
  }, [field, impacts])

  return <>
    <instancedMesh ref={large} args={[rock, undefined, field[0].length]} castShadow receiveShadow><meshStandardMaterial roughness={.97} flatShading /></instancedMesh>
    <instancedMesh ref={pebbles} args={[pebble, undefined, field[1].length]} receiveShadow><meshStandardMaterial roughness={1} flatShading /></instancedMesh>
  </>
}

function Crew({ cue, sheltered, reduceMotion, helmet, focusCrew, paused, replay, onSelect }: {
  cue: Cue | null; sheltered: boolean; reduceMotion: boolean; helmet: boolean; focusCrew: boolean; paused: boolean
  replay: number; onSelect: (station: Station) => void
}) {
  const people = useRef<(Group | null)[]>([])
  const joints = useRef<(Group | null)[][]>([[], [], [], []])
  const elapsed = useRef(0)
  const idle = useRef(0)
  const focusTime = useRef(0)
  const invalidate = useThree(state => state.invalidate)
  const evacuating = cue?.activity === 'shelter'
  const inspecting = cue?.activity === 'repair'
  const walking = evacuating || inspecting
  const [baseX, , baseZ] = stations.crew.position
  const destination = inspecting ? stations.oxygen.position : stations.shelter.position

  useEffect(() => {
    elapsed.current = 0
    invalidate()
  }, [cue?.key, replay, invalidate])

  useEffect(() => {
    focusTime.current = 0
    invalidate()
  }, [focusCrew, invalidate])

  useFrame((_, delta) => {
    const step = Math.min(delta, .07)
    if (!paused) {
      idle.current += step
      focusTime.current += step
      elapsed.current = Math.min(4.5, elapsed.current + step)
    }
    people.current.forEach((actor, index) => {
      if (!actor) return
      const [offsetX, , offsetZ] = crewHomes[index]
      const phase = idle.current + index * .91
      const travel = !walking ? 0 : reduceMotion ? 1 : MathUtils.smoothstep(elapsed.current, .17 * index, 3.18 + .19 * index)
      const marching = walking && travel > 0 && travel < .999
      const startX = baseX + offsetX, startZ = baseZ + offsetZ
      const endX = destination[0] + (inspecting ? -.78 + index * .5 : 0)
      const endZ = destination[2] + (inspecting ? 1.7 : 1.54)
      const curve = evacuating ? 3.4 + index * .26 : .46 + index * .35
      const x = MathUtils.lerp(startX, endX, travel) - curve * Math.sin(travel * Math.PI)
      const z = MathUtils.lerp(startZ, endZ, travel)
      const slopeX = endX - startX - curve * Math.PI * Math.cos(travel * Math.PI)
      const slopeZ = endZ - startZ
      actor.visible = (!sheltered || evacuating) && !(evacuating && travel >= .999)
      const gait = elapsed.current * 13 + index * 1.33
      actor.position.set(x, (marching ? .026 + .063 * Math.abs(Math.sin(gait)) : .001) + terrainHeight(x, z) + .055, z)
      actor.rotation.y = marching ? Math.atan2(slopeX, slopeZ) : [1.12, -.38, -.82, 2.01][index]
      const [torso, head, leftArm, rightArm, leftElbow, rightElbow, leftLeg, rightLeg, leftKnee, rightKnee] = joints.current[index]
      const stride = marching ? Math.sin(gait) : 0
      const gestures = !marching && !reduceMotion
      const gesture = gestures ? Math.sin(phase * 1.47) : 0
      if (torso) torso.rotation.set(marching ? .09 : gesture * .018, gesture * .053, marching ? stride * .043 : gesture * .021)
      if (head) head.rotation.set(gestures && index === 1 ? .16 : gesture * .034, gesture * .3, gesture * .038)
      if (leftArm) leftArm.rotation.set(-stride * .42 + (gestures && index === 1 ? -.58 : gesture * .062), 0, index === 1 ? -.09 : gesture * .05)
      if (rightArm) {
        const wave = gestures && index === 0 ? Math.max(0, Math.sin(phase * .77 - .35)) : 0
        rightArm.rotation.set(stride * .43 - wave * 1.28, 0, wave * .28)
      }
      if (leftElbow) leftElbow.rotation.x = (gestures && index === 1 ? -.53 : -.09) - Math.max(0, stride) * .29
      if (rightElbow) rightElbow.rotation.x = -.10 - Math.max(0, -stride) * .29 - (gestures && index === 0 ? .37 * Math.max(0, gesture) : 0)
      if (leftLeg) leftLeg.rotation.x = stride * .39
      if (rightLeg) rightLeg.rotation.x = -stride * .39
      if (leftKnee) leftKnee.rotation.x = Math.max(0, -stride) * .57
      if (rightKnee) rightKnee.rotation.x = Math.max(0, stride) * .57
    })
    if (!paused && !reduceMotion && ((walking && elapsed.current < 4.2) || helmet || focusCrew && focusTime.current < 8)) invalidate()
  })

  return <group onClick={event => {
    event.stopPropagation()
    if (event.delta < 5) onSelect('crew')
  }}>
    {crewHomes.map(([x, , z], index) => <group key={index} position={[baseX + x, 0, baseZ + z]}
      ref={part => { people.current[index] = part }}>
      <Astronaut index={index} rig={(slot, part) => { joints.current[index][slot] = part }} />
    </group>)}
  </group>
}

function RoverMotion({ running, reduceMotion, replay, cueKey, powered }: {
  running: boolean; reduceMotion: boolean; replay: number; cueKey?: string; powered: boolean
}) {
  const vehicle = useRef<Group>(null)
  const wheels = useRef<(Group | null)[]>([])
  const dust = useRef<(Mesh | null)[]>([])
  const elapsed = useRef(0)
  const invalidate = useThree(state => state.invalidate)
  useEffect(() => {
    elapsed.current = 0
    vehicle.current?.position.set(0, 0, 0)
    vehicle.current?.rotation.set(0, .88, 0)
    wheels.current.forEach(wheel => { if (wheel) wheel.rotation.x = 0 })
    invalidate()
  }, [cueKey, replay, invalidate])

  useFrame((_, delta) => {
    if (!vehicle.current) return
    const group = vehicle.current
    if (!running) return
    elapsed.current = Math.min(3.9, elapsed.current + Math.min(delta, .06))
    const t = reduceMotion ? .72 : elapsed.current / 3.9
    const distance = 3.25 * (t < .64 ? MathUtils.smoothstep(t, 0, .64) : 1 - MathUtils.smoothstep(t, .72, 1))
    group.position.set(distance * .78, 0, distance * .63)
    group.rotation.y = .88 + Math.PI * MathUtils.smoothstep(t, .66, .92)
    wheels.current.forEach(wheel => { if (wheel) wheel.rotation.x = -distance * 2.9 })
    dust.current.forEach((mesh, index) => {
      if (!mesh) return
      const drift = (elapsed.current * .95 + index * .22) % 1
      mesh.position.set((index % 2 ? -.6 : .6) + drift * .32, .12 + drift * .28, -1.01 - drift * .92)
      mesh.scale.setScalar(.55 + drift * 1.5)
      const material = mesh.material as MeshBasicMaterial
      material.opacity = reduceMotion || t > .96 ? 0 : (1 - drift) * .29
    })
    if (!reduceMotion && elapsed.current < 3.9) invalidate()
  })
  return <group ref={vehicle} rotation={[0, .88, 0]}>
    <Rover powered={powered} wheels={(index, group) => { wheels.current[index] = group }} />
    {running && Array.from({ length: 8 }, (_, index) => <mesh key={index} ref={node => { dust.current[index] = node }}>
      <dodecahedronGeometry args={[.085, 0]} />
      <meshBasicMaterial color="#a8a1a3" transparent opacity={0} depthWrite={false} />
    </mesh>)}
  </group>
}

function Effects({ cue, reduceMotion, replay }: { cue: Cue; reduceMotion: boolean; replay: number }) {
  const elapsed = useRef(0)
  const movers = useRef<(Group | null)[]>([])
  const rings = useRef<(Mesh | null)[]>([])
  const invalidate = useThree(state => state.invalidate)
  const activity = cue.activity
  const [x, , z] = stations[cue.station].position
  const radio = activity === 'radio' || activity === 'received'
  const air = activity === 'oxygen' || activity === 'repair' || activity === 'backup'
  const energy = activity === 'charge'
  const scanning = activity === 'lab'
  const grow = activity === 'grow'
  const color = activity === 'recall' ? '#ff9697' : air ? '#7ae4ff' : grow ? '#e3a0ff'
    : activity === 'received' ? '#98edae' : energy ? '#fde497' : '#85c9ff'

  useEffect(() => {
    elapsed.current = 0
    invalidate()
  }, [cue.key, replay, invalidate])

  useFrame((_, delta) => {
    elapsed.current = Math.min(5, elapsed.current + Math.min(delta, .06))
    const t = reduceMotion ? .77 : elapsed.current
    movers.current.forEach((object, index) => {
      if (!object) return
      const wave = (t * (radio ? .83 : .73) + index / 5) % 1
      if (air) object.position.set(-.88 + wave * 1.94, 1.97 + Math.sin(wave * Math.PI) * .16, -.6 + Math.max(0, wave - .65) * 2.6)
      if (energy) object.position.set((index % 3 - 1) * .84, 2.1 - wave * 1.47, -.33 + wave * 1.1)
      if (scanning) object.position.set(Math.sin(t * 3.1) * .69, 1.45, 1.52 - index * .085)
      if (grow) object.position.set((index - 2) * .58, 1.38 - wave * .59, .6 + Math.sin(index * 2.1) * .54)
      if (activity === 'reinforce') object.position.set(1.37, .42 + 1.82 * (1 - MathUtils.smoothstep(t, 0, 2.2)), .83)
      if (air || energy || grow) object.scale.setScalar(.7 + Math.sin(wave * Math.PI) * .47)
    })
    rings.current.forEach((mesh, index) => {
      if (!mesh) return
      const wave = (t * .76 + index * .31) % 1
      const material = mesh.material as MeshBasicMaterial
      material.opacity = (1 - wave) * (radio ? .89 : .48)
      mesh.scale.setScalar(.8 + wave * (radio ? 2.62 : 1.32))
      if (radio) mesh.position.set(wave * 1.8, 3.35 + wave * 2.85, -wave * .5)
    })
    if (!reduceMotion && elapsed.current < 5) invalidate()
  })

  return <group position={[x, 0, z]} scale={[1, stationHeight[cue.station], 1]}>
    {activity === 'reinforce' && <group ref={node => { movers.current[0] = node }}>
      <Block at={[0, 0, 0]} size={[.76, .53, .73]} color="#aaa19a" />
    </group>}
    {(air || energy || grow || scanning) && Array.from({ length: 5 }, (_, index) =>
      <group key={index} ref={node => { movers.current[index] = node }}>
        <mesh>
          {scanning ? <boxGeometry args={[.067, .022, .12]} /> : <sphereGeometry args={[.054, 8, 6]} />}
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      </group>)}
    {Array.from({ length: 3 }, (_, index) => <mesh key={index} ref={node => { rings.current[index] = node }}
      position={[0, radio ? 3.35 : .25, 0]} rotation={radio ? [.31, -.15, .49] : [-Math.PI / 2, 0, 0]}>
      <torusGeometry args={[radio ? .57 : 1.45, .027, 6, 48]} />
      <meshBasicMaterial color={color} transparent opacity={.5} depthWrite={false} />
    </mesh>)}
  </group>
}

function WatchContext({ onUnavailable }: Pick<Props, 'onUnavailable'>) {
  const gl = useThree(state => state.gl)
  useEffect(() => {
    const canvas = gl.domElement
    canvas.addEventListener('webglcontextlost', onUnavailable)
    return () => canvas.removeEventListener('webglcontextlost', onUnavailable)
  }, [gl, onUnavailable])
  return null
}

function TaskBeacon({ station, onSelect }: { station: Station; onSelect: (station: Station) => void }) {
  const [x, , z] = stations[station].position
  const height = station === 'crew' ? 1.72 : station === 'solar' || station === 'radio' ? 4.48 : 2.75

  return <group position={[x, height * stationHeight[station], z]}>
    <mesh onClick={event => {
      event.stopPropagation()
      if (event.delta < 5) onSelect(station)
    }}>
      <sphereGeometry args={[.46, 8, 6]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
    <Html center style={{ pointerEvents: 'none' }} zIndexRange={[2, 1]}>
      <span className="outpost-beacon">!</span>
    </Html>
  </group>
}

function Scene({ view, cue, replay, light, world, reduceMotion, zoom, taskStation, onSelect, onUnavailable, onReady,
  helmet, room, night, lamp, paused, arrival, onArrivalEnd, avionics, consoleContent, pilot, onFix, onStep, impacts, incoming }: Props) {
  const shadow = night || light === 'Ridge shadow'
  const storm = light === 'Solar alert'
  const conserving = cue?.activity === 'conserve'
  const motion = (run: boolean) => ({ run, replay: `${cue?.key ?? ''}/${replay}`, still: reduceMotion })
  const model = (station: Station, markerRadius: number) => ({ station, markerRadius, selected: !helmet && view.station === station, onSelect })
  return <Canvas frameloop="demand" dpr={[1, 1.75]} shadows camera={{ position: home, fov: 37, near: .1, far: 185 }}
    gl={{ antialias: true, powerPreference: 'high-performance' }} onCreated={onReady}>
    <WatchContext onUnavailable={onUnavailable} />
    {!room && <>
    <color attach="background" args={[helmet ? '#03050c' : storm ? '#171625' : '#101621']} />
    <fog attach="fog" args={[helmet ? '#080b14' : storm ? '#1d1d2f' : '#171e2d', arrival ? 72 : 45, 116]} />
    <hemisphereLight args={['#ceddff', '#696473', night ? .19 : shadow ? 1.04 : 1.19]} />
    <directionalLight position={sunPosition} intensity={night ? .08 : shadow ? .65 : storm ? 1.5 : 2.37} color={shadow ? '#c7d5fa' : '#fff3dc'}
      castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-21} shadow-camera-right={21}
      shadow-camera-top={18} shadow-camera-bottom={-18} shadow-normalBias={.035} />
    <directionalLight position={[8, 5, -10]} intensity={night ? .13 : shadow ? .48 : .61} color={storm ? '#b29de0' : '#8daae3'} />
    <LunarTerrain impacts={impacts} />
    {(helmet || arrival) && <Earth />}
    {!shadow && <SurfaceSun />}
    {incoming.map(flight => <ImpactFlight key={flight.key} spec={flight} reduced={reduceMotion} shake={false} />)}
    {impacts.map(strike => <ImpactMark key={strike.id} strike={strike} y={terrainHeight(strike.x, strike.z) + .09} rimOnly />)}
    <Connections powered={world.powered} />
    <SurfaceEquipment powered={world.powered} />
    <StationModel {...model('lander', 2.65)}><Lander ready={world.landerReady} /></StationModel>
    <StationModel {...model('habitat', 3.08)}><Habitat powered={world.powered} /></StationModel>
    <StationModel {...model('oxygen', 2.13)}><Oxygen powered={world.powered} motion={motion(cue?.activity === 'oxygen' || cue?.activity === 'repair' || cue?.activity === 'backup')} /></StationModel>
    <StationModel {...model('solar', 2.83)}><Solar powered={world.powered} shadow={shadow} motion={motion(cue?.activity === 'charge')} /></StationModel>
    <StationModel {...model('greenhouse', 2.36)}><Greenhouse powered={world.powered && !conserving} cropReady={world.cropReady}
      motion={motion(cue?.activity === 'grow')} /></StationModel>
    <StationModel {...model('shelter', 2.55)}><Shelter powered={world.powered} reinforced={world.reinforced}
      adding={cue?.activity === 'reinforce'} motion={motion(cue?.activity === 'shelter')} /></StationModel>
    <StationModel {...model('lab', 2.2)}><Lab powered={world.powered && !conserving} samples={world.samples}
      scanning={cue?.activity === 'lab' && cue.station === 'lab'} /></StationModel>
    <StationModel {...model('radio', 1.89)}><RadioMast powered={world.powered} motion={motion(cue?.activity === 'radio' || cue?.activity === 'received')} /></StationModel>
    <StationModel {...model('rover', 2.05)}>
      <Platform width={2.85} depth={3.17} />
      <RoverMotion running={cue?.activity === 'rover'} reduceMotion={reduceMotion} replay={replay} cueKey={cue?.key} powered={world.powered} />
    </StationModel>
    <StationModel {...model('crew', 1.36)}>{world.crewSheltered && <Ring at={[0, .23, 0]} radius={.85} opacity={.26} />}</StationModel>
    <Crew cue={cue} sheltered={world.crewSheltered} reduceMotion={reduceMotion} helmet={helmet} focusCrew={!helmet && view.station === 'crew'} paused={paused} replay={replay} onSelect={onSelect} />
    {cue && <Effects key={cue.key} cue={cue} reduceMotion={reduceMotion} replay={replay} />}
    {taskStation && !arrival && <TaskBeacon station={taskStation} onSelect={onSelect} />}
    </>}
    {room && <><color attach="background" args={['#101727']} /><Interior room={room} landerReady={world.landerReady} avionics={avionics} paused={paused} reduced={reduceMotion} />
      {avionics && <Html center position={[0, 1.67, -2.5]} zIndexRange={[9, 8]}>{consoleContent}</Html>}
    </>}
    {arrival ? <ArrivalCamera onEnd={onArrivalEnd} /> : helmet ? <HelmetScene avionics={avionics} pilot={pilot} room={room} lamp={lamp} paused={paused} reduceMotion={reduceMotion} onFix={onFix} onStep={onStep} impacts={impacts} />
      : <Camera view={view} zoom={zoom} reduceMotion={reduceMotion} cue={cue} />}
  </Canvas>
}

export default memo(Scene)
