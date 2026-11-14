import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import type { MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Stars } from '@react-three/drei'
import { Color, MathUtils, Object3D, PlaneGeometry, Vector3 } from 'three'
import type { Group, InstancedMesh } from 'three'
import { Block, Decal, Plate, Tube } from '../outpost/models'
import { Cable, Display, Fittings } from '../outpost/hardware'
import { random, regolithMaps } from '../outpost/materials'
import { apolloGround, landingZone, stepFlight, westCrater } from './flight'
import type { Descent, Inputs } from './flight'

export type ApolloStage = 'approach' | 'alarm' | 'manual' | 'touchdown' | 'loss'

function LandingSite() {
  const rocks = useRef<InstancedMesh>(null)
  const count = 180
  const maps = useMemo(() => regolithMaps(), [])
  useEffect(() => () => { maps.diffuse.dispose(); maps.relief.dispose() }, [maps])
  const surface = useMemo(() => {
    const mesh = new PlaneGeometry(250, 196, 125, 98).rotateX(-Math.PI / 2).translate(0, 0, -37)
    const points = mesh.attributes.position
    const color = new Float32Array(points.count * 3)
    const fill = new Color()
    const next = random(193)
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i), z = points.getZ(i)
      points.setY(i, apolloGround(x, z))
      const tint = .31 + .035 * Math.sin(x * .14 + z * .08) + next() * .073
      fill.setRGB(tint * 1.03, tint * 1.01, tint).toArray(color, i * 3)
    }
    mesh.computeVertexNormals()
    return { mesh, color }
  }, [])
  useEffect(() => () => surface.mesh.dispose(), [surface])
  useLayoutEffect(() => {
    if (!rocks.current) return
    const object = new Object3D(), next = random(711), color = new Color()
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4, distance = 3 + next() * (i < 86 ? 20 : 82)
      const x = Math.cos(angle) * distance, z = westCrater.z + Math.sin(angle) * distance
      const clear = Math.hypot(x - landingZone.x, z - landingZone.z) < landingZone.radius + .9
      const size = clear ? .05 : .15 + next() ** 2 * (i < 86 ? 2.55 : .77)
      object.position.set(x, apolloGround(x, z) + size * .33, z)
      object.scale.set(size * 1.29, size * .85, size)
      object.rotation.set(.5, next() * 6.28, .4)
      object.updateMatrix()
      rocks.current.setMatrixAt(i, object.matrix)
      rocks.current.setColorAt(i, color.set(i % 2 ? '#8a867d' : '#a6a195'))
    }
    rocks.current.instanceMatrix.needsUpdate = true
    if (rocks.current.instanceColor) rocks.current.instanceColor.needsUpdate = true
    rocks.current.computeBoundingSphere()
  }, [])

  return <>
    <mesh geometry={surface.mesh} receiveShadow>
      <bufferAttribute attach="geometry-attributes-color" args={[surface.color, 3]} />
      <meshStandardMaterial map={maps.diffuse} bumpMap={maps.relief} bumpScale={.036} vertexColors roughness={1} />
    </mesh>
    <instancedMesh ref={rocks} args={[undefined, undefined, count]} castShadow><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial roughness={1} /></instancedMesh>
  </>
}

