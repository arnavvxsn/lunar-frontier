import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, CatmullRomCurve3, DoubleSide, MathUtils, TubeGeometry, Vector3 } from 'three'
import type { Group } from 'three'
import { Block, Plate, Tube } from '../../outpost/models'
import { Fittings } from '../../outpost/hardware'
import { finishFor } from '../../outpost/materials'
import type { Position } from '../../outpost/views'
import type { WorldProps } from '../types'
import { ApolloDisplay as Display, CommandModule, InstrumentBank, Lever, LunarModule, RotaryControl, ServiceModule } from './Spacecraft'
import { MechGauge, PanelPlaque } from './CockpitDetails'
import { consoles } from './layout'
import { AlignmentReticle, DescartesTerrain, Exhaust, FlightLight, LaunchBackdrop, OxygenFailure, SpaceBackdrop, Venting, WaterRecovery } from './Environments'

const halfPi = Math.PI / 2
const screen = '#b7cf9d'
const warm = '#f3bd8e'
const glacial = '#9ec6ea'


const isExterior=(phase:WorldProps['phase'])=>phase==='ending'||phase==='report'

export function LightningWorld(props: WorldProps) {
  const {stage,phase,values}=props
  const warn=stage===1 && !values.sce
  return <>
    <LaunchBackdrop {...props}/>
    {!isExterior(phase)&&<FlightLight fault={warn}/>}
    {(stage>=2||phase!=='film')&&<CommandModule name="Yankee Clipper" code="APOLLO 12 · CM-108" mission={12} interior={!isExterior(phase)} fault={warn}>
      {stage===0&&<>
        <Lever at={consoles.preflight} label="BACKUP BATTERIES" detail="CAPSULE POWER" active={!!values.batteries} guarded/>
        <InstrumentBank at={[-.61,.61,-.813]} size={[.36,.24]} name="START CHECK" value={values.batteries?'BACKUP ONLINE':'COUCH CHECK'}/>
      </>}
      {stage===1&&<>
        <Lever at={consoles.sce} label="SCE · AUX" detail="BACKUP TELEMETRY" active={!!values.sce} turn={[0,-.43,0]} guarded/>
        <Lever at={consoles.fuelA} label="FUEL CELL 1" detail="POWER SOURCE" active={!!values.fuel1} guarded/>
        <Lever at={consoles.fuelB} label="FUEL CELL 2" detail="POWER SOURCE" active={!!values.fuel2} guarded/>
        <Lever at={consoles.fuelC} label="FUEL CELL 3" detail="POWER SOURCE" active={!!values.fuel3} guarded/>
        <Lever at={consoles.report} label="S-BAND" detail="CALL HOUSTON" active={!!values.powerreport} turn={[0,-.33,0]}/>
        <Display at={[.54,1.091,-.798]} size={[.38,.116]} label="MAIN BUS VOLTAGE" value={values.sce?(values.fuel1&&values.fuel2&&values.fuel3?'28 V / OK':'BATS / AUX'):'NO DATA'} tint={warn?'#e8a368':screen}/>
      </>}
      {stage>=2&&<>
        <RotaryControl at={consoles.orbit} label="GYRO ALIGN" position={values.orbit??0} target={4}/>
        <Lever at={consoles.guidance} label="FLIGHT CHECK" active={!!values.guidance}/>
        <Display at={[.512,1.056,-.814]} size={[.38,.132]} label="INERTIAL PLATFORM" value={values.orbit===4?'REFERENCE SET':'REALIGN'} tint={values.orbit===4?screen:warm}/>
      </>}
    </CommandModule>}
    {stage>=2&&<ServiceModule mission={12}/>}
  </>
}

function DockedLunar({ interior=false, cold=false }: { interior?:boolean; cold?:boolean }) {
  return <group position={[0,5.756,.135]} rotation={[0,0,Math.PI]}>
    <LunarModule name="Aquarius" code="APOLLO 13 · LM-7" interior={interior} cold={cold}/>
  </group>
}

function DockedCommand({ cold=false, reduced }: { cold?:boolean; reduced:boolean }) {
  return <group position={[0,5.757,.135]} rotation={[0,0,Math.PI]}>
    <CommandModule name="Odyssey" code="APOLLO 13 · CM-109" mission={13} cold={cold}/>
    <ServiceModule mission={13} damaged/>
    <Venting reduced={reduced}/>
  </group>
}

