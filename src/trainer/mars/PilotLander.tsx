import { useEffect, useMemo, useRef } from 'react'
import type { MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, CanvasTexture, MathUtils, Quaternion, SRGBColorSpace, Vector2, Vector3 } from 'three'
import type { Group, Sprite } from 'three'
import { Block, Decal, Plate, Tube } from '../outpost/models'
import { Cable, Fittings } from '../outpost/hardware'
import { finishFor } from '../outpost/materials'
import type { Position } from '../outpost/views'
import { groundAt, landingPad } from './marsConfig'

const hingeY=2.35
const motorAngles=[Math.PI/4, Math.PI*3/4, Math.PI*5/4, Math.PI*7/4]
const propellantRing='#9d6238'
const warmSkin='#d4cbb5'
const ceramic='#383036'
const darkSteel='#595253'
const bodySections=[
  [0,.95],[1.92,.95],[3.74,1.05],[4.56,1.41],[4.92,1.79],[5.0,2.27],[4.94,2.64],
  [4.53,3.17],[4.01,3.66],[3.29,4.32],[2.56,5.03],[2.04,5.62],[1.76,5.88],[1.6,6.02],[0,6.02],
].map(([r,y])=>new Vector2(r,y))
const heatShield=[
  [0,.937],[1.92,.938],[3.75,1.034],[4.57,1.394],[4.94,1.782],[5.013,2.267],[4.995,2.37],
].map(([r,y])=>new Vector2(r,y))
const horizontalRings=[
  {r:4.98,y:2.48,radius:.056,color:'#b87548'}, {r:4.59,y:3.10,radius:.027,color:'#7c6c63'},
  {r:3.63,y:4.04,radius:.026,color:'#c9b497'}, {r:2.51,y:5.10,radius:.028,color:'#878177'},
  {r:1.64,y:6.04,radius:.045,color:'#676268'},
]

function LanderStrut({from,to,radius,color}:{from:Position;to:Position;radius:number;color:string}) {
  const end=new Vector3(...to)
  const origin=new Vector3(...from)
  const axis=end.clone().sub(origin)
  const quaternion=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),axis.clone().normalize())
  return <mesh position={origin.lerp(end,.5)} quaternion={quaternion} castShadow>
    <cylinderGeometry args={[radius,radius,axis.length(),9]}/>
    <meshStandardMaterial color={color} {...finishFor('alloy')}/>
  </mesh>
}
function LandingLeg({angle}:{angle:number}) {
  return <group rotation-y={angle}>
    <Plate at={[0,hingeY,4.6]} size={[.86,.56,.97]} radius={.11} finish="alloy" color="#776960"/>
    <LanderStrut from={[0,hingeY,4.88]} to={[0,.25,6.07]} radius={.158} color="#b38c62"/>
    <LanderStrut from={[0,1.54,4.63]} to={[0,.28,6.07]} radius={.117} color="#666367"/>
    <LanderStrut from={[-.6,1.704,4.7]} to={[0,.33,6.035]} radius={.076} color="#929597"/>
    <LanderStrut from={[.6,1.704,4.7]} to={[0,.33,6.035]} radius={.076} color="#929597"/>
    <Tube at={[0,.105,6.08]} radius={.46} length={.177} finish="alloy" color="#87745f"/>
    <Tube at={[0,.031,6.08]} radius={.498} length={.062} finish="rubber" color="#65524c"/>
    <Tube at={[0,.229,6.08]} radius={.17} length={.16} finish="alloy" color="#696a6b"/>
    <Cable points={[[.39,2.44,4.6],[.42,1.94,4.78],[.28,1.55,5.24],[.13,.9,5.8]]} radius={.032} color="#4d413d"/>
    <Fittings shape="hex" pieces={[-1,1].flatMap(side=>[1.86,2.46].map(y=>({at:[side*.27,y,5.07],size:[.098,.077,.09],turn:[Math.PI/2,0,0],color:'#c5a384'})))}/>
  </group>
}

