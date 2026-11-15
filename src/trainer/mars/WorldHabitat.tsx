import { memo, useEffect, useMemo, useRef } from 'react'
import type { MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, MathUtils, Shape, ShapeGeometry } from 'three'
import type { Group } from 'three'
import { Astronaut, Block, Plate, Tube } from '../outpost/models'
import { Cable, Fittings, Plant } from '../outpost/hardware'
import { poseCrew, startWalk, walkTo } from '../outpost/crewMotion'
import type { Position } from '../outpost/views'
import { habitat, groundAt } from './marsConfig'
import type { MarsPose } from './marsConfig'
import {
  halfTurn, MarsDisplay, MarsLabel, marsDark, marsIvory, safetyGold,
  StatusStrip, SupplyCase, TreadPlate,
} from './WorldParts'

const printBase = '#97593f'
const printDark = '#683f30'
const printColors = ['#a66c51','#985c44','#a46850','#93583e','#ac7355','#9e6046','#a3664a']
const ceiling = '#c4b6a2'
const liner = '#b8a694'
const [halfX,halfZ] = [habitat.width/2,habitat.depth/2]
const wallTop = 2.62
const wallDepth = .18
const frontGap = habitat.doorWidth/2
const windowCenters = [-5.12,5.12]
const windowWidth = 2.36
const windowBottom = .94
const windowTop = 2.01
const beds = [-7.65,-6.17,-4.69,-3.21]
const insidePath: Array<[number,number,number]> = [
  [-3.4,.01,.97],[-2.48,.00,Math.PI],[-2.35,-.85,.3],[-3.57,-1.07,1.30],[-4.44,.04,-1.7],
]

function ridgeRoof() {
  const geometry=new BufferGeometry()
  const p:number[]=[], colors:number[]=[], triangles:number[]=[]
  const palette=['#9f6b54','#ad785e','#bd8968','#c49170','#b18062','#aa795e','#bb8868']
  const color=new Color()
  const w=80,z=28
  for(let i=0;i<=w;i++)for(let j=0;j<=z;j++){
    const u=i/w, v=j/z
    const x=(u-.5)*habitat.width
    const theta=(v-.5)*Math.PI
    const y=wallTop+Math.cos(theta)*(habitat.height-wallTop) + (i%2===0?0:-.023)
    const zz=Math.sin(theta)*halfZ
    p.push(x,y,zz)
    color.set(palette[j%palette.length]).multiplyScalar(.97 + .04 * Math.sin(i*16.31+j*.33))
    colors.push(color.r,color.g,color.b)
    if(i<w&&j<z){
      const a=i*(z+1)+j
      triangles.push(a,a+1,a+z+1,a+1,a+z+2,a+z+1)
    }
  }
  geometry.setAttribute('position',new Float32BufferAttribute(p,3))
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  return geometry
}

function WallSection({x, width, z, lower=0, upper=wallTop, insideTurn=0}: {
  x:number;width:number;z:number;lower?:number;upper?:number;insideTurn?:number
}) {
  const height=upper-lower, y=lower+height/2
  return <group position={[x,y,z]}>
    <Block at={[0,0,0]} size={[width,height,wallDepth]} color={printBase}/>
    <Fittings pieces={Array.from({length:Math.ceil(height/.078)},(_,i)=>({
      at:[0,-height/2+i*.078+.028,.112] as Position,
      size:[width,.039+(i%3)*.004,.045+(i%2)*.01] as Position,
      color: printColors[i%printColors.length],
    }))}/>
    <group rotation-y={insideTurn}>
      <Block at={[0,0,-.108]} size={[width,height,.045]} color={liner}/>
      <Fittings pieces={Array.from({length:Math.max(0,Math.floor(width/.91))},(_,i)=>({
        at:[-width/2+.68+i*.91,0,-.137] as Position,size:[.018,height*.94,.015] as Position,color:'#9b8c7b',
      }))}/>
    </group>
  </group>
}

