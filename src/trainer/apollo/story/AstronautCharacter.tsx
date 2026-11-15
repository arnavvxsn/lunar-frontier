import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { AnimationMixer, Group, LoopOnce, LoopRepeat, Mesh, MeshStandardMaterial } from 'three'
import type { AnimationAction, Object3D } from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { helmetEnvironment } from '../../outpost/crewSurfaces'
import { fitA7LHardware } from './assets/a7lHardware'
import { createA7LClips, createSurfaceBootFitter, onceMotions, suitScale } from './assets/a7lMotion'
import type { AstronautMotion, SurfaceBoots } from './assets/a7lMotion'
import { apolloSuit, suitCloth } from './assets/suitAppearance'
import astronaut from './assets/a7l.glb?url'

export type { AstronautMotion } from './assets/a7lMotion'

type Props = {
  motion: AstronautMotion
  /** Playback multiplier. A walk at 1 corresponds to approximately 1.15 m/s. */
  pace?: number
  visible?: boolean
  variant?: 'armstrong' | 'aldrin'
  name?: string
  lunar?: boolean
  /** An authored action time. Scene motion can stay exactly aligned with the doorway and ladder. */
  authoredPose?: RefObject<{ motion: AstronautMotion; time: number } | null>
  surface?: RefObject<SurfaceBoots | null>
  onFootPlant?: (x: number,y: number,z: number) => void
  onMotionEnd?: () => void
  onRightHand?: (socket: Object3D | null) => void
}

let clips: ReturnType<typeof createA7LClips> | undefined

export function AstronautCharacter({ motion, pace = 1, visible = true, variant = 'armstrong', name, lunar = true, authoredPose, surface, onFootPlant, onMotionEnd, onRightHand }: Props) {
  const { scene } = useGLTF(astronaut, false, true)
  const reflection = helmetEnvironment(lunar)
  const { model, materials, mixer, actions, socket, fitSurface, removeHardware } = useMemo(() => {
    const model = clone(scene) as Group
    clips ??= createA7LClips(model)
    const materials = new Set<MeshStandardMaterial>()
    const suit = apolloSuit(name)
    model.traverse(part => {
      if (!(part instanceof Mesh)) return
      part.castShadow = true
      part.receiveShadow = true
      part.frustumCulled = false
      if (!(part.material instanceof MeshStandardMaterial)) return
      const material = part.material.clone()
      part.geometry = suitCloth(part.geometry, suit)
      material.vertexColors = !!part.geometry.getAttribute('color')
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
    const removeHardware = fitA7LHardware(model, variant, name, suit.family)
    return { model, materials, mixer, actions, socket, fitSurface: surface ? createSurfaceBootFitter(model) : undefined, removeHardware }
  }, [scene, reflection, variant, name, lunar, surface])
  const active = useRef<AnimationAction | null>(null)
  const finish = useRef(onMotionEnd)
  const wasAuthored = useRef(false)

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
      for (const material of materials) material.dispose()
      removeHardware()
      active.current = null
    }
  }, [materials, mixer, model, removeHardware])

  useEffect(() => {
    if (authoredPose?.current) return
    const next = actions.get(motion)
    if (!next || next === active.current) return
    active.current?.fadeOut(.18)
    next.reset().setEffectiveWeight(1).fadeIn(active.current ? .18 : 0).play()
    active.current = next
  }, [actions, motion, authoredPose])

  useEffect(() => { active.current?.setEffectiveTimeScale(Math.max(.05, pace)) }, [motion, pace])
  useFrame((_, dt) => {
    fitSurface?.restore()
    const pose = authoredPose?.current
    if (pose) {
      const action = actions.get(pose.motion)
      if (!action) return
      if (action !== active.current || !wasAuthored.current) {
        mixer.stopAllAction()
        action.reset().setEffectiveWeight(1).play()
        active.current = action
      }
      action.paused = true
      action.time = pose.time
      mixer.update(0)
      wasAuthored.current = true
    } else {
      if (wasAuthored.current) {
        mixer.stopAllAction()
        const resumed = actions.get(motion)
        resumed?.reset().setEffectiveWeight(1).setEffectiveTimeScale(Math.max(.05,pace)).play()
        active.current = resumed ?? null
        wasAuthored.current = false
      }
      const action = active.current
      if (action?.paused && !onceMotions.has(motion)) action.paused = false
      mixer.update(Math.min(dt, .064))
    }
    fitSurface?.place(surface?.current ?? null, onFootPlant)
  })

  return <primitive object={model} scale={suitScale} visible={visible} />
}
