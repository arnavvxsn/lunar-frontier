import { memo, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, DoubleSide } from 'three'
import type { Group } from 'three'
import { Cable, Fittings } from '../outpost/hardware'
import { Block, Plate, Tube } from '../outpost/models'
import type { Position } from '../outpost/views'
import { CheyavaFalls, Scree, SedimentShelves } from './ScienceGeology'
import type { ScienceShelf } from './ScienceGeology'
import { groundAt } from './marsConfig'
import { MarsDisplay, MarsLabel, StatusStrip, SupplyCase, halfTurn, safetyGold, statusGreen } from './WorldParts'

const graphite = '#283234'
const ivory = '#d3cab1'
const alloy = '#8f9388'
const copper = '#985f40'
const cyan = '#85c8bf'
const orange = '#d79b61'
const quarter = Math.PI / 2

const brightShelves: ScienceShelf[] = [
  { x: -30.4, z: -32.9, size: [5.8, 3.8, 2.8], yaw: -.31, grade: 1 },
  { x: -26.3, z: -33.7, size: [3.7, 3.15, 2.3], yaw: -.14, grade: 2 },
  { x: -21.3, z: -33.4, size: [4.3, 2.45, 3.25], yaw: .23, grade: 0 },
  { x: -33.1, z: -30.9, size: [3.2, 1.73, 2.43], yaw: .21, grade: 0 },
  { x: -20.5, z: -30.9, size: [2.4, 1.25, 2.13], yaw: -.4, grade: 1 },
  { x: -28.2, z: -29.25, size: [2.8, 1.06, 1.77], yaw: -.1, grade: 2 },
  { x: -23.1, z: -28.65, size: [1.95, .56, 1.01], yaw: .3, grade: 2 },
  { x: -24.99, z: -26.4, size: [.92, .47, .66], yaw: -.08, grade: 0 },
]

const channelShelves: ScienceShelf[] = [
  { x: 16.8, z: -32.6, size: [3.4, 1.32, 2.50], yaw: -.35, grade: 1 },
  { x: 20.75, z: -34.0, size: [4.40, 2.27, 2.94], yaw: .40, grade: 0 },
  { x: 25.25, z: -33.3, size: [3.35, 1.58, 2.48], yaw: .15, grade: 2 },
  { x: 24.02, z: -29.9, size: [1.42, .72, 1.33], yaw: -.74, grade: 1 },
  { x: 18.7, z: -29.4, size: [2.41, .69, .94], yaw: .41, grade: 2 },
]
const coreShelves: ScienceShelf[] = [
  { x: 35.25, z: -43.4, size: [4.56, 2.72, 1.94], yaw: -.3, grade: 0 },
  { x: 39.7, z: -42.45, size: [3.85, 2.9, 2.83], yaw: .15, grade: 2 },
  { x: 41.16, z: -37.45, size: [2.03, 1.64, 1.91], yaw: -.36, grade: 1 },
  { x: 33.25, z: -39.8, size: [1.33, .7, 1.01], yaw: .19, grade: 1 },
  { x: 36.0, z: -37.06, size: [.89, .46, .58], yaw: -.1, grade: 2 },
]

function SiteSign({ at, title, detail, mark = cyan }: { at: Position; title: string; detail: string; mark?: string }) {
  return <group position={at}>
    <Plate at={[0,.062,0]} size={[.39,.124,.36]} color={graphite} finish="alloy" radius={.026}/>
    <Tube at={[0,.754,0]} radius={.042} length={1.34} color={alloy} finish="alloy"/>
    <Plate at={[0,1.439,0]} size={[1.47,.353,.079]} color={graphite} finish="alloy" radius={.031}/>
    <Block at={[-.59,1.439,.045]} size={[.132,.273,.021]} color={mark} glow={mark}/>
    <MarsLabel at={[.075,1.439,.044]} size={[1.24,.276]} title={title} detail={detail} ink="#e7dec7" background="#293532"/>
    <Fittings shape="hex" pieces={[-.692,.699].map(x => ({at:[x,1.441,.052],size:[.039,.022,.038],turn:[quarter,0,0],color:alloy}))}/>
  </group>
}

function BoomClamp({ at, radius = .09, turn }: { at: Position; radius?: number; turn?: Position }) {
  return <group position={at} rotation={turn}>
    <Tube at={[0,0,0]} length={.098} radius={radius} color={graphite} turn={[halfTurn,0,0]} finish="alloy"/>
    <Tube at={[0,0,.056]} length={.034} radius={radius*.58} color={ivory} turn={[halfTurn,0,0]} finish="alloy"/>
    <Fittings shape="hex" pieces={[-1,1].map(side => ({at:[side*radius*.76,0,.056],size:[.031,.028,.031],turn:[quarter,0,0],color:alloy}))}/>
  </group>
}

