import { useGLTF } from '@react-three/drei'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, MathUtils, Mesh, MeshStandardMaterial, Object3D, Vector3 } from 'three'
import type { Group, InstancedMesh, ShaderMaterial } from 'three'
import { useFrame } from '@react-three/fiber'
import lunarModule from '../../campaign/command/assets/lunar-module.glb?url'
import { apolloGround } from '../flight'
import { finishFor, random, regolithMaps } from '../../outpost/materials'
import { Plate, Tube } from '../../outpost/models'
import type { Position } from '../../outpost/views'

export const cinemaLmDockY = 6.33
const halfPi = Math.PI / 2

// The source mesh contains discrete draw groups for the cabin and the landing gear.
function isAscentPart(index: number) {
  return index < 16 || (index >= 41 && index <= 69) ||
    (index >= 84 && index <= 106) || index === 108 || (index >= 113 && index <= 118) ||
    (index >= 120 && index <= 125) || index >= 128
}

export function EagleStage({ ascent }: { ascent: boolean }) {
  const { scene } = useGLTF(lunarModule, false, false)
  const [model, finishes] = useMemo(() => {
    const model = scene.clone(true)
    const finishes = new Map<MeshStandardMaterial, MeshStandardMaterial>()
    model.children[0]?.children.forEach((part, index) => {
      part.visible = isAscentPart(index) === ascent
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
  }, [ascent, scene])
  useEffect(() => () => finishes.forEach(finish => finish.dispose()), [finishes])

  return <>
    <primitive object={model} scale={[1.469, 1.403, 1.469]} position-y={-.145} />
    {ascent && <group position-y={2.37}>
      <Tube at={[0, .29, 0]} radius={.29} end={.43} length={.57} color="#65584a" finish="alloy" />
      <Tube at={[0, .002, 0]} radius={.427} end={.459} length={.055} color="#282c2a" finish="alloy" />
    </group>}
  </>
}

export function CinemaGround({ origin, precision }: { origin: Position; precision: number }) {
  const geometry = useMemo(() => {
    const extent = 118
    const floor = apolloGround(origin[0], origin[2])
    const mesh = new BufferGeometry()
    const row = precision + 1
    const vertices = [], uv = [], indices = [], colors = []
    const rng = random(2219)
    const grain = new Color()
    for (let zi = 0; zi < row; zi++) {
      for (let xi = 0; xi < row; xi++) {
        const x = (xi / precision - .5) * extent, z = (zi / precision - .5) * extent
        const worldX = origin[0] + x, worldZ = origin[2] + z
        const nearEagle = MathUtils.smoothstep(Math.hypot(x, z), 4.5, 7.8)
        const ripple = apolloGround(worldX, worldZ) - floor
        const detail = .078 * (Math.sin(x * 3.48 + z * 1.2) + Math.sin(z * 5.08 - x * .562))
        vertices.push(x, (ripple + detail) * nearEagle, z)
        uv.push(x / extent + .5, z / extent + .5)
        grain.setRGB(.71, .66, .59).multiplyScalar(.84 + .16 * Math.sin(x * .27 + z * .106) + rng() * .13)
        colors.push(grain.r, grain.g, grain.b)
        if (xi === precision || zi === precision) continue
        const point = zi * row + xi
        indices.push(point, point + row, point + 1, point + 1, point + row, point + row + 1)
      }
    }
    mesh.setAttribute('position', new Float32BufferAttribute(vertices, 3))
    mesh.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    mesh.setAttribute('color', new Float32BufferAttribute(colors, 3))
    mesh.setIndex(indices)
    mesh.computeVertexNormals()
    return mesh
  }, [origin, precision])
  useEffect(() => () => geometry.dispose(), [geometry])
  const surfaceMaps = useMemo(regolithMaps, [])
  useEffect(() => () => {
    surfaceMaps.diffuse.dispose()
    surfaceMaps.relief.dispose()
  }, [surfaceMaps])
  return <>
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors map={surfaceMaps.diffuse} bumpMap={surfaceMaps.relief} bumpScale={.11} roughness={.97} />
    </mesh>
    <mesh position-y={-.32} rotation-x={-halfPi} receiveShadow>
      <ringGeometry args={[59, 430, 80]} />
      <meshStandardMaterial color="#706963" roughness={1} />
    </mesh>
    <CinemaRocks origin={origin} count={precision * 3} />
  </>
}

function CinemaRocks({ origin, count }: { origin: Position; count: number }) {
  const rock = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    if (!rock.current) return
    const object = new Object3D()
    const rng = random(181108)
    const color = new Color()
    const floor = apolloGround(origin[0], origin[2])
    for (let step = 0; step < count; step++) {
      const angle = 2 * Math.PI * rng()
      const range = 5.1 + rng() ** 1.7 * 49
      const x = range * Math.sin(angle), z = range * Math.cos(angle)
      const size = .045 + rng() ** 5 * .49
      object.position.set(x, apolloGround(origin[0] + x, origin[2] + z) - floor + size * .24, z)
      object.rotation.set(.9 * rng(), 6.28 * rng(), .6 * rng())
      object.scale.set(size * (1.14 + .7 * rng()), size * (.46 + .8 * rng()), size)
      object.updateMatrix()
      rock.current.setMatrixAt(step, object.matrix)
      color.setRGB(.33, .29, .25).multiplyScalar(.69 + rng() * .56)
      rock.current.setColorAt(step, color)
    }
    rock.current.instanceMatrix.needsUpdate = true
    if (rock.current.instanceColor) rock.current.instanceColor.needsUpdate = true
  }, [count, origin])
  return <instancedMesh ref={rock} args={[undefined, undefined, count]} castShadow receiveShadow>
    <dodecahedronGeometry args={[1, 0]} />
    <meshStandardMaterial roughness={1} />
  </instancedMesh>
}