function WindowUnit({x,z,turn}:{x:number;z:number;turn?:number}) {
  const h=windowTop-windowBottom, y=windowBottom+h/2
  return <group position={[x,y,z]} rotation-y={turn??0}>
    <Fittings pieces={[
      ...[-1,1].flatMap(side=>[
        {at:[side*(windowWidth/2-.062),0,0] as Position,size:[.129,h,.205] as Position,color:marsDark},
        {at:[0,side*(h/2-.058),0] as Position,size:[windowWidth,.124,.207] as Position,color:marsDark},
        {at:[side*(windowWidth/2-.119),0,-.121] as Position,size:[.052,h-.154,.047] as Position,color:marsIvory},
        {at:[0,side*(h/2-.108),-.121] as Position,size:[windowWidth-.168,.039,.047] as Position,color:marsIvory},
      ]),
      {at:[0,0,0],size:[.050,h-.176,.104],color:'#414d4e'},
      {at:[0,-h*.465,-.148],size:[windowWidth+.16,.084,.21],color:'#777668'},
    ]}/>
    <mesh position-z={.022}>
      <planeGeometry args={[windowWidth-.22,h-.20]}/>
      <meshPhysicalMaterial color="#8cb6bc" side={DoubleSide} transparent opacity={.105} roughness={.14}
        metalness={.15} clearcoat={.85} depthWrite={false}/>
    </mesh>
  </group>
}

function Facade({rear=false}: {rear?:boolean}) {
  const open=rear?0:frontGap
  return <group rotation-y={rear?Math.PI:0}>
    {[-1,1].map(side=>{
      const center=windowCenters[1]*side
      const inner=windowCenters[1]-windowWidth/2
      const outer=windowCenters[1]+windowWidth/2
      return <group key={side}>
        <WallSection x={side*(open+inner)/2} width={inner-open} z={halfZ}/>
        <WallSection x={center} width={windowWidth} z={halfZ} upper={windowBottom}/>
        <WallSection x={center} width={windowWidth} z={halfZ} lower={windowTop}/>
        <WallSection x={side*(outer+halfX)/2} width={halfX-outer} z={halfZ}/>
        <WindowUnit x={center} z={halfZ}/>
      </group>
    })}
    {!rear&&<WallSection x={0} width={2*frontGap} z={halfZ} lower={2.32}/>}
    <Fittings pieces={[-1,1].flatMap(side=>[
      {at:[side*(halfX-.055),wallTop/2,halfZ+.11] as Position,size:[.15,wallTop,.155] as Position,color:printDark},
      {at:[side*(halfX/2+.54),.052,halfZ+.10] as Position,size:[halfX-1.08,.104,.13] as Position,color:'#716251'},
    ])}/>
  </group>
}

function DoorFrame({z, light}: {z:number;light:boolean}) {
  const lamp=light?'#78dab1':'#f3c283'
  return <group position-z={z}>
    <Fittings pieces={[
      ...[-1,1].flatMap(side => [
        {at:[side*(frontGap+.075),1.16,0] as Position,size:[.21,2.32,.40] as Position,color:'#606665'},
        {at:[side*(frontGap+.026),1.16,-.23] as Position,size:[.064,2.16,.062] as Position,color:marsIvory},
        {at:[side*(frontGap+.11),1.16,.23] as Position,size:[.13,2.29,.067] as Position,color:marsDark},
      ]),
      {at:[0,2.30,0],size:[2*frontGap+.35,.206,.42],color:'#71766e'},
      {at:[0,2.23,.246],size:[2*frontGap-.06,.053,.067],color:marsIvory},
    ]}/>
    <Block at={[0,2.20,-.26]} size={[1.52,.041,.04]} color={lamp} glow={lamp}/>
    <StatusStrip at={[frontGap+.24,1.52,.216]} active={light}/>
  </group>
}

