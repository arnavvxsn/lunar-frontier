import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils } from 'three'
import type { Group } from 'three'
import { Cable, Display, Fittings, Hatch, Plant } from './hardware'
import { Block, Decal, MissionBadge, Plate, Tube } from './models'
import { cabins, consolePosition } from './roomLayout'
import type { Room } from './helmet'

const alloy = '#869899'
const voidTrim = '#27383f'
const caution = '#e5b574'
const green = '#92ddbb'
const violet = '#e0a5e0'
const warm = '#edcf9e'
const blue = '#9dd4ee'

function Locker({ side, z, title, color = '#557781' }: { side: number; z: number; title: string; color?: string }) {
  const x = side * 1.64
  return <group position={[x, 0, z]} rotation={[0, -side * Math.PI / 2, 0]}>
    <Plate at={[0, .78, 0]} size={[.69, 1.55, .56]} color={voidTrim} finish="alloy"/>
    {[.388, 1.142].map(y => <Hatch key={y} at={[0,y,.296]} size={[.58,.706]} color={color}/>)}
    <Decal at={[0,1.308,.321]} size={[.47,.128]} title={title} accent="#315765"/>
    <Fittings pieces={Array.from({length: 6}, (_, i) => ({ at: [(i-2.5)*.076,.177,.323], size: [.037,.14,.014], color: '#304550' }))}/>
  </group>
}

function Habitat() {
  return <>
    <group position={[-1.59, 0, -.16]}>
      <Plate at={[-.367,.93,0]} size={[.15,1.84,1.72]} color={voidTrim}/>
      {[.48,1.35].map((y,index) => <group key={y} position={[0,y,0]}>
        <Plate at={[0,0,0]} size={[.86,.13,1.72]} color="#647880" finish="alloy"/>
        <Plate at={[0,.122,0]} size={[.785,.147,1.62]} color="#bfcdbb" finish="fabric"/>
        <Plate at={[.027,.227,.52]} size={[.64,.097,.33]} color="#dfd0b0" finish="fabric"/>
        <Plate at={[.016,.199,-.16]} size={[.768,.082,1.1]} color={index === 0 ? '#546b7d' : '#49717b'} finish="fabric"/>
        <Block at={[.429,.049,0]} size={[.043,.017,1.58]} color={warm} glow={warm}/>
        <Decal at={[.462,.031,-.41]} size={[.29,.082]} turn={[0,Math.PI/2,0]} title={index === 0 ? 'BUNK 01' : 'BUNK 02'}/>
      </group>)}
      <Fittings pieces={[-.65,-.43].flatMap(z => [.23,.47,.71,.95,1.19,1.43].map(y => ({
        at: [.47,y,z], size: [.048,.033,.12], color: alloy,
      })))}/>
      <Cable points={[[.47,.15,-.66],[.47,.78,-.66],[.47,1.59,-.66]]} radius={.027} color={alloy}/>
      <Cable points={[[.47,.15,-.42],[.47,.78,-.42],[.47,1.59,-.42]]} radius={.027} color={alloy}/>
    </group>
    <Locker side={1} z={-.58} title="RATIONS"/>
    <Locker side={1} z={.145} title="FIRST AID" color="#88797b"/>
    <Plate at={[1.61,.74,.685]} size={[.66,.119,.4]} color="#526f77" finish="alloy"/>
    <Plate at={[1.67,.85,.685]} size={[.41,.1,.28]} color="#a79470" finish="fabric"/>
    <Plate at={[0,.77,-1.457]} size={[1.84,1.44,.261]} color="#4b636a" finish="alloy"/>
    <Display at={[-.37,1.102,-1.322]} size={[.91,.571]} label="CABIN PRESSURE" value="NOMINAL" tint={blue} mode="scope"/>
    <Display at={[.54,1.102,-1.322]} size={[.57,.571]} label="AIR RETURN" value="LIVE" tint={green}/>
    <Hatch at={[0,.443,-1.312]} size={[1.64,.405]} color="#7a8e90"/>
    <Decal at={[0,1.76,-1.565]} size={[1.23,.221]} title="CREW QUARTERS" accent="#527787"/>
    <MissionBadge at={[.89,1.76,-1.56]} size={.24}/>
  </>
}

