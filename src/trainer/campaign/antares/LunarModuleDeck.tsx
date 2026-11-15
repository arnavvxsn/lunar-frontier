import { memo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { MeshStandardMaterial } from 'three'
import { Cable, Fittings } from '../../outpost/hardware'
import { Block, Plate, Tube } from '../../outpost/models'
import type { Position } from '../../outpost/views'
import { AttitudeDirector, ConsoleFrame, DskyConsole, HandController, LandingTapes, PanelMark } from './FlightInstruments'
import type { DskyState } from './FlightInstruments'
import { antaresDimensions } from './layout'
import type { LunarModuleMission } from './LunarModuleConfig'

const quarter = Math.PI / 2
const angle = () => ({ pitch: 0, roll: 0 })
const tapes = () => ({ altitude: 0, rate: 0 })
const fontColor = '#e1dec6'
const toggleColor = '#a8a897'
const toggleDark = '#484f47'

export type LunarFlightDeckState = {
  mode: 'descent' | 'eva' | 'ascent'
  reduced?: boolean
  dsky?: () => DskyState
  attitude?: typeof angle
  tapes?: typeof tapes
  stick?: typeof angle
  onGuidance?: () => void
  onEngineStop?: () => void
  landingContact?: () => boolean
  guidance?: string
  warning?: boolean
  oxygenChecked?: boolean
  packChecked?: boolean
  depressurized?: boolean
  postEva?: boolean
  ascentArmSet?: boolean
}

function ToggleBank({ at, size, title, columns, rows = 1, turn }: {
  at: Position; size: [number, number]; title: string; columns: number; rows?: number; turn?: Position
}) {
  const [width, height] = size
  const switches = Array.from({ length: columns * rows }, (_, i) => ({
    x: ((i % columns + .5) / columns - .5) * (width - .05),
    y: height * (.17 - (Math.floor(i / columns) + .5) / rows * .60),
  }))
  return <group position={at} rotation={turn}>
    <ConsoleFrame at={[0,0,0]} size={[width,height,.043]} edges={[width/2-.014,height/2-.013]}/>
    <PanelMark at={[0,height*.36,.026]} size={[width-.045,Math.min(.032,height*.22)]} text={title}/>
    <Fittings shape="hex" color={toggleColor} pieces={switches.map(({ x, y }) => ({
      at:[x,y,.028],size:[.017,.009,.017],turn:[quarter,0,0],
    }))}/>
    <Fittings color={toggleDark} pieces={switches.map(({ x, y }, i) => ({
      at:[x,y,.039],size:[.009,.017,.013],turn:[i%3===0?.22:-.19,0,0],
    }))}/>
    <Fittings color="#c9c6b0" pieces={switches.map(({ x, y }) => ({
      at:[x,y+.015,.026],size:[.021,.002,.002],
    }))}/>
  </group>
}

function Status({ at, size, label, live, lit = '#92b590', onInspect }: {
  at: Position; size: [number, number]; label: string; live?: boolean; lit?: string; onInspect?: () => void
}) {
  return <group position={at} onClick={onInspect ? event => { event.stopPropagation(); onInspect() } : undefined}>
    <Plate at={[0,0,0]} size={[size[0]+.016,size[1]+.015,.026]} color="#7c7f71" finish="alloy" radius={.009}/>
    <Block at={[0,0,.015]} size={[size[0],size[1],.009]} color={live ? lit : '#323a34'} glow={live ? lit : undefined}/>
    <PanelMark at={[0,0,.022]} size={[size[0]-.008,size[1]-.004]} text={label} ink={live?'#fff3cf':fontColor}/>
  </group>
}

function TranslationController({ at }: { at: Position }) {
  return <group position={at}>
    <Plate at={[0,0,0]} size={[.132,.067,.137]} color="#6c7266" finish="alloy" radius={.013}/>
    {[.014,.022,.030,.038].map((y, i) => <Tube key={y} at={[0,y,0]} radius={.047-i*.005}
      length={.009} color="#302f2a" finish="rubber"/>)}
    <Plate at={[0,.071,0]} size={[.050,.070,.095]} turn={[0,0,-.13]} color="#444f43" finish="rubber" radius={.021}/>
    <Fittings shape="hex" color="#acaaa0" pieces={[-.048,.048].map(x=>({at:[x,.037,.043],size:[.015,.007,.015]}))}/>
  </group>
}

function LandingContact({ onStop, contact }: { onStop?: () => void; contact?: () => boolean }) {
  const light = useRef<MeshStandardMaterial>(null)
  useFrame(() => {
    if (light.current) light.current.emissiveIntensity = contact?.() ? 1.5 : 0
  })
  return <group>
    <ConsoleFrame at={[-.396,1.777,-.954]} size={[.103,.089,.037]} edges={[.041,.033]}/>
    <mesh position={[-.395,1.784,-.929]}><boxGeometry args={[.072,.042,.011]}/>
      <meshStandardMaterial ref={light} color="#587c9d" emissive="#70b7ff" emissiveIntensity={0}/>
    </mesh>
    <PanelMark at={[-.395,1.748,-.931]} size={[.085,.018]} text="LUNAR CONTACT"/>
    <group position={[-.824,1.025,-.825]} onPointerDown={onStop ? event => event.nativeEvent.stopPropagation() : undefined}
      onClick={onStop ? event => { event.stopPropagation(); onStop() } : undefined}>
      <Plate at={[0,0,0]} size={[.163,.087,.046]} color="#4e5851" finish="alloy" radius={.013}/>
      <Block at={[0,.005,.033]} size={[.137,.065,.036]} color="#567897"/>
      <PanelMark at={[0,.006,.059]} size={[.117,.037]} text="ENGINE STOP"/>
    </group>
  </group>
}

function ForwardOptics() {
  return <>
    <group position={[-.415,2.067,-1.00]} rotation={[0,0,.10]}>
      <Plate at={[0,0,0]} size={[.075,.167,.081]} color="#979988" finish="alloy" radius={.012}/>
      <Tube at={[0,0,.047]} radius={.027} length={.058} turn={[quarter,0,0]} color="#424b46" finish="rubber"/>
      <Tube at={[0,0,.078]} radius={.017} length={.004} turn={[quarter,0,0]} color="#7a989d" finish="alloy"/>
      <PanelMark at={[0,-.068,.045]} size={[.067,.019]} text="COAS"/>
    </group>
    <group position={[.474,2.106,-1.038]} rotation={[.08,.18,-.07]}>
      <Plate at={[0,0,0]} size={[.112,.159,.143]} color="#a39f88" finish="alloy" radius={.014}/>
      <Plate at={[0,.011,-.027]} size={[.124,.154,.027]} color="#4c4a3d" finish="paint" radius={.012}/>
      <Tube at={[0,.015,-.092]} radius={.030} length={.046} turn={[quarter,0,0]} color="#4b514a" finish="alloy"/>
      <PanelMark at={[0,-.052,.077]} size={[.09,.020]} text="16 MM DAC" back/>
      <Cable points={[[.053,.042,.018],[.101,.027,.025],[.137,-.028,-.008],[.19,-.035,-.061]]}
        radius={.006} color="#635d4d"/>
    </group>
  </>
}

function AscentBreaker({ guard, broken, armed }: { guard: boolean; broken: boolean; armed: boolean }) {
  return <group position={[.972,1.811,-.390]} rotation-y={-1.37}>
    <Plate at={[0,0,0]} size={[.191,.119,.046]} color="#3f4840" finish="alloy" radius={.008}/>
    <PanelMark at={[0,.038,.025]} size={[.168,.027]} text="ASC ENG ARM"/>
    <Tube at={[0,-.022,.027]} radius={.029} length={.019} turn={[quarter,0,0]} color="#9da293" finish="alloy"/>
    <Tube at={[0,-.022,.039]} radius={.019} length={.010} turn={[quarter,0,0]} color="#353730" finish="rubber"/>
    {!broken && <Tube at={[0,-.022,.056]} radius={.013} length={.028} turn={[quarter,0,0]} color="#b9baa9" finish="alloy"/>}
    {guard && <Fittings color="#a2a18f" pieces={[-.041,.041].map(x=>({at:[x,-.02,.052],size:[.012,.062,.063]}))}/>}
    {broken && <group position={armed?[0,-.022,.106]:[.06,-.046,.075]} rotation={armed?[quarter,0,.14]:[.10,0,.94]}>
      <Tube at={[0,.020,0]} radius={.008} length={.108} color="#292d28" finish="paint"/>
      <Tube at={[0,-.036,0]} radius={.005} end={.007} length={.016} color="#a9a08a" finish="paint"/>
    </group>}
  </group>
}

export const LunarModuleDeck = memo(function LunarModuleDeck({ mission, serial, flight = { mode: 'eva' } }: {
  mission: LunarModuleMission; serial: string; flight?: LunarFlightDeckState
}) {
  const { mode, warning, guidance, onGuidance, reduced } = flight
  const restingDsky = mode === 'ascent'
    ? { program: '12', verb: '06', noun: '44', rows: ['+00000', '+00000', '+00000'] }
    : { program: '00', rows: ['', '', ''] }
  return <group rotation-y={Math.PI}>
    <Plate at={[0,1.688,-antaresDimensions.flightStationDepth-.041]} size={[.867,.615,.150]} color="#92978b" finish="alloy" radius={.028}/>
    <Plate at={[0,1.436,-.883]} size={[.883,.059,.331]} color="#a6a797" finish="alloy" radius={.011}/>
    <ConsoleFrame at={[-.212,1.71,-1.004]} size={[.404,.567,.071]} edges={[.183,.264]}/>
    <ConsoleFrame at={[.212,1.71,-1.004]} size={[.404,.567,.071]} edges={[.183,.264]}/>
    <PanelMark at={[-.215,1.961,-.961]} size={[.331,.038]} text="1  COMMANDER · PROPULSION"/>
    <PanelMark at={[.216,1.961,-.961]} size={[.316,.038]} text="2  LMP · RCS / ECS"/>
    <group scale={.76} position={[-.280,1.665,-.950]}><AttitudeDirector at={[0,0,0]} read={flight.attitude??angle} reduced={reduced}/></group>
    <group scale={.76} position={[.281,1.665,-.950]}><AttitudeDirector at={[0,0,0]} read={flight.attitude??angle} reduced={reduced}/></group>
    <group scale={.63} position={[-.106,1.658,-.955]}><LandingTapes at={[0,0,0]} read={flight.tapes??tapes}/></group>
    <ToggleBank at={[-.213,1.51,-.945]} size={[.343,.083]} title="ENGINE ARM  ·  THR CONT" columns={5}/>
    <ToggleBank at={[.216,1.51,-.945]} size={[.343,.083]} title="GLYCOL  ·  SUIT FAN  ·  CO₂" columns={5}/>
    <ToggleBank at={[.217,1.773,-.943]} size={[.347,.100]} title="TEMP  ·  PRESS  ·  QTY" columns={6}/>
    <ToggleBank at={[-.207,1.779,-.943]} size={[.339,.088]} title="THRUST  ·  DESCENT PROPELLANT" columns={6}/>
    <Status at={[-.222,1.881,-.931]} size={[.302,.045]} label={warning?'PROGRAM ALARM':guidance??'MASTER ALARM'}
      live={Boolean(onGuidance)} lit={warning?'#ab643e':'#758e5d'} onInspect={onGuidance}/>
    <Status at={[.222,1.881,-.932]} size={[.302,.045]} label={mode === 'eva' ? 'CABIN / SUIT' : 'CAUTION & WARNING'}/>
    <ToggleBank at={[0,1.369,-.932]} size={[.798,.103]} title="3  RADAR · STABILITY CONTROL · TIMING · LIGHTING" columns={14}/>
    <DskyConsole at={[0,1.135,-.886]} scale={.68} read={flight.dsky} state={restingDsky} reduced={reduced} onInspect={onGuidance}/>
    {[-1,1].map(side => <group key={side}>
      <Plate at={[side*.632,1.03,-.686]} size={[.334,.164,.433]} color="#898c7f" finish="alloy" radius={.022}/>
      <Plate at={[side*.59,1.061,-.471]} size={[.205,.075,.153]} color="#a9a191" finish="fabric" radius={.018}/>
      <HandController at={[side<0?-.516:.745,1.131,-.623]} read={side<0?flight.stick:undefined}/>
      <TranslationController at={[side<0?-.745:.516,1.123,-.749]}/>
      <ToggleBank at={[side*1.017,1.379,-.417]} size={[.467,.189]} title={side<0?'8  PROPULSION · STAGING':'12  COMMUNICATIONS'}
        columns={8} rows={2} turn={[-.10,-side*1.24,0]}/>
      <ToggleBank at={[side*1.054,1.842,-.437]} size={[.636,.272]} title={side<0?'11  CIRCUIT BREAKERS':'16  CIRCUIT BREAKERS'}
        columns={12} rows={3} turn={[0,-side*1.37,0]}/>
      <ToggleBank at={[side*.821,1.148,-.892]} size={[.247,.178]} title={side<0?'5  ENGINE START':'6  ABORT GUIDANCE'}
        columns={5} rows={2}/>
    </group>)}
    <Status at={[.104,1.667,-.923]} size={[.087,.043]} label={mode==='ascent'?'APS':'RCS'}/>
    <PanelMark at={[0,1.434,-.705]} size={[.172,.025]} text={serial} back/>
    <LandingContact onStop={flight.onEngineStop} contact={flight.landingContact}/>
    <ForwardOptics/>
    <AscentBreaker guard={mission!==11} broken={mission===11 && Boolean(flight.postEva)} armed={Boolean(flight.ascentArmSet)}/>
  </group>
})

export const AftLifeSupport = memo(function AftLifeSupport({ recharge, transfer, flight }: {
  recharge: boolean; transfer: boolean; flight?: LunarFlightDeckState
}) {
  const { oxygenChecked, packChecked, depressurized } = flight ?? {}
  return <group>
    {[-1,1].map(side => <group key={side} position={[side*1.153,1.988,-.492]} rotation-y={-side*quarter}>
      <Plate at={[0,0,0]} size={[1.228,.174,.092]} color="#b3ab95" finish="fabric" radius={.021}/>
      <Fittings color="#8b826f" pieces={Array.from({ length: 12 }, (_, i) => ({
        at:[(i-5.5)*.093,.042,.051],size:[.024,.031,.009],
      }))}/>
      <Fittings color="#d0c6aa" pieces={Array.from({ length: 11 }, (_, i) => ({
        at:[(i-5)*.101,-.050,.050],size:[.079,.008,.007],
      }))}/>
      <Cable points={[[-.57,-.046,.056],[-.31,-.11,.071],[.11,-.113,.072],[.43,-.109,.072],[.61,-.22,.060]]}
        color="#686858" radius={.012}/>
    </group>)}
    {[-1,1].map(side => <group key={side} position={[side*1.155,.481,.111]} rotation-y={-side*quarter}>
      <Plate at={[0,0,0]} size={[.656,.534,.116]} color="#a5a090" finish="fabric" radius={.030}/>
      <Fittings color="#78745f" pieces={[-.289,.292].flatMap(x=>[-.20,0,.20].map(y=>({at:[x,y,.065],size:[.052,.020,.013]})))}/>
      <Fittings color="#bfb59a" pieces={[-.15,0,.15].map(x=>({at:[x,0,.065],size:[.026,.484,.012]}))}/>
      <PanelMark at={[0,.067,.074]} size={[.284,.029]} text={side<0?'CABIN CHECKLISTS':'FLIGHT DATA FILE'} back/>
    </group>)}
    {transfer && <group position={[.467,2.119,-.674]} rotation={[.08,-.28,0]}>
      <Plate at={[0,0,0]} size={[.206,.106,.060]} color="#929689" finish="alloy" radius={.013}/>
      <Tube at={[-.052,-.012,.046]} radius={.027} length={.041} turn={[quarter,0,0]} color="#484e46" finish="rubber"/>
      <Tube at={[.052,-.012,.046]} radius={.027} length={.041} turn={[quarter,0,0]} color="#777b70" finish="alloy"/>
      <PanelMark at={[0,.036,.033]} size={[.177,.022]} text="LM / CM POWER TRANSFER" back/>
      <Cable points={[[.127,-.002,.009],[.151,.038,.072],[.218,.109,.102],[.272,.194,.103],[.291,.271,.070]]}
        color="#ccc2a5" radius={.012}/>
    </group>}
    <group position={[-1.058,1.129,-1.015]} rotation-y={quarter}>
      <ConsoleFrame at={[0,0,0]} size={[.482,.495,.099]} edges={[.213,.217]}/>
      <PanelMark at={[0,.198,.054]} size={[.433,.047]} text="OXYGEN CONTROL MODULE"/>
      <Status at={[0,.116,.065]} size={[.373,.053]}
        label={depressurized?'CABIN  0.0 PSIA':'CABIN  4.8 PSIA'} live={oxygenChecked && !depressurized}/>
      {[-1,1].flatMap(side => [-.14,0,.14].map((x,index) => <group key={`${side}-${index}`} position={[x,-.060+side*.076,.072]}>
        <Tube at={[0,0,0]} radius={.043} length={.04} turn={[quarter,0,0]} color="#6d7569" finish="alloy"/>
        <Plate at={[0,0,.023]} size={[.059,.015,.016]} turn={[0,0,(index-1)*.52]} color="#c1bb9e" finish="alloy" radius={.006}/>
      </group>))}
      <Cable points={[[.132,-.21,.071],[.158,-.34,.084],[.12,-.55,.089],[-.088,-.57,.107],[-.183,-.28,.093]]}
        radius={.019} color="#a59a74"/>
      <Cable points={[[.050,-.218,.085],[.026,-.38,.166],[.122,-.51,.130],[.21,-.477,.162]]}
        radius={.013} color="#5a6c73"/>
    </group>
    <group position={[1.019,1.05,-1.109]} rotation-y={-quarter}>
      <Plate at={[0,0,0]} size={[.438,.596,.100]} color="#5e645c" finish="alloy" radius={.015}/>
      <Plate at={[0,-.035,.105]} size={[.333,.369,.143]} color="#b1a68e" finish="fabric" radius={.027}/>
      <Fittings color="#646257" pieces={[-.094,.094].flatMap(x=>[
        {at:[x,-.035,.181],size:[.029,.355,.011]}, {at:[x,.144,.166],size:[.048,.027,.025]},
      ])}/>
      <PanelMark at={[0,-.030,.185]} size={[.146,.057]} text="PLSS" back/>
      <Status at={[0,.23,.063]} size={[.322,.050]} label={packChecked?'SUIT LOOP CHECKED':'SUIT LOOP'} live={packChecked}/>
      {recharge && <>
        <Tube at={[.105,-.267,.089]} radius={.042} length={.136} turn={[0,0,quarter]} color="#6d7c6b" finish="alloy"/>
        <PanelMark at={[-.092,-.264,.064]} size={[.173,.031]} text="WATER RECHARGE" back/>
        <Cable points={[[.161,-.263,.094],[.222,-.274,.112],[.226,-.387,.105],[.191,-.428,.089]]}
          radius={.012} color="#7e9b9f"/>
      </>}
    </group>
    <Tube at={[0,.302,-1.155]} radius={.328} length={.469} end={.284} color="#aaa898" finish="alloy"/>
    <Tube at={[0,.55,-1.155]} radius={.329} length={.031} color="#878a7c" finish="alloy"/>
    <PanelMark at={[0,.347,-.848]} size={[.311,.043]} text="ASCENT ENGINE COVER" back/>
  </group>
})