function SlidingHatch({pose,reduced}: {pose:MutableRefObject<MarsPose>;reduced:boolean}) {
  const panels=useRef<(Group|null)[]>([])
  const opening=useRef(0)
  useFrame((_,dt)=>{
    const {x,z}=pose.current
    const near=Math.abs(x-habitat.x)<2.7 && Math.abs(z-habitat.z-halfZ)<4.15
    opening.current=reduced?Number(near):MathUtils.damp(opening.current,Number(near),11,Math.min(dt,.065))
    panels.current.forEach((panel,i)=>{
      if(panel)panel.position.x=(i===0?-1:1)*(.508+opening.current*1.072)
    })
  })
  return <group position-z={halfZ-.047}>
    {[-1,1].map((side,i)=><group key={side} position-x={side*.508} ref={node=>{panels.current[i]=node}}>
      <Plate at={[0,1.127,0]} size={[1.007,2.16,.127]} radius={.037} color="#938677" finish="alloy"/>
      <Fittings pieces={[
        {at:[0,1.16,.077],size:[.826,1.63,.019],color:'#7c7e71'},
        {at:[0,.242,.077],size:[.832,.208,.021],color:'#5b6159'},
        {at:[side*.387,1.222,.084],size:[.078,1.60,.026],color:'#b5905f'},
        {at:[-side*.373,1.138,.087],size:[.036,1.86,.026],color:'#5e594f'},
        {at:[0,1.95,-.070],size:[.812,.103,.020],color:'#b19b78'},
      ]}/>
      <Plate at={[0,1.56,.089]} size={[.48,.287,.034]} radius={.029} color="#353d40" finish="alloy"/>
      <Plate at={[0,1.56,.112]} size={[.390,.213,.018]} radius={.025} color="#4c6666" finish="alloy"/>
      {side===-1&&<MarsLabel at={[0,.975,.095]} size={[.60,.158]} title="AIRLOCK" detail="AUTOMATIC ENTRY"/>}
    </group>)}
  </group>
}