function Nursery({ powered, cropReady, growth }: { powered: boolean; cropReady: boolean; growth: React.RefObject<(Group | null)[]> }) {
  const tint = powered ? violet : '#55545e'
  return <>
    <Plate at={[0,.77,-1.73]} size={[1.39,1.39,.28]} color="#536f69" finish="alloy"/>
    <Display at={[-.333,1.038,-1.579]} size={[.55,.48]} label="NUTRIENTS" value={powered ? 'FLOW OK' : 'STANDBY'} tint={green} mode="grid"/>
    <Display at={[.314,1.038,-1.579]} size={[.55,.48]} label="GROW LIGHTS" value={cropReady ? 'HARVEST' : 'SEED TO LEAF'} tint={violet}/>
    <Hatch at={[0,.406,-1.576]} size={[1.22,.286]} color="#749781"/>
    <Fittings pieces={[-1,1].flatMap(side=>[0,1,2,3,4].map(i=>({
      at:[side*.56,1.86+i*.043,-1.873],size:[.402,.018,.042], color:'#718481',
    })))}/>
    <Cable points={[[.68,1.55,-1.876],[.841,1.56,-1.868],[1.02,1.745,-1.834],[1.02,1.978,-1.826]]} color="#b09c68" radius={.027}/>
    <Decal at={[0,1.63,-1.886]} size={[1.12,.218]} title="HYDROPONICS" accent="#487465"/>
    <MissionBadge at={[-.761,1.63,-1.884]} size={.24}/>
    {[-1,1].map((side, index) => <group key={side} position={[side * 1.235, 0, -.06]}>
      <Plate at={[0, .234, 0]} size={[.91,.27,2.38]} color="#50635f"/>
      <Fittings pieces={[-.99, -.4, .4, .99].flatMap(z => [-.405,.405].map(x => ({ at: [x,.719,z], size: [.058,1.37,.062], color: alloy })))}/>
      {[.41, 1.03].map((y, shelf) => <group key={y} position={[0,y,0]}>
        <Plate at={[0,0,0]} size={[.88,.10,2.38]} color="#324d49" finish="alloy"/>
        <Block at={[-side * .379,-.067,0]} size={[.059,.025,2.21]} color={tint} glow={powered ? tint : undefined}/>
        <Cable points={[[side*.41,.064,-1.13],[side*.41,.095,-.5],[side*.41,.081,.5],[side*.39,.061,1.13]]} radius={.027} color="#8db89b"/>
        <group ref={node => { growth.current[index * 2 + shelf] = node }}>
          {Array.from({length:5}, (_,i) => <group key={i} position={[0,.08,(i-2)*.455]}>
            <Plate at={[0,-.028,0]} size={[.742,.08,.412]} color="#566b4e" radius={.025}/>
            <Block at={[0,.016,0]} size={[.658,.023,.348]} color="#343e31"/>
            <Fittings pieces={[-.16,.17].map(x=>({at:[x,.032,0],size:[.159,.011,.137],color:'#8c896a'}))}/>
            <Plant at={[-.16,0,0]} scale={cropReady ? .917 : .74} seed={i + shelf * 3}/>
            <Plant at={[.17,0,-.018]} scale={cropReady ? .92 : .73} seed={i * 2 + index}/>
          </group>)}
        </group>
      </group>)}
      <Plate at={[0,1.396,0]} size={[.81,.089,2.39]} color="#708982"/>
      <Block at={[-side*.34,1.341,0]} size={[.079,.023,2.21]} color={tint} glow={powered ? tint : undefined}/>
      <Decal at={[-side*.409,1.395,.79]} size={[.43,.133]} turn={[0,-side*Math.PI/2,0]} title={side < 0 ? 'LEAFY GREENS' : 'SEED STOCK'} accent="#417d64"/>
      <Cable points={[[side*.36,.16,1.191],[side*.31,.39,1.218],[side*.25,.99,1.218],[side*.12,1.34,1.213]]} radius={.039} color="#afa36e"/>
    </group>)}
  </>
}

