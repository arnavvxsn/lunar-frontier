import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, Vector3 } from 'three'
import type { Group } from 'three'
import { Block, Decal, Plate, Tube } from '../../outpost/models'
import { Cable, Fittings } from '../../outpost/hardware'
import type { Position } from '../../outpost/views'
import type { WorldProps } from '../types'
import { roverGround, roverPark } from './sites'
import { AnalogMeter } from './Equipment'

const pi = Math.PI
const sides = [-1, 1] as const
const steel = '#9ea09a'
const graphite = '#343d40'
const white = '#e0ded5'
const warm = '#a17a4e'
const wireRadius = .393

function Rail({a,b,radius=.025,color=steel}:{a:Position;b:Position;radius?:number;color?:string}) {
  const length = new Vector3(...a).distanceTo(new Vector3(...b))
  return <Cable points={[a,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],b]} radius={radius} color={color} segments={Math.ceil(length * 3)+1}/>
}

function WireWheel({side}: {side:number}) {
  const tread = useMemo(()=>Array.from({length:30},(_,i)=>{
    const a = i * pi / 15
    return sides.map(half=>({
      at:[half*.056,-Math.sin(a)*(wireRadius+.008),Math.cos(a)*(wireRadius+.008)] as Position,
      size:[.124,.022,.051] as Position, turn:[a,half*.46,0] as Position,
      color:i%3?'#a7a59b':'#716e67',
    }))
  }).flat(),[])
  return <>
    <mesh rotation={[0,0,-pi/2]} castShadow>
      <cylinderGeometry args={[wireRadius*.982,wireRadius*.982,.211,48,6,true]}/>
      <meshStandardMaterial color="#8f8980" roughness={.75} metalness={.11}/>
    </mesh>
    <mesh rotation={[0,0,-pi/2]}>
      <cylinderGeometry args={[wireRadius,wireRadius,.219,43,12,true]}/>
      <meshStandardMaterial color="#b3ada0" metalness={.44} roughness={.73} wireframe/>
    </mesh>
    <Fittings pieces={tread}/>
    {sides.map(cap=><group key={cap}>
      <Tube at={[cap*.116,0,0]} radius={.319} length={.032} color="#45605d" turn={[0,0,pi/2]} finish="alloy"/>
      <mesh position={[cap*.136,0,0]} rotation={[0,pi/2,0]}>
        <torusGeometry args={[.297,.014,6,40]}/><meshStandardMaterial color="#b9b8a9" metalness={.63} roughness={.65}/>
      </mesh>
      <Tube at={[cap*.147,0,0]} radius={.122} length={.05} color="#b8baaf" turn={[0,0,pi/2]} finish="alloy"/>
      <Fittings shape="hex" pieces={Array.from({length:8},(_,i)=>{
        const a = i*pi/4
        return {at:[cap*.177,.09*Math.sin(a),.09*Math.cos(a)],size:[.024,.02,.024],turn:[0,0,pi*.5],color:'#53544d'}
      })}/>
    </group>)}
    <Block at={[side*.145,0,0]} size={[.033,.072,.072]} color="#505753"/>
  </>
}

