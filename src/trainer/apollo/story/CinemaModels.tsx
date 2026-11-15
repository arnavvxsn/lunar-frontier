import { useGLTF } from '@react-three/drei'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Euler, Float32BufferAttribute, MathUtils, Mesh, MeshStandardMaterial, Object3D, Vector3 } from 'three'
import type { Group, InstancedMesh, ShaderMaterial } from 'three'
import { useFrame } from '@react-three/fiber'
import lunarModule from '../../campaign/command/assets/lunar-module.glb?url'
import { finishFor, random } from '../../outpost/materials'
import { Plate, Tube } from '../../outpost/models'
import type { Position } from '../../outpost/views'

export const cinemaLmDockY = 6.33
const halfPi = Math.PI / 2
const landingGearParts = new Set([23, 24, 27, 28, 36, 37, 107, 109, 111, 119])

// The source mesh contains discrete draw groups for the cabin and the landing gear.
function isAscentPart(index: number) {
  return index < 16 || (index >= 41 && index <= 69) ||
    (index >= 84 && index <= 106) || index === 108 || (index >= 113 && index <= 118) ||
    (index >= 120 && index <= 125) || index >= 128
}

export function EagleStage({ ascent, stowed = false }: { ascent: boolean; stowed?: boolean }) {
  const { scene } = useGLTF(lunarModule, false, false)
  const [model, finishes] = useMemo(() => {
    const model = scene.clone(true)
    const finishes = new Map<MeshStandardMaterial, MeshStandardMaterial>()
    model.children[0]?.children.forEach((part, index) => {
      part.visible = isAscentPart(index) === ascent && (!stowed || !landingGearParts.has(index))
      if (!part.visible) return
      part.traverse(node => {
        if (!(node instanceof Mesh)) return
        node.castShadow = node.receiveShadow = true
        const finish = (source: MeshStandardMaterial) => {
          if (source.name !== 'blinn1SG.002') return source
          const cached = finishes.get(source)
          if (cached) return cached
          const foil = source.clone()
          Object.assign(foil, finishFor('foil'), { metalness: .53, roughness: .49, bumpScale: .015 })
          foil.color.set('#d7a452')
          finishes.set(source, foil)
          return foil
        }
        node.material = Array.isArray(node.material) ? node.material.map(finish) : finish(node.material)
      })
    })
    return [model, finishes] as const
  }, [ascent, scene, stowed])
  useEffect(() => () => finishes.forEach(finish => finish.dispose()), [finishes])

  return <>
    <primitive object={model} scale={[1.469, 1.403, 1.469]} position-y={-.145} />
    {stowed && Array.from({ length: 4 }, (_, side) => <group key={side} rotation-y={side * halfPi}>
      <Tube at={[0, 1.68, 2.66]} radius={.091} length={2.13} color="#bdb5a1" finish="alloy" turn={[-.122, 0, 0]} />
      <Tube at={[0, 2.603, 2.63]} radius={.44} end={.381} length={.1} color="#ad9060" finish="foil" turn={[halfPi, 0, 0]} />
      <Tube at={[.15, 1.47, 2.66]} radius={.034} length={1.24} color="#a7a499" finish="alloy" turn={[.07, 0, -.16]} />
      <Tube at={[-.15, 1.47, 2.66]} radius={.034} length={1.24} color="#a7a499" finish="alloy" turn={[.07, 0, .16]} />
    </group>)}
    {ascent && <group position-y={2.37}>
      <Tube at={[0, .29, 0]} radius={.29} end={.43} length={.57} color="#65584a" finish="alloy" />
      <Tube at={[0, .002, 0]} radius={.427} end={.459} length={.055} color="#282c2a" finish="alloy" />
    </group>}
  </>
}

const strutPositions = [-2.8, 2.8]
const frameSections = 13
const towerHeight = 121.31
const towerLevels = 9.08

