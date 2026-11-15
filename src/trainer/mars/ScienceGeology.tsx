import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import type { InstancedMesh } from 'three'
import { BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, Object3D, RepeatWrapping, SRGBColorSpace } from 'three'
import type { Position } from '../outpost/views'
import { random } from '../outpost/materials'
import { groundAt } from './marsConfig'

const paleLayers = ['#9f846e', '#ceb89e', '#b5a38e', '#e3d5b6', '#cfc0a8', '#eadcc1', '#faf0d8']
const channelLayers = ['#825645', '#b47854', '#93634f', '#bf9974', '#9b6b54', '#cda883', '#ddc4a3']
const roughProfiles = [
  [0, .95], [.075, 1], [.17, .99], [.192, .89], [.229, .94], [.308, .92],
  [.35, .82], [.405, .87], [.46, .83], [.49, .73], [.53, .81], [.59, .76],
  [.65, .68], [.70, .72], [.755, .65], [.81, .58], [.875, .61], [.937, .51], [1, .42],
] as const

function shelf(seed: number, pale: boolean) {
  const rng = random(seed)
  const rim = 26
  const steps = roughProfiles
  const tint = new Color()
  const vertices: number[] = []
  const faces: number[] = []
  const color: number[] = []
  const uv: number[] = []
  const shape = Array.from({ length: rim }, (_, i) => {
    const angle = (i + (rng() - .5) * .48) * Math.PI * 2 / rim
    const shard = .85 + rng() * .29 + Math.cos(angle * 3 + seed) * .075
    return { angle, shard }
  })
  const palette = pale ? paleLayers : channelLayers
  for (let row = 0; row < steps.length; row++) {
    const [up, radius] = steps[row]
    for (let i = 0; i < shape.length; i++) {
      const { angle, shard } = shape[i]
      const crumble = radius * shard * (.92 + rng() * .17)
      const rift = up * (.8 + Math.cos(angle + seed * .7) * .14)
      const x = Math.cos(angle) * crumble - up * .09
      const z = Math.sin(angle) * crumble + up * .14
      const y = rift + .02 + Math.sin(angle * 4 + seed) * (.02 + up * .045) + (rng() - .5) * .045
      vertices.push(x, y, z)
      uv.push(x * 2.4 + y * .3, z * 1.7 + y * 2.6)
      const band = row === steps.length - 1 ? 6 : (row * 13 + Math.floor(row / 4)) % 6
      tint.set(palette[band]).multiplyScalar(.83 + rng() * .16)
      if (row > 0 && row % 3 === 1) tint.multiplyScalar(.83)
      color.push(tint.r, tint.g, tint.b)
      if (row === steps.length - 1) continue
      const first = row * rim + i, next = row * rim + (i + 1) % rim
      faces.push(first, first + rim, next, next, first + rim, next + rim)
    }
  }
  const top = vertices.length / 3
  vertices.push(-.14, .87, .12)
  uv.push(-.12, 2.6)
  tint.set(palette[6])
  color.push(tint.r, tint.g, tint.b)
  for (let i = 0; i < rim; i++) {
    const row = (steps.length - 1) * rim
    faces.push(row + i, top, row + (i + 1) % rim)
  }
  const mesh = new BufferGeometry()
  mesh.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  mesh.setAttribute('color', new Float32BufferAttribute(color, 3))
  mesh.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  mesh.setIndex(faces)
  mesh.computeVertexNormals()
  return mesh
}

function rockGrain() {
  const edge = 160, rng = random(21)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = edge
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const data = ctx.createImageData(edge, edge)
    for (let y = 0; y < edge; y++) for (let x = 0; x < edge; x++) {
      const j = (y * edge + x) * 4
      const grain = 213 + (rng() - .5) * 49 + Math.sin(x / 7 + y / 9) * 7 + Math.sin(y * 2.16) * 9
      data.data[j] = grain
      data.data[j + 1] = grain + 1
      data.data[j + 2] = grain
      data.data[j + 3] = 255
    }
    ctx.putImageData(data, 0, 0)
  }
  const map = new CanvasTexture(canvas)
  map.wrapS = map.wrapT = RepeatWrapping
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  return map
}

export type ScienceShelf = { x: number; z: number; size: Position; yaw: number; grade: number }

export function SedimentShelves({ pieces, pale }: { pieces: ScienceShelf[]; pale: boolean }) {
  const textures = useMemo(() => [shelf(109, pale), shelf(226, pale), shelf(413, pale)], [pale])
  const grain = useMemo(() => rockGrain(), [])
  useEffect(() => () => {
    grain.dispose()
    for (const shape of textures) shape.dispose()
  }, [grain, textures])
  return <>{pieces.map(({ x, z, size, yaw, grade }) => <mesh key={`${x},${z}`} geometry={textures[grade]} position={[x, groundAt(x, z) - .072, z]}
    rotation-y={yaw} scale={size} castShadow receiveShadow>
    <meshStandardMaterial map={grain} bumpMap={grain} bumpScale={.035} vertexColors roughness={.98} />
  </mesh>)}</>
}

