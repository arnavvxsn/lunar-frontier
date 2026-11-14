import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Stars } from '@react-three/drei'
import type { OrbitControls as OrbitController } from 'three-stdlib'
import { CanvasTexture, Color, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three'
import {
  Astronaut, Block, Connections, Greenhouse, Habitat, Lab, Oxygen, Platform, RadioMast, Ring, Rover, Shelter, Solar, StationModel,
} from './models'
import { stations } from './views'
import type { Cue, Position, Station, WorldState } from './views'

type Light = 'Sunlight' | 'Ridge shadow' | 'Solar alert'
type View = { station: Station | null; revision: number }
type Props = {
  view: View; cue: Cue | null; replay: number; light: Light; world: WorldState; reduceMotion: boolean
  zoom: { distance: number; revision: number }; onSelect: (station: Station) => void; onUnavailable: () => void; onReady: () => void
}

const home: Position = [15.1, 14.3, 23.4]
const center: Position = [-.45, .55, -.45]
const cameraOffset = {
  solar: [4.6, 4.7, 10.7],
  crew: [2.6, 2.35, 5.65],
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
      const target = new Vector3(x, view.station === 'radio' ? 1.7 : .95, z)
      tween.current = { target, eye: target.clone().add(new Vector3(...cameraOffset[view.station]).multiplyScalar(narrow)) }
    } else {
      const target = new Vector3(...center)
      const eye = new Vector3(...home).sub(target).multiplyScalar(narrow).add(target)
      tween.current = { target, eye }
    }
    invalidate()
  }, [view, trackingCrew, size.width, size.height, invalidate])

  useEffect(() => {
    const orbit = control.current
    if (!orbit || lastZoom.current === zoom.revision) return
    lastZoom.current = zoom.revision
    const offset = camera.position.clone().sub(orbit.target)
    offset.setLength(MathUtils.clamp(offset.length() * zoom.distance, 4, 78))
    tween.current = { target: orbit.target.clone(), eye: orbit.target.clone().add(offset) }
    invalidate()
  }, [zoom, camera, invalidate])

  useFrame((_, delta) => {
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

function LunarTerrain() {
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
      const texture = Math.sin(x * .7 + z * .46) * Math.cos(z * .92 - x * .12)
      const grit = Math.sin(index * 27.642) * Math.sin(index * .374)
      const edge = MathUtils.smoothstep(distance, 8.5, 15.5)
      const bowl = Math.max(0, 1 - Math.hypot(x - 14, z + 4) / 4)
      positions.setY(index, -.055 + edge * (texture * .47 + grit * .33 + rim * (2.7 + Math.sin(x * .31)) - bowl * 1.25))
      const weathered = Math.sin(x * .28 + z * .29) * Math.cos(z * .33)
      const shade = .27 + texture * .026 + grit * .029 + weathered * .029 + rim * .024
      color.setRGB(shade * .94, shade * .98, shade * 1.05)
      colors.push(color.r, color.g, color.b)
    }
    geometry.computeVertexNormals()
    return { geometry, colors: new Float32Array(colors) }
  }, [])

  const dust = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 192
    const ctx = canvas.getContext('2d')
    if (ctx) {
      const pixels = ctx.createImageData(canvas.width, canvas.height)
      for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
          const i = (y * canvas.width + x) * 4
          const grain = Math.sin(x * 17.29 + y * 78.2) * 18437.567
          const shade = 239 + (grain - Math.floor(grain)) * 16 - Math.sin(x * Math.PI / 16) * Math.sin(y * Math.PI / 24) * 6
          pixels.data.set([shade, shade, shade, 255], i)
        }
      }
      ctx.putImageData(pixels, 0, 0)
    }
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.wrapS = texture.wrapT = RepeatWrapping
    texture.repeat.set(38, 38)
    texture.anisotropy = 4
    return texture
  }, [])
  useEffect(() => () => dust.dispose(), [dust])

  const rocks = useMemo(() => Array.from({ length: 64 }, (_, index) => {
    const angle = index * 2.39996
    const spread = (Math.sin(index * 73.71) + 1) * .5
    const radius = 9 + spread * 10.4
    const size = .10 + (index % 7) * .042
    return { x: Math.cos(angle) * radius * 1.24, z: Math.sin(angle) * radius, size }
  }), [])

  return <>
    <mesh geometry={terrain.geometry} receiveShadow>
      <bufferAttribute attach="geometry-attributes-color" args={[terrain.colors, 3]} />
      <meshStandardMaterial map={dust} vertexColors roughness={1} />
    </mesh>
    {rocks.map(({ x, z, size }, index) => <mesh key={index} position={[x, .09, z]} rotation={[.3, index * .41, .37]} scale={[1.5, .77, .95]} castShadow>
      <dodecahedronGeometry args={[size, 0]} />
      <meshStandardMaterial color={index % 3 ? '#676c7a' : '#a09b9a'} roughness={1} />
    </mesh>)}
    <Stars radius={105} depth={16} count={650} factor={2.4} saturation={0} fade speed={0} />
  </>
}