function DockingHatch({ open }: { open:boolean }) {
  const hatch=useRef<Group>(null)
  useFrame((_,dt)=>{if(hatch.current)hatch.current.rotation.x=MathUtils.damp(hatch.current.rotation.x,open?1.14:.02,6,dt)})
  return <group position={[0,1.764,.417]} rotation={[-.49,0,0]}>
    {[-.32,-.19,-.06,.07].map((z,i)=><mesh key={z} position={[0,.1,z]}>
      <torusGeometry args={[.376,.028+i*.004,9,48]}/>
      <meshStandardMaterial color={i===3?'#aba993':'#696e61'} {...finishFor('alloy')}/>
    </mesh>)}
    <mesh position={[0,.1,-.146]} rotation={[halfPi,0,0]}>
      <cylinderGeometry args={[.365,.363,.442,38,1,true]}/>
      <meshStandardMaterial color="#464f49" {...finishFor('alloy')} side={DoubleSide}/>
    </mesh>
    <group ref={hatch} position={[0,.417,.083]} rotation={[open?1.14:.02,0,0]}>
      <Tube at={[0,-.314,.012]} length={.052} radius={.335} turn={[halfPi,0,0]} color="#a4a695" finish="alloy"/>
      <Tube at={[0,-.314,.049]} length={.042} radius={.103} turn={[halfPi,0,0]} color="#52665a" finish="alloy"/>
      <Fittings pieces={[-.12,0,.12].map(x=>({at:[x,-.314,.077],size:[.018,.125,.019],color:'#b0ad95'}))}/>
      <Tube at={[0,-.314,.088]} length={.055} radius={.038} turn={[halfPi,0,0]} color="#bfc09b" finish="alloy"/>
    </group>
    <PanelPlaque at={[0,.493,.086]} size={[.336,.069]} label="DOCKING TUNNEL" detail="ODYSSEY → AQUARIUS"/>
  </group>
}

function FilterBag() {
  const film=useMemo(()=>{
    const mesh=new BoxGeometry(.267,.256,.244,13,11,10),p=mesh.getAttribute('position')
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const flutter=.0038*Math.cos(x*162+y*117)*Math.sin(z*45-y*81)
      const pinched=MathUtils.smoothstep(y,-.06,.128)
      p.setXYZ(i,x*(1-pinched*.13)+flutter,y+flutter*.55,z*(1-pinched*.20)+flutter)
    }
    mesh.computeVertexNormals()
    return mesh
  },[])
  useEffect(()=>()=>film.dispose(),[film])
  return <mesh geometry={film} position={[.112,.149,.441]} renderOrder={7}>
    <meshPhysicalMaterial color="#d8e6d9" transparent opacity={.27} roughness={.37} clearcoat={1} clearcoatRoughness={.21} depthWrite={false} side={DoubleSide}/>
  </mesh>
}

function SuitHose({ points }: { points: Position[] }) {
  const tube=useMemo(()=>{
    const path=new CatmullRomCurve3(points.map(point=>new Vector3(...point)))
    const mesh=new TubeGeometry(path,75,.0355,9,false), p=mesh.getAttribute('position'), normal=mesh.getAttribute('normal')
    for(let i=0;i<p.count;i++){
      const edge=Math.floor(i/10)
      const rib=(edge%4===0?.0065:edge%2===0?.0027:0)
      p.setXYZ(i,p.getX(i)+normal.getX(i)*rib,p.getY(i)+normal.getY(i)*rib,p.getZ(i)+normal.getZ(i)*rib)
    }
    mesh.computeVertexNormals()
    return mesh
  },[points])
  useEffect(()=>()=>tube.dispose(),[tube])
  return <mesh geometry={tube} castShadow>
    <meshStandardMaterial color="#bfbcaa" {...finishFor('rubber')}/>
  </mesh>
}

const looseHose:Position[]=[[.02,.046,-.113],[.102,.050,.072],[.017,.067,.18],[-.103,.051,.236],[-.154,.06,.071]]
const adapterHose:Position[]=[[.122,.153,.557],[-.085,.172,.601],[-.223,.255,.455],[-.367,.343,.287],[-.428,.392,.145]]