function Fender({outer, repaired}:{outer:number;repaired?:boolean}) {
  return <group position={[outer*.024,0,0]}>
    <mesh rotation={[0,0,-pi*.5]} castShadow>
      <cylinderGeometry args={[.459,.459,.315,25,1,true,pi*1.02,pi*.96]}/>
      <meshStandardMaterial color="#a36639" roughness={.77} side={2}/>
    </mesh>
    <mesh rotation={[0,0,-pi*.5]}>
      <cylinderGeometry args={[.447,.447,.318,25,1,true,pi*1.02,pi*.96]}/>
      <meshStandardMaterial color="#d29966" roughness={.82} metalness={.06} side={2}/>
    </mesh>
    {repaired && <group position={[0,.303,.360]} rotation-x={-.62}>
      {[-.122,-.040,.042,.123].map((x,i)=><Plate key={x} at={[x,i*.002,.069]} size={[.090,.012,.269]}
        color={i%2?'#c5b89a':'#cfc2a8'} finish="fabric" radius={.003}/>)}
      <Fittings color="#857d68" pieces={Array.from({length:10},(_,i)=>({at:[(i%5-2)*.052,.012,(Math.floor(i/5)-.5)*.13+.070],
        size:[.052,.002,.003],turn:[0,(i%3-1)*.24,0]}))}/>
      <Plate at={[0,.013,.129]} size={[.340,.010,.059]} color="#99978b" finish="fabric" radius={.004}/>
      <Plate at={[0,.014,.214]} size={[.338,.009,.038]} color="#a09d91" finish="fabric" radius={.004}/>
      {[-.129,.129].map(x=><group key={x} position={[x,.020,-.009]}>
        <Plate at={[0,0,0]} size={[.056,.040,.102]} color="#777f76" finish="alloy" radius={.006}/>
        <Tube at={[0,.025,.017]} radius={.014} length={.038} color="#9e9a83" finish="alloy"/>
      </group>)}
    </group>}
  </group>
}

function DriverStation({power,rear,at}: {power:boolean;rear:boolean;at:Position}) {
  const selector=useRef<Group>(null)
  useFrame((_,dt)=>{
    if(selector.current)selector.current.rotation.x=MathUtils.damp(selector.current.rotation.x,rear?.52:-.45,10,dt)
  })
  return <group position={at} rotation={[-.38,0,0]}>
    <Plate at={[0,0,0]} size={[.46,.115,.39]} color="#62676a" finish="alloy" radius={.021}/>
    <Plate at={[0,.069,0]} size={[.424,.039,.358]} color="#d2d1c6" finish="alloy" radius={.021}/>
    <AnalogMeter at={[0,.095,-.045]} turn={[-pi/2,0,0]} label="BATTERY 1" needle={power?.72:.70} size={[.137,.077]}/>
    <AnalogMeter at={[.145,.095,-.045]} turn={[-pi/2,0,0]} label="BATTERY 2" size={[.137,.077]}/>
    <Block at={[-.146,.104,-.067]} size={[.12,.031,.053]} color="#4b4a40"/>
    <Block at={[-.147,.123,-.067]} size={[.079,.016,.029]} color={rear?'#adc698':'#be9470'} glow={rear?'#8dbd71':'#ae7545'}/>
    <Fittings pieces={Array.from({length:11},(_,i)=>({at:[(i%6-2.5)*.066,.104,.031+Math.floor(i/6)*.073],size:[.035,.024,.032],color:i%3?'#454744':'#aa7d4c'}))}/>
    <Plate at={[.012,.092,.151]} size={[.13,.038,.076]} color="#454846" radius={.016}/>
    <group ref={selector} position={[-.137,.115,.108]}>
      <Tube at={[0,.03,0]} radius={.008} length={.069} color="#8b8f87"/>
      <Plate at={[0,.065,0]} size={[.036,.016,.025]} color="#ccc5a4" finish="paint" radius={.007}/>
    </group>
    <Tube at={[.012,.213,.151]} radius={.018} length={.216} color="#717775" turn={[-.23,0,.23]}/>
    <Plate at={[.047,.316,.117]} size={[.116,.054,.066]} turn={[0,-.28,.31]} color="#323938" finish="rubber" radius={.013}/>
  </group>
}

