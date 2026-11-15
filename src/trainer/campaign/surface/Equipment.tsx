import { useEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { containFace, displayFace } from '../../outpost/displayFace'
import { BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, MathUtils, SRGBColorSpace } from 'three'
import type { Group } from 'three'
import { Block, Decal, Plate, Tube } from '../../outpost/models'
import { Cable, Fittings } from '../../outpost/hardware'
import type { Position } from '../../outpost/views'
import type { WorldProps } from '../types'
import { coneGround } from './sites'

const metal = '#a0a39a'
const graphite = '#434440'
const light = '#e0dbbb'
const canvas = '#b9ad90'
const pi = Math.PI

export function MET({at,inUse,towed,rig,reduced,rollingDistance,handleAngle}: Pick<WorldProps,'rig'|'reduced'> & {
  at:Position;inUse:boolean;towed:boolean;rollingDistance?:RefObject<number>;handleAngle?:number
}) {
  const cart=useRef<Group>(null)
  const wheels=useRef<(Group|null)[]>([])
  useFrame((_,dt)=>{
    const visible=cart.current
    if(!visible)return
    if(rollingDistance&&!reduced){
      wheels.current.forEach(wheel=>{if(wheel)wheel.rotation.x=rollingDistance.current/.202})
    }
    if(!towed)return
    const actor=rig.current
    const x=actor.x+Math.sin(actor.yaw)*1.63,z=actor.z+Math.cos(actor.yaw)*1.63
    const priorX=visible.position.x,priorZ=visible.position.z
    visible.position.x=MathUtils.damp(priorX,x,4,dt)
    visible.position.z=MathUtils.damp(priorZ,z,4,dt)
    visible.position.y=coneGround(visible.position.x,visible.position.z)
    const aim=Math.atan2(actor.x-visible.position.x,actor.z-visible.position.z)
    const turn=Math.atan2(Math.sin(aim-visible.rotation.y),Math.cos(aim-visible.rotation.y))
    visible.rotation.y+=turn*Math.min(1,dt*5)
    if(!reduced)wheels.current.forEach(wheel=>{
      if(wheel)wheel.rotation.x+=Math.hypot(priorX-visible.position.x,priorZ-visible.position.z)/.202
    })
  })
  return <group ref={cart} position={at} rotation={[0,.3,0]}>
    <Fittings pieces={[-1,1].flatMap(side=>[
      {at:[side*.40,.443,-.055],size:[.031,.036,1.14],color:metal},
      {at:[side*.40,.410,.311],size:[.033,.034,.61],turn:[-.16,0,0],color:metal},
      {at:[side*.31,.373,.35],size:[.035,.034,.42],turn:[.25,0,-.27*side],color:metal},
    ])}/>
    <Plate at={[0,.449,.005]} size={[.72,.092,.93]} color="#898e87" radius={.015} finish="alloy"/>
    <Plate at={[0,.513,-.033]} size={[.65,.018,.72]} color="#bdbaa3" radius={.016} finish="paint"/>
    <Tube at={[0,.207,-.242]} radius={.032} length={.88} turn={[0,0,pi/2]} color={graphite}/>
    {[-1,1].map((side,index)=><group key={side} position={[side*.44,.208,-.24]}>
      <group ref={node=>{wheels.current[index]=node}}>
        <Tube at={[0,0,0]} radius={.202} length={.103} color="#343733" turn={[0,0,pi*.5]} finish="rubber"/>
        <Tube at={[side*.053,0,0]} radius={.118} length={.022} color="#909388" turn={[0,0,pi*.5]} finish="alloy"/>
        <Tube at={[side*.068,0,0]} radius={.048} length={.034} color={metal} turn={[0,0,pi*.5]} finish="alloy"/>
        <Fittings shape="hex" pieces={[-1,1].flatMap(x=>[-1,1].map(z=>({at:[side*.07,x*.057,z*.057],size:[.025,.021,.025],color:graphite,turn:[0,0,pi*.5]})))}/>
      </group>
      <Tube at={[0,-.029,.595]} radius={.021} length={.33} color={metal} turn={[.37,0,0]} finish="alloy"/>
      <Plate at={[0,-.179,.55]} size={[.07,.029,.087]} color="#73766f" radius={.009}/>
    </group>)}
    <group position={[0,.407,.295]} rotation-x={handleAngle === undefined ? 0 : MathUtils.degToRad((68 - handleAngle) * .33)}>
      <Tube at={[0,.195,.425]} radius={.022} length={.93} turn={[1.15,0,0]} color={metal} finish="alloy"/>
      <Tube at={[0,.377,.85]} radius={.034} length={.26} turn={[0,0,pi*.5]} color="#5f6156" finish="rubber"/>
    </group>
    <Plate at={[0,.67,.485]} size={[.29,.017,.217]} color="#aaa79a" turn={[.44,0,0]} radius={.012}/>
    <Decal at={[0,.686,.487]} size={[.25,.18]} title="FRA MAURO" subtitle="EVA MAP · EAST TRAVERSE" turn={[-1.13,0,0]} branded={false} accent="#574a3b"/>
    <Plate at={[.173,.623,.079]} size={[.26,.214,.34]} color="#c4bca7" finish="fabric" radius={.03}/>
    <Cable points={[[.102,.539,.241],[.112,.685,.231],[.116,.735,.093],[.114,.682,-.074],[.107,.539,-.064]]} radius={.012} color="#756c56"/>
    <Plate at={[-.19,.624,-.164]} size={[.26,.214,.227]} color="#74766d" finish="alloy" radius={.017}/>
    <Tube at={[-.19,.637,-.299]} radius={.064} length={.11} turn={[pi/2,0,0]} color={graphite} finish="alloy"/>
    <Tube at={[-.19,.637,-.36]} radius={.046} length={.014} turn={[pi/2,0,0]} color="#355255"/>
    <Fittings pieces={Array.from({length:7},(_,i)=>({
      at:[-.292+i*.034,.553,.295],size:[.02,.033,.24],color:i%3?'#8d9287':'#625e50',
    }))}/>
    {!inUse&&<Plate at={[.14,.569,-.32]} size={[.15,.11,.195]} color="#e0d2ab" finish="fabric" radius={.026}/>}
  </group>
}

export function GeologyStation({at,sampled,saddle=false,basalt=false}: {at:Position;sampled:boolean;saddle?:boolean;basalt?:boolean}) {
  return <group position={at}>
    {saddle && <group position={[0,.35,-.65]} rotation={[.25,-.68,.47]}>
      <mesh scale={[1.23,.85,.82]} castShadow receiveShadow><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color="#9b9380" roughness={.99}/></mesh>
      <mesh position={[.62,.25,.29]} rotation={[.51,.9,.33]} scale={[.84,.69,.52]} castShadow receiveShadow><icosahedronGeometry args={[1,0]}/><meshStandardMaterial color="#aaa28c" roughness={.98}/></mesh>
      <mesh position={[-.43,-.23,.51]} rotation={[-.1,-.81,.17]} scale={[.58,.37,.38]} castShadow receiveShadow><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color="#756f62" roughness={1}/></mesh>
    </group>}
    <Tube at={[.31,.308,.061]} radius={.026} length={.602} color={metal} turn={[.12,0,.11]} finish="alloy"/>
    <Block at={[.31,.636,.044]} size={[.14,.094,.083]} color="#ccc1a0"/>
    <Fittings pieces={[-.035,.034].map(x=>({at:[.31+x,.659,.091],size:[.021,.031,.013],color:graphite}))}/>
    <Plate at={[.31,.058,.061]} size={[.25,.114,.18]} color="#c1b79a" finish="fabric" radius={.025}/>
    <Plate at={[.655,.062,.327]} size={[.38,.115,.284]} color={sampled?'#bdb992':'#828679'} finish={sampled?'fabric':'alloy'} radius={.023}/>
    <Tube at={[-.22,.036,.20]} radius={.028} length={.58} color="#b4b2a3" finish="alloy" turn={[pi/2,0,.38]}/>
    <Plate at={[-.43,.062,.20]} size={[.16,.06,.079]} color="#515450" turn={[0,.38,0]} radius={.013}/>
    {!sampled&&<group position={[.057,.119,.408]} rotation={[.29,1.1,.38]}>
      <mesh scale={[.16,.13,.11]} castShadow>
        <dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color={saddle?'#b3a890':basalt?'#817f6d':'#8c7a64'} roughness={.96}/>
      </mesh>
      {basalt&&<Fittings shape="hex" pieces={[-.085,-.049,.035,.094].map((x,i)=>({
        at:[x,.085-i*.008,.055+i*.006],size:[.02,.018,.016],turn:[.3,i*.43,.81],color:i%2?'#afb09a':'#615d52',
      }))}/>}
    </group>}
  </group>
}

function flagTexture() {
  const paper = document.createElement('canvas')
  paper.width=304
  paper.height=160
  const ctx=paper.getContext('2d')
  if(ctx){
    for(let row=0;row<13;row++){
      ctx.fillStyle=row%2?'#eee6d1':'#9f4943'
      ctx.fillRect(0,row*160/13,304,13)
    }
    ctx.fillStyle='#263b56'
    ctx.fillRect(0,0,124,86)
    ctx.fillStyle='#f6f2e4'
    for(let row=0;row<9;row++)for(let star=0;star<(row%2?5:6);star++){
      const x=(star+.8+(row%2*.5))*18.5,y=(row+.95)*8.38
      ctx.beginPath()
      for(let i=0;i<10;i++){
        const a=-pi/2+i*pi/5,r=i%2?1.2:2.53
        ctx.lineTo(x+r*Math.cos(a),y+r*Math.sin(a))
      }
      ctx.fill()
    }
  }
  const flag=new CanvasTexture(paper)
  flag.colorSpace=SRGBColorSpace
  flag.anisotropy = 8
  return flag
}

export function Flag({at}: {at:Position}) {
  const flag=useMemo(()=>flagTexture(),[])
  const mesh=useMemo(()=>{
    const paper = new BufferGeometry()
    const pos:number[]=[],uv:number[]=[],idx:number[]=[]
    for(let row=0;row<=13;row++)for(let col=0;col<=23;col++){
      const u=col/23,v=row/13
      pos.push(u*1.52,1.28+v*.79+.05*Math.sin(u*11)*(1-v), u*.039 + Math.sin(u*15+.31*v)*.103*(.15+(1-v)*.84))
      uv.push(u,v)
      if(row<13&&col<23){
        const i=row*24+col
        idx.push(i,i+24,i+1,i+1,i+24,i+25)
      }
    }
    paper.setAttribute('position',new Float32BufferAttribute(pos,3))
    paper.setAttribute('uv',new Float32BufferAttribute(uv,2))
    paper.setIndex(idx)
    paper.computeVertexNormals()
    return paper
  },[])
  useEffect(()=>()=>{mesh.dispose();flag.dispose()},[mesh,flag])
  return <group position={at} rotation={[0,.4,0]}>
    <Tube at={[0,1.08,0]} radius={.026} length={2.16} color="#b0a99d" finish="alloy"/>
    <Tube at={[.77,2.076,0]} radius={.019} length={1.54} color="#aeada1" turn={[0,0,pi/2]}/>
    <Tube at={[0,1.31,0]} radius={.032} length={.072} color="#797a72"/>
    <mesh geometry={mesh} castShadow><meshStandardMaterial map={flag} roughness={.84} side={DoubleSide}/></mesh>
  </group>
}

function hammockFabric(y: number, angle: number) {
  const nodes: number[] = [], uv: number[] = [], indices:number[] = []
  const strip=new BufferGeometry()
  for(let row=0;row<=8;row++){
    const v=row/8
    for(let col=0;col<=16;col++){
      const u=col/16,x=(u-.5)*1.58,z=(v-.5)*.54*(.1+.9*Math.sin(u*pi))
      nodes.push(x*Math.cos(angle)-z*Math.sin(angle),y-.182*Math.sin(u*pi)*(.46+.54*Math.sin(v*pi)),x*Math.sin(angle)+z*Math.cos(angle))
      uv.push(u,v)
      if(col===16||row===8)continue
      const i=row*17+col
      indices.push(i,i+17,i+1,i+1,i+17,i+18)
    }
  }
  strip.setAttribute('position',new Float32BufferAttribute(nodes,3))
  strip.setAttribute('uv',new Float32BufferAttribute(uv,2))
  strip.setIndex(indices);strip.computeVertexNormals()
  return strip
}

export function RestGear({open,secure,at,reduced}: {open:boolean;secure:boolean;at:Position;reduced:boolean}) {
  const rig=useRef<Group>(null)
  const lower=useMemo(()=>hammockFabric(.94,.1),[])
  const upper=useMemo(()=>hammockFabric(1.59,-.13),[])
  useEffect(()=>()=>{lower.dispose();upper.dispose()},[lower,upper])
  useFrame((_,dt)=>{
    if(rig.current)rig.current.scale.z=reduced?(open?1:.02):MathUtils.damp(rig.current.scale.z,open?1:.02,5,dt)
  })
  return <group position={at}>
    <Plate at={[0,.285,.076]} size={[.74,.49,.27]} color={secure?'#b5b19d':'#8b8c7c'} finish="fabric" radius={.038}/>
    <Fittings pieces={[-.21,.24].map(x=>({at:[x,.282,.219],size:[.051,.484,.027],color:'#8a774f'}))}/>
    <Decal at={[.04,.359,.22]} size={[.27,.081]} title="CREW STOWAGE" subtitle={secure?'LATCHED':'REST PERIOD'} accent="#574d37" branded={false}/>
    <group ref={rig} scale-z={.02} visible={open}>
      <mesh geometry={lower} castShadow><meshStandardMaterial color={canvas} side={DoubleSide} roughness={.94}/></mesh>
      <mesh geometry={upper} castShadow><meshStandardMaterial color="#c6c0a7" side={DoubleSide} roughness={.94}/></mesh>
      {[.94,1.59].flatMap(y=>[-1,1].map(x=><Cable key={y+x} points={[[x*.775,y,0],[x*.88,y+.12,-.065],[x*.98,y+.15,-.1]]} radius={.013} color={light} segments={6}/>))}
    </group>
  </group>
}

export function AnalogMeter({at,turn,size,label,needle}: {
  at:Position; turn:Position; size:[number,number]; label:string; needle?:number
}) {
  const [faceWidth,faceHeight]=size
  const face=useMemo(()=>{
    const {ctx,texture,width,height}=displayFace([faceWidth,faceHeight],140)
    if(ctx)containFace(ctx,width,height,280,140,'#252824',()=>{
      const fill=ctx.createLinearGradient(0,0,0,140)
      fill.addColorStop(0,'#252824');fill.addColorStop(1,'#0c100f')
      ctx.fillStyle=fill;ctx.fillRect(0,0,280,140)
      ctx.strokeStyle='#797b6b';ctx.lineWidth=3;ctx.strokeRect(6,6,268,128)
      ctx.strokeStyle='#cec6a6';ctx.lineWidth=2.5;ctx.beginPath()
      ctx.arc(140,111,74,pi*1.09,pi*1.91);ctx.stroke()
      for(let i=0;i<=10;i++){
        const a=(1.09+i*.082)*pi, inner=i%5===0?56:63
        ctx.lineWidth=i%5===0?3.5:2.3
        ctx.beginPath();ctx.moveTo(140+inner*Math.cos(a),111+inner*Math.sin(a))
        ctx.lineTo(140+75*Math.cos(a),111+75*Math.sin(a));ctx.stroke()
      }
      if(needle!==undefined){
        const a=(1.09+.82*needle)*pi
        ctx.strokeStyle='#df8d57';ctx.lineWidth=4.2;ctx.beginPath();ctx.moveTo(140,111)
        ctx.lineTo(140+61*Math.cos(a),111+61*Math.sin(a));ctx.stroke()
      }
      ctx.fillStyle='#cfcbbb';ctx.textAlign='center';ctx.font='600 19px monospace'
      ctx.fillText(label,140,31,236)
      ctx.font='13px monospace';ctx.fillText(needle===undefined?'NO INDICATION':'0        25        50',140,127,227)
    })
    return texture
  },[faceWidth,faceHeight,label,needle])
  useEffect(()=>()=>face.dispose(),[face])
  return <mesh position={at} rotation={turn}>
    <planeGeometry args={size}/>
    <meshStandardMaterial map={face} roughness={.49} metalness={.2} emissiveMap={face} emissive="#cab98c" emissiveIntensity={.55}/>
  </mesh>
}