function Footings({ x = .40, z = .27, height = .28 }: { x?: number; z?: number; height?: number }) {
  return <Fittings shadows pieces={[-x, x].flatMap(px => [-z, z].flatMap(pz => [
    { at: [px, height*.50, pz] as Position, size: [.078, height, .074] as Position, color: '#6d706a' },
    { at: [px*1.08, .023, pz*1.07] as Position, size: [.183, .047, .132] as Position, color: graphite },
  ]))}/>
}

function Lens({ at, radius }: { at: Position; radius: number }) {
  return <group position={at}>
    <Tube at={[0,0,0]} radius={radius} length={.082} color={graphite} turn={[halfTurn,0,0]} finish="rubber"/>
    <Tube at={[0,0,.043]} radius={radius*.82} length={.024} color="#506762" turn={[halfTurn,0,0]} finish="alloy"/>
    <mesh position-z={.057}>
      <circleGeometry args={[radius*.66,24]}/>
      <meshPhysicalMaterial color="#518787" emissive="#164546" emissiveIntensity={.33} metalness={.67} roughness={.12} clearcoat={1}/>
    </mesh>
    <mesh position={[-radius*.14,radius*.17,.059]}>
      <circleGeometry args={[radius*.21,16]}/>
      <meshBasicMaterial color="#a1cec5" transparent opacity={.56}/>
    </mesh>
  </group>
}

function BrightScanner({ surveyed, reduced }: { surveyed: boolean; reduced: boolean }) {
  const carriage = useRef<Group>(null)
  const litBand = useRef<Group>(null)
  useFrame(({ clock }) => {
    const wobble = reduced ? 0 : Math.sin(clock.elapsedTime * (surveyed ? 1.55 : .55))
    const travel = (surveyed ? .29 : .14) * wobble
    if (carriage.current) carriage.current.position.x = travel
    if (litBand.current) litBand.current.position.x = travel
  })
  return <>
    <group position={[-1.22,0,.035]}>
      <Footings x={.34} z={.26} height={.26}/>
      <Plate at={[0,.35,0]} size={[.87,.24,.66]} color={graphite} finish="alloy" radius={.041}/>
      <Plate at={[0,.54,0]} size={[.77,.17,.60]} color={ivory} finish="paint" radius={.033}/>
      <Fittings pieces={Array.from({length:7}, (_, i) => ({at:[-.26+i*.085,.534,.308],size:[.049,.043,.024],color:i%2?alloy:graphite}))}/>
      <Plate at={[-.03,.88,-.10]} size={[.15,.61,.18]} color={alloy} finish="alloy" radius={.032}/>
      <Plate at={[-.03,1.197,-.11]} size={[.32,.15,.23]} color={copper} finish="paint" radius={.022}/>
      <MarsDisplay at={[-.035,.82,.126]} size={[.48,.25]} label="IMAGING HEAD" value={surveyed ? 'MOSAIC LOGGED' : 'ALIGN OPTICS'} active={surveyed}/>
      <StatusStrip at={[-.03,.56,.339]} active={surveyed}/>
    </group>
    <Plate at={[-.09,1.22,-.074]} size={[1.96,.095,.128]} color={alloy} finish="alloy" radius={.018}/>
    <Plate at={[-.08,1.153,-.068]} size={[1.82,.049,.059]} color={graphite} finish="alloy" radius={.015}/>
    <Fittings pieces={Array.from({length:14},(_,i)=>({at:[-.90+i*.131,1.222,-.005],size:[.043,.031,.019],color:i%4===0?orange:graphite}))}/>
    <BoomClamp at={[-1.09,1.217,-.073]}/>
    <Plate at={[.90,1.166,-.069]} size={[.18,.139,.225]} color={copper} finish="paint" radius={.03}/>
    <Cable points={[[-1.52,.49,-.267],[-1.48,.98,-.288],[-1.26,1.30,-.22],[-.95,1.281,-.211],[.19,1.266,-.189]]} radius={.024} color="#4f4841"/>
    <group ref={carriage}>
      <Plate at={[0,1.129,-.08]} size={[.29,.145,.238]} color={ivory} finish="paint" radius={.035}/>
      <Tube at={[0,1.013,-.065]} radius={.043} length={.128} color={alloy} finish="alloy"/>
      <group position={[0,.898,-.035]} rotation={[-.20,0,.09]}>
        <Plate at={[0,0,0]} size={[.28,.19,.19]} color={graphite} finish="paint" radius={.056}/>
        <Lens at={[-.058,0,.10]} radius={.058} />
        <Lens at={[.077,-.001,.102]} radius={.034} />
        <Block at={[0,-.101,0]} size={[.19,.023,.086]} color={surveyed ? cyan : orange} glow={surveyed ? cyan : orange}/>
      </group>
    </group>
    {surveyed && <group ref={litBand} position={[0,.638,.028]} rotation={[-quarter+.16,0,-.18]}>
      <mesh renderOrder={2}>
        <planeGeometry args={[.021,.53]}/>
        <meshBasicMaterial color="#80e9c0" fog={false} transparent depthWrite={false} opacity={.78} blending={AdditiveBlending} side={DoubleSide}/>
      </mesh>
      <mesh position-z={.001} renderOrder={2}>
        <planeGeometry args={[.087,.55]}/>
        <meshBasicMaterial color="#4ac194" transparent depthWrite={false} opacity={.24} blending={AdditiveBlending} side={DoubleSide}/>
      </mesh>
    </group>}
    <Plate at={[.68,.07,.34]} size={[.25,.14,.22]} color="#a59a83" finish="alloy" radius={.032}/>
    <Cable points={[[.66,.09,.37],[.89,.04,.58],[.47,.04,.69],[-.39,.04,.66],[-1.12,.06,.46]]} radius={.019} color="#88764d"/>
  </>
}