function Cockpit({ ready, avionics }: { ready: boolean; avionics: boolean }) {
  const tint = ready ? green : caution
  const [, y, z] = consolePosition
  return <>
    <Plate at={[0, .877, -1.185]} size={[2.42,.96,.443]} color="#566e7a" finish="alloy"/>
    <Plate at={[0,y,z-.073]} size={[1.37,.639,.134]} color="#273a43" finish="alloy" radius={.066}/>
    {!avionics && <Display at={consolePosition} size={[1.208,.507]} label="LANDER AVIONICS" value={ready ? 'BACKUP ONLINE' : 'BACKUP OFFLINE'} tint={tint} mode="grid"/>}
    <Fittings pieces={Array.from({length:20}, (_,i) => ({
      at: [(i % 10 - 4.5) * .217, .954 - Math.floor(i/10)*.137, -.954],
      size: [.109,.057,.042], color: i % 5 === 0 ? tint : i % 2 ? '#899891' : '#344754',
    }))}/>
    {[-1,1].map(side => <group key={side}>
      <Display at={[side*.938,1.29,-.955]} size={[.409,.336]} label={side < 0 ? 'DESCENT' : 'NAV'} value={side < 0 ? 'STANDBY' : 'SITE LOCK'} tint={blue} mode="scope"/>
      <Plate at={[side*1.108,.67,-.363]} size={[.474,.57,1.05]} color="#647983" finish="alloy"/>
      <Plate at={[side*1.108,.993,-.36]} size={[.487,.124,1.013]} color="#354e57"/>
      <Hatch at={[side*.862,.699,-.36]} size={[.71,.35]} turn={[0,-side*Math.PI/2,0]} color="#627b80"/>
      <Tube at={[side*1.08,1.183,-.369]} radius={.034} length={.287} turn={[.29,0,-side*.2]} color={alloy} finish="alloy"/>
      <Plate at={[side*1.105,1.313,-.411]} size={[.199,.09,.133]} color="#333d43" finish="rubber"/>
      <Plate at={[side*.94,.404,.642]} size={[.60,.14,.61]} color="#536571" finish="fabric"/>
      <Plate at={[side*.94,.812,.978]} size={[.62,.832,.14]} color="#405763" turn={[-.15,0,0]} finish="fabric"/>
      <Fittings pieces={[-.173,.173].map(x => ({ at:[side*.94+x,.843,.894], size:[.057,.67,.025], turn:[-.15,0,0], color:'#ae956a' }))}/>
    </group>)}
    <Block at={[0,.315,-.916]} size={[1.103,.038,.078]} color={tint} glow={tint}/>
    <MissionBadge at={[0,1.94,-1.352]} size={.197}/>
    <Decal at={[-.648,2.04,-1.353]} size={[.53,.127]} title="FLIGHT DECK" accent="#406077"/>
  </>
}

function StormShelter({ reinforced }: { reinforced: boolean }) {
  return <>
    {[-1,1].map(side => <group key={side} position={[side*1.137,0,-.082]}>
      <Plate at={[0,.39,0]} size={[.62,.152,1.73]} color="#667473" finish="alloy"/>
      <Plate at={[0,.482,0]} size={[.58,.106,1.65]} color="#776f5d" finish="fabric"/>
      <Plate at={[side*.28,.781,0]} size={[.12,.597,1.67]} color="#69655a" finish="fabric"/>
      {[-.59,0,.59].map(z=> <Tube key={z} at={[-side*.24,.202,z]} radius={.033} length={.402} color={alloy} finish="alloy"/>)}
      <Fittings pieces={[-.59,-.21,.21,.59].map(z=>({at:[-side*.18,.535,z],size:[.1,.047,.071],color:'#c3a36a'}))}/>
    </group>)}
    <Plate at={[0,.758,-1.223]} size={[1.63,1.37,.228]} color="#58594f" finish="alloy"/>
    <Display at={[0,1.003,-1.099]} size={[1.36,.583]} label="RADIATION MONITOR" value={reinforced ? 'SHIELD REINFORCED' : 'BASIC SHIELDING'} tint={warm} mode="scope"/>
    <Hatch at={[0,.446,-1.092]} size={[1.319,.344]} color="#79786a"/>
    <Decal at={[0,1.699,-1.329]} size={[1.109,.179]} title="STORM SHELTER" accent="#78634d"/>
    <Cable points={[[.715,.312,-1.076],[.858,.809,-1.169],[.871,1.325,-1.283],[1.133,1.63,-1.272]]} radius={.041} color="#b99b68"/>
  </>
}