function FilterAssembly({ values }: { values:WorldProps['values'] }) {
  const {filter,bag,hose,mount}=values
  const tools=useMemo(()=>Array.from({length:12},(_,i)=>i),[])
  const stageMount=useRef<Group>(null)
  useFrame((_,dt)=>{
    if(!stageMount.current)return
    stageMount.current.position.z=MathUtils.damp(stageMount.current.position.z,mount?-.24:.115,6,dt)
    stageMount.current.position.y=MathUtils.damp(stageMount.current.position.y,mount?.26:.05,6,dt)
  })
  return <group position={[1.0,.7,.095]} rotation={[0,-halfPi,0]}>
    <Plate at={[0,-.004,.043]} size={[1.07,.089,.551]} color="#8c8a74" finish="alloy"/>
    <Plate at={[0,.014,.338]} size={[1.068,.059,.054]} color="#57645a" finish="alloy"/>
    <Plate at={[-.396,.31,-.049]} size={[.369,.49,.155]} color="#585f56" finish="alloy"/>
    <Fittings shape="hex" pieces={[-.535,-.254].flatMap(x=>[.141,.533].map(y=>({at:[x,y,.044],size:[.029,.013,.029],turn:[halfPi,0,0],color:'#b8b6a2'})))}/>
    <Tube at={[-.433,.392,.081]} radius={.126} length={.11} turn={[halfPi,0,0]} color="#748775" finish="alloy"/>
    <Tube at={[-.433,.392,.15]} radius={.094} length={.053} turn={[halfPi,0,0]} color="#28383a" finish="rubber"/>
    <group ref={stageMount}>
      <Plate at={[.112,.128,.434]} size={[.222,.187,.198]} color={filter?'#b8b6a8':'#aaa899'} finish="alloy" radius={.009}/>
      <Fittings pieces={tools.map(i=>({at:[.112,.056+i*.011,.539],size:[.185,.005,.012],color:i%2?'#414644':'#596360'}))}/>
      <PanelPlaque at={[.112,.168,.546]} size={[.173,.058]} label="LiOH" detail="ODYSSEY FILTER" tint="#dfd9c3"/>
      {bag&&<>
        <FilterBag/>
        <Plate at={[.113,.079,.561]} size={[.24,.091,.014]} turn={[.074,0,-.11]} color="#c2b599" finish="paint"/>
        <Plate at={[.111,.251,.451]} size={[.228,.017,.211]} turn={[0,.102,0]} color="#898d87" finish="fabric"/>
        <Plate at={[.113,.146,.567]} size={[.044,.216,.011]} turn={[.032,0,-.13]} color="#a5a79b" finish="fabric"/>
        <PanelPlaque at={[.112,.086,.574]} size={[.173,.039]} label="FLIGHT PLAN CARD" tint="#dfd8c0"/>
      </>}
    </group>
    {!bag&&<Plate at={[.415,.048,.054]} size={[.221,.045,.197]} color="#bfc2a4" finish="fabric"/>}
    {hose?<SuitHose points={adapterHose}/>:<SuitHose points={looseHose}/>}
    <Tube at={[.396,.099,.19]} radius={.067} end={.073} length={.043} color="#a9a39b" finish="rubber"/>
    <Block at={[-.394,.319,.094]} size={[.028,.029,.017]} color={mount?'#a2c99e':'#e2aa7e'} glow={mount?'#7dca8b':'#c78e60'}/>
    <PanelPlaque at={[.077,.449,-.023]} size={[.422,.083]} label="CO₂ ADAPTER" detail="CANISTER · BAG · TAPE · HOSE" tint={mount?'#c6e8ae':'#eee0c0'} bright={!!mount}/>
  </group>
}

