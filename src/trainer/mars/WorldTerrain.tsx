import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BackSide, BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, IcosahedronGeometry, MathUtils,
  Object3D, PlaneGeometry, RepeatWrapping, SRGBColorSpace, Vector3,
} from 'three'
import type { Group, ShaderMaterial } from 'three'
import { groundAt, habitat, stations } from './marsConfig'

function seedRandom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

const fract = (a: number) => a - Math.floor(a)
const scalarNoise = (x: number, z: number) => fract(Math.sin(x * 71.4135 + z * 121.6984) * 43758.5453)

function softNoise(x: number, z: number) {
  const ix = Math.floor(x), iz = Math.floor(z)
  const sx = MathUtils.smoothstep(x - ix, 0, 1), sz = MathUtils.smoothstep(z - iz, 0, 1)
  return MathUtils.lerp(
    MathUtils.lerp(scalarNoise(ix, iz), scalarNoise(ix + 1, iz), sx),
    MathUtils.lerp(scalarNoise(ix, iz + 1), scalarNoise(ix + 1, iz + 1), sx), sz,
  )
}

function grainMap() {
  const edge = 384
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = edge
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const tile = ctx.createImageData(edge, edge)
    for (let z = 0; z < edge; z++) for (let x = 0; x < edge; x++) {
      const offset = (z * edge + x) * 4
      const sand = scalarNoise(x, z)
      const grains = softNoise(x * .19, z * .25)
      const drift = Math.sin(z * .114 + (softNoise(x * .016, z * .015) - .5) * 2)
      const shade = 225 + (grains - .5) * 33 + (sand - .5) * 35 + drift * 4
      tile.data.set([shade + 8, shade - 3, shade - 10, 255], offset)
    }
    ctx.putImageData(tile, 0, 0)
  }
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.anisotropy = 8
  texture.colorSpace = SRGBColorSpace
  return texture
}

function terrainGeometry() {
  const terrain = new PlaneGeometry(460, 460, 212, 212)
  terrain.rotateX(-Math.PI / 2)
  const { position, uv } = terrain.attributes
  const color = []
  const iron = new Color('#a46845'), shade = new Color('#84472f'), pale = new Color('#bd8558'), track = new Color('#a3876c')
  const tint = new Color()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i), y = groundAt(x, z)
    position.setY(i, y - .014)
    uv.setXY(i, x * .51, z * .51)
    const folds = .62 * softNoise(x * .053, z * .052) + .38 * softNoise(x * .161, z * .185)
    const roverRoad = 1 - MathUtils.smoothstep(Math.abs(x - 2 * Math.sin(z / 7)), .95, 3.4)
    tint.copy(iron).lerp(shade, Math.max(0, (folds - .45) * 1.5))
      .lerp(pale, Math.max(0, (.52 - folds) * 1.95))
      .lerp(track, .3 * roverRoad * (1 - MathUtils.smoothstep(Math.abs(z), 13, 25)))
    color.push(tint.r, tint.g, tint.b)
  }
  terrain.setAttribute('color', new Float32BufferAttribute(color, 3))
  terrain.computeVertexNormals()
  return terrain
}

