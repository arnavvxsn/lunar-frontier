import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  CanvasTexture, Color, DynamicDrawUsage, Float32BufferAttribute, IcosahedronGeometry, Object3D,
  PlaneGeometry, SRGBColorSpace,
} from 'three'
import type { InstancedMesh } from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { lunarReflection, regolithMaps } from '../../outpost/materials'
import type { EvaQuality, EvaSite } from './evaSite'
import { LunarSky } from './LunarSky'
import { landingSun, solarDirection } from './lunarLighting'

const traverseHalfWidth = 135
const horizonHalfWidth = 510

function terrainAxis(unit: number) {
  const distance = Math.abs(unit)
  if (distance <= .77) return unit * traverseHalfWidth / .77
  const outer = (distance - .77) / .23
  return Math.sign(unit) * (traverseHalfWidth + (horizonHalfWidth - traverseHalfWidth) * outer ** 1.65)
}
export function StoryLunarTerrain({ site, quality, sun, castShadows = true }: {
  site: EvaSite; quality: EvaQuality; sun?: { azimuth: number; elevation: number }; castShadows?: boolean
}) {
  const shadowRocks = useRef<InstancedMesh>(null)
  const distantRocks = useRef<InstancedMesh>(null)
  const maps = useMemo(() => regolithMaps(), [])
  const target = useMemo(() => {
    const origin = new Object3D()
    origin.position.set(site.landing.x, site.elevation, site.landing.z)
    return origin
  }, [site])
  const surface = useMemo(() => {
    const segments = quality === 'high' ? 256 : quality === 'medium' ? 208 : 156
    const geometry = new PlaneGeometry(2, 2, segments, segments).rotateX(-Math.PI / 2)
    const position = geometry.attributes.position
    const uv = geometry.attributes.uv
    const shades = new Float32Array(position.count * 3)
    const [r, g, b] = site.style?.tint ?? [1, 1, 1]
    for (let i = 0; i < position.count; i++) {
      const localX = terrainAxis(position.getX(i)), localZ = terrainAxis(position.getZ(i))
      const x = site.landing.x + localX, z = site.landing.z + localZ
      const height = site.ground(x, z)
      position.setXYZ(i, x, height, z)
      uv.setXY(i, localX / 320 + .5, .5 - localZ / 320)
      const variation = site.style ? .019 * Math.sin(x * .028 + z * .083) + .012 * Math.sin(x * .47 - z * .35) : 0
      const shade = .67 + .043 * Math.sin(x * .14 + z * .31) + .036 * Math.cos(x * .11 - z * .13) + variation
      shades[i * 3] = shade * r * 1.01
      shades[i * 3 + 1] = shade * g
      shades[i * 3 + 2] = shade * b * .985
    }
    geometry.setAttribute('color', new Float32BufferAttribute(shades, 3))
    geometry.computeVertexNormals()
    return geometry
  }, [site, quality])
  const rocks = useMemo(() => {
    const shell = new IcosahedronGeometry(1, quality === 'low' ? 1 : 3)
    const points = shell.attributes.position
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i), y = points.getY(i), z = points.getZ(i)
      const fault = Math.cos(x * 6.2 + y * .8 + z * 3.4)
      const coarse = Math.sin(x * 3.8 + z * 5.2) * Math.cos(y * 5.1 - z * 1.7)
      const wear = .91 + coarse * .18 + fault * .075
      points.setXYZ(i, x * wear + .15 * y, Math.min(.82, y * wear) * .91 + x * .09, z * wear * (1 + x * .23))
    }
    shell.deleteAttribute('normal')
    const geometry = mergeVertices(shell)
    shell.dispose()
    geometry.computeVertexNormals()
    return geometry
  }, [quality])
  const rockMaps = useMemo(() => {
    const color = maps.diffuse.clone()
    const bump = maps.relief.clone()
    color.repeat.set(.8,.8)
    bump.repeat.set(1.65,1.65)
    return { color, bump }
  }, [maps])

  useEffect(() => () => { maps.diffuse.dispose(); maps.relief.dispose() }, [maps])
  useEffect(() => () => surface.dispose(), [surface])
  useEffect(() => () => rocks.dispose(), [rocks])
  useEffect(() => () => { rockMaps.color.dispose(); rockMaps.bump.dispose() }, [rockMaps])
  useLayoutEffect(() => {
    const close = shadowRocks.current, distant = distantRocks.current
    if (!close || !distant) return
    const counts = { close: 0, distant: 0 }
    const matrix = new Object3D()
    const tint = new Color()
    site.stones.forEach((rock, index) => {
      const casts = rock.solid || index < 91
      if (!casts && quality === 'low' && index % 3 !== 0) return
      const mesh = casts ? close : distant
      const id = casts ? counts.close++ : counts.distant++
      matrix.position.set(rock.x, rock.y + rock.height * .15, rock.z)
      matrix.rotation.set(rock.tone * .27, rock.yaw, rock.yaw * .073)
      matrix.scale.set(rock.size, rock.height, rock.size * (.64 + rock.tone * .35))
      matrix.updateMatrix()
      mesh.setMatrixAt(id, matrix.matrix)
      tint.setRGB(.25 + rock.tone * .12, .24 + rock.tone * .12, .222 + rock.tone * .12)
      mesh.setColorAt(id, tint)
    })
    for (const [mesh, count] of [[close, counts.close], [distant, counts.distant]] as const) {
      mesh.count = count
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.computeBoundingSphere()
    }
  }, [quality, site])

  const { x, z } = site.landing
  const mission = site.number ?? 11
  const direction = solarDirection(sun ?? landingSun[mission])
  const shadowSize = quality === 'high' ? 2048 : 1024
  const shadowRange = site.style ? 52 : 34
  return <>
    <primitive attach="environment" object={lunarReflection(false)} />
    <color attach="background" args={['#010102']} />
    <hemisphereLight args={['#e1dfd9', '#6b655e', .94]} />
    <ambientLight intensity={.21}/>
    <primitive object={target}/>
    <directionalLight position={[x + direction.x * 120, site.elevation + direction.y * 120, z + direction.z * 120]} target={target} color="#fff7ec"
      intensity={3.35} castShadow={castShadows && quality !== 'low'} shadow-mapSize={[shadowSize, shadowSize]}
      shadow-camera-left={-shadowRange} shadow-camera-right={shadowRange} shadow-camera-top={28} shadow-camera-bottom={-28}
      shadow-camera-near={1} shadow-camera-far={204} shadow-normalBias={site.style ? .064 : .041} shadow-bias={site.style ? -.00011 : -.000045}/>
    <mesh geometry={surface} receiveShadow>
      <meshStandardMaterial map={maps.diffuse} bumpMap={maps.relief} bumpScale={.062} vertexColors roughness={.99} />
    </mesh>
    <instancedMesh ref={shadowRocks} args={[rocks, undefined, site.stones.length]} castShadow receiveShadow>
      <meshStandardMaterial roughness={.98} map={rockMaps.color} bumpMap={rockMaps.bump} bumpScale={.085} />
    </instancedMesh>
    <instancedMesh ref={distantRocks} args={[rocks, undefined, site.stones.length]} receiveShadow>
      <meshStandardMaterial roughness={1} map={rockMaps.color} />
    </instancedMesh>
    <LunarSky mission={mission} sun={sun}/>
  </>
}