function BrightAngel({ surveyed, reduced }: { surveyed: boolean; reduced: boolean }) {
  const x = -25, z = -26.4
  return <group name="Bright Angel">
    <SedimentShelves pieces={brightShelves} pale/>
    <Scree x={x} z={z} radius={10.7} pale clear={2.9}/>
    <group position={[x,groundAt(x,z),z]}>
      <CheyavaFalls at={[0,.335,.045]}/>
      <BrightScanner surveyed={surveyed} reduced={reduced}/>
      <SiteSign at={[1.72,0,-.87]} title="BRIGHT ANGEL" detail="01  /  ROCK IMAGING"/>
      <SupplyCase at={[-1.76,0,-.49]} build="cool" tag="OPTICS"/>
      <pointLight position={[.21,1.48,.61]} color="#ffeacd" distance={3.05} intensity={8.2}/>
    </group>
  </group>
}

function RadarConsole({ reduced }: { reduced: boolean }) {
  const antenna = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (antenna.current && !reduced) antenna.current.rotation.y = Math.sin(clock.elapsedTime * .44) * .47
  })
  const contacts = useMemo(() => Array.from({length:6}, (_, i) => ({
    at: [-.31 + i*.124,.796,.373] as Position, size: [.064,.020,.043] as Position, color: i%3 ? alloy : cyan,
  })), [])
  return <>
    <Footings x={.43} z={.3} height={.24}/>
    <Plate at={[0,.309,0]} size={[1.038,.214,.723]} color={graphite} finish="alloy" radius={.042}/>
    <Plate at={[0,.557,0]} size={[.86,.384,.587]} color="#78785f" finish="paint" radius={.046}/>
    <Plate at={[-.012,.705,.27]} size={[.962,.153,.308]} color={graphite} finish="alloy" radius={.027} turn={[.20,0,0]}/>
    <Fittings pieces={contacts}/>
    <MarsDisplay at={[0,.984,.185]} size={[.717,.328]} label="GROUND RADAR" value="LAYER PROFILE" />
    <SiteSign at={[1.31,0,-.14]} title="NERETVA VALLIS" detail="02  /  CHANNEL CONTEXT"/>
    <StatusStrip at={[0,.532,.309]} active/>
    <Cable points={[[.304,.576,-.31],[.48,.207,-.418],[.43,.057,-.578],[-.822,.033,-.616],[-.999,.09,-.513]]} radius={.026} color="#545042"/>
    <FootingsAt at={[-1.06,0,-.53]}/>
    <Tube at={[-1.06,.453,-.53]} radius={.045} length={.826} color={alloy} finish="alloy"/>
    <group ref={antenna} position={[-1.06,.87,-.53]}>
      <Plate at={[0,.099,0]} size={[.193,.249,.23]} color={ivory} finish="paint" radius={.036}/>
      <Plate at={[0,.129,.105]} size={[.42,.28,.078]} color="#586f67" finish="alloy" radius={.043} turn={[-.38,0,0]}/>
      <Block at={[0,.063,.15]} size={[.26,.032,.019]} color={cyan} glow={cyan}/>
      <Fittings pieces={[-.27,.27].map(x => ({at:[x,.146,.098],size:[.095,.09,.08],color:alloy}))}/>
    </group>
    <SupplyCase at={[.81,0,.74]} build="rust" tag="FIELD KIT"/>
  </>
}

