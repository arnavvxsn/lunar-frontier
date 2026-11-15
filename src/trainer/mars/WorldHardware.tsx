import { memo, useEffect, useMemo, useRef } from 'react'
import type { MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { CircleGeometry, Color, DoubleSide, MathUtils, Object3D } from 'three'
import type { Group, InstancedMesh } from 'three'
import { Cable, Fittings } from '../outpost/hardware'
import { Block, Plate, Tube } from '../outpost/models'
import { solarMap } from '../outpost/materials'
import type { Position } from '../outpost/views'
import { groundAt, stations } from './marsConfig'
import type { MarsRover } from './marsConfig'
import {
  halfTurn, MarsDisplay, MarsLabel, safetyGold, statusGreen,
  StatusStrip, SupplyCase, TreadPlate,
} from './WorldParts'

const steel = '#707f7d'
const copper = '#a46840'
const rubber = '#343633'

function ArrayPanel({dust,active,angle}: {dust:number;active:boolean;angle:number}) {
  const cells = useMemo(()=>solarMap(),[])
  useEffect(()=>()=>cells.dispose(),[cells])
  return <>
    <Fittings pieces={[-.86,.86].flatMap(x=>[
      {at:[x,.04,.008],size:[.43,.075,1.53],color:'#746050'},
      {at:[x,.30,-.18],size:[.11,.55,.14],color:steel},
      {at:[x,.35,.07],size:[.075,.62,.071],turn:[-.78,0,0],color:'#7d7a68'},
      {at:[x-.121,.086,.592],size:[.063,.040,.063],color:'#423d33'},
      {at:[x+.121,.086,.592],size:[.063,.040,.063],color:'#423d33'},
    ])}/>
    <group position={[0,.693,-.16]} rotation-x={angle}>
      <Plate at={[0,0,0]} size={[3.15,.09,1.63]} radius={.032} color="#97a19e" finish="alloy"/>
      {[-.787,.787].map(x=><group key={x} position-x={x}>
        <mesh position-y={.056} rotation-x={-halfTurn}>
          <planeGeometry args={[1.50,1.50]}/>
          <meshStandardMaterial color="#8e9da1" map={cells} metalness={.30} roughness={.57}/>
        </mesh>
        <mesh position-y={.058} rotation-x={-halfTurn}>
          <planeGeometry args={[1.50,1.5]}/>
          <meshStandardMaterial color="#ad7753" transparent opacity={dust*.68} roughness={.96} depthWrite={false}/>
        </mesh>
      </group>)}
      <Fittings pieces={[-1.58,0,1.58].map(x=>({at:[x,.047,0],size:[.038,.04,1.63],color:'#8b8d7f'}))}/>
    </group>
    <Cable points={[[.91,.60,-.31],[1.19,.50,-.39],[1.24,.25,-.24],[1.12,.05,.12],[1.23,.046,.78]]} color="#423f35" radius={.033}/>
    <Block at={[.971,.047,.66]} size={[.16,.077,.24]} color={active?'#7a9981':'#805c42'}/>
  </>
}

export function PowerYard({dust,power,solarReady}: {dust:number;power:number;solarReady:boolean}) {
  const {x,z}=stations.solar
  const cellDust=Math.max(dust,solarReady?.05:.40)
  const active=solarReady&&power>.69
  return <>
    <group position={[x,groundAt(x,z-.9),z-.9]}>
      <ArrayPanel dust={cellDust} active={active} angle={.47}/>
      <group position={[0,0,.68]}>
        <Plate at={[0,.399,0]} size={[1,.761,.435]} color="#686d62" radius={.048} finish="paint"/>
        <Plate at={[0,.76,0]} size={[1.14,.20,.52]} color="#848a7f" radius={.046} finish="alloy"/>
        <MarsDisplay at={[0,.78,.253]} size={[.686,.223]} label="AUX SOLAR" value={solarReady?(active?'BUS CHARGING':'CELLS CLEAN'):'CHECK CELL DUST'} active={active}/>
        <StatusStrip at={[0,.483,.251]} active={active}/>
        <MarsLabel at={[0,.238,.23]} size={[.67,.146]} title="ARRAY A" detail="EMERGENCY BACKUP"/>
      </group>
      <SitePost at={[-1.65,0,.84]} label="AUX SOLAR" detail="01 / POWER"/>
    </group>
    <group position={[-18,groundAt(-18,-6),-6]} rotation-y={.085}>
      <ArrayPanel dust={cellDust*.8} active={active} angle={.48}/>
    </group>
    <Cable points={[[x-1.17,.06,z-.7],[x-2.7,.06,z-1.7],[-17.8,.06,-4.9]]} color={rubber} radius={.043}/>
  </>
}

function Fan({at, active, reduced}: {at:Position;active:boolean;reduced:boolean}) {
  const fins=useRef<Group>(null)
  useFrame((_,dt)=>{if(fins.current&&active&&!reduced)fins.current.rotation.z-=dt*4.1})
  return <group position={at}>
    <Tube at={[0,0,0]} radius={.222} length={.073} color="#372f2b" turn={[halfTurn,0,0]} finish="alloy"/>
    <mesh position-z={.061}>
      <torusGeometry args={[.225,.031,8,28]}/>
      <meshStandardMaterial color="#b9ab92" roughness={.64} metalness={.28}/>
    </mesh>
    <group ref={fins} position-z={.055}>
      <Fittings pieces={Array.from({length:6},(_,i)=>{
        const a=i*Math.PI/3
        return {at:[.104*Math.cos(a),.104*Math.sin(a),0],size:[.179,.060,.019],turn:[0,0,a+.43],color:'#858376'}
      })}/>
    </group>
    <Tube at={[0,0,.082]} radius={.048} length={.041} color="#b2a996" turn={[halfTurn,0,0]} finish="alloy"/>
    <Fittings pieces={Array.from({length:8},(_,i)=>({at:[0,(i-3.5)*.045,.093],size:[.334,.011,.014],color:'#635c4d'}))}/>
  </group>
}

export function OxygenYard({oxygen,reduced}: {oxygen:number;reduced:boolean}) {
  const {x,z}=stations.oxygen, active=oxygen>.47
  const [x0,z0]=[x,z-1]
  const light=active?statusGreen:safetyGold
  return <>
    <group position={[x0,groundAt(x0,z0),z0]}>
      <TreadPlate at={[0,.028,0]} size={[2.63,.052,2.32]}/>
      <Plate at={[0,.793,-.22]} size={[2.43,1.37,1.43]} color="#a9a795" radius={.084} finish="paint"/>
      <Plate at={[.368,1.076,.514]} size={[1.42,.77,.082]} color="#646a60" radius={.037} finish="alloy"/>
      <Plate at={[0,1.49,-.225]} size={[2.48,.097,1.50]} color="#c4a37d" radius={.033} finish="paint"/>
      <Fittings pieces={[-1,1].flatMap(side=>[
        {at:[.98*side,.194,.431],size:[.24,.22,.34],color:'#3f4747'},
        {at:[.98*side,.214,-.744],size:[.24,.25,.30],color:'#3f4747'},
        {at:[1.144*side,.72,.518],size:[.071,.951,.067],color:'#665a48'},
      ])}/>
      <Fan at={[-.748,1.04,.534]} active={active} reduced={reduced}/>
      <MarsDisplay at={[.385,1.159,.565]} size={[1.09,.403]} label="CO₂ → O₂" value={active?'FLOW STABLE':'INTAKE CHECK'} active={active}/>
      <StatusStrip at={[.385,.831,.572]} active={active}/>
      <Cable points={[[-.917,.128,.402],[-.919,.280,.537],[-.934,.495,.60],[-.334,.48,.60],[-.304,.306,.56]]}
        radius={.045} color="#564c3e"/>
      <Tube at={[-.72,1.78,-.30]} radius={.146} end={.118} length={.53} color="#70766c" finish="alloy"/>
      <Tube at={[-.72,2.081,-.30]} radius={.22} length={.08} color="#bcab93" finish="paint"/>
      <Tube at={[-.72,2.018,-.30]} radius={.208} length={.075} color="#3f4947" finish="alloy"/>
      <Tube at={[1.13,.911,-.63]} radius={.196} length={1.30} color="#afb6a8" finish="alloy"/>
      <mesh position={[1.13,1.555,-.63]}>
        <sphereGeometry args={[.195,22,12,0,Math.PI*2,0,halfTurn]}/>
        <meshStandardMaterial color="#c8cfbb" roughness={.60} metalness={.31}/>
      </mesh>
      <Cable points={[[1.13,1.76,-.63],[1.13,1.926,-.64],[.69,1.922,-.64],[.52,1.676,-.638],[.50,1.51,-.64]]}
        radius={.061} color="#b6a58b"/>
      <Plate at={[1.15,1.14,-.407]} size={[.292,.10,.027]} color="#4f777b" radius={.018} finish="paint"/>
      <MarsLabel at={[.391,.33,.51]} size={[.91,.139]} title="LIFE SUPPORT" detail="ATMOSPHERE ELECTROLYSIS"/>
      <group position={[.66,1.54,.283]}>
        <Plate at={[0,.155,0]} size={[.24,.31,.24]} color="#a89c79" finish="foil" radius={.013}/>
        <Fittings pieces={[-.088,.088].flatMap(x=>[-.085,.085].map(z=>({at:[x,.314,z],size:[.025,.017,.027],color:'#625d52'})))}/>
        <MarsLabel at={[0,.154,.125]} size={[.221,.123]} title="MOXIE" detail="SCALE REPLICA" background="#4d4030"/>
      </group>
      <Block at={[.39,1.553,-.37]} size={[.285,.050,.065]} color={light} glow={light}/>
      <SitePost at={[1.58,0,.747]} label="OXYGEN PLANT" detail="02 / LIFE SUPPORT"/>
    </group>
    <Cable points={[[x-1.12,.064,z-.98],[x-1.79,.060,z-1.37],[11.2,.075,-8.22],[10.23,.075,-9.89],[9.12,.23,-10.12]]}
      radius={.067} color="#6a8183" segments={26}/>
    <Cable points={[[x-1.12,.057,z-1.22],[x-1.79,.060,z-1.62],[11.21,.078,-8.38],[10.15,.083,-10.11],[9.11,.39,-10.27]]}
      radius={.031} color="#483d32" segments={22}/>
  </>
}

export const UtilityYard=memo(function UtilityYard() {
  const [x,z]=[21,-15]
  return <group position={[x,groundAt(x,z),z]} rotation-y={.29}>
    <Plate at={[0,.67,-.30]} size={[1.99,1.26,1.82]} color="#756b5d" radius={.078} finish="paint"/>
    <Plate at={[0,.694,.63]} size={[1.61,1.01,.073]} color="#9c927d" radius={.035} finish="alloy"/>
    <MarsLabel at={[0,.826,.671]} size={[1.25,.22]} title="PRIMARY POWER" detail="SEALED FISSION UTILITY"/>
    <StatusStrip at={[0,.50,.679]} active/>
    <Fittings pieces={[-1,1].flatMap(side=>[
      ...Array.from({length:10},(_,i)=>({at:[side*1.036,.67,-1.08+i*.172] as Position,size:[.23,1.16,.036] as Position,color:i%2?'#6a655a':'#858172'})),
      {at:[side*.74,.077,-.28] as Position,size:[.27,.14,2.19] as Position,color:'#423d34'},
      {at:[side*.72,1.36,-.40] as Position,size:[.21,.13,1.07] as Position,color:'#8a7e6b'},
    ])}/>
    <Cable points={[[-.75,.19,.67],[-.98,.087,.97],[-1.29,.06,1.37],[-1.76,.053,2.10]]} radius={.057} color="#443a34"/>
  </group>
})

function SitePost({at,label,detail}: {at:Position;label:string;detail:string}) {
  return <group position={at}>
    <Tube at={[0,.785,0]} radius={.045} length={1.57} color="#91877e" finish="alloy"/>
    <Plate at={[0,1.48,0]} size={[1.21,.33,.082]} color="#514031" radius={.031} finish="paint"/>
    <MarsLabel at={[0,1.49,.043]} size={[1.14,.272]} title={label} detail={detail} background="#342b21" ink="#edcd9f"/>
    <Block at={[0,1.66,0]} size={[.34,.032,.035]} color="#f8bd76" glow="#ecb064"/>
  </group>
}

const samples: readonly {at:Position;size:Position;color:string}[] = [
  {at:[-.67,.938,.299],size:[.29,.14,.23],color:'#966c51'},
  {at:[-.26,.945,.331],size:[.17,.16,.24],color:'#655c54'},
  {at:[.14,.962,.322],size:[.28,.11,.21],color:'#b18c6f'},
]

export function DeltaBench({power,reduced}: {power:number;reduced:boolean}) {
  const {x,z}=stations.sample
  const pos:Position=[x,groundAt(x,z-1.5),z-1.5]
  const radar=useRef<Group>(null)
  useFrame(({clock})=>{
    if(radar.current&&!reduced)radar.current.rotation.y=Math.sin(clock.elapsedTime*.42)*.50
  })
  return <group position={pos}>
    <Fittings pieces={[-.89,.89].flatMap(x=>[-.38,.38].map(z=>({at:[x,.406,z],size:[.085,.79,.085],color:'#84786b'})))}/>
    <Plate at={[0,.816,0]} size={[2.20,.105,1.02]} color="#79796d" radius={.058} finish="alloy"/>
    <Plate at={[0,.233,-.168]} size={[1.98,.069,.62]} color="#786b59" radius={.036} finish="alloy"/>
    <Plate at={[-.241,.90,.282]} size={[1.49,.078,.44]} color="#a08b6c" radius={.045} finish="alloy"/>
    {samples.map((rock,i)=><mesh key={i} position={rock.at} scale={rock.size} rotation={[.2+i*.08,.7+i*.78,-.14]} castShadow receiveShadow>
      <icosahedronGeometry args={[.62,0]}/>
      <meshStandardMaterial color={rock.color} flatShading roughness={.93}/>
    </mesh>)}
    <Fittings pieces={Array.from({length:6},(_,i)=>({
      at:[-.84+i*.263,.944,-.266],size:[.115,.083,.15],color:i<2?'#adb2aa':i%2?'#697978':'#b4a891',
    }))}/>
    <SupplyCase at={[.49,.267,-.13]} build="cool" tag="CORE TUBES"/>
    <MarsDisplay at={[.52,1.134,.027]} size={[.62,.341]} label="DELTA FIELD LAB" value={power>.19?'SAMPLE READY':'BACKUP MODE'} active={power>.19}/>
    <MarsLabel at={[-.7,.813,.522]} size={[.57,.112]} title="CORE TRAY"/>
    <Cable points={[[.64,.291,-.34],[.75,.58,-.45],[.76,.815,-.44],[.505,1.051,-.33]]} radius={.034} color="#4a514b"/>
    <Tube at={[-.893,1.14,-.41]} radius={.035} length={.64} color="#88887a" finish="alloy"/>
    <group ref={radar} position={[-.894,1.47,-.40]}>
      <Tube at={[0,.05,.075]} radius={.076} length={.082} color="#a8a9a1" turn={[halfTurn,0,0]}/>
      <mesh position={[0,.095,.057]} rotation={[1.22,0,0]}>
        <sphereGeometry args={[.164,20,9,0,Math.PI*2,0,1.28]}/>
        <meshStandardMaterial color="#aab1a4" metalness={.46} roughness={.45} side={DoubleSide}/>
      </mesh>
    </group>
    <SitePost at={[1.32,0,-.48]} label="DELTA BENCH" detail="03 / FIELD SCIENCE"/>
    <Block at={[-.18,1.746,-.24]} size={[.94,.045,.07]} color="#d4f3eb" glow="#b8e1dc"/>
    <Tube at={[-.185,1.31,-.31]} radius={.038} length={.8} color="#858779" finish="alloy"/>
    <pointLight position={[-.20,1.64,-.156]} intensity={1.3} distance={2.1} color="#c1ddd7"/>
  </group>
}

const trail: readonly Position[] = [
  [12,0,2],[17,0,-3],[18,0,-8],[19,0,-15],[22,0,-22],[26,0,-28],[30,0,-32],
]
export const YardMarkers=memo(function YardMarkers() {
  return <>
    {trail.map(([x,,z],i)=><group key={x} position={[x,groundAt(x,z),z]}>
      <Tube at={[0,.196,0]} radius={.034} length={.39} color="#786c5b" finish="alloy"/>
      <Block at={[0,.364,0]} size={[.091,.106,.072]} color="#e7af69" glow="#ebb26f"/>
      {i===2&&<SitePost at={[.21,0,0]} label="DELTA TRAIL" detail="FIELD SITE  →"/>}
    </group>)}
    <group position={[-9,groundAt(-9,6),6]}>
      <SitePost at={[-1,0,-.51]} label="ROVER BAY" detail="04 / FIELD TRAVEL"/>
      <TreadPlate at={[.96,.019,1.95]} size={[3.24,.034,4.23]} color="#65574b"/>
    </group>
  </>
})

export const LandingPlatform=memo(function LandingPlatform({x,z}: {x:number;z:number}) {
  const y=groundAt(x,z)
  const pad=useMemo(()=>{
    const surface=new CircleGeometry(7.55,60)
    surface.rotateX(-halfTurn)
    const {position}=surface.attributes
    for(let i=0;i<position.count;i++){
      position.setY(i,groundAt(x+position.getX(i),z+position.getZ(i))-y+.031)
    }
    surface.computeVertexNormals()
    return surface
  },[x,z,y])
  useEffect(()=>()=>pad.dispose(),[pad])
  return <group position={[x,y,z]}>
    <mesh geometry={pad} receiveShadow>
      <meshStandardMaterial color="#81685b" roughness={.96} polygonOffset polygonOffsetFactor={-3}/>
    </mesh>
    <Fittings pieces={Array.from({length:40},(_,i)=>{
      const a=i*Math.PI*2/40
      const [dx,dz]=[Math.sin(a)*7.35,Math.cos(a)*7.35]
      return {at:[dx,groundAt(x+dx,z+dz)-y+.046,dz],size:[.475,.028,.145],turn:[0,a,0],color:i%4?'#b6835a':'#d2ad78'}
    })}/>
    {Array.from({length:4},(_,i)=>{
      const a=(i+.5)*Math.PI/2
      const [dx,dz]=[Math.sin(a)*7.77,Math.cos(a)*7.77]
      return <group key={i} position={[dx,groundAt(x+dx,z+dz)-y,dz]}>
        <Plate at={[0,.061,0]} size={[.24,.095,.27]} color="#564b40" radius={.027}/>
        <Block at={[0,.134,0]} size={[.137,.076,.13]} color="#edc898" glow="#f9ba72"/>
      </group>
    })}
  </group>
})

function RoverWheel({x,z,linkWheel,linkSteering}:{
  x:number;z:number;linkWheel:(node:Group|null)=>void;linkSteering:(node:Group|null)=>void
}) {
  return <group position={[x,.434,z]} ref={linkSteering}>
    <group ref={linkWheel} rotation-z={halfTurn}>
      <Tube at={[0,0,0]} radius={.434} length={.29} color={rubber} finish="rubber"/>
      <Tube at={[0,.158,0]} radius={.293} length={.051} color="#7f7664" finish="alloy"/>
      <Tube at={[0,-.158,0]} radius={.293} length={.051} color="#7f7664" finish="alloy"/>
      <Tube at={[0,0,0]} radius={.143} length={.397} color="#555c55" finish="alloy"/>
      <Fittings pieces={Array.from({length:20},(_,i)=>{
        const angle=i*Math.PI*2/20
        return {at:[.431*Math.cos(angle),0,.431*Math.sin(angle)],size:[.13,.281,.029],turn:[0,-angle+halfTurn,0],color:i%2?'#4b4941':'#504b42'}
      })}/>
      <Fittings shape="hex" pieces={[-1,1].flatMap(sign=>Array.from({length:6},(_,i)=>{
        const angle=i*Math.PI/3
        return {at:[.199*Math.cos(angle),sign*.184,.199*Math.sin(angle)],size:[.065,.039,.065],color:'#b4a58c'}
      }))}/>
    </group>
  </group>
}

type Print={x:number;z:number;yaw:number;life:number}
const treadCount=192
function TireMarks({rover}: {rover:MutableRefObject<MarsRover>}) {
  const marks=useRef<InstancedMesh>(null)
  const step=useRef({id:0,x:rover.current.x,z:rover.current.z})
  const history=useRef<Print[]>([])
  const object=useMemo(()=>new Object3D(),[])
  const c=useMemo(()=>new Color(),[])
  const dustColor=useMemo(()=>new Color('#ac7957'),[])
  useFrame((_,dt)=>{
    if(!marks.current) return
    const state=rover.current
    const previous=step.current
    if(Math.abs(state.speed)>.42&&Math.hypot(state.x-previous.x,state.z-previous.z)>.28){
      previous.x=state.x
      previous.z=state.z
      for(const side of [-1,1]){
        const x=state.x+side*1.03*Math.cos(state.yaw)+1.14*Math.sin(state.yaw)
        const z=state.z-side*1.03*Math.sin(state.yaw)+1.14*Math.cos(state.yaw)
        history.current[previous.id]={x,z,yaw:state.yaw,life:20}
        previous.id=(previous.id+1)%treadCount
      }
    }
    const instance=marks.current
    for(let i=0;i<treadCount;i++){
      const print=history.current[i]
      const scale=print&&print.life>0?Math.min(1,print.life/2.3):0
      if(scale>0){
        print.life-=Math.min(.10,dt)
        object.position.set(print.x,groundAt(print.x,print.z)+.031,print.z)
        object.rotation.set(-halfTurn,0,print.yaw+.10,'YXZ')
        c.set('#6c4737').lerp(dustColor,(1-scale)*.88)
      }
      object.scale.set(scale,scale,scale)
      object.updateMatrix()
      instance.setMatrixAt(i,object.matrix)
      instance.setColorAt(i,c)
    }
    instance.instanceMatrix.needsUpdate=true
    if(instance.instanceColor)instance.instanceColor.needsUpdate=true
  })
  return <instancedMesh ref={marks} args={[undefined,undefined,treadCount]} frustumCulled={false} receiveShadow>
    <planeGeometry args={[.278,.062]}/>
    <meshStandardMaterial roughness={.97} polygonOffset polygonOffsetFactor={-2}/>
  </instancedMesh>
}

export const ExpeditionRover=memo(function ExpeditionRover({rover,reduced,light}: {
  rover:MutableRefObject<MarsRover>;reduced:boolean;light:number
}) {
  const road=useMemo(()=>new Object3D(),[])
  const headlamp=1-MathUtils.smoothstep(light,.14,.44)
  const actor=useRef<Group>(null), wheels=useRef<(Group|null)[]>([]), steering=useRef<(Group|null)[]>([])
  const previousYaw=useRef(rover.current.yaw)
  const yawVisual=useRef(0)
  useFrame((_,dt)=>{
    const car=rover.current, group=actor.current
    if(group){
      group.position.set(car.x,groundAt(car.x,car.z)+.024,car.z)
      group.rotation.y=car.yaw
      const pitch=(groundAt(car.x+Math.sin(car.yaw),car.z+Math.cos(car.yaw))-groundAt(car.x-Math.sin(car.yaw),car.z-Math.cos(car.yaw)))*.48
      group.rotation.x=MathUtils.damp(group.rotation.x,-pitch,8,dt)
    }
    const diff=Math.atan2(Math.sin(car.yaw-previousYaw.current),Math.cos(car.yaw-previousYaw.current))
    yawVisual.current=MathUtils.damp(yawVisual.current,MathUtils.clamp(diff/Math.max(.012,dt)*.74,-.46,.46),6,dt)
    if(!reduced)wheels.current.forEach(wheel=>{if(wheel)wheel.rotation.y+=car.speed*dt/.433})
    for(const i of [0,3])if(steering.current[i])steering.current[i]!.rotation.y=yawVisual.current
    previousYaw.current=car.yaw
  })
  return <>
    <TireMarks rover={rover}/>
    <group ref={actor} position={[rover.current.x,groundAt(rover.current.x,rover.current.z),rover.current.z]}>
      <Plate at={[0,.675,0]} size={[1.96,.252,3.33]} color="#737974" radius={.077} finish="alloy"/>
      <Plate at={[0,.858,-1.131]} size={[1.80,.240,1.14]} radius={.076} color="#d1bd9e" finish="paint"/>
      <Plate at={[0,.818,1.221]} size={[1.80,.17,.858]} radius={.035} color="#ac9d85" finish="alloy"/>
      <Fittings pieces={[-1,1].flatMap(side=>[
        {at:[side*.907,.639,.02],size:[.100,.158,3.14],color:copper},
        ...[-1.21,0,1.21].map(z=>({at:[side*.927,.472,z] as Position,size:[.26,.093,.14] as Position,color:'#817b6b'})),
        {at:[side*.83,.908,-1.777],size:[.258,.127,.079],color:'#4d5149'},
        {at:[side*.83,.911,-1.821],size:[.201,.085,.032],color:'#e1cfb2'},
        {at:[side*.83,.895,1.704],size:[.201,.11,.060],color:'#965b46'},
      ])}/>
      <primitive object={road} position={[0,.22,-9.7]}/>
      <spotLight position={[0,1.03,-1.70]} target={road} color="#e4eddf" intensity={14*headlamp} angle={.45}
        distance={16} penumbra={.64} decay={1.4}/>
      <TreadPlate at={[0,.829,-.01]} size={[1.44,.075,1.26]} color="#55534b"/>
      {[-.397,.397].map(x=><group key={x} position-x={x}>
        <Plate at={[0,1.011,.312]} size={[.639,.118,.506]} radius={.059} color="#687771" finish="fabric"/>
        <Plate at={[0,1.282,.523]} size={[.613,.516,.152]} radius={.055} color="#738077" turn={[.15,0,0]} finish="fabric"/>
        <Plate at={[0,1.601,.560]} size={[.273,.142,.119]} radius={.033} color="#71685a" finish="fabric"/>
        <Cable points={[[-.28,.862,.01],[-.33,1.063,.057],[-.31,1.153,.327],[-.272,1.168,.37]]} color="#9a8a73" radius={.03}/>
      </group>)}
      <group position={[0,1.033,-.788]}>
        <Plate at={[0,0,0]} size={[1.34,.213,.263]} color="#586764" radius={.042} finish="paint"/>
        <MarsDisplay at={[-.264,.037,.158]} size={[.46,.154]} label="ARES ROVER" value="DRIVE BUS"/>
        <Tube at={[.327,.053,.185]} radius={.031} length={.18} turn={[-.57,0,0]} color="#4d5650" finish="rubber"/>
        <Fittings pieces={[-.13,-.013,.121].map(x=>({at:[x+.413,.062,.157],size:[.057,.049,.030],color:x<0?'#718c78':'#bf9c68'}))}/>
      </group>
      {[-1,1].map(side=><Cable key={side} points={[[side*.852,.80,-1.09],[side*.94,1.11,-.80],[side*.89,1.38,-.39],[side*.88,1.41,.39],[side*.88,1.27,.77],[side*.91,.90,1.08]]} radius={.053} color="#9c6140"/>)}
      <Cable points={[[-.84,.901,.65],[-.82,1.758,.74],[-.66,2.048,.751],[.63,2.048,.751],[.82,1.758,.74],[.84,.901,.65]]} radius={.056} color="#a26d4e"/>
      <Tube at={[.69,1.535,1.146]} radius={.029} length={1.00} color="#70766b" finish="alloy"/>
      <Tube at={[.69,2.05,1.146]} radius={.065} length={.077} color="#d4ae7f" finish="paint"/>
      <SupplyCase at={[.321,.911,1.24]} build="rust"/>
      <SupplyCase at={[-.443,.911,1.30]} build="cool"/>
      <MarsLabel at={[0,.881,1.657]} size={[.87,.134]} title="ARES EXPEDITION" detail="MARS SURFACE ROVER"/>
      {[-1.21,0,1.21].flatMap((z,i)=>[-1,1].map((side,j)=><RoverWheel key={i*2+j} x={side*1.053} z={z}
        linkWheel={node=>{wheels.current[j*3+i]=node}} linkSteering={node=>{steering.current[j*3+i]=node}}/>))}
    </group>
  </>
})
