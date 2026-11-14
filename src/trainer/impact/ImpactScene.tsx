import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Line, OrbitControls, Stars } from '@react-three/drei'
import { DoubleSide, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three'
import { MOON_GRAVITY } from './physics'
import type { Impact } from './physics'
import { craterDepthAt } from '../outpost/helmet'
import { stations } from '../outpost/views'

export type Playback = { key: number; impact: Impact; started: number; duration: number; rate: number; replay: boolean }

export function ImpactMark({ strike, y = .06, scale = 1, rimOnly = false }: { strike: Impact; y?: number; scale?: number; rimOnly?: boolean }) {
  const radius = MathUtils.clamp(strike.craterDiameter / 2 * scale, .12, 8)
  return <group position={[strike.x, y, strike.z]}>
    {!rimOnly && <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[radius, 40]} /><meshBasicMaterial color="#32313d" transparent opacity={.88} depthWrite={false} />
    </mesh>}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .018, 0]}>
      <ringGeometry args={[radius * .83, radius * 1.19, 40]} /><meshBasicMaterial color="#a39ba5" transparent opacity={.48} depthWrite={false} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .009, 0]}>
      <ringGeometry args={[radius * 1.22, radius * 1.77, 40]} /><meshBasicMaterial color="#938896" transparent opacity={.21} depthWrite={false} />
    </mesh>
  </group>
}