export function Scree({ x, z, radius, pale, clear }: { x: number; z: number; radius: number; pale: boolean; clear: number }) {
  const rocks = useRef<InstancedMesh>(null)
  const count = 82
  useLayoutEffect(() => {
    const mesh = rocks.current
    if (!mesh) return
    const object = new Object3D()
    const rng = random(842 + Math.round(x) * 137 + Math.round(z) * 18)
    const stone = new Color()
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2
      const r = clear + Math.sqrt(rng()) * (radius - clear)
      const gx = x + Math.cos(a) * r
      const gz = z + Math.sin(a) * r * .69
      const size = .018 + rng() ** 2.6 * .36
      object.position.set(gx, groundAt(gx, gz) + size * .17, gz)
      object.scale.set(size * (.8 + rng() * .9), size * (.29 + rng() * .23), size * (.64 + rng() * .7))
      object.rotation.set((rng() - .5) * .24, rng() * Math.PI * 2, (rng() - .5) * .25)
      object.updateMatrix()
      mesh.setMatrixAt(i, object.matrix)
      stone.setHSL((pale ? .095 : .073) + rng() * .014, .17 + rng() * .17, (pale ? .41 : .25) + rng() * .25)
      mesh.setColorAt(i, stone)
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [clear, pale, radius, x, z])
  return <instancedMesh ref={rocks} args={[undefined, undefined, count]} castShadow receiveShadow>
    <icosahedronGeometry args={[1, 0]}/>
    <meshStandardMaterial roughness={.96} flatShading />
  </instancedMesh>
}

function cheyavaMesh() {
  const outline = [
    [-.49,-.07],[-.435,-.20],[-.29,-.27],[-.12,-.31],[.13,-.276],[.33,-.25],
    [.5,-.15],[.46,.02],[.34,.26],[.153,.3],[-.04,.285],[-.267,.245],[-.41,.191],[-.51,.068],
  ] as const
  const rng = random(1212)
  const points: number[] = []
  const uv: number[] = []
  const faces: number[] = []
  const rows = [[.02, .86], [.06, 1], [.212, .93], [.249, .79], [.26, .18]]
  for (let j = 0; j < rows.length; j++) {
    const [y, inset] = rows[j]
    outline.forEach(([ox, oz], i) => {
      // Walk the perimeter counter-clockwise as seen from above.
      const x = ox * inset - j * .003, z = oz * inset + j * .007
      points.push(x, y + x * .08 + z * .18 + (rng() - .5) * .024, z)
      uv.push(x + .5, .5 - z / .62 + (y - .25) * .42)
      if (j === rows.length - 1) return
      const a = j * outline.length + i, b = j * outline.length + (i + 1) % outline.length
      faces.push(a, a + outline.length, b, b, a + outline.length, b + outline.length)
    })
  }
  const center = points.length / 3
  points.push(-.014, .278, .019)
  uv.push(.486, .47)
  for (let i = 0; i < outline.length; i++) {
    const a = (rows.length - 1) * outline.length
    faces.push(a + i, center, a + (i + 1) % outline.length)
  }
  const rock = new BufferGeometry()
  rock.setAttribute('position', new Float32BufferAttribute(points, 3))
  rock.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  rock.setIndex(faces)
  rock.computeVertexNormals()
  return rock
}

function cheyavaTexture() {
  const width = 768, height = 500
  const rng = random(1215)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (ctx) {
    // Laboratory study follows the red band and pale sulfate veins in WATSON image PIA26368.
    const veinA = (u: number) => .27 + u * .23 + .04 * Math.sin(u * 19) + .022 * Math.cos(u * 59)
    const veinB = (u: number) => veinA(u) + .27 + .037 * Math.sin(u * 25 + 2)
    const tile = ctx.createImageData(width, height)
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const u = x / width, v = y / height
      const delta = Math.min(Math.abs(veinA(u) - v), Math.abs(veinB(u) - v))
      const grit = Math.sin(x * .12 + y * .077) * 4 + Math.cos(x * .087 - y * .18) * 7 + (rng() - .5) * 55
      const tone = Math.max(0, Math.min(1, (.084 - delta) * 22 + Math.sin(x * .24 - y * .19) * .093))
      const wear = delta > .105 ? Math.max(0, Math.sin(u * 7 + v * 17)) * .26 : 0
      tile.data.set([
        151 + (tone + wear) * 71 + grit,
        86 + (tone + wear) * 106 + grit,
        66 + (tone + wear) * 110 + grit,
        255,
      ], (y * width + x) * 4)
    }
    ctx.putImageData(tile, 0, 0)
    for (let j = 0; j < 180; j++) {
      const u = rng(), v = veinA(u) + .071 + rng() * .13
      const w = .8 + rng() * 2.9, h = .73 + rng() * 2.6
      const cx = width * u, cy = height * v
      ctx.fillStyle = ['#635045', '#625349', '#5e4942'][j % 3]
      ctx.beginPath()
      ctx.ellipse(cx,cy,w,h,-.8 + .7 * rng(),0,Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = ['#c19a78', '#d3ad89', '#cf9e79'][j % 3]
      ctx.beginPath()
      ctx.ellipse(cx+.1,cy-.12,w*.57,h*.63,-1.3,0,Math.PI * 2)
      ctx.fill()
    }
    for (let j = 0; j < 370; j++) {
      const u = rng(), v = (j % 2 ? veinA(u) : veinB(u)) + (rng() - .5) * .09
      ctx.fillStyle = j % 7 ? '#c3b9a1' : '#626c4b'
      ctx.fillRect(width*u, height*v, .4 + rng()*3, .4 + rng()*2)
    }
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 12
  return map
}

export function CheyavaFalls({ at }: { at: Position }) {
  const rock = useMemo(() => cheyavaMesh(), [])
  const map = useMemo(() => cheyavaTexture(), [])
  useEffect(() => () => { rock.dispose(); map.dispose() }, [map, rock])
  return <mesh geometry={rock} position={at} rotation-y={-.18} castShadow receiveShadow>
    <meshStandardMaterial map={map} bumpMap={map} bumpScale={.014} roughness={.96} />
  </mesh>
}