function FootingsAt({ at }: { at: Position }) {
  return <group position={at}><Footings x={.20} z={.14} height={.10}/><Plate at={[0,.085,0]} size={[.51,.11,.38]} color={graphite} finish="alloy" radius={.027}/></group>
}

function ChannelContext({ reduced }: { reduced: boolean }) {
  const x = 22, z = -27.45
  return <group name="Neretva Vallis">
    <SedimentShelves pieces={channelShelves} pale={false}/>
    <Scree x={x} z={z} radius={7.2} pale={false} clear={2.5}/>
    <group position={[x,groundAt(x,z),z]}>
      <RadarConsole reduced={reduced}/>
      <pointLight position={[-.42,1.26,.56]} intensity={5.3} distance={2.13} color="#badcd5"/>
    </group>
  </group>
}

function CoreTube({ at, cached }: { at: Position; cached: boolean }) {
  return <group position={at} rotation-z={quarter}>
    <Tube at={[0,0,0]} radius={.0105} length={.147} color={cached?'#b9a76e':'#787e77'} finish="alloy"/>
    {[-.064,.064].map(y=><Tube key={y} at={[0,y,0]} radius={.013} length={.020} color={cached ? '#e5ca80' : alloy} finish="alloy"/>)}
  </group>
}

function Corer({ cached, reduced }: { cached: boolean; reduced: boolean }) {
  const bit = useRef<Group>(null)
  const lift = useRef<Group>(null)
  const completed = useRef(cached)
  const motion = useRef(0)
  useFrame(({ clock }, dt) => {
    if (completed.current !== cached) {
      completed.current = cached
      motion.current = cached ? 1.65 : 0
    }
    motion.current = Math.max(0, motion.current - dt)
    const drop = reduced ? 0 : Math.sin(motion.current / 1.65 * Math.PI) * .15
    if (lift.current) lift.current.position.y = -drop
    if (bit.current && !reduced) bit.current.rotation.y = clock.elapsedTime * (motion.current > 0 ? 11 : .55)
  })
  return <>
    <group position={[-.72,0,-.30]}>
      <Footings x={.20} z={.185} height={.16}/>
      <Plate at={[0,.18,0]} size={[.49,.121,.53]} color={graphite} finish="alloy" radius={.035}/>
      <Plate at={[0,.55,-.03]} size={[.227,.666,.189]} color={alloy} finish="alloy" radius={.043}/>
      <BoomClamp at={[0,.854,-.03]}/>
      <Block at={[0,.921,-.03]} size={[.25,.051,.192]} color={orange} />
    </group>
    <group position={[.69,0,-.30]}>
      <Footings x={.20} z={.185} height={.16}/>
      <Plate at={[0,.18,0]} size={[.49,.121,.53]} color={graphite} finish="alloy" radius={.035}/>
      <Plate at={[0,.55,-.03]} size={[.227,.666,.189]} color={alloy} finish="alloy" radius={.043}/>
      <BoomClamp at={[0,.854,-.03]}/>
      <Block at={[0,.921,-.03]} size={[.25,.051,.192]} color={orange} />
    </group>
    <Plate at={[-.019,.871,-.31]} size={[1.56,.135,.29]} color={copper} finish="paint" radius={.022}/>
    <Plate at={[.001,.825,-.151]} size={[1.41,.043,.045]} color={graphite} finish="alloy" radius={.012}/>
    <Fittings pieces={Array.from({length:13},(_,i)=>({at:[-.68+i*.11,.871,-.158],size:[.052,.023,.033],color:i%3===0?'#d3aa71':graphite}))}/>
    <Plate at={[0,.916,-.15]} size={[.30,.174,.26]} color={ivory} finish="paint" radius={.038}/>
    <Cable points={[[.82,.27,-.41],[.91,.77,-.53],[.66,1.01,-.42],[.28,1.06,-.306],[0,1.0,-.264]]} radius={.027} color="#4a4a3e"/>
    <group ref={lift}>
      <Plate at={[0,.90,.014]} size={[.258,.151,.369]} color={graphite} finish="alloy" radius={.026}/>
      <Tube at={[0,.762,.104]} length={.224} radius={.089} color={ivory} finish="paint"/>
      <Tube at={[0,.665,.104]} length={.059} radius={.096} color={copper} finish="alloy"/>
      <group ref={bit} position={[0,.519,.104]}>
        <Tube at={[0,.058,0]} length={.149} radius={.036} color={alloy} finish="alloy"/>
        <Tube at={[0,-.012,0]} length={.033} radius={.039} color="#5d6058" finish="alloy"/>
        <Fittings shape="hex" pieces={Array.from({length:10},(_,i)=>({
          at:[.034*Math.cos(i*6.283/10),-.027,.034*Math.sin(i*6.283/10)],size:[.014,.036,.013],color:ivory,
        }))}/>
      </group>
    </group>
    <group position={[1.29,0,.1]}>
      <Footings x={.35} z={.25} height={.22}/>
      <Plate at={[0,.303,0]} size={[.91,.203,.633]} color={graphite} finish="alloy" radius={.043}/>
      <Plate at={[0,.553,0]} size={[.78,.318,.556]} color="#767a6b" finish="paint" radius={.038}/>
      <MarsDisplay at={[0,.857,.153]} size={[.627,.293]} label="CORING CONTROL" value={cached?'TUBE SEALED':'STANDBY'} active={cached}/>
      <StatusStrip at={[0,.547,.288]} active={cached}/>
      <Cable points={[[.344,.305,-.354],[.199,.137,-.456],[-.456,.052,-.453],[-.62,.085,-.492]]} radius={.023} color="#786a4d"/>
    </group>
    <group position={[-1.11,0,.49]}>
      <Footings x={.25} z={.177} height={.46}/>
      <Plate at={[0,.478,0]} size={[.66,.083,.42]} color={alloy} finish="alloy" radius={.025}/>
      <Plate at={[0,.529,0]} size={[.415,.05,.307]} color={graphite} finish="paint" radius={.029}/>
      <Plate at={[0,.562,-.093]} size={[.37,.034,.10]} color="#7e7767" finish="paint" radius={.014}/>
      <CoreTube at={[0,.574,-.093]} cached={cached}/>
      <MarsLabel at={[0,.480,.215]} title={cached ? 'IN CACHE' : 'SAMPLE TRAY'} size={[.484,.069]} ink={cached ? statusGreen : safetyGold} />
    </group>
  </>
}