export function LifeboatWorld({ stage, phase, values, reduced, elapsed }: WorldProps) {
  const ended=isExterior(phase)
  const inCM=stage===0||stage>=4
  const cold=stage>0
  const jettisoned=ended&&!!values.entryGo
  const emergency=stage===0&&!values.lifeline
  const prepBurn=stage===3&&!!values.horizon
  const aligned=(values.horizon??0)>=4
  return <>
    <SpaceBackdrop cabin={phase==='play'||stage===2||stage===3} stars={!ended} moon={stage===3?{at:[35,-26,-87],radius:29}:undefined}
      earth={ended?undefined:{at:[stage===3?-8.9:(stage===0?-11:9.1),stage===3?13.33-((values.horizon??0)*1.23):4.3,-35],size:stage===3?9.2:stage>=4?12.58:3.19}}/>
    {!ended&&<FlightLight cold={cold} fault={emergency} drained={inCM && cold && !values.reentryBus}/>}
    {!ended&&emergency&&<pointLight position={[.62,1.19,-.64]} color="#eb774d" intensity={4.6} distance={2.9}/>}
    {inCM ? <>
      <CommandModule name="Odyssey" code="APOLLO 13 · CM-109" mission={13} interior={!ended} fault={emergency} cold={cold}>
        {stage===0&&<>
          <Display at={[.527,1.083,-.807]} size={[.40,.15]} label="O₂ QUANTITY" value={values.pressure?'TANK 2 / DEPLETED':'OFF SCALE'} tint={warm}/>
          <MechGauge at={[-.203,.752,-.873]} radius={.086} title="TANK 2" sensor="O₂ PSI" level={values.pressure?.035:.23} caution/>
          <Lever at={consoles.lifeline} label="AQUARIUS CALL" detail="CREW RADIO" active={!!values.lifeline} turn={[0,-.31,0]}/>
          <Lever at={consoles.save} label="CM POWER DOWN" detail="SAVE ENTRY BATTERIES" active={!!values.save} guarded/>
          <DockingHatch open={!!values.transfer}/>
        </>}
        {stage>=4&&<>
          <Lever at={consoles.reentryBus} label="ENTRY BATTERIES" active={!!values.reentryBus} turn={[0,-.3,0]}/>
          <Lever at={consoles.chutes} label="LANDING SEQUENCE" active={!!values.chutes}/>
          <Lever at={consoles.entryGo} label="ENTRY GO" detail="REPORT TO HOUSTON" active={!!values.entryGo}/>
          <Display at={[.536,1.143,-.818]} size={[.345,.145]} label="EARTH ENTRY" value={values.entryGo?'CONFIGURED':'BATTERY CHECK'} tint={glacial}/>
        </>}
      </CommandModule>
      {!jettisoned&&<>
        <ServiceModule mission={13} damaged/><DockedLunar/><Venting reduced={reduced}/>
        {phase==='film'&&stage===0&&<OxygenFailure elapsed={elapsed} reduced={reduced}/>}
      </>}
    </> : <>
      <LunarModule name="Aquarius" code="APOLLO 13 · LM-7" interior={!ended} cold={cold}>
        {stage===1&&<>
          <Lever at={consoles.lmpower} label="DESCENT BATTERIES" detail="LIFEBOAT POWER" active={!!values.lmpower} guarded/>
          <Lever at={consoles.cabinHeat} label="NONESSENTIAL LOAD" detail="POWER SHED" active={(values.cabinHeat??1)>0} color="#deb27a"/>
          <Lever at={consoles.voyage} label="ENVIRONMENT" detail="CABIN AIR LOOP" active={!!values.voyage}/>
          <Display at={[.611,.973,-.841]} size={[.38,.142]} label="AQ LIFE SUPPORT" value={values.voyage?'KEEP ECS ON':'LOAD SHED'} tint={glacial}/>
        </>}
        {stage===2&&<FilterAssembly values={values}/>}
        {stage===3&&<>
          <RotaryControl at={consoles.horizon} label="VISUAL ATTITUDE" position={values.horizon??0} target={4}/>
          <Lever at={consoles.burn} label="DPS ENGINE" active={!!values.burn}/>
          <AlignmentReticle at={[-.61+Math.max(0,4-(values.horizon??0))*.036,1.228,-1.15]} locked={aligned}/>
          <Display at={[.669,.9,-.861]} size={[.365,.137]} label="RETURN CORRIDOR" value={values.burn?'ON TARGET':prepBurn?'CHECK ATTITUDE':'HORIZON SIGHT'} tint={aligned?screen:warm}/>
        </>}
      </LunarModule>
      <DockedCommand cold reduced={reduced}/>
      {stage===3&&!!values.burn&&<Exhaust at={[0,-3.57,0]} reduced={reduced}/>}
    </>}
    {jettisoned&&<WaterRecovery reduced={reduced} phase={phase} elapsed={elapsed}/>}
  </>
}

