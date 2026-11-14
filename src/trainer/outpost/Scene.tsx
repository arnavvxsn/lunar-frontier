import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, OrbitControls, Stars } from '@react-three/drei'
import type { MutableRefObject, ReactNode } from 'react'
import type { OrbitControls as OrbitController } from 'three-stdlib'
import { Color, DodecahedronGeometry, Group, IcosahedronGeometry, MathUtils, Mesh, MeshBasicMaterial, Object3D, PerspectiveCamera, PlaneGeometry, Vector3 } from 'three'
import type { InstancedMesh, Scene as ThreeScene } from 'three'
import { poseCrew, startWalk, walkTo } from './crewMotion'
import { InteriorCrew } from './InteriorCrew'
import { Guidance } from './Guidance'
import { cabinRooms, consolePosition } from './roomLayout'
import { PressureCabin } from './CabinStructure'
import { CabinEquipment, CabinLights } from './Interiors'
import { WorksiteDressing } from './SurfaceDressing'
import { lunarReflection, regolithMaps } from './materials'
import {
  Astronaut, Block, Connections, Lab, LanderChassis, Oxygen, Platform, RadioMast, Ring, Shelter, Solar, StationModel, SurfaceEquipment,
} from './models'
import { stationHeight, stations } from './views'
import { Earth, HelmetScene, SurfaceSun } from './HelmetScene'
import { craterDepthAt, naturalCraters, sunPosition, terrainHeight } from './helmet'
import type { Pilot, Room, SuitFix } from './helmet'
import { ImpactFlight, ImpactMark } from '../impact/ImpactScene'
import type { Playback } from '../impact/ImpactScene'
import type { Impact } from '../impact/physics'
import type { Dispatch } from './Dispatch'
import { ArrivalCamera, DispatchCamera } from './Arrival'
import { FieldMachines, RoverWorld } from '../rover/RoverWorld'
import type { RoverRuntime } from '../rover/RoverWorld'
import { boulders, pebbles } from '../rover/drive'
import type { RoverState } from '../rover/drive'
import type { Cue, Position, Station, WorldState } from './views'

type Light = 'Sunlight' | 'Ridge shadow' | 'Solar alert'
type View = { station: Station | null; revision: number }
const crewHomes: Position[] = [[-1.35, 0, -.43], [1.08, 0, -1.52], [2.20, 0, .56], [.15, 0, 1.62]]

type Props = {
  view: View; cue: Cue | null; replay: number; light: Light; world: WorldState; reduceMotion: boolean
  taskStation: Station | null
  tabletRaised: boolean; guided: boolean
  film: Dispatch | null
  rover: MutableRefObject<RoverRuntime>; riding: number | null; driverOccupied: boolean; onRoverUpdate: (state: RoverState) => void; onRoverSound: (name: 'impact' | 'motor', volume?: number) => void
  arrival: boolean; onArrivalEnd: () => void; avionics: boolean
  helmet: boolean; room: Room | null; night: boolean; lamp: boolean; paused: boolean
  consoleContent: ReactNode; pilot: MutableRefObject<Pilot>; onFix: (fix: SuitFix) => void; onStep: () => void; impacts: readonly Impact[]; incoming: readonly Playback[]
  zoom: { distance: number; revision: number }; onSelect: (station: Station) => void; onUnavailable: () => void; onReady: () => void
}

const home: Position = [19, 19, 27]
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
  radio: [5.35, 4.25, 7.3], drill: [6,4,8], ice: [6,4,8], samples: [6,4,8],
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
    const geometry = new PlaneGeometry(142, 142, 248, 248)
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
      const mottling = Math.sin(x * 1.92 + z * 1.14 + powdered * 1.4) * Math.cos(z * 1.59 - x * .73)
      const grit = Math.sin(index * 27.642) * Math.sin(index * .374)
      positions.setY(index, terrainHeight(x, z) - craterDepthAt(x, z, impacts))
      const weathered = Math.sin(x * .22 + z * .31) * Math.cos(z * .26)
      const trail = Math.abs(z - 2.75 - Math.sin(x * .34) * .39) < 1.14 ? .022 * (1 - MathUtils.smoothstep(Math.abs(x), 6, 10)) : 0
      const craterTone = naturalCraters.reduce((tone,c) => {
        const r = Math.hypot(x-c.x,z-c.z)/c.radius
        return tone + .044*Math.exp(-(((r-.95)/.24)**2)) - .067*Math.max(0,1-r*r)
      },0)
      const shade = .346 + powdered * .024 + mottling * .014 + grit * .015 + weathered * .044 + rim * .039 - trail + craterTone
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
      <meshStandardMaterial map={dust.diffuse} bumpMap={dust.relief} bumpScale={.029} vertexColors roughness={1} />
    </mesh>
    <BoulderField impacts={impacts} />
    <Stars radius={105} depth={16} count={650} factor={2.4} saturation={0} fade speed={0} />
  </>
}