export function LaunchSite({ time, lift, reduced, night = false }: { time: { current: number }; lift: boolean; reduced: boolean; night?: boolean }) {
  const tower = useRef<InstancedMesh>(null)
  const arms = useRef<(Group | null)[]>([])
  useFrame(() => {
    const elapsed = lift ? reduced ? 3.6 : time.current : 0
    arms.current.forEach((arm, index) => {
      if (!arm) return
      const retract = MathUtils.smootherstep(elapsed, index === 10 ? 0 : .82 + (index % 3) * .085, index === 10 ? .61 : 2.24)
      arm.rotation.y = .13 + 1.29 * retract
    })
  })
  const [struts, walkways] = useMemo(() => {
    const struts: [Vector3, Vector3, number][] = []
    const walkways: Position[] = []
    const add = (a: Position, b: Position, r: number) => struts.push([new Vector3(...a), new Vector3(...b), r])
    const legs = strutPositions.flatMap(x => strutPositions.map(z => [x, z] as const))
    legs.forEach(([x, z]) => add([x, 0, z], [x, towerHeight - 2.53, z], .49))
    for (let level = 0; level < frameSections; level++) {
      const y = 1.68 + level * towerLevels, next = y + towerLevels
      strutPositions.forEach(side => {
        add([-2.8, y, side], [2.8, y, side], .35)
        add([side, y, -2.8], [side, y, 2.8], .35)
        add([-2.8, y, side], [2.8, next, side], .21)
        add([2.8, y, side], [-2.8, next, side], .21)
        add([side, y, -2.8], [side, next, 2.8], .21)
        add([side, y, 2.8], [side, next, -2.8], .21)
      })
      walkways.push([0, y, 0])
    }
    return [struts, walkways]
  }, [])
  useLayoutEffect(() => {
    if (!tower.current) return
    const beam = new Object3D(), difference = new Vector3(), yAxis = new Vector3(0, 1, 0)
    struts.forEach(([a, b, width], index) => {
      difference.subVectors(b, a)
      const length = difference.length()
      beam.position.copy(a).addScaledVector(difference, .5)
      beam.quaternion.setFromUnitVectors(yAxis, difference.multiplyScalar(1 / length))
      beam.scale.set(width, length, width)
      beam.updateMatrix()
      tower.current!.setMatrixAt(index, beam.matrix)
    })
    tower.current.instanceMatrix.needsUpdate = true
  }, [struts])
  return <>
    <PadGround night={night} />
    <mesh position={[0, -20.83, 0]} rotation-y={Math.PI / 8} receiveShadow>
      <cylinderGeometry args={[61, 81.2, 10.8, 8]} />
      <meshStandardMaterial color="#7a827a" {...finishFor('paint')} metalness={.12} roughness={.96} />
    </mesh>
    <Plate at={[0, -14.77, -61.5]} size={[27.6, .52, 87]} turn={[.11, 0, 0]} color="#70776e" finish="paint" />
    {/* The mobile launcher has a 45 ft square exhaust opening over the flame trench. */}
    {[-1, 1].map(side => <group key={side}>
      <Plate at={[15.622 * side, -3.81, 0]} size={[17.526, 7.62, 41.148]} color="#666960" finish="alloy" radius={.1} />
      <Plate at={[0, -3.81, 13.716 * side]} size={[13.716, 7.62, 13.716]} color="#666960" finish="alloy" radius={.1} />
      {[-14, 0, 14].map(z => <Plate key={z} at={[15 * side, -10.97, z]} size={[3.65, 6.7, 3.4]} color="#595d54" finish="alloy" radius={.16} />)}
      {Array.from({ length: 15 }, (_, i) => <Plate key={i} at={[24.43 * side, -3.69, (i - 7) * 2.62]}
        size={[.18, 6.72, .16]} color={i % 3 ? '#79847e' : '#8e9789'} finish="alloy" />)}
      <group position={[31 * side, -14.01, 16]}>
        <Plate at={[0, .6, 0]} size={[9.25, 2.63, 6.8]} color="#798370" finish="paint" />
        <Plate at={[0, 2, 0]} size={[9.63, .24, 7.08]} color="#b2b7aa" finish="alloy" />
        <Plate at={[0, .62, 3.43]} size={[5.38, .65, .12]} color="#434c4c" finish="alloy" />
      </group>
    </group>)}
    <Plate at={[0, -14.89, 0]} size={[14.02, .34, 77]} color="#3e4747" finish="alloy" />
    {[32, -34].flatMap(x => [19, -31].map(z => <group key={`${x}:${z}`} position={[x, -14.4, z]}>
      <Tube at={[0, 3.3, 0]} radius={.105} end={.172} length={6.61} color="#718281" finish="alloy" />
      <Plate at={[0, 6.43, .06]} size={[1.2, .16, .108]} color="#c3cdc1" finish="alloy" />
      {[-.46, 0, .46].map(x => <mesh key={x} position={[x, 6.35, .125]}>
        <boxGeometry args={[.23, .19, .065]} /><meshBasicMaterial color="#fff0cb" />
      </mesh>)}
    </group>))}
    <group position={[-11.5, 0, -3.25]}>
      <instancedMesh ref={tower} args={[undefined, undefined, struts.length]} castShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#a74732" {...finishFor('paint')} />
      </instancedMesh>
      {walkways.map(([x, y, z], i) => <group key={y}>
        <Plate at={[x, y, z]} size={[5.7, .27, 5.7]} color="#874630" finish="alloy" />
        {(i === 1 || i > 3 && i < 11) && <group position={[2.52, y + .1, 2.22]} ref={node => { arms.current[i] = node }}>
          <Plate at={[3.25, -.65, 0]} size={[6.45, .46, 1.3]} color="#aa5642" finish="alloy" radius={.085} />
          <Plate at={[3.22, .36, -.56]} size={[6.43, .071, .079]} color="#c47353" finish="alloy" />
          <Plate at={[3.22, .36, .56]} size={[6.43, .071, .079]} color="#c47353" finish="alloy" />
          {[.33, 2.3, 4.3, 6.04].flatMap(x => [-.52, .52].map(z => <Plate key={`${x}:${z}`} at={[x, -.13, z]}
            size={[.074, .97, .074]} color="#b36650" finish="alloy" />))}
          {i === 10
            ? <Plate at={[6.2, .21, 0]} size={[1.45, 1.95, 1.99]} color="#c1ab90" finish="paint" radius={.065} />
            : <Tube at={[6.04, -.38, 0]} radius={.21} end={.16} length={.64} color="#b9b39e" finish="alloy" turn={[0, 0, halfPi]} />}
        </group>}
        <mesh position={[2.86, y + .25, -2.63]}>
          <sphereGeometry args={[.137, 8, 6]} />
          <meshBasicMaterial color={i % 3 ? '#f4d4a1' : '#ff8561'} />
        </mesh>
      </group>)}
      <Plate at={[.75, towerHeight - 1.99, 0]} size={[4.36, 1.81, 4.66]} color="#713e2d" finish="alloy" />
      <Plate at={[9.13, towerHeight - 1.29, 0]} size={[24.93, .59, 1.08]} color="#9a513a" finish="alloy" />
      {Array.from({ length: 11 }, (_, i) => <Plate key={i} at={[-.24 + i * 2.15, towerHeight -.69, 0]} size={[2.34, .129, .135]}
        turn={[0, 0, i % 2 ? .43 : -.43]} color="#ab5841" finish="alloy" />)}
      <Tube at={[.14, towerHeight + 1.14, -.43]} radius={.044} length={2.28} color="#a38d7b" finish="alloy" />
    </group>
  </>
}

