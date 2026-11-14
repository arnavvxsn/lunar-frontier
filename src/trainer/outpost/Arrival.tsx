import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, Vector3 } from 'three'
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