function Crew({ cue, sheltered, reduceMotion, replay, onSelect }: {
  cue: Cue | null; sheltered: boolean; reduceMotion: boolean; replay: number; onSelect: (station: Station) => void
}) {
  const crew = useRef<Group>(null)
  const limbs = useRef<(Group | null)[]>([])
  const elapsed = useRef(0)
  const invalidate = useThree(state => state.invalidate)
  const moving = cue?.activity === 'shelter'
  const inspectingOxygen = cue?.activity === 'repair'
  const [endX, , endZ] = inspectingOxygen ? stations.oxygen.position : stations.shelter.position
  const [startX, , startZ] = stations.crew.position
  const inside = sheltered && !moving

  useEffect(() => {
    elapsed.current = 0
    if (crew.current) {
      crew.current.position.set(startX, 0, startZ)
      crew.current.visible = !inside
    }
    limbs.current.forEach(limb => { if (limb) limb.rotation.x = 0 })
    invalidate()
  }, [cue?.key, replay, inside, startX, startZ, invalidate])

  useFrame((_, delta) => {
    if ((!moving && !inspectingOxygen) || !crew.current) return
    elapsed.current = Math.min(3.2, elapsed.current + Math.min(delta, .06))
    const progress = reduceMotion ? 1 : MathUtils.smoothstep(elapsed.current, 0, 3.05)
    const path = moving
      ? MathUtils.lerp(startX, endX, progress) - 3.8 * Math.sin(progress * Math.PI)
      : MathUtils.lerp(startX, endX - .2, progress)
    crew.current.position.set(path, progress < 1 ? Math.abs(Math.sin(elapsed.current * 15)) * .09 : 0,
      MathUtils.lerp(startZ, endZ + 1.6, progress))
    crew.current.rotation.y = progress < 1 ? Math.PI : .27
    crew.current.visible = !moving || progress < 1
    limbs.current.forEach((limb, index) => {
      if (!limb) return
      const stride = index % 4 < 2 ? -.44 : .49
      limb.rotation.x = progress < 1 ? stride * Math.sin(elapsed.current * 13 + Math.floor(index / 4) * .77 + index % 2 * Math.PI) : 0
    })
    if (!reduceMotion && elapsed.current < 3.2) invalidate()
  })
  return <group ref={crew} position={stations.crew.position} visible={!inside} onClick={event => {
    if (!crew.current?.visible) return
    event.stopPropagation()
    if (event.delta < 5) onSelect(sheltered ? 'shelter' : 'crew')
  }}>
    {[[-.55, 0, -.42], [.54, 0, -.49], [-.59, 0, .47], [.49, 0, .52]].map((at, index) =>
      <group key={index} position={at as Position} rotation={[0, .26 + index * .16, 0]}><Astronaut index={index} limbs={(slot, group) => { limbs.current[index * 4 + slot] = group }} /></group>)}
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

  return <group position={[x, 0, z]}>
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

export default function Scene({ view, cue, replay, light, world, reduceMotion, zoom, onSelect, onUnavailable, onReady }: Props) {
  const shadow = light === 'Ridge shadow'
  const storm = light === 'Solar alert'
  const conserving = cue?.activity === 'conserve'
  const motion = (run: boolean) => ({ run, replay: `${cue?.key ?? ''}/${replay}`, still: reduceMotion })
  const model = (station: Station, markerRadius: number) => ({ station, markerRadius, selected: view.station === station, onSelect })
  return <Canvas frameloop="demand" dpr={[1, 1.5]} shadows camera={{ position: home, fov: 37, near: .1, far: 185 }}
    gl={{ antialias: true, powerPreference: 'low-power' }} onCreated={onReady}>
    <WatchContext onUnavailable={onUnavailable} />
    <color attach="background" args={[storm ? '#171625' : '#101621']} />
    <fog attach="fog" args={[storm ? '#1d1d2f' : '#171e2d', 35, 95]} />
    <hemisphereLight args={['#ceddff', '#696473', shadow ? 1.13 : 1.37]} />
    <directionalLight position={[-14, 12, 7]} intensity={shadow ? .65 : storm ? 1.5 : 2.37} color={shadow ? '#c7d5fa' : '#fff0d4'}
      castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-21} shadow-camera-right={21}
      shadow-camera-top={18} shadow-camera-bottom={-18} shadow-normalBias={.035} />
    <directionalLight position={[8, 5, -10]} intensity={shadow ? .48 : .61} color={storm ? '#b29de0' : '#8daae3'} />
    <LunarTerrain />
    <Connections powered={world.powered} />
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
    <Crew cue={cue} sheltered={world.crewSheltered} reduceMotion={reduceMotion} replay={replay} onSelect={onSelect} />
    {cue && <Effects key={cue.key} cue={cue} reduceMotion={reduceMotion} replay={replay} />}
    <Camera view={view} zoom={zoom} reduceMotion={reduceMotion} cue={cue} />
  </Canvas>
}
