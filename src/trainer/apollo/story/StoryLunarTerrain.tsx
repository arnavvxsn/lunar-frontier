import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import {
  CanvasTexture, Color, DynamicDrawUsage, Float32BufferAttribute, IcosahedronGeometry, Object3D,
  PlaneGeometry, SRGBColorSpace,
} from 'three'
import type { InstancedMesh } from 'three'
import { lunarReflection, regolithMaps } from '../../outpost/materials'
import earthMap from '../../campaign/command/textures/earth.jpg'
import type { EvaQuality, EvaSite } from './evaSite'

const terrainWidth = 320

export function StoryLunarTerrain({ site, quality }: { site: EvaSite; quality: EvaQuality }) {
  const shadowRocks = useRef<InstancedMesh>(null)
  const distantRocks = useRef<InstancedMesh>(null)
  const maps = useMemo(() => regolithMaps(), [])
  const target = useMemo(() => {
    const origin = new Object3D()
    origin.position.set(site.landing.x, site.elevation, site.landing.z)
    return origin
  }, [site])
  const earth = useTexture(earthMap)
  const surface = useMemo(() => {
    const segments = quality === 'high' ? 256 : quality === 'medium' ? 208 : 156
    const geometry = new PlaneGeometry(terrainWidth, terrainWidth, segments, segments)
      .rotateX(-Math.PI / 2).translate(site.landing.x, 0, site.landing.z)
    const position = geometry.attributes.position
    const shades = new Float32Array(position.count * 3)
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), z = position.getZ(i)
      position.setY(i, site.ground(x, z))
      const shade = .67 + .043 * Math.sin(x * .14 + z * .31) + .036 * Math.cos(x * .11 - z * .13)
      shades[i * 3] = shade * 1.01
      shades[i * 3 + 1] = shade
      shades[i * 3 + 2] = shade * .985
    }
    geometry.setAttribute('color', new Float32BufferAttribute(shades, 3))
    geometry.computeVertexNormals()
    return geometry
  }, [site, quality])
  const rocks = useMemo(() => {
    const geometry = new IcosahedronGeometry(1, 1)
    const position = geometry.attributes.position
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
      const wear = .9 + .15 * Math.cos(x * 9.2 + y * 14.5 + z * 7.7)
      position.setXYZ(i, x * wear + .13 * y, y * wear, z * wear)
    }
    geometry.computeVertexNormals()
    return geometry
  }, [])

  useEffect(() => () => { maps.diffuse.dispose(); maps.relief.dispose() }, [maps])
  useEffect(() => () => surface.dispose(), [surface])
  useEffect(() => () => rocks.dispose(), [rocks])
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
  const shadowSize = quality === 'high' ? 2048 : 1024
  return <>
    <primitive attach="environment" object={lunarReflection(false)} />
    <color attach="background" args={['#010102']} />
    <hemisphereLight args={['#e1dfd9', '#6b655e', .94]} />
    <ambientLight intensity={.21}/>
    <primitive object={target}/>
    <directionalLight position={[x + 118, site.elevation + 22.3, z - 2.5]} target={target} color="#fff7ec"
      intensity={3.35} castShadow={quality !== 'low'} shadow-mapSize={[shadowSize, shadowSize]}
      shadow-camera-left={-34} shadow-camera-right={34} shadow-camera-top={28} shadow-camera-bottom={-28}
      shadow-camera-near={1} shadow-camera-far={204} shadow-normalBias={.041} shadow-bias={-.000045}/>
    <mesh geometry={surface} receiveShadow>
      <meshStandardMaterial map={maps.diffuse} bumpMap={maps.relief} bumpScale={.062} vertexColors roughness={.99} />
    </mesh>
    <instancedMesh ref={shadowRocks} args={[rocks, undefined, site.stones.length]} castShadow receiveShadow>
      <meshStandardMaterial roughness={.98} bumpMap={maps.relief} bumpScale={.021} />
    </instancedMesh>
    <instancedMesh ref={distantRocks} args={[rocks, undefined, site.stones.length]} receiveShadow>
      <meshStandardMaterial roughness={1} />
    </instancedMesh>
    <mesh position={[x - 66, 152, z + 3]} rotation={[.18, .86, -.23]}>
      <sphereGeometry args={[2.73, 28, 20]} />
      <meshBasicMaterial map={earth} color="#d7dbed" toneMapped={false}/>
    </mesh>
  </>
}

export type Bootprint = { x: number; y: number; z: number; yaw: number; time: number }

export function Bootprints({ prints }: { prints: RefObject<Bootprint[]> }) {
  const mesh = useRef<InstancedMesh>(null)
  const marker = useMemo(() => new Object3D(), [])
  const [texture, written] = useMemo(() => {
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
    return [map, { last: -1 }]
  }, [])
  useEffect(() => () => texture.dispose(), [texture])
  useFrame(() => {
    const instance = mesh.current
    const log = prints.current
    if (!instance || written.last === log.at(-1)?.time) return
    written.last = log.at(-1)?.time ?? -1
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