function PadGround({ night }: { night: boolean }) {
  return <mesh rotation-x={-halfPi} position-y={-26.23}>
    <planeGeometry args={[2600, 2600, 1, 1]} />
    <shaderMaterial uniforms={{ night: { value: Number(night) } }}
      vertexShader={`
        varying vec3 world;
        void main(){
          vec4 p=modelMatrix*vec4(position,1.);
          world=p.xyz;
          gl_Position=projectionMatrix*viewMatrix*p;
        }`}
      fragmentShader={`
        uniform float night;
        varying vec3 world;
        float n(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float noise(vec2 p){
          vec2 g=floor(p), f=fract(p);
          f=f*f*(3.-2.*f);
          return mix(mix(n(g),n(g+vec2(1.,0.)),f.x),mix(n(g+vec2(0.,1.)),n(g+1.),f.x),f.y);
        }
        void main(){
          vec2 p=world.xz;
          float growth=noise(p*.041)*.62+noise(p*.13)*.30+noise(p*.52)*.08;
          float ditch=smoothstep(.1,1.,sin(p.y*.021+.35*sin(p.x*.017)));
          float sand=smoothstep(.42,.75,growth+(1.-ditch)*.22);
          vec3 flora=mix(vec3(.107,.145,.102),vec3(.238,.242,.155),growth);
          vec3 ground=mix(flora,vec3(.34,.323,.291),sand*.47);
          float distance=length(cameraPosition-world);
          vec3 color=mix(ground,vec3(.27,.34,.38),1.-exp(-distance*.0022));
          float pool=exp(-length(p-vec2(2.,-1.))*.026);
          color=mix(color,vec3(.009,.017,.027)+pool*vec3(.06,.058,.046),night);
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }`}
    />
  </mesh>
}

