import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { Astronaut } from './models'
import { poseCrew, startWalk, walkTo } from './crewMotion'

import type { Room } from './helmet'

export function InteriorCrew({ room, paused, reduced }: { room: Room; paused: boolean; reduced: boolean }) {
  const actor = useRef<Group>(null)
  const joints=useRef<(Group|null)[]>([])
  const walk=useRef(startWalk(-.37,-.62,.7))
  const elapsed=useRef(0)
  const patrol = [[-.35,-.56,-1.3],[-.38,.08,-1.1],[-.36,.49,.88]] as const
  useFrame((_,delta)=>{
    if (!actor.current || paused || reduced) return
    const dt = Math.min(delta,.05)
    elapsed.current += dt
    const state=walk.current
    const [x,z,yaw]=patrol[state.corner]
    if (walkTo(state,x,z,yaw,dt,1.34)) {
      state.stop+=dt
      if (state.stop>3) {state.corner=(state.corner+1)%patrol.length;state.stop=0}
    }
    actor.current.position.set(state.x,.007+Math.abs(Math.sin(state.phase))*state.speed*.025,state.z)
    actor.current.rotation.y=state.yaw
    poseCrew(joints.current,state,elapsed.current,2,false,state.stop>.2)
  })
  return <group ref={actor} position={[-.37,.009,-.62]} rotation={[0,.7,0]} scale={room==='lander'?.88:.92}>
    <Astronaut index={room==='greenhouse'?2:1} rig={(i,joint)=>{joints.current[i]=joint}} />
  </group>
}