function Frame({power,rear,cargo,label}: {power:boolean;rear:boolean;cargo:boolean;label:string}) {
  return <>
    <Plate at={[0,.44,-.02]} size={[1.46,.147,2.77]} color="#9aa29d" finish="alloy" radius={.058}/>
    <Plate at={[0,.537,.12]} size={[1.38,.045,1.92]} color="#aeb4b2" finish="alloy" radius={.02}/>
    <Plate at={[0,.34,-.51]} size={[.69,.147,1.72]} color="#474f4e" finish="alloy" radius={.026}/>
    {sides.map(side=><group key={side}>
      <Rail a={[side*.68,.59,-1.31]} b={[side*.70,.58,1.39]}/>
      <Rail a={[side*.71,.52,-1.25]} b={[side*.70,.30,1.39]}/>
      <Rail a={[side*.60,.59,-1.26]} b={[side*.70,.36,-.59]} radius={.022}/>
      <Rail a={[side*.64,.59,1.27]} b={[side*.68,.34,.58]} radius={.023}/>
      <Rail a={[side*.70,.56,-1.29]} b={[0,.57,-1.39]} radius={.021}/>
      <Plate at={[side*.39,.767,.38]} size={[.51,.093,.55]} color="#b9b7a0" finish="fabric" radius={.034}/>
      <Plate at={[side*.39,.91,.638]} size={[.51,.36,.055]} color="#c8c6b0" turn={[.22,0,0]} finish="fabric" radius={.038}/>
      <Rail a={[side*.15,.72,.17]} b={[side*.15,.66,.66]} radius={.022}/>
      <Rail a={[side*.62,.73,.17]} b={[side*.62,.65,.67]} radius={.022}/>
      <Cable points={[[side*.62,.91,.55],[side*.47,.79,.56],[side*.34,.78,.40],[side*.22,.48,.23]]} color="#756b5e" radius={.016}/>
      <Plate at={[side*.47,.611,-.61]} size={[.37,.049,.30]} color="#525752" finish="alloy" radius={.011}/>
      <Fittings pieces={Array.from({length:8},(_,i)=>({at:[side*.47-.142+i*.04,.646,-.61],size:[.016,.013,.265],color:'#a5aa9f'}))}/>
      <Plate at={[side*.36,.615,-1.28]} size={[.40,.217,.39]} color={side<0?'#b4b3a1':'#a59270'} finish="alloy" radius={.024}/>
      <Plate at={[side*.36,.731,-1.28]} size={[.33,.026,.317]} color="#c2ba9e" finish="paint" radius={.013}/>
      <Fittings shape="hex" pieces={[-.11,.11].flatMap(x=>[-.115,.115].map(z=>({at:[side*.36+x,.752,-1.28+z],size:[.038,.017,.038],color:'#646258'})))}/>
    </group>)}
    <Plate at={[0,.61,1.09]} size={[1.19,.112,.54]} color="#857f70" finish="alloy"/>
    <Plate at={[.23,.81,1.085]} size={[.49,.34,.46]} color="#c9bd9f" finish="fabric" radius={.05}/>
    <Plate at={[-.34,.81,1.075]} size={[.51,.33,.48]} color="#b1a98d" finish={cargo?'fabric':'paint'} radius={.04}/>
    {[-.51,-.19,.12,.33].map(x=><Block key={x} at={[x,.976,1.09]} size={[.038,.017,.465]} color="#6b6756"/>)}
    <DriverStation at={[0,.77,-.38]} power={power} rear={rear}/>
    <Cable points={[[.137,.842,-.370],[.246,.66,-.43],[.22,.567,-.63],[.29,.575,-1.02]]} radius={.017} color="#443a35"/>
    <Cable points={[[.10,.36,-1.05],[.11,.384,-.55],[.08,.38,.50],[.18,.39,1.02]]} radius={.027} color={warm}/>
    <Block at={[.15,.551,-1.424]} size={[.44,.12,.086]} turn={[.2,0,0]} color="#4f504b"/>
    <Decal at={[.15,.551,-1.47]} size={[.395,.108]} title={label === 'APOLLO 17' ? 'LRV–3' : label === 'APOLLO 16' ? 'LRV–2' : 'LRV–1'} subtitle={label} branded={false} turn={[.2,pi,0]} accent="#655d4b"/>
    <Tube at={[.59,1.026,-1.22]} radius={.025} length={.89} color={steel}/>
    <Tube at={[.59,1.465,-1.22]} radius={.107} end={.031} length={.085} color="#c7ba91"/>
    <mesh position={[-.58,1.72,-1.02]} rotation={[.44,0,-.58]}>
      <sphereGeometry args={[.442,34,16,0,pi*2,0,pi*.29]} />
      <meshStandardMaterial color="#c4b692" metalness={.54} roughness={.59} side={2}/>
    </mesh>
    <Rail a={[-.58,.73,-.99]} b={[-.57,1.96,-1.02]} radius={.019}/>
    <Tube at={[-.58,1.895,-1.02]} radius={.041} length={.13} color="#c8c2a6" turn={[.54,0,-.41]}/>
    <Plate at={[-.34,.967,-1.25]} size={[.31,.096,.19]} color="#757b75" finish="alloy" radius={.021}/>
    <Tube at={[-.33,.976,-1.378]} radius={.061} length={.09} color={graphite} turn={[pi/2,0,0]}/>
    <Tube at={[-.33,.976,-1.432]} radius={.036} length={.015} color="#293e42" turn={[pi/2,0,0]} glow="#31464b"/>
    <Cable points={[[-.56,.80,-1.00],[-.72,.82,-1.07],[-.67,.67,-1.14],[-.47,.69,-1.22]]} color="#5c5a4c" radius={.021}/>
    <Fittings pieces={Array.from({length:20},(_,i)=>({at:[(i%10-4.5)*.13,.529,i<10?1.256:-1.22],size:[.034,.021,.044],color:white}))}/>
  </>
}