const canopyRadius = 12.65
function Canopy() {
  const panels = useMemo(() => {
    const vertices = [], colors = [], normals = []
    const pale = new Color('#ede1c9'), orange = new Color('#d76a36')
    const folds = 24, vertical = 13, radial = 6
    const globe = (angle: number, fromTop: number) => {
      const scallop = 1 - (.026 * Math.cos(angle * folds)) * fromTop ** 1.8
      const r = canopyRadius * Math.sin(fromTop * 1.36) * scallop
      return new Vector3(r * Math.cos(angle), canopyRadius * .55 * Math.cos(fromTop * 1.36), r * Math.sin(angle))
    }
    const linePositions = []
    for (let i = 0; i < folds; i++) {
      const a = i * Math.PI * 2 / folds, edge = globe(a, 1)
      linePositions.push(edge.x, edge.y, edge.z, 0, -23, 0)
      const color = Math.floor(i / 2) % 2 ? orange : pale
      for (let v = 0; v < vertical; v++) {
        for (let h = 0; h < radial; h++) {
          const s = a + h / (folds * radial) * 2 * Math.PI, end = a + (h + 1) / (folds * radial) * 2 * Math.PI
          const top = v / vertical, bottom = (v + 1) / vertical
          const points = [globe(s, top), globe(s, bottom), globe(end, bottom), globe(end, top)]
          const seam = h === 0 || h === radial - 1 ? .86 : 1
          for (const idx of [0, 1, 2, 0, 2, 3]) {
            const point = points[idx]
            vertices.push(point.x, point.y, point.z)
            colors.push(color.r * seam, color.g * seam, color.b * seam)
            const normal = new Vector3(point.x, 3.2 * point.y, point.z).normalize()
            normals.push(normal.x, normal.y, normal.z)
          }
        }
      }
    }
    const cloth = new BufferGeometry(), suspension = new BufferGeometry()
    cloth.setAttribute('position', new Float32BufferAttribute(vertices, 3))
    cloth.setAttribute('color', new Float32BufferAttribute(colors, 3))
    cloth.setAttribute('normal', new Float32BufferAttribute(normals, 3))
    suspension.setAttribute('position', new Float32BufferAttribute(linePositions, 3))
    return [cloth, suspension] as const
  }, [])
  useEffect(() => () => panels.forEach(geometry => geometry.dispose()), [panels])
  return <>
    <mesh geometry={panels[0]}>
      <meshStandardMaterial vertexColors side={DoubleSide} roughness={1} />
    </mesh>
    <lineSegments geometry={panels[1]}><lineBasicMaterial color="#d5c6a8" transparent opacity={.65} /></lineSegments>
  </>
}

const canopies: { at: Position; turn: Position }[] = [
  { at: [-15, 29, 1], turn: [-.015, 0, .21] },
  { at: [0, 38, -8], turn: [.25, 0, 0] },
  { at: [15, 29, 2], turn: [-.015, 0, -.21] },
]