function RockLab({ samples }: { samples: number }) {
  return <>
    {[-1,1].map(side=><group key={side} position={[side*1.073,0,-.12]} rotation={[0,-side*Math.PI/2,0]}>
      <Plate at={[0,.435,0]} size={[1.31,.835,.474]} color="#4c6468" finish="alloy"/>
      <Plate at={[0,.899,0]} size={[1.4,.098,.552]} color="#a8a797" finish="alloy"/>
      {[-.342,.342].map(x=><Hatch key={x} at={[x,.485,.252]} size={[.568,.544]} color="#6f8b88"/>)}
      <Decal at={[0,.761,.254]} size={[.51,.108]} title={side === 1 ? 'SPECIMEN BANK' : 'CLEAN TOOLS'} accent="#446d6d"/>
      <Plate at={[0,1.015,0]} size={[1.26,.122,.384]} color="#5b6d69"/>
      <Fittings pieces={Array.from({length:5},(_,i)=>({at:[(i-2)*.213,1.082,0],size:[.16,.019,.268],color:'#2c3f41'}))}/>
      {Array.from({length:Math.min(samples,5)},(_,i)=><mesh key={i} position={[(i-2)*.21,1.144,0]} rotation={[.19,i*.61,.5]}>
        <dodecahedronGeometry args={[.069+i*.006,0]}/>
        <meshStandardMaterial color={i%2 ? '#a89680' : '#777f88'} roughness={.88}/>
      </mesh>)}
    </group>)}
    <Plate at={[0,.724,-1.12]} size={[1.49,1.337,.208]} color="#476169" finish="alloy"/>
    <Display at={[0,1.05,-1.006]} size={[1.272,.473]} label="SPECTROMETER" value={samples > 0 ? 'SAMPLE BANK ONLINE' : 'READY FOR SAMPLES'} tint={blue} mode="grid"/>
    <Hatch at={[0,.451,-1.0]} size={[1.289,.344]} color="#76948f"/>
    <Decal at={[0,1.608,-1.22]} size={[.947,.176]} title="ROCK LAB" accent="#48767b"/>
  </>
}

export function CabinEquipment({ room, powered, cropReady, cycling, reduced, ready, reinforced, samples, avionics }: {
  room: Room; powered: boolean; cropReady: boolean; cycling?: string; reduced: boolean; ready: boolean; reinforced: boolean; samples: number; avionics: boolean
}) {
  const growth = useRef<(Group | null)[]>([])
  const time = useRef(0)
  const active = !!cycling && !reduced && room === 'greenhouse'
  const invalidate = useThree(state => state.invalidate)
  useEffect(() => {
    time.current = 0
    growth.current.forEach(group => { if (group) group.scale.y = active ? .69 : 1 })
    invalidate()
  }, [active, cycling, invalidate])
  useFrame((_,delta) => {
    if (!active || time.current >= 3) return
    time.current += Math.min(delta,.07)
    growth.current.forEach((group, i) => {
      if (group) group.scale.y = .69 + .31 * MathUtils.smoothstep(time.current, i * .18, 2.4 + i * .16)
    })
    invalidate()
  })
  return room === 'greenhouse' ? <Nursery powered={powered} cropReady={cropReady} growth={growth}/>
    : room === 'lander' ? <Cockpit ready={ready} avionics={avionics}/>
    : room === 'shelter' ? <StormShelter reinforced={reinforced}/>
    : room === 'lab' ? <RockLab samples={samples}/>
    : <Habitat/>
}

export function CabinLights({ room, powered }: { room: Room; powered: boolean }) {
  const color = room === 'greenhouse' ? '#ffc6eb' : room === 'lander' ? '#c5e9ff' : '#ffe3c7'
  return <>
    <pointLight position={[0,cabins[room].roof - .26,.61]} intensity={powered ? 7.8 : 3.8} distance={5.1} color={color}/>
    <pointLight position={[0,cabins[room].roof - .29,-.96]} intensity={powered ? 6.5 : 2.9} distance={4.5} color={room === 'greenhouse' ? '#d1ffdc' : blue}/>
  </>
}
