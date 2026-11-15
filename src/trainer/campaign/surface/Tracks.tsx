import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, Object3D } from 'three'
import type { InstancedMesh } from 'three'
import type { WorldProps } from '../types'
import { roverGround } from './sites'

const pairs=128
const ray = Math.PI/2

function treadMap() {
  const image=document.createElement('canvas')
  image.width=32;image.height=64
  const ctx=image.getContext('2d')
  if(ctx){
    ctx.fillStyle='#302a2148'
    ctx.fillRect(1,0,30,64)
    for(let row=0;row<4;row++){
      const y = row*16
      ctx.strokeStyle='#25231c80';ctx.lineWidth=3.4
      ctx.beginPath();ctx.moveTo(1,y+4);ctx.lineTo(16,y+12);ctx.lineTo(30,y+4);ctx.stroke()
      ctx.strokeStyle='#ede0be42';ctx.lineWidth=1
      ctx.beginPath();ctx.moveTo(2,y+5.7);ctx.lineTo(16,y+13.8);ctx.lineTo(29,y+5.7);ctx.stroke()
    }
  }
  const texture=new CanvasTexture(image)
  texture.anisotropy=6
  return texture
}

export function RoverTracks({rig,phase,stage}: Pick<WorldProps,'rig'|'phase'|'stage'>) {
  const tracks=useRef<InstancedMesh>(null)
  const active=useRef({index:0,x:0,z:0,stage:-1})
  const steps=useMemo(()=>new Object3D(),[])
  const map=useMemo(()=>treadMap(),[])
  useEffect(()=>()=>map.dispose(),[map])
  useLayoutEffect(()=>{
    if(!tracks.current)return
    steps.scale.setScalar(0);steps.updateMatrix()
    for(let i=0;i<pairs*2;i++)tracks.current.setMatrixAt(i,steps.matrix)
    tracks.current.instanceMatrix.needsUpdate=true
    steps.scale.setScalar(1)
  },[steps])
  useFrame(()=>{
    const tread=tracks.current
    if(!tread||phase!=='play'||(stage!==1&&stage!==3))return
    const state=rig.current, stamp=active.current
    if (stamp.stage!==stage) {
      stamp.stage=stage;stamp.x=state.x;stamp.z=state.z
      return
    }
    if(Math.abs(state.speed)<.21||Math.hypot(stamp.x-state.x,stamp.z-state.z)<.30)return
    const sin=Math.sin(state.yaw),cos=Math.cos(state.yaw)
    for(const side of [-1,1]){
      const x=state.x+side*.91*cos+1.13*sin,z=state.z-side*.91*sin+1.13*cos
      const slopeX=(roverGround(x+.19*cos,z-.19*sin)-roverGround(x-.19*cos,z+.19*sin))/.38
      const slopeZ=(roverGround(x+.19*sin,z+.19*cos)-roverGround(x-.19*sin,z-.19*cos))/.38
      steps.position.set(x,roverGround(x,z)+.018,z)
      steps.rotation.set(-ray+Math.atan(slopeZ),state.yaw,Math.atan(slopeX),'YXZ')
      steps.updateMatrix()
      tread.setMatrixAt(stamp.index*2+(side>0?1:0),steps.matrix)
    }
    tread.instanceMatrix.needsUpdate=true
    stamp.index=(stamp.index+1)%pairs
    stamp.x=state.x;stamp.z=state.z
  })
  return <instancedMesh ref={tracks} args={[undefined,undefined,pairs*2]} frustumCulled={false}>
    <planeGeometry args={[.198,.319]}/>
    <meshBasicMaterial map={map} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4}/>
  </instancedMesh>
}