export function MainParachutes({ time, reduced, collapsed = false }: { time: { current: number }; reduced: boolean; collapsed?: boolean }) {
  const assembly = useRef<Group>(null)
  const failing = useRef<Group>(null)
  const tetherEnd = useMemo(() => new Vector3(), [])
  const risers = useMemo(() => {
    const geometry = new BufferGeometry()
    const lines = canopies.flatMap(({ at, turn }) => {
      const end = new Vector3(0, -23, 0).applyEuler(new Euler(...turn)).add(new Vector3(...at))
      return [end.x, end.y, end.z, 0, 2.98, 0]
    })
    return geometry.setAttribute('position', new Float32BufferAttribute(lines, 3))
  }, [])
  useEffect(() => () => risers.dispose(), [risers])
  useFrame(() => {
    const group = assembly.current
    if (!group) return
    const t = time.current
    group.rotation.z = reduced ? 0 : .024 * Math.sin(t * 1.6)
    group.rotation.x = reduced ? 0 : .022 * Math.sin(t * 1.14)
    const canopy = failing.current
    if (!canopy) return
    const slack = reduced ? 1 : MathUtils.smootherstep(t, 1.87, 3.99)
    canopy.position.set(slack * 1.86, 38 - slack * 12.75, -8 - slack * 12.96)
    canopy.scale.set(1 - slack * .93, 1 + slack * .52, 1 - slack * .9)
    canopy.rotation.set(.25 + slack * .44, 0, slack * (.18 + .06 * Math.sin(t * 3.3)))
    canopy.updateMatrix()
    tetherEnd.set(0, -23, 0).applyMatrix4(canopy.matrix)
    const points = risers.getAttribute('position')
    points.setXYZ(2, tetherEnd.x, tetherEnd.y, tetherEnd.z)
    points.needsUpdate = true
  })
  return <group ref={assembly}>
    {canopies.map(({ at, turn }, i) => <group key={i} position={at} rotation={turn} ref={collapsed && i === 1 ? failing : undefined}><Canopy /></group>)}
    <lineSegments geometry={risers}><lineBasicMaterial color="#e4dac8" transparent opacity={.76} /></lineSegments>
  </group>
}

export function RecoveryCarrier({ amphibious = false }: { amphibious?: boolean }) {
  const hull = useMemo(() => {
    const geometry = new BoxGeometry(29, 9.8, 144, 5, 4, 22)
    const points = geometry.getAttribute('position')
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i), y = points.getY(i), z = points.getZ(i)
      const bow = MathUtils.smoothstep(z, 38, 72)
      const stern = 1 - MathUtils.smoothstep(z, -72, -53)
      points.setXYZ(i, x * (1 - .97 * bow ** 1.35 - .28 * stern) * (.82 + (y + 4.9) * .018), y + 2.45 * bow ** 2, z)
    }
    geometry.computeVertexNormals()
    return geometry
  }, [])
  useEffect(() => () => hull.dispose(), [hull])
  return <group position={[-310, -.61, -613]} rotation-y={1.09} scale={amphibious ? [1.24, 1.43, 1.28] : 1.58}>
    <mesh geometry={hull}>
      <meshStandardMaterial color="#3d5562" {...finishFor('alloy')} />
    </mesh>
    <Plate at={[0, 5.37, 4]} size={[35, .67, 136]} color="#4b5654" finish="alloy" radius={.65} />
    {!amphibious && <Plate at={[-6.1, 5.2, -12.1]} size={[29, .57, 60]} turn={[0, .118, 0]} color="#455158" finish="alloy" radius={.92} />}
    <Plate at={[0, 5.74, -4]} size={[.22, .015, 122]} color="#d8cfb9" />
    {[-1, 1].map(side => <Plate key={side} at={[side * 15.2, 5.77, 3]} size={[.095, .021, 126]} color="#e7ba66" />)}
    <group position={[13.5, 5.65, -4]}>
      <Plate at={[0, 3.14, 0]} size={[7.82, 6.1, 20]} color="#647a85" finish="alloy" radius={.45} />
      <Plate at={[-.44, 6.93, 1.85]} size={[6.3, 2.75, 10.27]} color="#71818b" finish="alloy" radius={.36} />
      <Plate at={[-.45, 7.19, 7.04]} size={[5.6, .77, .08]} color="#1e3448" finish="alloy" />
      <Tube at={[-2.2, 12.7, .19]} radius={.28} end={.19} length={12.7} color="#a0adaf" finish="alloy" />
      <Plate at={[-2.2, 16.33, .19]} size={[6.42, .13, .13]} color="#9dafb3" />
      <Plate at={[-2.2, 16.33, .19]} size={[.13, .13, 5.32]} color="#9dafb3" />
      <Tube at={[1, 9.4, -4.7]} radius={.83} end={.67} length={6.61} color="#465962" finish="alloy" />
    </group>
  </group>
}