function Shell({oxygen,pose,reduced}: {oxygen:number;pose:MutableRefObject<MarsPose>;reduced:boolean}) {
  const roof=useMemo(()=>ridgeRoof(),[])
  const gable=useMemo(()=>{
    const cap=new Shape()
    cap.moveTo(-halfZ,wallTop)
    for(let i=1;i<=36;i++){
      const theta=(i/36-.5)*Math.PI
      cap.lineTo(Math.sin(theta)*halfZ,wallTop+Math.cos(theta)*(habitat.height-wallTop))
    }
    cap.closePath()
    return new ShapeGeometry(cap)
  },[])
  useEffect(()=>()=>{roof.dispose();gable.dispose()},[roof,gable])
  return <>
    <mesh geometry={roof} castShadow receiveShadow>
      <meshStandardMaterial side={DoubleSide} vertexColors roughness={.88}/>
    </mesh>
    <mesh geometry={roof} position-y={-.065} receiveShadow>
      <meshStandardMaterial side={DoubleSide} color={ceiling} roughness={.80}/>
    </mesh>
    <Block at={[0,-.045,0]} size={[habitat.width,.15,habitat.depth]} color='#70665a'/>
    <Fittings pieces={Array.from({length:6},(_,row)=>Array.from({length:10},(_,col)=>({
      at:[(col-4.5)*1.76,-.015,(row-2.5)*1.45] as Position,size:[1.747,.089,1.438] as Position,
      color:['#6b675e','#6c6b62','#67675d','#6a685f'][(row*3+col)%4],
    }))).flat()}/>
    <Plate at={[0,.033,.08]} size={[1.88,.019,8.32]} radius={.009} color="#656e67" finish="rubber"/>
    <Facade/>
    <Facade rear/>
    {[-1,1].map(side=><group key={side} position-x={side*halfX} rotation-y={side*halfTurn}>
      <WallSection x={0} width={habitat.depth} z={0}/>
      <mesh geometry={gable} castShadow receiveShadow>
        <meshStandardMaterial color={printBase} side={DoubleSide} roughness={.84}/>
      </mesh>
      <Fittings pieces={Array.from({length:10},(_,i)=>{
        const y=(i+.5)*(habitat.height-wallTop)/10
        const width=Math.sqrt(1-(y/(habitat.height-wallTop))**2)*habitat.depth
        return {at:[0,wallTop+y,.052],size:[width,.044,.10],color:printColors[i%7]}
      })}/>
      <MarsLabel at={[0,1.89,.128]} size={[2.45,.47]} title="ARES STATION" detail="PRESSURIZED HABITAT" background="#55372e" ink="#e6d7bf"/>
    </group>)}
    {[-7.25,-3.6,0,3.6,7.25].map(x=><group key={x} position-x={x}>
      <Fittings pieces={Array.from({length:14},(_,i)=>{
        const a=(i+.5)/14*Math.PI
        return {at:[0,wallTop+Math.sin(a)*.88,Math.cos(a)*4.42],size:[.124,.055,1.027],
          turn:[Math.atan2(Math.cos(a)*.88,Math.sin(a)*4.42),0,0],color:'#ada999'}
      })}/>
    </group>)}
    {[-7.65,-2.11,2.11,7.65].map((x,i)=><group key={x} position={[x,0,halfZ+.11]}>
      <Plate at={[0,1.266,0]} size={[.193,2.52,.16]} radius={.034} color={i%2?'#896953':'#775d4a'} finish="alloy"/>
      <Fittings shape="hex" pieces={Array.from({length:6},(_,n)=>({at:[0,.30+n*.385,.095],size:[.053,.016,.053],turn:[halfTurn,0,0],color:'#ac9a7d'}))}/>
    </group>)}
    {[-1,1].map(side=><group key={side} position={[side*7.02,0,halfZ+.13]}>
      <Plate at={[0,.366,.046]} size={[1.21,.72,.243]} radius={.057} color="#9a866a" finish="alloy"/>
      <Plate at={[0,.373,.177]} size={[1.06,.52,.097]} radius={.023} color="#676c62" finish="alloy"/>
      <Fittings pieces={Array.from({length:8},(_,i)=>({at:[0,.18+i*.053,.235],size:[.89,.016,.041],color:'#4c514a'}))}/>
    </group>)}
    <group position={[-7.58,wallTop+1.02,.16]}>
      <Tube at={[0,.337,0]} radius={.047} length={.80} color="#807d6b" finish="alloy"/>
      <Tube at={[0,.838,0]} radius={.078} length={.13} color="#bead8c" finish="alloy"/>
      <Cable points={[[0,.74,.042],[.22,.70,.044],[.29,.49,.052]]} radius={.023} color="#b4ab93"/>
      <Block at={[.21,.55,.048]} size={[.27,.050,.064]} color="#b8ad98"/>
    </group>
    <DoorFrame z={halfZ+.025} light={oxygen>.30}/>
    <SlidingHatch pose={pose} reduced={reduced}/>
    <DoorFrame z={halfZ-1.33} light={oxygen>.30}/>
    <Plate at={[0,2.802,halfZ+.096]} size={[3.89,.43,.19]} color={printDark} radius={.032} finish="paint"/>
    <MarsLabel at={[0,2.803,halfZ+.20]} size={[3.62,.35]} title="ARES STATION" detail="SOLAREPOCHE  /  MARS SURFACE OPERATIONS" background="#322622" ink="#e9d5b7"/>
    <TreadPlate at={[0,-.027,halfZ+.69]} size={[2.77,.092,1.47]} color="#62574c"/>
    {[-1,1].map(side => <group key={side} position={[side*1.45,0,halfZ+.2]}>
      <Tube at={[0,.35,.60]} radius={.039} length={.71} color={safetyGold} finish="alloy"/>
      <Tube at={[0,.35,.03]} radius={.038} length={.71} color={safetyGold} finish="alloy"/>
      <Cable points={[[0,.66,.66],[0,.74,.51],[0,.74,.18],[0,.68,.04]]} radius={.047} color={safetyGold}/>
      <Block at={[0,1.97,.091]} size={[.14,.25,.08]} color={marsDark}/>
      <Block at={[0,1.967,.147]} size={[.105,.2,.04]} color="#ffcb83" glow="#ffb774"/>
    </group>)}
  </>
}

function CrewBunks() {
  return <group>
    {beds.map((x,i)=><group key={x} position={[x,0,-3.04]}>
      <Plate at={[0,.09,0]} size={[1.34,.16,2.12]} radius={.034} color='#61574b' finish="rubber"/>
      <Plate at={[0,.41,-.08]} size={[.98,.16,1.99]} radius={.053} color="#6a6f67" finish="paint"/>
      <Plate at={[0,.564,-.08]} size={[.89,.188,1.83]} radius={.081} color="#b5b7ac" finish="fabric"/>
      <Plate at={[0,.687,.33]} size={[.94,.086,.88]} radius={.037} color={['#6b8d85','#9a6451','#778599','#8d8069'][i]} finish="fabric"/>
      <Plate at={[0,.694,-.71]} size={[.59,.154,.38]} radius={.052} color="#d7cbb8" finish="fabric"/>
      <Plate at={[.64,1.01,-.09]} size={[.061,2.02,2.12]} radius={.015} color="#7e7769" finish="fabric"/>
      <Plate at={[.63,1.96,.965]} size={[.13,.14,.18]} color="#a0927f" radius={.025} finish="alloy"/>
      <TreadPlate at={[0,.019,1.22]} size={[1.17,.026,.35]} color="#605950"/>
      <Plate at={[-.58,1.63,-.68]} size={[.16,.66,.69]} radius={.024} color="#7d827b" finish="alloy"/>
      <Block at={[-.38,1.61,-.68]} size={[.12,.046,.44]} color="#e8b978" glow="#edb87c"/>
      <Plate at={[-.02,2.222,.974]} size={[1.321,.249,.079]} radius={.024} color="#665b49" finish="alloy"/>
      <Fittings pieces={[-.52,.54].map(x=>({at:[x,2.087,.974],size:[.056,.203,.058],color:'#9b8d71'}))}/>
      <MarsLabel at={[0,2.223,1.018]} size={[1.25,.205]} title={`CREW 0${i+1}`} detail="PRIVATE QUARTERS"/>
    </group>)}
  </group>
}