function slabGeometry(seed: number, layers = 13) {
  const random = seedRandom(seed)
  const geometry = new BufferGeometry()
  const coordinates: number[] = [], colors: number[] = [], faces: number[] = [], uv: number[] = []
  const width = 49
  const pillars = Array.from({length: width}, (_,i) => .89 + Math.sin(i/width*Math.PI*6+seed)*.110 + Math.sin(i/width*Math.PI*14+seed)*.05 + random()*.12)
  const angles = Array.from({length: width}, (_, i) => i * 2 * Math.PI / width + (random() - .5) * .09)
  const bands = ['#83553e', '#9e6950', '#9c6c53', '#895e4c', '#b07b58', '#a57154', '#b38865']
  const tint = new Color()
  for (let level = 0; level <= layers; level++) {
    const height = level / layers
    let size = MathUtils.lerp(1, .65, height) - .09 * Math.sin(height * Math.PI * 3)
    if (level === layers) size *= .73
    for (let i = 0; i < width; i++) {
      const theta = angles[i]
      const notch = .91 + .16 * softNoise(i*.23, seed*.14+level*.32)
      const radius = size * pillars[i] * notch
      const folded = .035 * Math.sin(theta*3+seed) + .023 * Math.sin(theta*7+height*2)
      coordinates.push(
        radius * Math.cos(theta) - height * .17,
        height + folded * (height*.6+.4) + random() * .024,
        radius * Math.sin(theta) + height * .19,
      )
      uv.push(i/width*11.4,height*4.8)
      tint.set(bands[Math.floor(level*1.12)%bands.length]).multiplyScalar(.79 + softNoise(i*.55,level*.47)*.38)
      colors.push(tint.r,tint.g,tint.b)
    }
  }
  for (let level = 0; level < layers; level++) for (let i = 0; i < width; i++) {
    const a = level * width + i
    const b = level * width + (i + 1) % width
    faces.push(a, a + width, b, b, a + width, b + width)
  }
  const top = coordinates.length / 3
  coordinates.push(-.17, 1.044, .19)
  uv.push(5.7,4.8)
  const cap = new Color('#bf9772')
  colors.push(cap.r, cap.g, cap.b)
  for (let i = 0; i < width; i++) faces.push(layers * width + i, top, layers * width + (i + 1) % width)
  geometry.setAttribute('position', new Float32BufferAttribute(coordinates, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv,2))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}

const ledges: Array<[number, number, number, number, number, number]> = [
  [-105,-85,26,18,17,.2], [-79,-97,20,20,14,.6], [-50,-111,28,24,22,1.1],
  [-21,-118,23,18,11,-.1], [18,-111,29,19,15,2.7], [53,-90,23,18,22,.3],
  [75,-73,28,24,18,-.5], [104,-63,26,26,22,.8], [121,-33,22,10,15,1.3],
  [118,42,27,15,25,-.4], [-96,34,21,17,26,.4], [-102,67,24,22,28,.1],
  [-72,54,17,8.6,12,.4], [52,-53,14,6.9,9,.1], [44,-53,8,4.2,5,1.8],
  [38,-46,7,3.6,5.5,.2], [-42,-40,9,4,5.7,.5], [-55,-37,10,6,9,.9],
  [51,55,9,5.5,5,-.4],
]

function stones() {
  const random = seedRandom(1139)
  const transform = new Object3D()
  const all = []
  for (let i = 0; i < 1280; i++) {
    const x = (random() - .5) * 168, z = (random() - .5) * 162
    const radius = Math.hypot(x, z)
    if (
      Math.abs(x - habitat.x) < habitat.width / 2 + 2 && Math.abs(z - habitat.z) < habitat.depth / 2 + 2
      || Math.hypot(x - 14, z - 17) < 8
      || Math.hypot(x + 8, z - 8) < 3
      || Object.values(stations).some(station => Math.hypot(x - station.x, z - station.z) < 2.6)
    ) continue
    const chance = random()
    const size = random() ** 2 * (radius < 55 ? .40 : 1.15) + .023
    const low = Math.abs(x) < 4 && z < 16 && z > -7.5
    if (low && (chance < .8 || size > .12)) continue
    transform.position.set(x, groundAt(x, z) + size * (.07 + random() * .15), z)
    transform.scale.set(size * (1 + random() * .65), size * (.50 + random() * .51), size * (1.2 + random() * .53))
    transform.rotation.set(random() - .5, random() * 6.283, random() - .5)
    transform.updateMatrix()
    const color = new Color().setHSL(.053 + random() * .042, .26 + random() * .26, .124 + random() * .23)
    all.push({matrix: transform.matrix.clone(), color})
  }
  return all
}