export function OrionWorld({ stage, phase, values, reduced, elapsed }: WorldProps) {
  const inCM=stage<2
  const landed=isExterior(phase)&&!!values.land
  const travel=useRef<Group>(null)
  const engine=useRef<Group>(null)
  const ship=useRef<Group>(null)
  useFrame((_,dt)=>{
    const t=elapsed.current
    if(travel.current){
      const ready=(values.path??0)>=3
      const altitude=landed?-3.96:values.land?-4.31:values.descent?-4.7:stage===2?-12:ready?-7.4:-8.8
      const distance=values.land||landed?4.73:values.descent?-8:ready?-25.6:-39.4
      travel.current.position.y=MathUtils.damp(travel.current.position.y,altitude,2.1,dt)
      travel.current.position.x=MathUtils.damp(travel.current.position.x,ready?-3.74:1.45,3,dt)
      travel.current.position.z=MathUtils.damp(travel.current.position.z,distance,4,dt)
    }
    if(engine.current&&phase==='film'&&!reduced)engine.current.scale.y=.92+.135*Math.sin(t*33)
    if(ship.current&&phase==='film'&&!reduced)ship.current.rotation.z=.09+Math.sin(t*2.7)*.044
  })
  return <>
    <SpaceBackdrop cabin={phase==='play'||stage>=3&&!landed} surface={!inCM} moon={inCM?{at:[0,-34,-63],radius:34.15}:undefined} earth={inCM?{at:[-15.3,7.68,-54],size:2.47}:undefined}/>
    {!landed&&<FlightLight fault={stage===0&&!values.hold}/>}
    {inCM ? <>
      <CommandModule name="Casper" code="APOLLO 16 · CM-113" mission={16} interior={!isExterior(phase)} fault={stage===0 && !values.hold}>
        {stage===0&&<>
          <RotaryControl at={consoles.secondary} label="YAW · SECONDARY" position={values.secondary??0} target={3}/>
          <Lever at={consoles.hold} label="HOLD BURN" detail="KEEP BOTH SHIPS IN ORBIT" active={!!values.hold} guarded/>
          <Display at={[.52,1.123,-.818]} size={[.40,.164]} label="SPS TEST" value={values.hold?'BURN HELD':values.secondary?'YAW OSCILLATION':'CHECK SECONDARY'} tint={warm} mode="scope"/>
        </>}
        {stage===1&&<>
          <RotaryControl at={consoles.primary} label="YAW · PRIMARY" position={values.primary??0} target={2}/>
          <Lever at={consoles.go} label="GROUND CLEARANCE" detail="HOUSTON RADIO" active={!!values.go} turn={[0,-.29,0]}/>
          <Display at={[.532,1.093,-.809]} size={[.38,.143]} label="GROUND REVIEW" value={values.go?'GO FOR ORION':'WAITING FOR GO'} tint={values.go?screen:warm}/>
        </>}
      </CommandModule>
      <ServiceModule mission={16} bayOpen oscillation={stage===0&&!values.hold&&!reduced}/>
      <group ref={ship} position={[8.78,-3.0,-15.44]} rotation={[.06,2.51,.14]}>
        <LunarModule name="Orion" code="APOLLO 16 · LM-11"/>
      </group>
    </> : <>
      <group ref={travel}><DescartesTerrain offset={0}/></group>
      <LunarModule name="Orion" code="APOLLO 16 · LM-11" interior={!landed}>
        {stage===2&&<>
          <Lever at={consoles.ready} label="LM DESCENT READY" active={!!values.ready}/>
          <Display at={[.64,.952,-.83]} size={[.403,.137]} label="ORION CREW" value={values.ready?'READY / GO':'SUITS CHECK'} tint={screen}/>
        </>}
        {stage>=3&&<>
          <RotaryControl at={consoles.path} label="LATERAL TRIM" position={values.path??0} target={3}/>
          <Lever at={consoles.descent} label="DESCENT THROTTLE" detail="DESCENT ENGINE" active={!!values.descent}/>
          <Lever at={consoles.land} label="TOUCHDOWN" detail="DPS ENGINE STOP" active={!!values.land} guarded/>
          <Display at={[.582,.941,-.833]} size={[.417,.144]} label="LANDING RADAR" value={values.land?'CONTACT':values.descent?'RATE STABLE':(values.path??0)>=3?'CLEAR TERRAIN':'CRATER AHEAD'} tint={(values.path??0)>=3?screen:warm}/>
        </>}
      </LunarModule>
      {!landed&&(stage>=3||values.ready)&&<group ref={engine}><Exhaust at={[0,-3.55,0]} reduced={reduced}/></group>}
    </>}
  </>
}