export function ImpactFlight({ spec, reduced, shake = true }: { spec: Playback; reduced: boolean; shake?: boolean }) {
  const meteor = useRef<Mesh>(null)
  const flash = useRef<Mesh>(null)
  const ring = useRef<Mesh>(null)
  const debris = useRef<Group>(null)
  const offset = useRef(new Vector3())
  const target = useMemo(() => new Vector3(spec.impact.x, .12, spec.impact.z), [spec.impact])
  const approach = useMemo(() => {
    const theta = MathUtils.degToRad(spec.impact.direction)
    const angle = MathUtils.degToRad(spec.impact.angle)
    return new Vector3(Math.sin(theta) * Math.cos(angle), Math.sin(angle), -Math.cos(theta) * Math.cos(angle)).multiplyScalar(26).add(target)
  }, [spec.impact, target])
  const burst = MathUtils.clamp(spec.impact.craterDiameter * .16, .32, 4.5)

  useFrame(({ camera, invalidate }) => {
    if (shake) camera.position.sub(offset.current)
    offset.current.set(0, 0, 0)
    const now = (performance.now() - spec.started) / 1000
    const t = Math.min(1, now / spec.duration)
    const after = Math.max(0, (now - spec.duration) * spec.rate)
    if (meteor.current) {
      meteor.current.visible = t < 1
      meteor.current.position.copy(approach).lerp(target, t)
      meteor.current.rotation.set(now * 1.18, now * .84, .7)
    }
    const hitting = t === 1 && after < 3.5
    if (ring.current) {
      ring.current.visible = hitting
      ring.current.scale.setScalar(1 + after * 3.2)
      const material = ring.current.material as MeshBasicMaterial
      material.opacity = Math.max(0, .62 - after * .18)
    }
    if (flash.current) {
      flash.current.visible = hitting && after < .55 && !reduced
      flash.current.scale.setScalar(burst * (.65 + after * 5))
      const material = flash.current.material as MeshBasicMaterial
      material.opacity = Math.max(0, .84 - after * 1.7)
    }
    if (debris.current) {
      debris.current.visible = hitting
      debris.current.children.forEach((piece, index) => {
        const heading = index * 2.399
        const speed = (.75 + (index % 7) / 4) * burst
        const height = Math.max(.07, (1.4 + index % 5 * .26) * after - .5 * MOON_GRAVITY * after ** 2)
        piece.position.set(Math.cos(heading) * speed * after, height, Math.sin(heading) * speed * after)
        piece.rotation.y = after + index
      })
    }
    if (shake && !reduced && hitting && after < .66) {
      offset.current.set(Math.sin(after * 38) * .06, Math.sin(after * 49) * .035, 0)
      camera.position.add(offset.current)
    }
    if (now < spec.duration + 3.5 / spec.rate) invalidate()
  })

  return <>
    <Line points={[approach, target]} color="#b9a9ff" lineWidth={1.5} dashed dashSize={.65} gapSize={.4} />
    <mesh ref={meteor}>
      <dodecahedronGeometry args={[MathUtils.clamp(spec.impact.diameter * .07, .15, 1.08), 0]} />
      <meshStandardMaterial color="#807785" roughness={1} />
    </mesh>
    <mesh ref={ring} position={[target.x, .11, target.z]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
      <ringGeometry args={[burst * .67, burst * .73, 44]} /><meshBasicMaterial color="#f5c9a5" side={DoubleSide} transparent opacity={.7} depthWrite={false} />
    </mesh>
    <mesh ref={flash} position={target} visible={false}>
      <sphereGeometry args={[1, 16, 10]} /><meshBasicMaterial color="#fff5d0" transparent opacity={.6} depthWrite={false} />
    </mesh>
    <group ref={debris} position={target} visible={false}>
      {Array.from({ length: 38 }, (_, index) => <mesh key={index}>
        <dodecahedronGeometry args={[(index % 6 + 1) * (index < 26 ? .022 : .093), 0]} />
        <meshBasicMaterial color={index % 4 === 0 ? '#ffd39a' : index < 26 ? '#777078' : '#a595a2'} transparent opacity={index < 26 ? .94 : .33} depthWrite={index < 26} />
      </mesh>)}
    </group>
  </>
}

export default function ImpactScene({ aim, craters, playback, reduced, onTarget }: {
  aim: Impact; craters: readonly Impact[]; playback: Playback | null; reduced: boolean; onTarget: (x: number, z: number) => void
}) {
  const terrain = useMemo(() => {
    const ground = new PlaneGeometry(84, 84, 126, 126)
    ground.rotateX(-Math.PI / 2)
    const vertices = ground.attributes.position
    for (let index = 0; index < vertices.count; index++) {
      const x = vertices.getX(index), z = vertices.getZ(index)
      vertices.setY(index, -craterDepthAt(x, z, craters))
    }
    ground.computeVertexNormals()
    return ground
  }, [craters])
  useEffect(() => () => terrain.dispose(), [terrain])
  return <Canvas frameloop="demand" camera={{ position: [24, 25, 30], fov: 42 }} dpr={[1, 1.5]} gl={{ antialias: true }}>
    <color attach="background" args={['#090c17']} />
    <ambientLight intensity={.8} />
    <directionalLight position={[-14, 9, 10]} intensity={2.2} color="#fee6d9" />
    <Stars radius={81} count={300} factor={2.2} />
    <mesh geometry={terrain} onClick={event => {
      if (event.delta < 5) onTarget(Math.round(MathUtils.clamp(event.point.x, -27, 27) * 10) / 10,
        Math.round(MathUtils.clamp(event.point.z, -27, 27) * 10) / 10)
    }}>
      <meshStandardMaterial color="#625f6b" roughness={1} />
    </mesh>
    {craters.length === 0 && <gridHelper args={[72, 24, '#ad9fca', '#777182']} position={[0, .009, 0]} />}
    {Object.entries(stations).filter(([id]) => id !== 'crew').map(([id, station]) => <mesh key={id} position={[station.position[0], .55, station.position[2]]}>
      <boxGeometry args={[id === 'habitat' ? 4 : 2.1, 1.05, 1.6]} />
      <meshStandardMaterial color={id === 'solar' ? '#5672b4' : id === 'greenhouse' ? '#83a284' : '#9daac6'} />
    </mesh>)}
    {craters.map(strike => <ImpactMark key={strike.id} strike={strike} rimOnly />)}
    <group position={[aim.x, .09, aim.z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[.72, .88, 36]} /><meshBasicMaterial color="#dac9ff" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[Math.min(19, aim.damageRadius), Math.min(19, aim.damageRadius) + .14, 80]} />
        <meshBasicMaterial color="#e3b288" transparent opacity={.31} depthWrite={false} /></mesh>
    </group>
    {playback && <ImpactFlight spec={playback} reduced={reduced} />}
    <OrbitControls enablePan={false} maxPolarAngle={1.45} minDistance={12} maxDistance={75} />
  </Canvas>
}