export type Bootprint = { x: number; y: number; z: number; yaw: number; time: number }

export function Bootprints({ prints }: { prints: RefObject<Bootprint[]> }) {
  const mesh = useRef<InstancedMesh>(null)
  const marker = useMemo(() => new Object3D(), [])
  const written = useRef(-1)
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 48
    canvas.height = 80
    const paint = canvas.getContext('2d')
    if (paint) {
      paint.fillStyle = '#16141275'
      paint.beginPath()
      paint.roundRect(9, 4, 30, 70, [14, 14, 8, 8])
      paint.fill()
      for (let row = 0; row < 9; row++) {
        paint.fillStyle = '#08070595'
        paint.fillRect(12, 9 + row * 6.8, 24, 2.9)
      }
      paint.fillStyle = '#08070676'
      paint.fillRect(22, 7, 3, 41)
    }
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    return map
  }, [])
  useEffect(() => () => texture.dispose(), [texture])
  useFrame(() => {
    const instance = mesh.current
    const log = prints.current
    if (!instance || written.current === log.at(-1)?.time) return
    written.current = log.at(-1)?.time ?? -1
    log.forEach((print, index) => {
      marker.position.set(print.x, print.y + .035, print.z)
      marker.rotation.set(-Math.PI / 2, 0, -print.yaw)
      marker.updateMatrix()
      instance.setMatrixAt(index, marker.matrix)
    })
    instance.count = log.length
    instance.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={mesh} args={[undefined, undefined, 84]} frustumCulled={false} onUpdate={value => {
    value.instanceMatrix.setUsage(DynamicDrawUsage)
    value.count = 0
  }}>
    <planeGeometry args={[.26, .43]} />
    <meshBasicMaterial map={texture} transparent alphaTest={.06} depthWrite={false} polygonOffset polygonOffsetFactor={-2}/>
  </instancedMesh>
}