function Eagle({ landed }: { landed: boolean }) {
  const gold = '#bc874a', foil = '#785334', alloy = '#abb0a8'
  return <group>
    <Tube at={[0, .74, 0]} radius={.61} end={.83} length={.52} color="#454847" finish="alloy" />
    <Plate at={[0, 1.19, 0]} size={[2.72, .88, 2.52]} color={gold} radius={.19} finish="foil" />
    {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((angle, index) => <group key={angle} rotation={[0, angle, 0]}>
      <Fittings pieces={[-.651,.651].flatMap(x=>[.91,1.13,1.35].map(y=>({
        at:[x,y,1.365],size:[.065,.041,.032],color:'#b29360',
      })))}/>
      <Plate at={[0,1.482,1.26]} size={[1.653,.071,.14]} color="#baa788" finish="foil"/>
      <Plate at={[0, 1.12, 1.263]} size={[1.61, .63, .18]} color={index % 2 ? gold : foil} finish="foil" />
      <Tube at={[0, .64, 1.824]} radius={.064} length={1.91} turn={[-1.12, 0, 0]} color={alloy} finish="alloy" />
      <Tube at={[0, .72, 1.65]} radius={.099} length={.72} turn={[-1.12, 0, 0]} color="#535e5a" finish="alloy" />
      <Tube at={[0, .14, 2.627]} radius={.39} end={.47} length={.13} color={gold} finish="foil" />
      {[-1, 1].map(side => <Cable key={side} points={[[side * .65, 1.22, 1.06], [side * .37, .82, 1.59], [.1 * side, .23, 2.58]]} radius={.036} color={alloy} />)}
    </group>)}
    <Plate at={[0, 2.21, -.16]} size={[2.13, 1.7, 1.77]} color="#a2a8a5" radius={.24} finish="alloy" />
    <Plate at={[0, 2.292, .64]} size={[1.95, 1.37, .45]} color="#282d2d" radius={.17} />
    <Plate at={[0, 2.83, .33]} size={[1.69, .38, 1.26]} color="#90928a" radius={.145} turn={[.22, 0, 0]} finish="alloy" />
    {[-1, 1].map(side => <group key={side}>
      <Plate at={[side * .48, 2.54, .891]} size={[.63, .43, .1]} color="#717871" turn={[-.12, side * .16, side * .26]} />
      <Plate at={[side * .48, 2.54, .951]} size={[.48, .301, .038]} color="#223937" turn={[-.12, side * .16, side * .26]} />
      <Plate at={[side * 1.24, 2.02, -.26]} size={[.44, .46, .54]} color="#747b74" radius={.047} />
      {[-.453, -.069].map(z => <Tube key={z} at={[side * 1.48, 2.05, z]} radius={.089} end={.051} length={.15} turn={[0, 0, Math.PI / 2]} color="#252d2d" />)}
    </group>)}
    <Plate at={[0, 1.862, .894]} size={[.586, .65, .097]} color="#81867a" />
    <Decal at={[0, 1.84, .954]} size={[.42, .15]} title="EAGLE" subtitle="APOLLO 11 · LM–5" />
    <Fittings color="#b3ae9a" pieces={Array.from({ length: 8 }, (_, i) => ({ at: [0, .204 + i * .168, 2.36 - i * .177], size: [.51, .047, .043] }))} />
    {[-.245, .245].map(x => <Tube key={x} at={[x, .81, 1.734]} radius={.032} length={1.81} turn={[-.72, 0, 0]} color="#aead9b" />)}
    <Tube at={[-.45, 3.32, .26]} radius={.027} length={.85} color={alloy} />
    <Tube at={[.41, 3.21, -.255]} radius={.3} end={.143} length={.105} turn={[.28, 0, -.34]} color="#8e988e" finish="alloy" />
    {landed && <Block at={[0, 2.156, .957]} size={[.13, .04, .023]} color="#a5d4a3" glow="#84c581" />}
  </group>
}

function EagleCockpit({ alarm }: { alarm: boolean }) {
  return <group position={[0, 0, -.91]}>
    <Plate at={[0, -.424, .12]} size={[1.63, .29, .21]} color="#4c514b" radius={.024} />
    <Plate at={[0, .402, .13]} size={[1.51, .07, .11]} color="#8e8b77" />
    {[-1, 1].map(side => <group key={side}>
      <Plate at={[side * .604, .025, .085]} size={[.066, .806, .127]} color="#6c756b" turn={[0, 0, side * .266]} />
      <Fittings pieces={Array.from({length:8},(_,i)=>({at:[side*(.521 + (i%4)*.067),-.312-Math.floor(i/4)*.065,.228],size:[.037,.037,.022],color:i%3?'#9c9c82':'#b18957'}))}/>
      <Plate at={[side * .698, -.21, .103]} size={[.26, .21, .2]} color="#5e645c" />
      <Block at={[side * .68, -.167, .225]} size={[.054, .026, .023]} color={alarm ? '#ea8854' : '#a6bd82'} glow={alarm ? '#dd5a2c' : '#9dbb75'} />
      {[-.05, 0, .05].map(x => <Block key={x} at={[side * .7 + x, -.241, .209]} size={[.027, .04, .023]} color="#bcb39b" />)}
    </group>)}
    <Plate at={[0, -.292, .239]} size={[.29, .194, .057]} color="#2d3f3a" radius={.021} />
    <Fittings pieces={Array.from({ length: 15 }, (_, i) => ({ at: [(i % 5 - 2) * .046, -.28 - Math.floor(i / 5) * .045, .275], size: [.028, .025, .017], color: i < 5 ? '#abc899' : '#8f9581' }))} />
    <Display at={[-.27, -.337, .244]} size={[.285, .144]} label="EAGLE / LM-5" value={alarm ? '1202' : 'P66'} tint={alarm ? '#ff9c5b' : '#b7c988'} />
    <Display at={[.27, -.337, .244]} size={[.285, .144]} label="LANDING RADAR" value="GUIDANCE OK" tint="#b7c988" />
  </group>
}