function Galley() {
  return <group position={[-5.27,0,3.26]} rotation-y={Math.PI}>
    <Plate at={[-.37,.48,-.08]} size={[3.6,.89,.64]} color="#818579" radius={.032} finish="paint"/>
    <Plate at={[-.37,.93,-.05]} size={[3.67,.073,.70]} color="#383c37" radius={.026} finish="alloy"/>
    <Fittings pieces={Array.from({length:7},(_,i)=>[
      {at:[-1.89+i*.51,.43,.271] as Position,size:[.454,.67,.037] as Position,color:i%2?'#8b8f85':'#777d75'},
      {at:[-1.89+i*.51,.67,.30] as Position,size:[.20,.03,.056] as Position,color:'#414744'},
    ]).flat()}/>
    <Plate at={[.14,.98,-.153]} size={[.791,.034,.42]} radius={.038} color="#b1afa0" finish="alloy"/>
    <Plate at={[.14,1.002,-.164]} size={[.74,.015,.37]} radius={.026} color="#515a5c" finish="alloy"/>
    <Cable points={[[-.09,.98,-.317],[-.09,1.2,-.313],[-.08,1.27,-.22],[-.08,1.23,-.068]]} radius={.024} color="#a7a99b"/>
    <MarsDisplay at={[1.22,1.25,.08]} size={[.41,.24]} label="GALLEY WATER" value="RECOVERY ON"/>
    <SupplyCase at={[-1.29,.978,-.016]} tag="RATIONS"/>
    <group position={[1.86,0,.59]}>
      <Plate at={[0,.78,.26]} size={[1.24,.075,.72]} radius={.037} color="#b39573" finish="paint"/>
      <TreadPlate at={[0,.024,.27]} size={[1.2,.038,1.02]} color="#68665c"/>
      <Fittings pieces={[-1,1].flatMap(side=>[
        {at:[side*.49,.39,.26],size:[.063,.76,.65],color:'#625e51'},
        {at:[side*.63,.26,.26],size:[.23,.55,.56],color:'#7d7466'},
      ])}/>
    </group>
  </group>
}

function FoodRack() {
  return <group position={[-7.16,0,2.45]}>
    <Plate at={[-.78,1.12,.19]} size={[.16,2.20,1.96]} color="#7f8780" radius={.035} finish="alloy"/>
    <Fittings pieces={[.64,1.22,1.80].flatMap(y=>[
      {at:[-.43,y,.19],size:[.87,.066,1.97],color:'#6c776a'},
      {at:[-.13,y+.25,.19],size:[.034,.052,1.81],color:'#97c18b'},
    ])}/>
    {[.65,1.23,1.81].map((y,level) => <group key={y} position={[-.39,y,.19]}>
      <Block at={[0,.294,0]} size={[.055,.023,1.64]} color="#d8fab1" glow="#c2f2a6"/>
      <Block at={[0,.031,0]} size={[.62,.034,1.75]} color="#3d5142"/>
      {[-.61,0,.61].map((z,i)=><Plant key={z} at={[.058,.04,z]} seed={i+level*3} scale={.62}/>)}
    </group>)}
    <MarsLabel at={[-.744,2.3,.19]} size={[1.83,.177]} title="CROP RACK" detail="FOOD RESEARCH" turn={[0,halfTurn,0]}/>
  </group>
}