export function HistoricalRover({
  rig,active,reduced,values,park=roverPark,ground=roverGround,label='APOLLO 15',repairedFender=false,
}: Pick<WorldProps,'rig'|'reduced'|'values'> & {active:boolean;park?:Position;ground?:(x:number,z:number)=>number;label?:string;repairedFender?:boolean}) {
  const model=useRef<Group>(null)
  const joints=useRef<(Group|null)[]>([])
  const wheels=useRef<(Group|null)[]>([])
  const heading=useRef(0)
  const spin=useRef(0)
  useFrame((_,dt)=>{
    const rover=model.current
    if(!rover)return
    const state=rig.current
    const [x,,z] = active ? [state.x,0,state.z] : park
    rover.position.set(x,ground(x,z)+.012,z)
    rover.rotation.set(active?state.pitch:0,active?state.yaw:0,active?state.roll:0,'YXZ')
    const yaw=active?state.yaw:0
    const movement=Math.atan2(Math.sin(yaw-heading.current),Math.cos(yaw-heading.current))
    const turn=active&&!reduced?MathUtils.clamp(movement/Math.max(.016,dt)*.42,-.43,.43):0
    if(active)spin.current-=state.speed * dt / wireRadius
    wheels.current.forEach(wheel=>{if(wheel)wheel.rotation.x=spin.current})
    joints.current.forEach((joint,i)=>{
      if(joint)joint.rotation.y=MathUtils.damp(joint.rotation.y,i%2?-turn:0,11,dt)
    })
    heading.current=yaw
  })
  return <group ref={model} position={park}>
    <Frame power={Boolean(values.rear)} rear={Boolean(values.rear)} cargo={Boolean(values.loadLrv)} label={label}/>
    {sides.flatMap((side,sideIndex)=>sides.map((axle,axleIndex)=>{
      const index=sideIndex*2+axleIndex
      const z=axle*1.143
      return <group key={index}>
        <Rail a={[side*.42,.37,z-.157]} b={[side*.82,.39,z]} radius={.038} color="#92978f"/>
        <Rail a={[side*.38,.52,z+.092]} b={[side*.78,.38,z]} radius={.034} color="#86877c"/>
        <Rail a={[side*.46,.34,z+.105]} b={[side*.81,.398,z]} radius={.029} color="#a6a79d"/>
        <Plate at={[side*.72,.435,z]} size={[.22,.137,.20]} color="#646d6a" finish="alloy" radius={.027}/>
        <group position={[side*.91,wireRadius,z]} ref={node=>{joints.current[index]=node}}>
          <group ref={node=>{wheels.current[index]=node}}><WireWheel side={side}/></group>
          <Fender outer={side} repaired={repairedFender && side > 0 && axle > 0}/>
        </group>
      </group>
    }))}
  </group>
}