export function RecoveryHelicopter({ time, reduced }: { time: { current: number }; reduced: boolean }) {
  const root = useRef<Group>(null), rotor = useRef<Group>(null)
  useFrame(() => {
    if (!root.current || !rotor.current) return
    const t = reduced ? 4 : time.current
    root.current.position.set(-27.5 - t * .42, 9.9 + Math.cos(t * .59) * .76, -49 + t * 1.45)
    root.current.rotation.set(-.04, -.36 - t * .019, -.08 + .029 * Math.sin(t * .73))
    rotor.current.rotation.y = t * 47
  })
  return <group ref={root}>
    <mesh scale={[1.28, 1.49, 4.3]}>
      <sphereGeometry args={[1, 28, 18]} />
      <meshStandardMaterial color="#859298" {...finishFor('alloy')} />
    </mesh>
    <mesh position={[0, .39, 2.85]} scale={[1.17, .85, 1.2]}>
      <sphereGeometry args={[1, 20, 14]} />
      <meshPhysicalMaterial color="#314c5d" roughness={.24} metalness={.34} />
    </mesh>
    <Plate at={[0, .35, -4.96]} size={[.83, .92, 5.07]} turn={[.11, 0, 0]} color="#748793" finish="alloy" radius={.18} />
    <Plate at={[0, 1.04, -7.2]} size={[.22, 2.56, 1.52]} turn={[-.35, 0, 0]} color="#7b969e" finish="alloy" radius={.08} />
    {[-1, 1].map(side => <group key={side}>
      <Plate at={[1.23 * side, -.83, -1.54]} size={[1.67, .42, 1.39]} turn={[0, 0, -.23 * side]} color="#909d9e" finish="alloy" radius={.09} />
      <Tube at={[1.85 * side, -.98, -1.6]} radius={.37} length={1.57} turn={[halfPi, 0, 0]} color="#748992" finish="alloy" />
    </group>)}
    <Tube at={[0, 1.85, -.09]} radius={.09} length={.91} color="#3a4347" finish="alloy" />
    <group ref={rotor} position={[0, 2.28, -.09]}>
      {Array.from({ length: 5 }, (_, i) => <group key={i} rotation-y={i * Math.PI * 2 / 5}>
        <Plate at={[3.05, 0, 0]} size={[6.12, .035, .265]} color="#53646d" />
      </group>)}
    </group>
  </group>
}

export function SplashSpray({ time, reduced }: { time: { current: number }; reduced: boolean }) {
  const pointsRef = useRef<BufferAttribute>(null)
  const seeds = useMemo(() => {
    const rng = random(904)
    return Array.from({ length: 132 }, () => [rng() * Math.PI * 2, .7 + rng() * 6, .64 + rng() * 4, rng() * .21])
  }, [])
  useFrame(() => {
    if (!pointsRef.current) return
    seeds.forEach(([direction, radial, height, delay], i) => {
      const t = Math.max(0, (reduced ? 6.29 : time.current) - 5.86 - delay)
      const radius = 1.56 + radial * t
      const y = t ? Math.max(-3, height * t - 3.35 * t ** 2) : -3
      pointsRef.current!.setXYZ(i, Math.cos(direction) * radius, y, Math.sin(direction) * radius)
    })
    pointsRef.current.needsUpdate = true
  })
  return <points frustumCulled={false}>
    <bufferGeometry><bufferAttribute ref={pointsRef} attach="attributes-position" args={[new Float32Array(seeds.length * 3), 3]} /></bufferGeometry>
    <pointsMaterial color="#d1e9ed" size={.069} transparent opacity={.78} />
  </points>
}

