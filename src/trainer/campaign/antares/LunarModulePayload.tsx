import { memo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils } from 'three'
import type { Group } from 'three'
import { Cable, Fittings } from '../../outpost/hardware'
import { Block, Plate, Tube } from '../../outpost/models'
import type { Position } from '../../outpost/views'
import { PanelMark } from './FlightInstruments'
import { lunarModuleProfiles } from './LunarModuleConfig'
import type { LunarModuleMission, LunarPayloadState } from './LunarModuleConfig'

const quarter = Math.PI / 2
const eighth = Math.PI / 4
const bare = '#a3a295'
const thermal = '#b17b34'

function StowageHinge({ angle }: { angle: number }) {
  return <group rotation-y={angle} position-y={2.24}>
    <Plate at={[0,0,1.982]} size={[1.263,.789,.098]} color="#705e43" finish="foil" radius={.026}/>
    <Fittings shape="hex" color={bare} pieces={[-.603,.603].flatMap(x=>[-.34,-.16,.16,.34].map(y=>({at:[x,y,2.053],size:[.033,.011,.033],turn:[quarter,0,0]})))}/>
    <Plate at={[0,-.39,2.069]} size={[1.28,.071,.054]} color="#b1aa95" finish="alloy" radius={.013}/>
  </group>
}

function RoverCradle({ packed }: { packed: boolean }) {
  return <group rotation-y={eighth} position-y={2.23}>
    <Plate at={[0,0,1.982]} size={[1.776,1.59,.098]} color="#705e43" finish="foil" radius={.026}/>
    <Plate at={[0,0,2.043]} size={[1.728,1.54,.024]} color="#3c3d36" finish="alloy" radius={.024}/>
    {[-.763,.763].map(x=><group key={x}>
      <Plate at={[x,-.04,2.086]} size={[.086,1.394,.061]} color={bare} finish="alloy" radius={.012}/>
      <Tube at={[x,-.42,2.124]} radius={.053} length={.099} turn={[0,0,quarter]} color="#555b51" finish="alloy"/>
      <Fittings shape="hex" color={bare} pieces={[-.62,-.23,.23,.58].map(y=>({at:[x,y,2.12],size:[.029,.018,.029],turn:[quarter,0,0]}))}/>
    </group>)}
    {packed && <>
      <Plate at={[0,.041,2.101]} size={[.682,1.271,.139]} color="#888982" finish="fabric" radius={.029}/>
      <Plate at={[0,.103,2.18]} size={[.707,.780,.037]} color="#aaa798" finish="alloy" radius={.020}/>
      {[-1,1].map(side=><group key={side}>
        <Tube at={[side*.46,-.19,2.114]} radius={.264} length={.108} turn={[quarter,0,0]} color="#55594f" finish="alloy"/>
        <Tube at={[side*.46,-.19,2.178]} radius={.189} length={.020} turn={[quarter,0,0]} color="#797b72" finish="alloy"/>
        <Plate at={[side*.46,-.19,2.195]} size={[.055,.414,.028]} turn={[0,0,side*.51]} color="#989988" finish="alloy" radius={.007}/>
        <Plate at={[side*.39,.28,2.19]} size={[.046,.660,.038]} turn={[0,0,side*.42]} color={bare} finish="alloy" radius={.006}/>
      </group>)}
      <Fittings color="#585b50" pieces={[-.25,.25].map(x=>({at:[x,.049,2.205],size:[.042,1.198,.023]}))}/>
      <Fittings color="#969687" pieces={[-.57,.57].flatMap(x=>[-.53,.463].map(y=>({at:[x,y,2.183],size:[.119,.064,.060]})))}/>
      <Cable points={[[-.52,-.47,2.186],[-.39,-.56,2.21],[-.08,-.58,2.23],[.169,-.42,2.206]]}
        color="#aaa88d" radius={.013}/>
    </>}
    <PanelMark at={[0,.661,2.208]} size={[.775,.078]} text={packed?'I · LUNAR ROVING VEHICLE':'I · LRV DEPLOYMENT CRADLE'} back/>
  </group>
}