function Lab({power}: {power:number}) {
  const active=power>.28
  return <group position={[4.74,0,-3.31]}>
    <Plate at={[0,.47,0]} size={[3.74,.87,1.15]} color="#838a83" radius={.036} finish="alloy"/>
    <Plate at={[0,.944,0]} size={[3.83,.106,1.20]} color='#454a46' radius={.046} finish="alloy"/>
    <Fittings pieces={Array.from({length:5},(_,i)=>[
      {at:[-1.42+i*.71,.47,.588] as Position,size:[.63,.653,.050] as Position,color:i%2?'#919388':'#7d847c'},
      {at:[-1.42+i*.71,.66,.633] as Position,size:[.21,.032,.051] as Position,color:'#4b554e'},
    ]).flat()}/>
    <MarsDisplay at={[-.79,1.417,.057]} size={[1.04,.54]} label="ARES FIELD LAB" value={active?'ANALYSIS READY':'POWER LIMITED'} active={active}/>
    <MarsDisplay at={[.36,1.397,.068]} size={[.74,.48]} label="BASE TELEMETRY" value={active?'BUS LIVE':'BUS LOW'} active={active}/>
    <Plate at={[1.31,1.268,-.055]} size={[.84,.62,.61]} color="#657478" radius={.048} finish="alloy"/>
    <Plate at={[1.31,1.286,.265]} size={[.69,.42,.065]} color="#353e3d" radius={.036} finish="alloy"/>
    <Fittings pieces={[-1,1].map(side=>({at:[1.31+side*.179,1.299,.31],size:[.116,.153,.029],color:'#aaa393'}))}/>
    <MarsLabel at={[1.315,1.63,.265]} size={[.72,.116]} title="GLOVEBOX"/>
    <Plate at={[.21,1.016,.409]} size={[.77,.055,.31]} color="#303c3b" radius={.014} finish="alloy"/>
    <Fittings pieces={Array.from({length:13},(_,i)=>({at:[-.088+(i%7)*.093,1.056,.327+Math.floor(i/7)*.088],size:[.058,.024,.054],color:i%5?'#869088':'#533b31'}))}/>
    <SupplyCase at={[-1.21,.03,.94]} tag="TUBES" build="cool"/>
  </group>
}

function Medical() {
  return <group position={[5.3,0,2.87]}>
    <Plate at={[.78,.29,.295]} size={[2.21,.56,.86]} color='#746b5a' radius={.046} finish="alloy"/>
    <Plate at={[.78,.615,.295]} size={[2.13,.102,.78]} color='#b5a78c' radius={.044} finish="rubber"/>
    <Plate at={[1.61,.712,.299]} size={[.45,.15,.57]} color='#dfcbb0' radius={.044} finish="fabric"/>
    <Plate at={[1.0,.873,-.108]} size={[1.52,.032,.089]} color='#999589' radius={.010} finish="alloy"/>
    <Plate at={[-.34,1.407,.50]} size={[.44,.68,.27]} color='#9c5c48' radius={.034} finish="paint"/>
    <Fittings pieces={[
      {at:[-.34,1.404,.651],size:[.238,.053,.023],color:'#e2d4c4'},
      {at:[-.34,1.401,.656],size:[.049,.217,.024],color:'#e2d4c4'},
    ]}/>
    <MarsLabel at={[.702,1.981,1.006]} size={[1.57,.226]} title="MEDICAL" detail="CREW HEALTH"/>
    <SupplyCase at={[-1.21,.029,.558]} build="rust" tag="MED KIT"/>
  </group>
}

