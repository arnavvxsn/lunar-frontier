import { useEffect, useMemo, useRef } from 'react'
import type { MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { MathUtils, Vector3 } from 'three'
import { ArchiveWorld, MachineModel } from './ArchiveWorld'
import type { Travel } from './ArchiveWorld'
import type { WeatherId } from '../weather/archive'
import { activeFixture, done, markWindow, movePilot, signalPeriod, startPosition } from './flightModel'
import type { PilotInput, Run } from './flightModel'
import type { Fixture, Objective } from './playbook'
import type { Position } from '../outpost/views'

type SceneProps = {
  id: WeatherId; accent: string; phase: Travel; chapterStage: number; objective: Objective; run: Run; reduced: boolean
  readMovement: () => PilotInput; reportSignal: (value: number, front?: number) => void; signal: MutableRefObject<number>
  onNear: (id: string | null) => void; onMark: (active: boolean) => void; onReady: () => void
}

type Shot = { from: Position; to: Position; subject: Position }
const cameraTracks: Record<WeatherId,{ approach: Position; reaction: Shot; finish: Shot }> = {
  carrington: {
    approach:[-6.5,3.2,10.4],
    reaction:{from:[-.76,1.98,1.48],to:[1.14,1.74,1.15],subject:[0,1.53,-2.79]},
    finish:{from:[-2.8,3.9,6.4],to:[-5.2,5.4,8.2],subject:[-1.8,3.35,-10.5]},
  },
  apollo: {
    approach:[8.8,5.7,10.7],
    reaction:{from:[-7.4,2.65,7.7],to:[-.65,1.75,5.79],subject:[0,1.22,3.44]},
    finish:{from:[2.2,2.5,6.3],to:[7.4,4.83,10.2],subject:[.43,1.55,2.75]},
  },
  quebec: {
    approach:[-9.2,5.3,15],
    reaction:{from:[1.42,1.76,2.02],to:[-.55,1.55,1.44],subject:[0,1.63,-2.8]},
    finish:{from:[-5.1,4.1,8.2],to:[-7.1,6.4,10.5],subject:[-.39,2.4,-8.4]},
  },
  march91: {
    approach:[6.7,3.6,11.6],
    reaction:{from:[.8,1.93,2.55],to:[.23,1.58,-.26],subject:[-2.68,2.20,-11.8]},
    finish:{from:[-5.9,4.1,7.8],to:[-5.2,5.8,10.3],subject:[-2.3,2.84,-9.8]},
  },
  halloween: {
    approach:[-5.6,2.3,11],
    reaction:{from:[-.31,1.78,2.16],to:[1.09,1.84,-.14],subject:[2.18,2.31,-7.21]},
    finish:{from:[5.52,4.2,7.9],to:[7.9,4.8,11.6],subject:[1.15,1.95,-6.2]},
  },
  stereo: {
    approach:[9.24,4.8,12.6],
    reaction:{from:[-1.09,1.58,1.62],to:[1.73,1.90,-.38],subject:[1.12,2.71,-8.68]},
    finish:{from:[4.48,3.7,7.4],to:[-5.5,5.08,9.4],subject:[-1.3,2.95,-8.7]},
  },
  september: {
    approach:[4.9,6.4,12.8],
    reaction:{from:[.13,1.79,1.8],to:[.39,1.48,-.52],subject:[1.08,1.29,-1.63]},
    finish:{from:[-3.9,4.1,8.1],to:[-8.1,5.5,10],subject:[-2.91,2.62,-10.21]},
  },
  crossworld: {
    approach:[-7.6,1.91,13.8],
    reaction:{from:[-1.55,1.61,1.39],to:[1.43,1.82,.02],subject:[.41,2.03,-8.15]},
    finish:{from:[-6.4,3.8,9.1],to:[6.4,5.0,10.7],subject:[.53,2.75,-10.3]},
  },
  gannon: {
    approach:[7.21,5.8,12.82],
    reaction:{from:[1.53,1.55,1.46],to:[-.58,1.9,1.11],subject:[0,1.66,-2.85]},
    finish:{from:[5.92,3.11,7.3],to:[7.86,6.2,11.2],subject:[-.78,5.24,-11.81]},
  },
}

function PilotCamera({id,phase,chapterStage,run,objective,reduced,readMovement,reportSignal,onNear,onMark}: SceneProps) {
  const age=useRef(0)
  const pilot=useRef(startPosition(id==='apollo'))
  const signalAge=useRef(0)
  const previous=useRef<string|null>(null)
  const lastMark=useRef(false)
  const aim=useMemo(()=>new Vector3(),[])
  const eye=useMemo(()=>new Vector3(),[])
  const currentEye=useMemo(()=>new Vector3(),[])
  const currentAim=useMemo(()=>new Vector3(),[])
  useEffect(()=>{ age.current=0;signalAge.current=0;reportSignal(0);previous.current=null;lastMark.current=false;pilot.current=startPosition(id==='apollo'&&chapterStage===0) },[phase,chapterStage,id,reportSignal])
  useFrame(({camera},dt)=>{
    const delta=Math.min(dt,.05)
    age.current+=delta
    if(phase!=='field'){
      let t = reduced ? (phase==='opening' ? .18 : .45) : MathUtils.smoothstep(age.current,0,phase==='opening'?4.7:3.75)
      if(phase==='complete')t=1
      const track=cameraTracks[id]
      if(phase==='opening'){
        const [x,y,z]=track.approach
        eye.set(MathUtils.lerp(x,x*.14,t),MathUtils.lerp(y,1.75,t),MathUtils.lerp(z,id==='apollo'?5.8:4.65,t))
        aim.set(-x*.055*(1-t),MathUtils.lerp(1.78,1.40,t),id==='apollo'?3.25:MathUtils.lerp(-1.25,-2.5,t))
      }else{
        const {from,to,subject}=phase==='middle'?track.reaction:track.finish
        eye.set(
          MathUtils.lerp(from[0],to[0],t),MathUtils.lerp(from[1],to[1],t),MathUtils.lerp(from[2],to[2],t),
        )
        aim.set(...subject)
      }
      if(!reduced&&phase!=='opening'&&phase!=='complete'&&age.current<.78) {
        const blend=MathUtils.smoothstep(age.current,0,.78)
        eye.lerpVectors(currentEye,eye,blend)
        aim.lerpVectors(currentAim,aim,blend)
      }
      camera.position.copy(eye); camera.lookAt(aim)
      return
    }
    const movement=readMovement()
    const s=movePilot(pilot.current,movement,delta,id==='apollo'&&chapterStage===0)
    pilot.current=s
    const {forward,strafe}=movement
    const bob=!reduced&&(forward||strafe)?Math.sin(age.current*11)*.018:0
    camera.position.set(s.x,1.70+bob,s.z)
    camera.rotation.set(s.pitch,s.yaw,0,'YXZ')
    currentEye.copy(camera.position)
    camera.getWorldDirection(currentAim).multiplyScalar(5).add(currentEye)
    let nearest: Fixture|undefined
    let distance=1.02
    for(const fixture of objective.controls) {
      const [x,,z]=fixture.at
      const range=z>3.5 ? Math.hypot(s.x-x,s.z-z) : Math.abs(x)>2 ? Math.hypot(s.x-Math.sign(x)*1.59,s.z-z) : Math.hypot(s.x-x,s.z-(z+1.30))
      if(range<distance && activeFixture(objective,run,fixture.id)) {nearest=fixture;distance=range}
    }
    if((nearest?.id??null)!==previous.current){
      previous.current=nearest?.id??null
      onNear(previous.current)
    }
    if(objective.controls.some(item=>item.action==='press')){
      signalAge.current+=delta
      const cycles=signalAge.current/signalPeriod
      const front=Math.floor(cycles)
      const value=reduced ? .73 : cycles-front
      reportSignal(value,reduced ? undefined : front)
      const active=markWindow(value)
      if(active!==lastMark.current){lastMark.current=active;onMark(active)}
    }
  })
  return null
}

export default function EventScene(props: SceneProps) {
  const {id,accent,phase,chapterStage,objective,run,reduced,signal}=props
  const target=objective.controls.find(item=>!done(run,item) && activeFixture(objective,run,item.id))?.id
  return <Canvas dpr={[1,1.5]} camera={{ position:[0,2,12],fov:52,near:.055,far:105 }} shadows onCreated={props.onReady} gl={{ antialias:true,powerPreference:'high-performance' }}>
    <PilotCamera {...props}/>
    <ArchiveWorld id={id} accent={accent} phase={phase} stage={chapterStage} supportsMotion={!reduced} run={run}>
      {objective.controls.map(fixture=><group key={fixture.id}>
        <MachineModel fixture={fixture} run={run} accent={accent} signal={signal}/>
        {phase==='field' && <Html position={[fixture.at[0],1.83,fixture.at[2]+.30]} center zIndexRange={[5,4]} style={{pointerEvents:'none'}}>
          <span className="event-waypoint" data-target={target===fixture.id} data-done={done(run,fixture)}>{done(run,fixture) ? '✓' : target===fixture.id?'◆':'·'}</span>
        </Html>}
      </group>)}
    </ArchiveWorld>
  </Canvas>
}