export function Ocean({ time, recovery, reduced }: { time: { current: number }; recovery: boolean; reduced: boolean }) {
  const material = useRef<ShaderMaterial>(null)
  const uniforms = useMemo(() => ({ time: { value: 0 }, splash: { value: recovery ? 1 : 0 } }), [recovery])
  useFrame(() => {
    if (!material.current) return
    material.current.uniforms.time.value = reduced ? 6.4 : time.current
  })
  return <mesh rotation-x={-halfPi} position-y={-.42}>
    <planeGeometry args={[1600, 1600, 75, 75]} />
    <shaderMaterial ref={material} uniforms={uniforms}
      vertexShader={`
        uniform float time;
        varying vec3 world;
        void main() {
          vec4 p = modelMatrix * vec4(position, 1.);
          p.y += sin(p.x*.21+p.z*.18-time*1.29)*.13;
          p.y += sin(p.z*.147-p.x*.169+time*.63)*.28;
          world = p.xyz;
          gl_Position = projectionMatrix * viewMatrix * p;
        }`}
      fragmentShader={`
        uniform float time, splash;
        varying vec3 world;
        void main() {
          vec2 p=world.xz;
          vec3 n=normalize(vec3(
            .18*cos(p.x*1.18 + p.y*.78-time*1.13)+.10*sin(p.x*4.3+p.y*1.9+time),
            1.,
            .095*sin(p.y*2.11+p.x*.51+time*.96)+.11*cos(p.y*.65-p.x*.76-time*.9)));
          vec3 look=normalize(cameraPosition-world);
          vec3 sun=normalize(vec3(-.82,.156,-.4));
          float glint=pow(max(0.,dot(reflect(-sun,n),look)),31.);
          float grazing=pow(1.-max(0.,dot(n,look)),4.5);
          float distance=length(cameraPosition-world);
          vec3 sea=mix(vec3(.023,.105,.177),vec3(.201,.386,.482),grazing*.79);
          sea+=vec3(.60,.39,.21)*glint*.55;
          float r=length(p);
          float pulse=max(0., time-5.85);
          float spray=exp(-abs(r-(1.9+pulse*4.9))*1.7)*min(1.,pulse*8.)*exp(-pulse*.27);
          float wake=exp(-abs(r-2.25)*2.3)*splash;
          sea=mix(sea,vec3(.52,.69,.73),max(spray,wake*.65)*(.6+.4*sin(p.y*3.4+p.x*2.76-time)));
          sea=mix(sea,vec3(.29,.414,.475),1.-exp(-distance*.0048));
          gl_FragColor=vec4(sea,1.);
          #include <colorspace_fragment>
        }`}
    />
  </mesh>
}

export function WakeLines({ time }: { time: { current: number } }) {
  const geometries = useMemo(() => {
    const count = 17
    const rng = random(2554)
    return Array.from({ length: count }, (_, i) => {
      const a = i * Math.PI * 2 / count
      const startRadius = 1.84
      const length = 4.1 + rng() * 5.1
      const path = new CatmullRomCurve3([
        new Vector3(Math.cos(a) * startRadius, 0, Math.sin(a) * startRadius),
        new Vector3(Math.cos(a) * (startRadius * 1.55), length * .19, Math.sin(a) * (startRadius * 1.55)),
        new Vector3(Math.cos(a) * (startRadius * 1.9), length * .53, Math.sin(a) * (startRadius * 1.9)),
        new Vector3(Math.cos(a) * (startRadius * 2.1), length, Math.sin(a) * (startRadius * 2.1)),
      ])
      const samples = path.getPoints(24)
      return new BufferGeometry().setFromPoints(samples.slice(0, -1).flatMap((point, step) => [point, samples[step + 1]]))
    })
  }, [])
  const group = useRef<Group>(null)
  useEffect(() => () => geometries.forEach(geometry => geometry.dispose()), [geometries])
  useFrame(() => {
    if (!group.current) return
    group.current.scale.y = .8 + Math.sin(time.current * 18.2) * .18
    group.current.rotation.y = time.current * .25
  })
  return <group ref={group}>
    {geometries.map((geometry, i) => <lineSegments key={i} geometry={geometry}>
      <lineBasicMaterial color={i % 3 ? '#ef9a4b' : '#ffecd1'} transparent opacity={i % 3 ? .55 : .75} depthWrite={false} />
    </lineSegments>)}
  </group>
}