export const Terrain=memo(function Terrain() {
  const sand = useMemo(() => grainMap(), [])
  const surface = useMemo(() => terrainGeometry(), [])
  const pebble = useMemo(() => {
    const mesh = new IcosahedronGeometry(1, 0)
    const {position} = mesh.attributes
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
      const distortion = .82 + scalarNoise(x + y * 3, z) * .31
      position.setXYZ(i, x * distortion, y * distortion, z * distortion)
    }
    mesh.computeVertexNormals()
    return mesh
  }, [])
  const strata = useMemo(() => [slabGeometry(281), slabGeometry(122), slabGeometry(24)], [])
  const rocks = useMemo(() => stones(), [])
  useEffect(() => () => {
    sand.dispose()
    surface.dispose()
    pebble.dispose()
    for (const specimen of strata) specimen.dispose()
  }, [sand, surface, pebble, strata])
  return <>
    <mesh geometry={surface} receiveShadow>
      <meshStandardMaterial vertexColors map={sand} roughness={.98} />
    </mesh>
    <instancedMesh args={[undefined, undefined, rocks.length]} geometry={pebble} receiveShadow castShadow ref={mesh => {
      if (mesh) {
        rocks.forEach((piece, i) => {
          mesh.setMatrixAt(i, piece.matrix)
          mesh.setColorAt(i, piece.color)
        })
        mesh.computeBoundingSphere()
      }
    }}>
      <meshStandardMaterial roughness={.92} flatShading />
    </instancedMesh>
    {ledges.map(([x,z,width,height,depth,yaw], i) => <mesh key={x} geometry={strata[i % strata.length]}
      position={[x,groundAt(x,z) - .46,z]} scale={[width,height,depth]} rotation-y={yaw} receiveShadow>
      <meshStandardMaterial vertexColors map={sand} roughness={.92} side={DoubleSide} />
    </mesh>)}
  </>
})

const sunPoint = new Vector3(-43, 14, 26).normalize()
const calmHorizon = new Color('#c68c68')
const quietSky = new Color('#705e59')
const nightHorizon = new Color('#40363d')
const nightSky = new Color('#151f2e')
const stormHorizon = new Color('#bb704a')

export function MartianSky({dust, light}: {dust: number;light: number}) {
  const sky = useRef<Group>(null)
  const horizon = useMemo(() => new Color().copy(nightHorizon).lerp(calmHorizon, light).lerp(stormHorizon, dust * .64), [dust, light])
  const zenith = useMemo(() => new Color().copy(nightSky).lerp(quietSky, light).lerp(horizon, dust*.92), [horizon, dust, light])
  const starlight=(1-MathUtils.smoothstep(light,.095,.36))*(1-dust)*.75
  const stars=useMemo(()=>{
    const random=seedRandom(98), points:number[]=[]
    for(let i=0;i<1800;i++){
      const angle=random()*Math.PI*2
      const elevation=.06+random()*.91
      const ring=94*Math.sqrt(1-elevation*elevation)
      points.push(ring*Math.sin(angle),elevation*94,ring*Math.cos(angle))
    }
    const geometry=new BufferGeometry()
    geometry.setAttribute('position',new Float32BufferAttribute(points,3))
    return geometry
  },[])
  useEffect(()=>()=>stars.dispose(),[stars])
  const sun = useMemo(() => sunPoint.clone().setY(MathUtils.lerp(.055, sunPoint.y, light)).normalize(), [light])
  const uniforms = useMemo(() => ({
    horizon: {value:horizon}, zenith: {value:zenith}, sunSpot: {value:sun},
    visibility: {value:MathUtils.lerp(1, .3, dust) * MathUtils.smoothstep(light, .07, .29)},
  }), [horizon, zenith, sun, dust, light])
  useFrame(({camera}) => sky.current?.position.copy(camera.position))
  return <>
    <fogExp2 attach="fog" args={[horizon, .008 + dust * .050]}/>
    <group ref={sky}>
      <mesh renderOrder={-100}>
        <sphereGeometry args={[96,36,20]} />
        <shaderMaterial side={BackSide} depthWrite={false} toneMapped={false} uniforms={uniforms}
          vertexShader={`
            varying vec3 viewDirection;
            void main() {
              viewDirection = normalize(position);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
            }
          `}
          fragmentShader={`
            varying vec3 viewDirection;
            uniform vec3 horizon;
            uniform vec3 zenith;
            uniform vec3 sunSpot;
            uniform float visibility;
            void main() {
              vec3 direction = normalize(viewDirection);
              float elevation = pow(max(direction.y,0.), .62);
              float a = acos(clamp(dot(direction, sunSpot),-1.,1.));
              vec3 skyColor = mix(horizon, zenith, elevation);
              vec3 halo = mix(vec3(.93,.42,.20),vec3(.82,.77,.72),exp(-a * 12.));
              skyColor += halo * visibility * (.7 * exp(-a*7.) + .29 * exp(-a*24.));
              skyColor = mix(skyColor, vec3(1., .92, .78), visibility * (1.-smoothstep(.004, .011, a)));
              gl_FragColor = vec4(skyColor,1.);
              #include <colorspace_fragment>
            }
          `}/>
      </mesh>
      <points geometry={stars} visible={starlight>.025}>
        <pointsMaterial transparent depthWrite={false} fog={false} toneMapped={false} color="#d7deea" size={1.33}
          sizeAttenuation={false} opacity={starlight}/>
      </points>
    </group>
    <hemisphereLight args={['#f5cab0','#9b6148',.47 + light * .77]} />
    <ambientLight intensity={.09 + light * .15}/>
    <directionalLight position={[sun.x * 50,sun.y * 50,sun.z * 50]} color="#ffd1a0"
      intensity={MathUtils.smoothstep(light,.08,.72) * (2.46 - dust * 1.65) + .065}
      castShadow shadow-camera-near={.1} shadow-camera-far={115}
      shadow-camera-left={-43} shadow-camera-right={43} shadow-camera-top={36} shadow-camera-bottom={-35}
      shadow-mapSize-width={1536} shadow-mapSize-height={1536} shadow-normalBias={.035} shadow-bias={-.00015}/>
  </>
}

