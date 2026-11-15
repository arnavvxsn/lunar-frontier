import { useLayoutEffect, useMemo, useRef } from 'react'
import { BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, Object3D, Vector3 } from 'three'
import type { InstancedMesh } from 'three'
import { finishFor, screenMap } from './materials'
import type { Position } from './views'

export type Fitting = { at: Position; size: Position; turn?: Position; color?: string }

const leaf = new BufferGeometry()
leaf.setAttribute('position', new Float32BufferAttribute([
  0, 0, -.5, -.39, .012, -.31, -.5, .032, .025, -.307, -.029, .335, 0, -.21, .5,
  .307, -.029, .335, .5, .032, .025, .39, .012, -.31, 0, .27, -.045,
], 3))
leaf.setIndex([0, 1, 8, 1, 2, 8, 2, 3, 8, 3, 4, 8, 4, 5, 8, 5, 6, 8, 6, 7, 8, 7, 0, 8])
leaf.computeVertexNormals()

export function Fittings({ pieces, color = '#b9bdc0', shape = 'box', shadows = false }: {
  pieces: readonly Fitting[]; color?: string; shape?: 'box' | 'hex' | 'leaf'; shadows?: boolean
}) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const instance = mesh.current
    if (!instance) return
    const transform = new Object3D()
    const tint = new Color()
    pieces.forEach((item, index) => {
      transform.position.set(...item.at)
      transform.scale.set(...item.size)
      transform.rotation.set(...(item.turn ?? [0, 0, 0]))
      transform.updateMatrix()
      instance.setMatrixAt(index, transform.matrix)
      instance.setColorAt(index, tint.set(item.color ?? color))
    })
    instance.instanceMatrix.needsUpdate = true
    if (instance.instanceColor) instance.instanceColor.needsUpdate = true
    instance.computeBoundingSphere()
  }, [pieces, color])
  return <instancedMesh ref={mesh} args={[undefined, undefined, pieces.length]} castShadow={shadows} receiveShadow>
    {shape === 'leaf' ? <primitive object={leaf} attach="geometry" /> : shape === 'hex' ? <cylinderGeometry args={[.5, .5, 1, 6]} /> : <boxGeometry />}
    {shape === 'leaf' ? <meshStandardMaterial side={DoubleSide} roughness={.92} /> : <meshStandardMaterial roughness={.57} metalness={.33} />}
  </instancedMesh>
}

export function Cable({ points, radius = .027, color = '#332e2c', segments = 18 }: {
  points: Position[]; radius?: number; color?: string; segments?: number
}) {
  const path = useMemo(() => new CatmullRomCurve3(points.map(position => new Vector3(...position)), false, 'centripetal'), [points])
  return <mesh receiveShadow>
    <tubeGeometry args={[path, segments, radius, 7, false]} />
    <meshStandardMaterial color={color} roughness={.71} metalness={.22} />
  </mesh>
}

export function Display({ at, size, turn, label, value, tint = '#82e2d0', mode }: {
  at: Position; size: [number, number]; turn?: Position; label: string; value: string; tint?: string; mode?: 'telemetry' | 'scope' | 'grid'
}) {
  const map = screenMap(size, label, value, tint, mode)
  return <mesh position={at} rotation={turn}>
    <planeGeometry args={size} />
    <meshStandardMaterial map={map} emissiveMap={map} emissive="#a0c2c7" emissiveIntensity={.8} roughness={.44} metalness={.16} />
  </mesh>
}

export function Hatch({ at, size, color = '#a5a59e', turn }: { at: Position; size: [number, number]; color?: string; turn?: Position }) {
  const [w, h] = size
  return <group position={at} rotation={turn}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={[w, h, .028]} /><meshStandardMaterial color={color} {...finishFor('paint')} />
    </mesh>
    <Fittings color="#555b5b" pieces={[-1, 1].flatMap(x => [-1, 1].map(y => ({ at: [x * (w / 2 - .058), y * (h / 2 - .06), .025], size: [.038, .016, .038], turn: [Math.PI / 2, 0, 0] })))} shape="hex" />
    <Fittings pieces={[{ at: [0, -h * .24, .023], size: [w * .31, .042, .038], color: '#454d50' },
      { at: [0, -h * .24, .049], size: [w * .23, .024, .042], color: '#c9c2a3' }]} />
  </group>
}

export function Plant({ at, scale = 1, seed = 0 }: { at: Position; scale?: number; seed?: number }) {
  return <group position={at} scale={scale} rotation={[0, seed * 1.27, 0]}>
    <Fittings shape="leaf" pieces={Array.from({ length: 11 }, (_, i) => {
      const angle = i * 2.39996 + seed
      const spread = .085 + (i % 3) * .035
      return { at: [Math.sin(angle) * spread, .125 + (i % 4) * .037, Math.cos(angle) * spread],
        size: [.143 + i % 3 * .025, .114, .216 + i % 4 * .03], turn: [-.38 - i % 3 * .12, angle, .13],
        color: ['#779a4e', '#4e7747', '#9bac57', '#58834d'][i % 4] }
    })} />
    <mesh position={[0, .106, 0]}>
      <cylinderGeometry args={[.021, .032, .212, 6]} />
      <meshStandardMaterial color="#759757" roughness={.8} />
    </mesh>
  </group>
}