const rockField = [boulders, pebbles]

function BoulderField({ impacts }: { impacts: readonly Impact[] }) {
  const large = useRef<InstancedMesh>(null)
  const pebbleMesh = useRef<InstancedMesh>(null)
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
  useLayoutEffect(() => {
    const transform = new Object3D()
    const tint = new Color()
    for (const [i, mesh] of [large.current, pebbleMesh.current].entries()) {
      if (!mesh) continue
      rockField[i].forEach(({ x, z, size, stretch, turn, tint: color }, index) => {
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
  }, [impacts])

  return <>
    <instancedMesh ref={large} args={[rock, undefined, boulders.length]} castShadow receiveShadow><meshStandardMaterial roughness={.97} flatShading /></instancedMesh>
    <instancedMesh ref={pebbleMesh} args={[pebble, undefined, pebbles.length]} receiveShadow><meshStandardMaterial roughness={1} flatShading /></instancedMesh>
  </>
}

function Crew({ cue, sheltered, reduceMotion, helmet, focusCrew, paused, replay, onSelect }: {
  cue: Cue | null; sheltered: boolean; reduceMotion: boolean; helmet: boolean; focusCrew: boolean; paused: boolean
  replay: number; onSelect: (station: Station) => void
}) {
  const people = useRef<(Group | null)[]>([])
  const joints = useRef<(Group | null)[][]>([[], [], [], []])
  const time = useRef(0)
  const invalidate = useThree(state => state.invalidate)
  const [bx,,bz] = stations.crew.position
  const paths = useRef(crewHomes.map(([x,,z],i)=>startWalk(bx+x,bz+z,[1.12,-.38,-.82,2.01][i])))
  const evacuating = cue?.activity === 'shelter'
  const inspecting = cue?.activity === 'repair'

  useEffect(() => {
    for(const state of paths.current) { state.corner=0;state.stop=0 }
    invalidate()
  }, [cue?.key,replay,invalidate])

  useFrame((_,delta)=>{
    const dt = paused ? 0 : Math.min(delta,.054)
    time.current+=dt
    const [sx,,sz] = stations[evacuating?'shelter':'oxygen'].position
    people.current.forEach((actor,i)=>{
      if(!actor)return
      const state=paths.current[i]
      const [ox,,oz]=crewHomes[i]
      const hx=bx+ox,hz=bz+oz
      const destination = evacuating ?
        [[-5.6-i*.25,2.25-i*.23],[-7.1-i*.19,-1.85-i*.16],[-5.42,-4.09+i*.17],[sx,sz+1.52]]
        : inspecting ? [[-5.8+i*.29,2.46],[sx-.9+i*.57,sz+1.82]]
          : [[hx+.63+Math.sin(i)*.28,hz-.5],[hx-.28,hz+.68],[hx,hz]]
      const target=destination[Math.min(state.corner,destination.length-1)]
      const finishing=state.corner>=destination.length
      if(!reduceMotion && dt && !finishing) {
        if(walkTo(state,target[0],target[1], [1.12,-.38,-.82,2.01][i],dt,evacuating?3.4:1.32,evacuating?.22:.11)) {
          state.stop+=dt
          if(state.stop>(evacuating||inspecting?.03:2.8+i*.36)){state.corner++;state.stop=0}
          if(!evacuating&&!inspecting&&state.corner>=destination.length)state.corner=0
        }
      }
      if (reduceMotion) { state.x = target[0]; state.z = target[1]; state.speed=0 }
      actor.visible = (!sheltered || evacuating) && !(evacuating && (finishing || reduceMotion))
      actor.position.set(state.x,terrainHeight(state.x,state.z)+.055+Math.abs(Math.sin(state.phase))*state.speed*.028,state.z)
      actor.rotation.y=state.yaw
      poseCrew(joints.current[i],state,time.current,i,reduceMotion,inspecting&&finishing)
    })
    if (!paused && !reduceMotion && (helmet || focusCrew || (evacuating || inspecting) && time.current < 16)) invalidate()
  })

  return <group onClick={event => {
    event.stopPropagation()
    if (event.delta < 5) onSelect('crew')
  }}>
    {crewHomes.map(([x, , z], index) => <group key={index} position={[bx + x, 0, bz + z]}
      ref={part => { people.current[index] = part }}>
      <Astronaut index={index} rig={(slot, part) => { joints.current[index][slot] = part }} />
    </group>)}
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

function applySurfaceReflections(scene: ThreeScene, shadow: boolean, inside: boolean) {
  const previous = scene.environment
  const intensity = scene.environmentIntensity
  scene.environment = lunarReflection(shadow)
  scene.environmentIntensity = inside || shadow ? .32 : .52
  return () => {
    scene.environment = previous
    scene.environmentIntensity = intensity
  }
}

function SurfaceReflections({ shadow, inside }: { shadow: boolean; inside: boolean }) {
  const { scene, invalidate } = useThree()
  useLayoutEffect(() => {
    const restore = applySurfaceReflections(scene, shadow, inside)
    invalidate()
    return restore
  }, [scene, shadow, inside, invalidate])
  return null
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
  const elevation = terrainHeight(x,z)
  const height = station === 'crew' ? 1.72 : station === 'solar' || station === 'radio' ? 4.48 : 2.75

  return <group position={[x, elevation + height * stationHeight[station], z]}>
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

function Scene({ view, cue, replay, light, world, reduceMotion, zoom, taskStation, tabletRaised, guided, onSelect, onUnavailable, onReady,
  helmet, room, night, lamp, paused, arrival, onArrivalEnd, film, rover, riding, driverOccupied, onRoverUpdate, onRoverSound, avionics, consoleContent, pilot, onFix, onStep, impacts, incoming }: Props) {
  const shadow = night || light === 'Ridge shadow'
  const storm = light === 'Solar alert'
  const conserving = cue?.activity === 'conserve'
  const motion = (run: boolean) => ({ run, replay: `${cue?.key ?? ''}/${replay}`, still: reduceMotion })
  const model = (station: Station, markerRadius: number) => ({ station, markerRadius, selected: !helmet && view.station === station, onSelect })
  const occupiedRoom = helmet && !film ? room : null
  return <Canvas frameloop="demand" dpr={[1, 2]} shadows camera={{ position: home, fov: 37, near: .1, far: 465 }}
    gl={{ antialias: true, powerPreference: 'high-performance' }} onCreated={onReady}>
    <WatchContext onUnavailable={onUnavailable} />
    <SurfaceReflections shadow={shadow} inside={!!occupiedRoom}/>
    <>
    <color attach="background" args={[helmet ? '#03050c' : storm ? '#171625' : '#101621']} />
    <fog attach="fog" args={[helmet ? '#080b14' : storm ? '#1d1d2f' : '#171e2d', arrival ? 72 : 45, 116]} />
    <hemisphereLight args={['#ceddff', '#696473', night ? .19 : shadow ? 1.04 : 1.3]} />
    <directionalLight position={sunPosition} intensity={night ? .08 : shadow ? .65 : storm ? 1.5 : 3.32} color={shadow ? '#c7d5fa' : '#fff3dc'}
      castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-30} shadow-camera-right={30}
      shadow-camera-top={24} shadow-camera-bottom={-24} shadow-camera-far={135} shadow-bias={-.00013} shadow-normalBias={.023} />
    <directionalLight position={[8, 5, -10]} intensity={night ? .13 : shadow ? .40 : .45} color={storm ? '#b29de0' : '#8daae3'} />
    <LunarTerrain impacts={impacts} />
    <Earth />
    {!shadow && <SurfaceSun />}
    {incoming.map(flight => <ImpactFlight key={flight.key} spec={flight} reduced={reduceMotion} shake={false} />)}
    {impacts.map(strike => <ImpactMark key={strike.id} strike={strike} y={terrainHeight(strike.x, strike.z) + .09} rimOnly />)}
    <Connections powered={world.powered} />
    <SurfaceEquipment powered={world.powered} />
    <WorksiteDressing active={world.powered}/>
    <StationModel {...model('lander', 2.75)}><LanderChassis ready={world.landerReady}/></StationModel>
    {cabinRooms.map(id => {
      const powered = world.powered && !(conserving && id === 'greenhouse')
      return <PressureCabin key={id} room={id} powered={powered}
        evacuation={id === 'shelter' && cue?.activity === 'shelter' && !reduceMotion ? `${cue.key}/${replay}` : undefined} onSelect={helmet ? undefined : () => onSelect(id)} selected={!helmet && view.station === id}>
        {(id !== 'habitat' || occupiedRoom === id) && <CabinEquipment room={id} powered={powered} cropReady={world.cropReady}
          cycling={cue?.activity === 'grow' && id === 'greenhouse' ? motion(true).replay : undefined}
          reduced={reduceMotion} ready={world.landerReady} reinforced={world.reinforced} samples={world.samples} avionics={avionics && occupiedRoom === id}/>}
        {occupiedRoom === id && <><CabinLights room={id} powered={powered}/>
          {(id !== 'shelter' || world.crewSheltered) && <InteriorCrew key={id} room={id} paused={paused} reduced={reduceMotion}/>}
          {id === 'lander' && avionics && <Html center position={consolePosition} zIndexRange={[9, 8]}>{consoleContent}</Html>}
        </>}
      </PressureCabin>
    })}
    <StationModel {...model('oxygen', 2.13)}><Oxygen powered={world.powered} motion={motion(cue?.activity === 'oxygen' || cue?.activity === 'repair' || cue?.activity === 'backup')} /></StationModel>
    <StationModel {...model('solar', 2.83)}><Solar powered={world.powered} shadow={shadow} motion={motion(cue?.activity === 'charge')} /></StationModel>
    <StationModel {...model('shelter', 2.55)} scaleHeight={false}><Shelter reinforced={world.reinforced} adding={cue?.activity === 'reinforce'}/></StationModel>
    <StationModel {...model('lab', 2.2)} scaleHeight={false}><Lab powered={world.powered && !conserving} samples={world.samples}
      scanning={cue?.activity === 'lab' && cue.station === 'lab'} /></StationModel>
    <StationModel {...model('radio', 1.89)}><RadioMast powered={world.powered} motion={motion(cue?.activity === 'radio' || cue?.activity === 'received')} /></StationModel>
    <group position={stations.rover.position}><Platform width={3.5} depth={4.15} /></group>
    <FieldMachines />
    <StationModel {...model('crew', 1.36)}>{world.crewSheltered && <Ring at={[0, .23, 0]} radius={.85} opacity={.26} />}</StationModel>
    <Crew cue={cue} sheltered={world.crewSheltered} reduceMotion={reduceMotion} helmet={helmet} focusCrew={!!film || !helmet && view.station === 'crew'} paused={paused && !film} replay={replay} onSelect={onSelect} />
    {cue && <Effects key={cue.key} cue={cue} reduceMotion={reduceMotion} replay={replay} />}
    {guided && taskStation && helmet && !room && !arrival && !film && <Guidance station={taskStation} rover={rover} impacts={impacts} />}
    {taskStation && !arrival && !film && (!guided || !helmet) && <TaskBeacon station={taskStation} onSelect={onSelect} />}
    </>
    <group><RoverWorld rover={rover} pilot={pilot} impacts={impacts} paused={paused} reduced={reduceMotion} riding={riding} driverOccupied={driverOccupied} lights={night} onUpdate={onRoverUpdate} onSound={onRoverSound} /></group>
    {arrival ? <ArrivalCamera onEnd={onArrivalEnd} /> : film ? <DispatchCamera key={film.kind + film.title} film={film} reduced={reduceMotion} /> : !helmet ? <Camera view={view} zoom={zoom} reduceMotion={reduceMotion} cue={cue} /> : null}
    {!arrival && <HelmetScene avionics={avionics} pilot={pilot} room={room} lamp={lamp} paused={paused} cameraHeld={!!film || !helmet} tabletRaised={tabletRaised} rover={rover} riding={riding} reduceMotion={reduceMotion} onFix={onFix} onStep={onStep} impacts={impacts} />}
  </Canvas>
}

export default memo(Scene)
