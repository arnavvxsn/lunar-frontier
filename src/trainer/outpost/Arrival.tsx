import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, Vector3 } from 'three'
import { stations, stationHeight } from './views'
import type { Dispatch } from './Dispatch'
import { HELMET_EYE_HEIGHT, spawn, spawnPitch, terrainHeight } from './helmet'

const seconds = 5.75

export function ArrivalCamera({ onEnd }: { onEnd: () => void }) {
  const elapsed = useRef(0)
  const eye = useMemo(() => new Vector3(spawn.x, HELMET_EYE_HEIGHT + terrainHeight(spawn.x, spawn.z), spawn.z), [])
  const nearLook = useMemo(() => eye.clone().add(new Vector3(-Math.sin(spawn.yaw), Math.sin(spawnPitch), -Math.cos(spawn.yaw)).multiplyScalar(10)), [eye])

  useFrame(({ camera, invalidate }, frame) => {
    elapsed.current += Math.min(frame, .07)
    const t = Math.min(1, elapsed.current / seconds)
    const dive = MathUtils.smootherstep(t, 0, .97)
    const sweep = Math.sin(Math.PI * t)
    camera.position.set(MathUtils.lerp(14, eye.x, dive) - sweep * 12,
      MathUtils.lerp(51, eye.y, dive), MathUtils.lerp(34, eye.z, dive) + sweep * 4)
    const focus = MathUtils.smoothstep(t, .56, 1)
    camera.lookAt(nearLook.x * focus, .8 * (1 - focus) + nearLook.y * focus, nearLook.z * focus)
    if (t >= 1) onEnd()
    else invalidate()
  })
  return null
}

export function DispatchCamera({ film, reduced }: { film: Dispatch; reduced: boolean }) {
  const elapsed = useRef(0)
  const [x, , z] = stations[film.station].position
  const height = film.station === 'crew' ? 1.05 : stationHeight[film.station] * (film.station === 'radio' ? 2.25 : .95)
  useFrame(({ camera, invalidate }, delta) => {
    elapsed.current += Math.min(delta, .075)
    const t = reduced ? .23 : MathUtils.clamp(elapsed.current / (film.kind === 'ride' ? 3 : 6.5), 0, 1)
    const overview = film.kind === 'warning' && t < .51
    const wide = overview || film.kind === 'ride' || film.kind === 'storm' && t < .35
    const bearing = film.kind === 'storm' ? -.85 : film.kind === 'warning' ? -.4 : .62
    const angle = bearing + t * .95 + (wide ? -.38 : .16)
    const radius = film.kind === 'ride' ? MathUtils.lerp(26, 9, t) : MathUtils.lerp(wide ? 17 : 8.8, wide ? 13 : 6.5, t)
    camera.position.set(x + Math.sin(angle) * radius, height + (wide ? 9 : 3.3) - t * 1.15, z + Math.cos(angle) * radius)
    camera.lookAt(x, height, z)
    if (!reduced && t < 1) invalidate()
  })
  return null
}