function FlightView({ stage, flight, controls, paused, reduced, onSnapshot }: {
  stage: ApolloStage; flight: MutableRefObject<Descent>; controls: MutableRefObject<Inputs>; paused: boolean; reduced: boolean; onSnapshot: (flight: Descent) => void
}) {
  const eagle = useRef<Group>(null)
  const cockpit = useRef<Group>(null)
  const elapsed = useRef(0)
  const sent = useRef(0)
  const eye = useMemo(() => new Vector3(), [])
  const target = useMemo(() => new Vector3(), [])
  const offset = useMemo(() => new Vector3(), [])
  useFrame(({ camera, invalidate }, delta) => {
    const run = flight.current
    const dt = Math.min(.085, delta)
    if (stage === 'manual' && !paused) {
      for (let rest = dt; rest > .0001; rest -= .016) stepFlight(run, controls.current, Math.min(.016, rest))
      sent.current += dt
      if (sent.current > .11 || run.result) { sent.current = 0; onSnapshot({ ...run }) }
    }
    const interior = stage === 'manual' || stage === 'alarm'
    const clock = reduced ? 2 : elapsed.current
    if (eagle.current) {
      eagle.current.visible = !interior
      const approach = stage === 'approach'
      eagle.current.position.set(approach ? -3 : run.x, approach ? 19 - 2 * MathUtils.smoothstep(clock, 0, 5) : apolloGround(run.x, run.z), approach ? -9 - clock * .6 : run.z)
      eagle.current.rotation.set(0, -.47, stage === 'loss' && run.result === 'crashed' ? .34 : 0)
    }
    if (interior) {
      camera.position.set(run.x, run.height + 2.4, run.z + .24)
      camera.rotation.set((stage === 'alarm' ? -.39 : -.435) + MathUtils.clamp(run.vertical * .025, -.14, .05), MathUtils.clamp(-run.vx * .018, -.09, .09), reduced ? 0 : MathUtils.clamp(run.vx * -.018, -.09, .09), 'YXZ')
    } else {
      const angle = .6 + Math.min(clock, 7) * .13
      if (stage === 'approach') target.set(-3, 18, -9 - clock * .6)
      else target.set(run.x, apolloGround(run.x, run.z) + 1.3, run.z)
      eye.copy(target).add(offset.set(Math.sin(angle) * 13, stage === 'approach' ? 6 : 4, Math.cos(angle) * 13))
      camera.position.copy(eye)
      camera.lookAt(target)
    }
    if (cockpit.current) {
      cockpit.current.visible = interior
      cockpit.current.position.copy(camera.position)
      cockpit.current.quaternion.copy(camera.quaternion)
    }
    elapsed.current += dt
    if (stage === 'manual' ? !paused : !reduced && elapsed.current < 7.1) invalidate()
  })
  return <>
    <group ref={eagle}><Eagle landed={stage === 'touchdown'} /></group>
    <group ref={cockpit}><EagleCockpit alarm={stage === 'alarm'} /></group>
  </>
}

export default function ApolloScene(props: Parameters<typeof FlightView>[0]) {
  return <Canvas dpr={[1, 1.6]} shadows frameloop="demand" camera={{ fov: 57, near: .07, far: 310 }} gl={{ powerPreference: 'high-performance' }}>
    <color attach="background" args={['#02050b']} />
    <hemisphereLight args={['#bbcadf', '#73675a', 1.12]} />
    <directionalLight position={[38, 28, -52]} intensity={2.7} color="#ffe7bf" castShadow shadow-mapSize={[1024, 1024]}
      shadow-camera-left={-28} shadow-camera-right={28} shadow-camera-top={31} shadow-camera-bottom={-31} shadow-normalBias={.045} />
    <Stars radius={165} depth={15} count={750} factor={2.2} fade speed={0} />
    <LandingSite />
    <FlightView key={props.stage} {...props} />
  </Canvas>
}
