import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AnimationMixer, Group, LoopOnce, LoopRepeat, Mesh, MeshStandardMaterial } from 'three'
import type { AnimationAction, Object3D } from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { helmetEnvironment } from '../../outpost/crewSurfaces'
import { fitA7LHardware } from './assets/a7lHardware'
import { createA7LClips, onceMotions } from './assets/a7lMotion'
import type { AstronautMotion } from './assets/a7lMotion'
import astronaut from './assets/a7l.glb?url'

export type { AstronautMotion } from './assets/a7lMotion'

type Props = {
  motion: AstronautMotion
  /** Playback multiplier. A walk at 1 corresponds to approximately 1.15 m/s. */
  pace?: number
  visible?: boolean
  variant?: 'armstrong' | 'aldrin'
  lunar?: boolean
  onMotionEnd?: () => void
  onRightHand?: (socket: Object3D | null) => void
}

let clips: ReturnType<typeof createA7LClips> | undefined

export function AstronautCharacter({ motion, pace = 1, visible = true, variant = 'armstrong', lunar = true, onMotionEnd, onRightHand }: Props) {
  const { scene } = useGLTF(astronaut, false, true)
  const reflection = helmetEnvironment(lunar)
  const { model, materials, mixer, actions, socket, removeHardware } = useMemo(() => {
    const model = clone(scene) as Group
    clips ??= createA7LClips(model)
    const materials = new Set<MeshStandardMaterial>()
    model.traverse(part => {
      if (!(part instanceof Mesh)) return
      part.castShadow = true
      part.receiveShadow = true
      part.frustumCulled = false
      if (!(part.material instanceof MeshStandardMaterial)) return
      const material = part.material.clone()
      material.envMap = reflection
      material.envMapIntensity = lunar ? 1.15 : .9
      for (const texture of [material.map, material.normalMap, material.roughnessMap]) {
        if (!texture) continue
        texture.anisotropy = 8
      }
      if (variant === 'aldrin') material.color.setRGB(.91, .94, 1)
      part.material = material
      materials.add(material)
    })
    const mixer = new AnimationMixer(model)
    const actions = new Map([...clips].map(([name, clip]) => [name, mixer.clipAction(clip)]))
    for (const [name, action] of actions) {
      if (onceMotions.has(name)) {
        action.setLoop(LoopOnce, 1)
        action.clampWhenFinished = true
      } else action.setLoop(LoopRepeat, Infinity)
    }
    const socket = new Group()
    socket.name = 'SamplerGrip'
    socket.position.set(0, 7.1, 2)
    socket.scale.setScalar(100)
    model.getObjectByName('RightHand')?.add(socket)
    const removeHardware = fitA7LHardware(model, variant)
    return { model, materials, mixer, actions, socket, removeHardware }
  }, [scene, reflection, variant, lunar])
  const active = useRef<AnimationAction | null>(null)
  const finish = useRef(onMotionEnd)

  useEffect(() => { finish.current = onMotionEnd }, [onMotionEnd])

  useEffect(() => {
    onRightHand?.(socket)
    return () => onRightHand?.(null)
  }, [onRightHand, socket])

  useEffect(() => {
    const onFinish = ({action}: {action: AnimationAction}) => {
      if (action === active.current) finish.current?.()
    }
    mixer.addEventListener('finished', onFinish)
    return () => {
      mixer.removeEventListener('finished', onFinish)
      mixer.stopAllAction()
      mixer.uncacheRoot(model)
      for (const material of materials) material.dispose()
      removeHardware()
      active.current = null
    }
  }, [materials, mixer, model, removeHardware])

  useEffect(() => {
    const next = actions.get(motion)
    if (!next || next === active.current) return
    active.current?.fadeOut(.18)
    next.reset().setEffectiveWeight(1).fadeIn(active.current ? .18 : 0).play()
    active.current = next
  }, [actions, motion])

  useEffect(() => { active.current?.setEffectiveTimeScale(Math.max(.05, pace)) }, [motion, pace])
  useFrame((_, dt) => mixer.update(Math.min(dt, .064)))

  return <primitive object={model} scale={1.85 / 1.90} visible={visible} />
}