function Interior({power,oxygen}: {power:number;oxygen:number}) {
  const practical=power>.3?'#f8dec6':'#e79d6b'
  return <>
    <Fittings pieces={[-3.55,-.24,3.58].flatMap(x=>[
      {at:[x,3.081,0],size:[1.64,.094,.26],color:'#797b71'},
      {at:[x,2.647,.78],size:[.044,.031,1.30],color:'#8d7963'},
      {at:[x,2.647,-.78],size:[.044,.031,1.30],color:'#8d7963'},
    ])}/>
    {[-3.55,-.24,3.58].map(x=><group key={x} position-x={x}>
      <Block at={[0,3.019,0]} size={[1.48,.035,.161]} color={practical} glow={practical}/>
      <pointLight position={[0,2.78,0]} intensity={power>.30?10:4} distance={6.1} decay={1.70} color={practical}/>
    </group>)}
    <pointLight position={[-6.5,1.68,2.39]} intensity={2.45} distance={4} color="#b2f4a8"/>
    <pointLight position={[4.1,2.2,-2.5]} intensity={3.7} distance={4} color="#aad5c7"/>
    <Cable points={[[-8.5,2.47,-3.93],[-4.2,2.47,-3.93],[-2.17,2.55,-3.92],[.06,2.61,-3.82],[2.87,2.54,-3.89],[8.53,2.49,-3.93]]} radius={.066} color="#857c6a" segments={56}/>
    <Cable points={[[-8.47,2.39,3.92],[-4.16,2.39,3.92],[-2.19,2.40,3.92],[2.74,2.40,3.92],[8.5,2.39,3.92]]} radius={.043} color="#869593" segments={46}/>
    <CrewBunks/>
    <Galley/>
    <FoodRack/>
    <Lab power={power}/>
    <Medical/>
    <group position={[0,0,-3.8]}>
      <Plate at={[0,.34,.19]} size={[1.76,.65,.68]} color="#696f65" radius={.047} finish="alloy"/>
      <MarsDisplay at={[0,1.48,.195]} size={[.99,.40]} label="CABIN LIFE SUPPORT" value={oxygen>.3?'LOCAL O₂ ONLINE':'RESERVE SUPPLY'} active={oxygen>.3}/>
      <Plate at={[0,1.98,-.027]} size={[1.96,.36,.14]} color="#7e8175" radius={.035}/>
      <MarsLabel at={[0,1.981,.059]} size={[1.68,.23]} title="HAB CONTROL" detail="AIR & CREW STATUS"/>
      <StatusStrip at={[0,.97,.211]} active={oxygen>.3}/>
    </group>
    <Fittings pieces={[-.73,.73].map(x=>({at:[x,.034,2.12],size:[.048,.008,4.14],color:'#b9935d'}))}/>
  </>
}

function Crew({reduced, indoor=false}: {reduced:boolean;indoor?:boolean}) {
  const actor=useRef<Group>(null)
  const joints=useRef<(Group|null)[]>([])
  const stage=useRef(0)
  const origin:Position=indoor?[-3.4,0,1]:[-5.3,0,5.9]
  const walk=useRef(startWalk(origin[0],origin[2],indoor?1.57:.68))
  const pause=useRef(0)
  useFrame(({clock},delta)=>{
    const dt=Math.min(.06,delta)
    const target=indoor?insidePath[stage.current%insidePath.length]:
      [[-5.3,6.0,.88],[-3.28,8.23,1.18],[-4.54,11.6,2.22],[-5.37,8.76,-2.16]][stage.current%4]
    let idle=true
    if (!reduced) {
      if(pause.current>0) pause.current -= dt
      else if(walkTo(walk.current,target[0],target[1],target[2],dt,indoor?1.05:1.13)){
        stage.current++
        pause.current=indoor?3.2:4.8
      } else idle=false
    }
    const {x,z,yaw}=walk.current
    if(actor.current){
      actor.current.position.set(x,indoor?.031:groundAt(x+habitat.x,z+habitat.z),z)
      actor.current.rotation.y=yaw
      poseCrew(joints.current,walk.current,clock.elapsedTime,indoor?2:1,reduced,idle)
    }
  })
  return <group ref={actor} position={origin}>
    <Astronaut index={indoor?2:1} equipment={indoor?'flight':'eva'} fictionalMarks={false}
      surname={indoor?'PATEL':'REYES'} late={!indoor} rig={(slot,part)=>{joints.current[slot]=part}}/>
  </group>
}

function Habitat({power,oxygen,pose,reduced}: {power:number;oxygen:number;pose:MutableRefObject<MarsPose>;reduced:boolean}) {
  return <group position={[habitat.x,0,habitat.z]}>
    <Shell oxygen={oxygen} pose={pose} reduced={reduced}/>
    <Interior power={power} oxygen={oxygen}/>
    <Crew reduced={reduced} indoor/>
    <Crew reduced={reduced}/>
  </group>
}

export const HabitatWorld = memo(Habitat)