const strutPositions = [-2.8, 2.8]
const frameSections = 12

export function LaunchSite() {
  const tower = useRef<InstancedMesh>(null)
  const [struts, walkways] = useMemo(() => {
    const struts: [Vector3, Vector3, number][] = []
    const walkways: Position[] = []
    const add = (a: Position, b: Position, r: number) => struts.push([new Vector3(...a), new Vector3(...b), r])
    const legs = strutPositions.flatMap(x => strutPositions.map(z => [x, z] as const))
    legs.forEach(([x, z]) => add([x, 0, z], [x, 116.5, z], .49))
    for (let level = 0; level < frameSections; level++) {
      const y = 2.8 + level * 9.42, next = y + 9.42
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
    <mesh rotation-x={-halfPi} position-y={-2.15} receiveShadow>
      <planeGeometry args={[1200, 1200]} />
      <meshStandardMaterial color="#6c7569" roughness={1} />
    </mesh>
    <mesh rotation-x={-halfPi} position={[0, -1.98, 51]} receiveShadow>
      <planeGeometry args={[19, 143]} />
      <meshStandardMaterial color="#838782" {...finishFor('paint')} roughness={.95} />
    </mesh>
    <Plate at={[0, -1.05, 0]} size={[53, 2.1, 45]} color="#71716a" finish="alloy" radius={.4} />
    <Plate at={[0, -.24, 0]} size={[19, .35, 24]} color="#5c6666" finish="alloy" radius={.17} />
    {[-1, 1].map(side => <group key={side} position={[31 * side, -1, 16]}>
      <Plate at={[0, .6, 0]} size={[9.25, 2.63, 6.8]} color="#798370" finish="paint" />
      <Plate at={[0, 2, 0]} size={[9.63, .24, 7.08]} color="#b2b7aa" finish="alloy" />
      <Plate at={[0, .62, 3.43]} size={[5.38, .65, .12]} color="#434c4c" finish="alloy" />
    </group>)}
    <group position={[-11.5, 0, -3.25]}>
      <instancedMesh ref={tower} args={[undefined, undefined, struts.length]} castShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#a4543e" {...finishFor('paint')} />
      </instancedMesh>
      {walkways.map(([x, y, z], i) => <group key={y}>
        <Plate at={[x, y, z]} size={[5.7, .27, 5.7]} color="#874630" finish="alloy" />
        {i > 2 && i < 10 && <>
          <Plate at={[4.21, y - .43, .96]} size={[3.77, .46, 1.17]} color="#a65c41" finish="alloy" />
          <Plate at={[4.35, y + .62, 1.51]} size={[4.05, .055, .062]} color="#b36d52" finish="alloy" />
        </>}
        <mesh position={[2.86, y + .25, -2.63]}>
          <sphereGeometry args={[.137, 8, 6]} />
          <meshBasicMaterial color={i % 3 ? '#f4d4a1' : '#ff8561'} />
        </mesh>
      </group>)}
      <Plate at={[3.64, 97.2, .49]} size={[5.4, 2.25, 2.3]} color="#ac8c74" finish="paint" />
      <Plate at={[6.24, 97.5, .54]} size={[.3, .78, 1.04]} color="#474e46" finish="alloy" />
    </group>
  </>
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

const canopyPositions: Position[] = [[-15, 29, 1], [0, 38, -8], [15, 29, 2]]
export function MainParachutes({ time, reduced }: { time: { current: number }; reduced: boolean }) {
  const assembly = useRef<Group>(null)
  const risers = useMemo(() => new BufferGeometry().setAttribute('position', new Float32BufferAttribute(
    canopyPositions.flatMap(([x, y, z]) => [x * .77, y - 22.4, z * .77, 0, 2.98, 0]), 3,
  )), [])
  useEffect(() => () => risers.dispose(), [risers])
  useFrame(() => {
    const group = assembly.current
    if (!group) return
    const t = time.current
    group.rotation.z = reduced ? 0 : .024 * Math.sin(t * 1.6)
    group.rotation.x = reduced ? 0 : .022 * Math.sin(t * 1.14)
  })
  return <group ref={assembly}>
    {canopyPositions.map(([x, y, z], i) => <group key={i} position={[x, y, z]} rotation={[i === 1 ? .25 : -.015, 0, -.21 * Math.sign(x)]}>
      <Canopy />
    </group>)}
    <lineSegments geometry={risers}><lineBasicMaterial color="#e4dac8" transparent opacity={.76} /></lineSegments>
  </group>
}

export function RecoveryCarrier() {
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
  return <group position={[61, 3.2, -164]} rotation-y={-.61}>
    <mesh geometry={hull}>
      <meshStandardMaterial color="#3d5562" {...finishFor('alloy')} />
    </mesh>
    <Plate at={[0, 5.37, 4]} size={[35, .67, 136]} color="#4b5654" finish="alloy" radius={.65} />
    <Plate at={[-6.1, 5.2, -12.1]} size={[29, .57, 60]} turn={[0, .118, 0]} color="#455158" finish="alloy" radius={.92} />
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
    root.current.position.set(-42 + t * 3.65, 23.6 + Math.cos(t * .59) * 1.82, -45 + t * 1.18)
    root.current.rotation.set(-.04, 1.89 - t * .018, -.08 + .029 * Math.sin(t * .73))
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

export function WakeLines({ time, phase }: { time: { current: number }; phase: 'entry' | 'engine' }) {
  const geometries = useMemo(() => {
    const count = phase === 'entry' ? 17 : 9
    const rng = random(2554)
    return Array.from({ length: count }, (_, i) => {
      const a = i * Math.PI * 2 / count
      const startRadius = phase === 'entry' ? 1.84 : .34
      const length = (phase === 'entry' ? 4.1 : 2.8) + rng() * 5.1
      const path = new CatmullRomCurve3([
        new Vector3(Math.cos(a) * startRadius, 0, Math.sin(a) * startRadius),
        new Vector3(Math.cos(a) * (startRadius * 1.55), length * .19, Math.sin(a) * (startRadius * 1.55)),
        new Vector3(Math.cos(a) * (startRadius * 1.9), length * .53, Math.sin(a) * (startRadius * 1.9)),
        new Vector3(Math.cos(a) * (startRadius * 2.1), length, Math.sin(a) * (startRadius * 2.1)),
      ])
      const samples = path.getPoints(24)
      return new BufferGeometry().setFromPoints(samples.slice(0, -1).flatMap((point, step) => [point, samples[step + 1]]))
    })
  }, [phase])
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