function AntennaHousing({ packed }: { packed: boolean }) {
  return <>
    <StowageHinge angle={eighth}/>
    <group rotation-y={eighth} position-y={2.23}>
      <Plate at={[0,0,2.044]} size={[1.105,.683,.109]} color={packed?'#444642':'#595b51'} finish={packed?'fabric':'alloy'} radius={.041}/>
      <Plate at={[0,.026,2.099]} size={[.922,.552,.015]} color="#715e43" finish="foil" radius={.011}/>
      <Fittings color="#aaa08a" pieces={[-.294,.294].map(x=>({at:[x,.025,2.113],size:[.047,.541,.022]}))}/>
      <PanelMark at={[0,.222,2.12]} size={[.635,.073]} text={packed?'I · ERECTABLE S-BAND':'I · S-BAND STOWAGE'} back/>
      {packed && <Cable points={[[-.44,-.16,2.106],[-.32,-.26,2.132],[.052,-.254,2.125],[.20,-.17,2.13]]} color="#c3b894" radius={.009}/>}
    </group>
  </>
}

function SurfaceCamera({ color, at }: { color: boolean; at: Position }) {
  return <group position={at}>
    <Plate at={[0,0,0]} size={color?[.265,.132,.146]:[.167,.088,.270]} color={color?'#c2c0ac':'#898e86'} finish="alloy" radius={.016}/>
    <Plate at={[0,.028,.018]} size={[.093,.045,.132]} color="#4e554d" finish="rubber" radius={.010}/>
    <Tube at={[0,.008,.142]} radius={color?.080:.045} length={color?.107:.058} turn={[quarter,0,0]} color="#3b413d" finish="alloy"/>
    <Tube at={[0,.008,.183]} radius={color?.057:.035} length={.014} turn={[quarter,0,0]} color="#313931"/>
    <Fittings shape="hex" color="#737768" pieces={[-.068,.068].map(x=>({at:[x,.069,.027],size:[.019,.008,.019]}))}/>
    <Cable points={[[.05,-.053,-.058],[.12,-.11,-.057],[.213,-.10,.016],[.255,-.077,.06]]} color="#928b73" radius={.013}/>
  </group>
}

function EquipmentTable({ mode, payload }: {
  mode: 'monochrome' | 'color' | 'met' | 'extended'; payload: LunarPayloadState
}) {
  const lid = useRef<Group>(null)
  const open = payload !== 'stowed'
  const wide = mode === 'extended'
  const width = wide ? 1.30 : 1.006
  const height = wide ? .764 : .647
  const label = {
    monochrome: 'IV · MESA / B&W TV', color: 'IV · MESA / COLOR TV',
    met: 'IV · MESA / MET', extended: 'IV · MESA / 600 LB',
  }[mode]
  useFrame((_,dt)=>{
    if (lid.current) lid.current.rotation.x = MathUtils.damp(lid.current.rotation.x, open ? 2.08 : 0, 3.8, dt)
  })
  return <group rotation-y={-eighth} position-y={2.23}>
    <Plate at={[0,-.02,2.010]} size={[width+.057,height+.048,.108]} color="#6b6250" finish="alloy" radius={.019}/>
    <Plate at={[0,0,2.072]} size={[width-.045,height-.040,.035]} color="#4d4a3f" finish="alloy" radius={.015}/>
    <Plate at={[0,-.264,2.093]} size={[width-.084,.067,.124]} color="#a4a391" finish="alloy" radius={.008}/>
    {payload === 'accessible' && <>
      {mode === 'monochrome' && <SurfaceCamera color={false} at={[-.24,.03,2.122]}/>}
      {mode === 'color' && <SurfaceCamera color at={[-.24,.03,2.152]}/>}
      {mode === 'met' && <group position={[-.230,.03,2.148]}>
        {[-.18,.18].map(x=><Tube key={x} at={[x,0,x*.30]} radius={.2032} length={.068} turn={[quarter,0,0]} color="#343634" finish="rubber"/>)}
        <Plate at={[0,.136,-.020]} size={[.496,.105,.151]} color="#a4a59a" finish="alloy" radius={.013}/>
        <PanelMark at={[0,.144,.060]} size={[.421,.041]} text="MET · HAND TOOL CART" back/>
      </group>}
      {(mode==='extended' || mode==='met') && <Plate at={[width*.25,.002,2.142]} size={[.283,.402,.120]} color="#a69c7c" finish="fabric" radius={.043}/>}
      <PanelMark at={[width*.22,.117,2.207]} size={[.223,.039]} text={wide?'SAMPLE TRANSFER':'LUNAR GEOLOGY'} back/>
      <Cable points={[[-width*.43,-.225,2.114],[-width*.38,-.205,2.163],[width*.32,-.194,2.184],[width*.39,-.072,2.135]]}
        radius={.012} color="#c2a872"/>
    </>}
    <group ref={lid} position={[0,-height/2,2.109]}>
      <Plate at={[0,height/2,0]} size={[width,height,.047]} color={thermal} finish="foil" radius={.017}/>
      <Plate at={[0,height/2,-.029]} size={[width-.06,height-.055,.018]} color="#989785" finish="alloy" radius={.013}/>
      <PanelMark at={[0,height-.11,.029]} size={[width-.148,.077]} text={label} back/>
      <Fittings color="#a79e85" pieces={[-.43,.43].flatMap(x=>[.08,height-.08].map(y=>({at:[x*width,y,.035],size:[.057,.026,.016]})))}/>
      <Fittings color="#55584e" pieces={[-.404,.404].map(x=>({at:[x*width,height/2,-.041],size:[.021,height-.085,.014]}))}/>
    </group>
  </group>
}

