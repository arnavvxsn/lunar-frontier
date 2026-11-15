import { useMemo, useRef } from 'react'
import type { MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { CubicBezierCurve3, Euler, MathUtils, PerspectiveCamera, Quaternion, Vector3 } from 'three'
import type { Group } from 'three'
import { Block, Plate, Tube } from '../outpost/models'
import { Fittings } from '../outpost/hardware'
import { bounds, gravity, groundAt, habitat, landingPad, obstacles, spawn } from './marsConfig'
import type { MarsInput, MarsPose, MarsRover } from './marsConfig'
import PilotLander from './PilotLander'

type Props = {
  input: MutableRefObject<MarsInput>
  pose: MutableRefObject<MarsPose>
  rover: MutableRefObject<MarsRover>
  arrival: boolean
  paused: boolean
  reduced: boolean
  onReady: () => void
  onPose: (pose: MarsPose) => void
}
type Shot = 'arrival' | 'blend' | 'walk'

const bootRadius = .27
const eyeHeight = 1.66
const initialPitch = -.025
const hopImpulse = 2.13
const descentTime = 6.5
const arrivalLength = 7.45
const habitatDeck = .03
const wallThickness = .22
const halfWidth=habitat.width/2
const halfDepth=habitat.depth/2

function isInside(x:number,z:number) {
  return Math.abs(x-habitat.x)<halfWidth && Math.abs(z-habitat.z)<halfDepth
}

function canWalk(x:number,z:number,vehicle=false) {
  const radius=vehicle?1.3:bootRadius
  if (x-radius<bounds.minX || x+radius>bounds.maxX || z-radius<bounds.minZ || z+radius>bounds.maxZ) return false
  const width=Math.abs(x-habitat.x)
  const long=z-habitat.z
  const border=radius+wallThickness/2
  if (width<=halfWidth+border && Math.abs(long)<=halfDepth+border) {
    if(vehicle)return false
    if (width>halfWidth-border) return false
    if (long<-halfDepth+border) return false
    if (long>halfDepth-border && width>habitat.doorWidth/2-radius) return false
    if (isInside(x,z) && (width>7.95 || long<-2.7&&width>2 || long>2.25&&width>2.1)) return false
  }
  return !obstacles.some(rock=>Math.hypot(x-rock.x,z-rock.z)<radius+rock.radius)
}

function clearStep(x:number,z:number,dx:number,dz:number,vehicle=false) {
  const nextX=canWalk(x+dx,z,vehicle)?x+dx:x
  return [nextX,canWalk(nextX,z+dz,vehicle)?z+dz:z] as const
}

function floorAt(x:number,z:number) {
  // Blend the apron and deck across the doorway rather than moving the eye in a step.
  const long=z-habitat.z
  const wayIn=Math.abs(x-habitat.x)<habitat.doorWidth/2 && Math.abs(long-halfDepth)<=.38
  if(wayIn){
    const t=MathUtils.smoothstep(long,halfDepth-.38,halfDepth+.38)
    return MathUtils.lerp(habitatDeck,groundAt(x,z),t)
  }
  return isInside(x,z)?habitatDeck:groundAt(x,z)
}

function dismount(rover:MarsRover) {
  const {x,z,yaw} = rover
  rover.speed=0
  const sideX=Math.cos(yaw),sideZ=-Math.sin(yaw)
  const tailX=Math.sin(yaw),tailZ=Math.cos(yaw)
  const exits=[
    [x+sideX*2.1,z+sideZ*2.1],[x-sideX*2.1,z-sideZ*2.1],
    [x+tailX*2.65,z+tailZ*2.65],[x-tailX*2.65,z-tailZ*2.65],
    [x+sideX*2.3+tailX,z+sideZ*2.3+tailZ],[x-sideX*2.3-tailX,z-sideZ*2.3-tailZ],
  ]
  return exits.find(([a,b])=>canWalk(a,b) && !isInside(a,b)) ?? [spawn.x,spawn.z]
}

function drive(rover:MarsRover,forward:number,strafe:number,dt:number) {
  const target=forward>0?6.1*forward:2.25*forward
  const accelerate=forward===0?2.25:Math.sign(target)!==Math.sign(rover.speed)?2.2:1.4
  rover.speed=MathUtils.damp(rover.speed,target,accelerate,dt)
  if (Math.abs(rover.speed)<.025) rover.speed=0
  const traction=MathUtils.clamp(rover.speed*.36,-.82,1.22)
  rover.yaw -= strafe*traction*dt
  const dx=-Math.sin(rover.yaw)*rover.speed*dt
  const dz=-Math.cos(rover.yaw)*rover.speed*dt
  const [x,z]=clearStep(rover.x,rover.z,dx,dz,true)
  if (Math.hypot(x-rover.x,z-rover.z)<Math.hypot(dx,dz)*.54) rover.speed*=.43
  rover.x=x
  rover.z=z
}

function takeLook(input:MarsInput) {
  const [lookX,lookY]=input.look
  const jump=input.jump
  input.look[0]=input.look[1]=0
  input.jump=false
  return {lookX,lookY,jump}
}

function publishPose(ref:MutableRefObject<MarsPose>,next:MarsPose) {
  ref.current=next
}

function PilotGlove({side}:{side:number}) {
  return <group rotation={[.33,-side*.24,-side*.22]}>
    <Plate at={[0,-.037,.07]} size={[.167,.153,.39]} radius={.065} finish="fabric" color="#ded4bc"/>
    <Plate at={[0,-.021,-.057]} size={[.18,.17,.1]} radius={.035} finish="rubber" color="#263139"/>
    <Plate at={[0,.008,-.119]} size={[.183,.113,.047]} radius={.021} finish="paint" color="#aa583a"/>
    <Plate at={[0,.007,-.183]} size={[.153,.10,.13]} radius={.035} finish="fabric" color="#bead95"/>
    <Plate at={[-side*.086,-.018,-.166]} turn={[.13,side*.51,0]} size={[.054,.065,.117]} radius={.024} finish="rubber" color="#565359"/>
    <Fittings pieces={[-.052,-.017,.02,.055].map((x,i)=>({at:[x,.001,-.248+Math.abs(i-1)*.004],size:[.03,.048,.069],turn:[.18,0,(i-1.5)*.115],color:'#817773'}))}/>
    {side===-1&&<>
      <Plate at={[0,.048,-.005]} size={[.092,.023,.094]} radius={.014} finish="alloy" color="#384243"/>
      <Block at={[0,.061,-.007]} size={[.067,.006,.072]} color="#193a3b" glow="#1d5351"/>
      <Tube at={[0,.069,-.01]} radius={.02} length={.004} color="#8bb6a7"/>
    </>}
  </group>
}

export default function MarsPilot({input,pose,rover,arrival,paused,reduced,onReady,onPose}:Props) {
  const player = useRef({
    x:pose.current.x,z:pose.current.z,yaw:pose.current.yaw,pitch:pose.current.pitch,
    jumpHeight:0, v:0, driftX:0, driftZ:0, carYaw:0, carPitch:initialPitch, boarded:false,
    stride:0, sway:0, report:0,
  })
  const shot=useRef<{phase:Shot;elapsed:number;blend:number;fall:number}>({phase:arrival?'arrival':'walk',elapsed:arrival?0:arrivalLength,blend:0,fall:0})
  const flight=useRef(arrival&&!reduced?0:descentTime)
  const seatChange=useRef(1)
  const gloveRig=useRef<Group>(null)
  const hands=useRef<(Group|null)[]>([])
  const vectors=useMemo(()=>({
    arrivalPath:new CubicBezierCurve3(
      new Vector3(26,17.8,35.5),new Vector3(23,13.2,36),new Vector3(4,8.2,30.5),new Vector3(-2.1,4.25,23),
    ),
    flightFocus:new Vector3(), nextEye:new Vector3(), focus:new Vector3(),
    blendEye:new Vector3(), blendOrientation:new Quaternion(), orientation:new Quaternion(),
    seatEye:new Vector3(), seatOrientation:new Quaternion(), angles:new Euler(0,0,0,'YXZ'),
  }),[])

  useFrame(({camera,size},raw)=>{
    const dt=Math.min(raw,.055)
    const s=player.current
    const keys=input.current
    const {lookX,lookY,jump}=takeLook(keys)
    const r=rover.current
    const film=shot.current
    const { arrivalPath, flightFocus, focus, nextEye, blendEye, blendOrientation, orientation, seatEye, seatOrientation, angles }=vectors
    const portrait=size.width<size.height
    let fov=portrait?68:57

    if(film.phase==='arrival'){
      film.elapsed+=Math.min(raw,.11)
      const moving=!reduced
      const position=moving?MathUtils.smootherstep(film.elapsed,.25,arrivalLength):.68
      arrivalPath.getPoint(position,camera.position)
      if(portrait)camera.position.z+=3.8
      const shift=moving?MathUtils.smoothstep(film.elapsed,3.7,arrivalLength-.3):1
      const landerY=groundAt(...landingPad)+(moving?6+17*(1-MathUtils.smoothstep(film.elapsed,0,descentTime)):5)
      flightFocus.set(landingPad[0]-.25,landerY,landingPad[1])
      focus.set(-2,1.7,-9).lerpVectors(flightFocus,focus,shift)
      camera.lookAt(focus)
      fov=portrait?70:58
      flight.current=moving?Math.min(descentTime,film.elapsed):descentTime
      if(!arrival||film.elapsed>(moving?arrivalLength:2.1)){
        film.phase='blend'
        film.blend=0
        blendEye.copy(camera.position)
        blendOrientation.copy(camera.quaternion)
        film.fall=flight.current
      }
    }
    if(film.phase==='blend'){
      const duration=reduced?.13:arrival?.8:.54
      film.blend+=Math.min(raw,.11)
      const t=MathUtils.smootherstep(film.blend,0,duration)
      flight.current=MathUtils.lerp(film.fall,descentTime,t)
      nextEye.set(s.x,floorAt(s.x,s.z)+eyeHeight,s.z)
      orientation.setFromEuler(angles.set(s.pitch,s.yaw,0,'YXZ'))
      camera.position.lerpVectors(blendEye,nextEye,t)
      camera.quaternion.slerpQuaternions(blendOrientation,orientation,t)
      if(film.blend>=duration){
        film.phase='walk'
        if(arrival)onReady()
      }
    }else if(film.phase==='walk'){
      const forwardKey=Number(keys.keys.has('KeyW')||keys.keys.has('ArrowUp'))-Number(keys.keys.has('KeyS')||keys.keys.has('ArrowDown'))
      const sideKey=Number(keys.keys.has('KeyD')||keys.keys.has('ArrowRight'))-Number(keys.keys.has('KeyA')||keys.keys.has('ArrowLeft'))
      const forward=forwardKey-keys.move[1], strafe=sideKey+keys.move[0]
      const moving=Math.max(1,Math.hypot(forward,strafe))
      if(s.boarded!==r.boarded){
        seatChange.current=0
        seatEye.copy(camera.position)
        seatOrientation.copy(camera.quaternion)
      }
      let indoors=isInside(s.x,s.z)
      if(s.boarded&&!r.boarded){
        const [x,z]=dismount(r)
        Object.assign(s,{x,z,yaw:r.yaw,pitch:initialPitch,v:0,driftX:0,driftZ:0,jumpHeight:0})
        indoors=false
      }
      if(r.boarded){
        if(!s.boarded){s.carYaw=0;s.carPitch=initialPitch}
        if(!paused){
          drive(r,MathUtils.clamp(forward,-1,1),MathUtils.clamp(strafe,-1,1),dt)
          s.carYaw=MathUtils.clamp(s.carYaw-lookX*.0031,-1.65,1.65)
          s.carPitch=MathUtils.clamp(s.carPitch-lookY*.0031,-.9,.9)
        }
        const heading=r.yaw+s.carYaw
        const terrain=groundAt(r.x,r.z)
        const tilt=Math.sin(r.yaw)*.55, pitch=Math.cos(r.yaw)*.55
        const slope=Math.atan2(groundAt(r.x-tilt,r.z-pitch)-groundAt(r.x+tilt,r.z+pitch),1.1)
        const rumble=reduced?0:Math.sin(s.stride*12)*Math.min(.018,Math.abs(r.speed)*.003)
        s.stride += dt*Math.abs(r.speed)
        camera.position.set(r.x,terrain+1.55+rumble,r.z)
        camera.rotation.set(s.carPitch+slope*.45,heading,0,'YXZ')
        publishPose(pose,{x:r.x,y:terrain,z:r.z,yaw:heading,pitch:s.carPitch,inside:false})
      }else{
        if(paused){ s.driftX=0; s.driftZ=0 }
        if(!paused){
          s.yaw=MathUtils.euclideanModulo(s.yaw-lookX*.0031+Math.PI,Math.PI*2)-Math.PI
          s.pitch=MathUtils.clamp(s.pitch-lookY*.0031,-1.29,1.23)
          const running=!indoors&&(keys.keys.has('ShiftLeft')||keys.keys.has('ShiftRight'))
          const pace=indoors?2.45:running?5:3.35
          const speedX=(Math.cos(s.yaw)*strafe-Math.sin(s.yaw)*forward)/moving*pace
          const speedZ=(-Math.sin(s.yaw)*strafe-Math.cos(s.yaw)*forward)/moving*pace
          const airborne=s.jumpHeight>0||s.v>0
          const response=airborne?4.6:18
          s.driftX=MathUtils.damp(s.driftX,speedX,response,dt)
          s.driftZ=MathUtils.damp(s.driftZ,speedZ,response,dt)
          const dx=s.driftX*dt,dz=s.driftZ*dt
          const [x,z]=clearStep(s.x,s.z,dx,dz)
          const distance=Math.hypot(x-s.x,z-s.z)
          s.stride+=airborne?0:distance
          s.sway=MathUtils.damp(s.sway,Math.min(1,distance/(Math.max(.001,dt)*3.8)),9,dt)
          s.x=x
          s.z=z
          indoors=isInside(x,z)
          if(jump&&!airborne&&!indoors)s.v=hopImpulse
          if(s.jumpHeight>0||s.v>0){
            s.jumpHeight=Math.max(0,s.jumpHeight+s.v*dt-.5*gravity*dt*dt)
            s.v=s.jumpHeight>0?s.v-gravity*dt:0
          }
          if(indoors){s.v=0;s.jumpHeight=0}
        }
        const bob=paused||reduced?0:Math.sin(s.stride*8.2)*s.sway*.023
        const floor=floorAt(s.x,s.z)+s.jumpHeight
        camera.position.set(s.x,floor+eyeHeight+bob,s.z)
        camera.rotation.set(s.pitch,s.yaw,0,'YXZ')
        publishPose(pose,{x:s.x,y:floor,z:s.z,yaw:s.yaw,pitch:s.pitch,inside:indoors})
      }
      if(seatChange.current<1){
        seatChange.current=Math.min(1,seatChange.current+raw/(reduced?.1:.25))
        const settle=MathUtils.smootherstep(seatChange.current,0,1)
        camera.position.lerp(seatEye,1-settle)
        camera.quaternion.slerp(seatOrientation,1-settle)
      }
      s.boarded=r.boarded
      s.report+=dt
      if(s.report>=.115){
        s.report=0
        onPose(pose.current)
      }
    }

    if(camera instanceof PerspectiveCamera && camera.fov!==fov){
      camera.fov=fov
      camera.updateProjectionMatrix()
    }

    const glove=gloveRig.current
    if(glove){
      glove.visible=film.phase==='walk' && !r.boarded && !paused
      if(glove.visible){
        glove.position.copy(camera.position)
        glove.quaternion.copy(camera.quaternion)
        hands.current.forEach((hand,index)=>{
          if(!hand)return
          const side=index===0?-1:1
          const stride=reduced?0:Math.sin(s.stride*5.7+index*Math.PI)*s.sway
          hand.position.set(side*(portrait?.34:.49),-.46+stride*.043,-.77+stride*.028)
          hand.rotation.set(stride*.19,0,side*stride*.10)
        })
      }
    }
  })

  return <>
    <PilotLander flight={flight} descentTime={descentTime}/>
    <group ref={gloveRig} visible={false}>
      {[-1,1].map((side,i)=><group key={side} ref={node=>{hands.current[i]=node}}><PilotGlove side={side}/></group>)}
    </group>
  </>
}