export function WindDust({dust, reduced}: {dust: number; reduced: boolean}) {
  const material = useRef<ShaderMaterial>(null)
  const geometry = useMemo(() => {
    const random = seedRandom(54)
    const points: number[] = [], sizes: number[] = []
    for(let i = 0; i < 660; i++) {
      points.push((random() - .5) * 94, .16 + random() ** 2 * 5, (random() - .5) * 86)
      sizes.push(1 + random() * 9)
    }
    const mesh = new BufferGeometry()
    mesh.setAttribute('position',new Float32BufferAttribute(points,3))
    mesh.setAttribute('particleSize',new Float32BufferAttribute(sizes,1))
    return mesh
  }, [])
  const uniforms = useMemo(() => ({time:{value:0},strength:{value:0}}),[])
  useEffect(() => () => geometry.dispose(), [geometry])
  useFrame(({clock}) => {
    if(material.current) {
      material.current.uniforms.time.value = reduced ? 0 : clock.elapsedTime
      material.current.uniforms.strength.value = dust
    }
  })
  return <points geometry={geometry} frustumCulled={false} visible={dust > .025}>
    <shaderMaterial ref={material} depthWrite={false} transparent uniforms={uniforms}
      vertexShader={`
        uniform float time;
        uniform float strength;
        attribute float particleSize;
        varying float haze;
        void main() {
          vec3 particle = position;
          particle.x = mod(particle.x + time * (4. + strength * 8.) + 47., 94.) - 47.;
          particle.z = mod(particle.z + time + 43., 86.) - 43.;
          particle.y += .15 * sin(time * 2.3 + position.x);
          vec4 view = modelViewMatrix * vec4(particle,1.);
          gl_Position = projectionMatrix * view;
          gl_PointSize = clamp(33. * particleSize / max(1.,-view.z),.5,24.);
          haze = strength * smoothstep(2.8, 7., -view.z) * (1.-smoothstep(12.,40.,-view.z)) * .33;
        }
      `}
      fragmentShader={`
        varying float haze;
        void main() {
          vec2 delta = (gl_PointCoord - .5) * vec2(1.,1.7);
          gl_FragColor = vec4(.77,.46,.26,haze * (1.-smoothstep(.03,.46,length(delta))));
        }
      `}/>
  </points>
}