function ExperimentStowage({ mission, unloaded }: { mission: LunarModuleMission; unloaded: boolean }) {
  const cargo = lunarModuleProfiles[mission].cargo
  const quadrant = cargo==='ultraviolet' || cargo==='gravimeter' || cargo==='tools' ? -eighth*3 : eighth*3
  const label = {
    reflector: 'II · EASEP', alsep: 'II · ALSEP', seismic: 'II · ALSEP / ACTIVE SEISMIC',
    tools: 'III · ROVER TOOLS / REFLECTOR', ultraviolet: 'III · FAR UV CAMERA', gravimeter: 'III · TRAVERSE GRAVIMETER',
  }[cargo]
  return <group rotation-y={quadrant} position-y={2.245}>
    <Plate at={[0,0,2.006]} size={[1.11,.701,.119]} color="#6e6455" finish="foil" radius={.023}/>
    <Plate at={[0,-.02,2.071]} size={[.981,.608,.024]} color={cargo==='ultraviolet'?'#a9ab9a':'#8a7860'} finish="alloy" radius={.014}/>
    <Plate at={[0,-.225,2.096]} size={[.889,.049,.044]} color={bare} finish="alloy" radius={.010}/>
    {cargo === 'ultraviolet' ? <>
      <Plate at={[0,-.028,2.095]} size={[.56,.296,.039]} color="#a6a495" finish="alloy" radius={.019}/>
      <Fittings color="#575d53" pieces={[-.234,.234].map(x=>({at:[x,.012,2.121],size:[.052,.121,.029]}))}/>
    </> : <>
      <Fittings pieces={[-.28,0,.28].map(x=>({at:[x,-.035,2.097],size:[.047,.369,.037],color:'#a5a087'}))}/>
      <Fittings pieces={[-.37,.37].map(x=>({at:[x,.076,2.122],size:[.071,.031,.075],color:'#454844'}))}/>
    </>}
    <PanelMark at={[0,.21,2.116]} size={[.878,.069]} text={label} back/>
    {cargo==='gravimeter' && !unloaded && <Block at={[.247,-.043,2.14]} size={[.196,.162,.078]} color="#a19d82"/>}
  </group>
}

export const LunarModulePayload = memo(function LunarModulePayload({ mission, payload = 'stowed' }: {
  mission: LunarModuleMission; payload?: LunarPayloadState
}) {
  const profile = lunarModuleProfiles[mission]
  return <>
    {profile.quadOne==='rover' ? <RoverCradle packed={payload!=='unloaded'}/> : <AntennaHousing packed={mission===11 || payload!=='unloaded'}/>}
    <EquipmentTable mode={profile.mesa} payload={payload}/>
    <ExperimentStowage mission={mission} unloaded={payload==='unloaded'}/>
  </>
})