function CoreStation({ cached, reduced }: { cached: boolean; reduced: boolean }) {
  const x = 36, z = -37
  return <group name="Core cache">
    <SedimentShelves pieces={coreShelves} pale={false}/>
    <Scree x={x} z={z} radius={6.6} pale={false} clear={2.35}/>
    <group position={[x,groundAt(x,z),z]}>
      <Corer cached={cached} reduced={reduced}/>
      {cached && <group position={[0,.353,.104]} rotation={[-quarter,0,0]}>
        <mesh>
          <circleGeometry args={[.019,20]}/>
          <meshBasicMaterial color="#251d17" />
        </mesh>
        <mesh position-z={.001}>
          <ringGeometry args={[.019,.029,20]}/>
          <meshStandardMaterial color="#514134" roughness={.92}/>
        </mesh>
      </group>}
      <SiteSign at={[-1.68,0,-.29]} title="CORE CACHE" detail="03  /  SAMPLE OPERATIONS" mark={orange}/>
      <SupplyCase at={[1.72,0,-.60]} tag="TUBES"/>
      <pointLight position={[0,1.22,.54]} intensity={6.3} distance={2.55} color="#ffe3b5"/>
    </group>
  </group>
}

const trailRoute: Array<[number, number, string]> = [
  [-6.7,-3.0,cyan],[-11.1,-8.9,cyan],[-16.6,-13.9,cyan],[-20.7,-19.43,cyan],
  [24.11,-24.1,cyan],[29.98,-30.8,orange],[34.4,-32.2,orange],
]

function ExpeditionBeacons() {
  return <group name="Expedition survey markers">
    {trailRoute.map(([x,z,light])=><group key={x} position={[x,groundAt(x,z),z]}>
      <Tube at={[0,.159,0]} radius={.027} length={.319} color="#75634f" finish="alloy"/>
      <Plate at={[0,.326,0]} size={[.092,.117,.092]} radius={.018} color="#393b35" finish="alloy"/>
      <Block at={[0,.333,.048]} size={[.061,.053,.015]} color={light} glow={light}/>
    </group>)}
  </group>
}

export default memo(function ScienceSites({ surveyed, cached, reduced }: { surveyed: boolean; cached: boolean; reduced: boolean }) {
  return <>
    <BrightAngel surveyed={surveyed} reduced={reduced}/>
    <ChannelContext reduced={reduced}/>
    <CoreStation cached={cached} reduced={reduced}/>
    <ExpeditionBeacons/>
  </>
})