function nozzleGlow() {
  const surface=document.createElement('canvas')
  surface.width=surface.height=96
  const ctx=surface.getContext('2d')
  if (ctx) {
    const glow=ctx.createRadialGradient(48,48,1,48,48,47)
    glow.addColorStop(0,'#fce5b5ff')
    glow.addColorStop(.11,'#ffe6bbec')
    glow.addColorStop(.38,'#e69359b6')
    glow.addColorStop(.75,'#d48a6d28')
    glow.addColorStop(1,'#b7846800')
    ctx.fillStyle=glow
    ctx.fillRect(0,0,96,96)
  }
  const map=new CanvasTexture(surface)
  map.colorSpace=SRGBColorSpace
  return map
}

export default function PilotLander({flight,descentTime}:{flight:MutableRefObject<number>;descentTime:number}) {
  const hull=useRef<Group>(null)
  const plumes=useRef<(Sprite|null)[]>([])
  const dust=useRef<(Sprite|null)[]>([])
  const glow=useMemo(()=>nozzleGlow(),[])
  const base=groundAt(...landingPad)
  const mapAngles=useMemo(()=>Array.from({length:14},(_,i)=>i/14*Math.PI*2),[])
  useEffect(()=>()=>glow.dispose(),[glow])
  useFrame(()=>{
    const node=hull.current
    if(!node)return
    const time=flight.current
    const k=MathUtils.smoothstep(time,0,descentTime)
    node.position.set(landingPad[0]+(1-k)*1.7,base+(1-k)*17,landingPad[1]-(1-k)*2.2)
    node.rotation.set((1-k)*.108,(1-k)*.14,-(1-k)*.087)
    plumes.current.forEach((sprite,index)=>{
      if(!sprite)return
      const flame=MathUtils.clamp(1-MathUtils.smoothstep(time,descentTime-.8,descentTime),0,1)
      sprite.visible=flame>.01
      if(!sprite.visible)return
      const wobble=Math.sin(time*34+index*1.4)
      sprite.scale.set(.92+flame*.8,2.4+flame*(1.4+wobble*.4),1)
      sprite.material.opacity=flame*(.51+wobble*.11)
    })
    dust.current.forEach((sprite,index)=>{
      if(!sprite)return
      const age=MathUtils.clamp((time-3.46)/(descentTime-3.46),0,1)
      const phase=mapAngles[index]
      const stagger=(index%4)*.33
      sprite.visible=age>0&&age<.996
      if(!sprite.visible)return
      const spread=2.4+age*8+stagger
      sprite.position.set(landingPad[0]+Math.cos(phase)*spread,base+.12+Math.sin(age*Math.PI)*(.2+stagger/4),landingPad[1]+Math.sin(phase)*spread)
      const width=1.1+age*4.6+stagger
      sprite.scale.set(width,width*.44,1)
      sprite.material.opacity=Math.sin(age*Math.PI)*.47
    })
  })

  return <>
    <group ref={hull} position={[landingPad[0],base,landingPad[1]]}>
      <mesh castShadow receiveShadow>
        <latheGeometry args={[bodySections,48]}/>
        <meshStandardMaterial color={warmSkin} {...finishFor('paint')}/>
      </mesh>
      <mesh castShadow receiveShadow>
        <latheGeometry args={[heatShield,48]}/>
        <meshStandardMaterial color={ceramic} {...finishFor('rubber')}/>
      </mesh>
      {horizontalRings.map(({r,y,radius,color})=><mesh key={y} position={[0,y,0]} rotation-x={Math.PI/2}>
        <torusGeometry args={[r,radius,7,48]}/><meshStandardMaterial color={color} {...finishFor('alloy')}/>
      </mesh>)}
      {Array.from({length:12},(_,i)=><group key={i} rotation-y={i*Math.PI/6}>
        <Cable points={[[0,2.47,4.98],[0,3.09,4.63],[0,3.72,3.96],[0,4.35,3.30],[0,5.1,2.54],[0,5.9,1.75]]} radius={.017} color="#936d59"/>
        <Fittings shape="hex" pieces={[
          {at:[.105,2.55,4.975],size:[.062,.05,.056],turn:[Math.PI/2,0,0],color:'#554947'},
          {at:[-.105,2.55,4.975],size:[.062,.05,.056],turn:[Math.PI/2,0,0],color:'#554947'},
          {at:[.07,4.71,2.88],size:[.047,.041,.054],turn:[Math.PI/2,0,0],color:'#8f8170'},
        ]}/>
        {i%3===1&&<group position={[0,3.92,3.57]} rotation={[-.66,0,0]}>
          <Plate at={[0,0,0]} size={[.64,.52,.115]} radius={.034} finish="alloy" color="#43434b"/>
          <Plate at={[0,0,.063]} size={[.54,.41,.048]} radius={.023} finish="paint" color="#aa9881"/>
          <Fittings pieces={Array.from({length:7},(_,index)=>({at:[0,.152-index*.053,.104],size:[.417,.019,.02],color:index%2?'#5c5961':'#6f6463'}))}/>
        </group>}
      </group>)}
      {motorAngles.map((a,i)=><group key={a}>
        <LandingLeg angle={a}/>
        <group position={[Math.sin(a)*2.5,0,Math.cos(a)*2.5]}>
          <Tube at={[0,1.11,0]} radius={.43} length={.27} finish="alloy" color={propellantRing}/>
          <mesh position-y={.89}>
            <cylinderGeometry args={[.252,.39,.34,20]}/><meshStandardMaterial color={darkSteel} {...finishFor('alloy')}/>
          </mesh>
          <Tube at={[0,.726,0]} radius={.345} length={.044} finish="rubber" color="#29282e"/>
          <sprite ref={node=>{plumes.current[i]=node}} position={[0,-.4,0]} visible={false}>
            <spriteMaterial map={glow} color="#ffe4b4" transparent depthWrite={false} blending={AdditiveBlending} fog toneMapped={false}/>
          </sprite>
        </group>
      </group>)}
      <group rotation-y={.07}>
        <Plate at={[0,2.75,4.891]} size={[1.61,1.28,.29]} radius={.135} finish="alloy" color="#605951"/>
        <Plate at={[0,2.765,5.059]} size={[1.28,1.05,.074]} radius={.083} finish="paint" color="#bcb2a3"/>
        <Plate at={[0,2.873,5.104]} size={[.48,.299,.05]} radius={.03} finish="rubber" color="#3d4047"/>
        <Plate at={[0,2.891,5.14]} size={[.376,.187,.028]} radius={.024} finish="alloy" color="#29343c"/>
        <Plate at={[0,2.52,5.12]} size={[.693,.044,.029]} radius={.013} finish="alloy" color="#645d5d"/>
        <Decal at={[0,3.56,4.25]} turn={[-.68,0,0]} size={[1.47,.287]} title="JEZERO CARGO" subtitle="MARS FIELD OUTPOST" branded={false} accent="#9e6348"/>
        {[.57,-.57].map(x=><group key={x}>
          <Tube at={[x,2.34,5.08]} radius={.105} length={.135} turn={[Math.PI/2,0,0]} color="#685857"/>
          <Block at={[x,2.34,5.154]} size={[.12,.12,.03]} color="#d1b586" glow="#a97940"/>
        </group>)}
      </group>
      <Plate at={[0,6.03,0]} size={[1.75,.15,.86]} radius={.045} finish="alloy" color="#a88e70"/>
      <Tube at={[.57,6.29,-.2]} radius={.065} length={.55} finish="alloy" color="#5f5357"/>
      <Tube at={[.57,6.65,-.2]} radius={.018} length={.52} finish="alloy" color="#aea09b"/>
      <Tube at={[-.37,6.28,.10]} radius={.047} length={.41} finish="alloy" color="#797272"/>
      <Fittings pieces={[-.45,-.15,.15,.45].map(x=>({at:[x,6.11,.33],size:[.197,.067,.214],color:'#6d6665'}))}/>
    </group>
    {mapAngles.map((phase,i)=><sprite ref={node=>{dust.current[i]=node}} key={phase} visible={false}>
      <spriteMaterial map={glow} color="#ab693f" transparent depthWrite={false} toneMapped={false}/>
    </sprite>)}
  </>
}
