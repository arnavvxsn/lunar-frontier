import { useEffect, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferGeometry, DoubleSide, Float32BufferAttribute, MathUtils, Path, Shape } from 'three'
import type { Group } from 'three'
import { Block, Decal, Plate, Tube } from '../../outpost/models'
import { Cable, Fittings } from '../../outpost/hardware'
import { finishFor } from '../../outpost/materials'
import { fittedLine, paintDisplay } from '../../outpost/displayFace'
import type { Position } from '../../outpost/views'
import { AttitudeBall, CameraMount, Controller, Dsky, MechGauge, PanelPlaque, Stowage, WarningBank } from './CockpitDetails'
import { CommandCabinHardware } from './CommandCabin'
import { condensationMap, mylarTape } from './CommandMaterials'
import type { CommandMission } from './CommandCabin'
import { LunarExterior } from './FlightAssets'
import { HighGainAntenna, OdysseyDamageBay, ScienceBay, SounderAntenna } from './ServiceEquipment'

export const commandRadius = 1.956
const halfPi = Math.PI / 2
const liner = '#8f9896'
const graphite = '#303a39'
const lime = '#b3cf8e'
const gold = '#b97e38'
const darkGold = '#845627'
const brightGold = '#d6a34d'

const shellProfile = [
  { y: -.16, r: commandRadius }, { y: .04, r: commandRadius }, { y: 1.11, r: 1.399 },
  { y: 1.70, r: 1.093 }, { y: 2.64, r: .605 }, { y: 2.94, r: .462 }, { y: 3.06, r: .445 },
]
const glassZones = [0, 5, 11, 36, 42]
const bellProfile = [
  { y: -1.51, r: 1.02 }, { y: -1.27, r: .93 }, { y: -.97, r: .81 }, { y: -.64, r: .65 }, { y: -.37, r: .54 }, { y: -.04, r: .49 },
]
type RingPoint = { y: number; r: number }

// Inside and outside use the same tapered aperture mesh and glazed openings.
function ringSections(profile: RingPoint[], offset: number, openings: boolean, glass: boolean) {
  const positions: number[] = [], uv: number[] = []
  const normals: number[] = []
  const segments = 48
  const point = (ring: RingPoint, i: number) => {
    const a = (i - segments / 2) / segments * Math.PI * 2
    return [Math.sin(a) * (ring.r + offset), ring.y, Math.cos(a) * (ring.r + offset)]
  }
  for (let band = 0; band < profile.length - 1; band++) {
    for (let i = 0; i < segments; i++) {
      const opening = openings && band === 2 && glassZones.some(zone => (i - zone + segments) % segments < 3)
      if (opening !== glass) continue
      const a = point(profile[band], i), b = point(profile[band], i + 1)
      const c = point(profile[band + 1], i), d = point(profile[band + 1], i + 1)
      positions.push(...a,...b,...c,...b,...d,...c)
      const slope=(profile[band].r-profile[band+1].r)/(profile[band+1].y-profile[band].y)
      const length=Math.hypot(1,slope)
      for(const slot of [i,i+1,i,i+1,i+1,i]){
        const angle=(slot-segments/2)/segments*Math.PI*2
        normals.push(Math.sin(angle)/length,slope/length,Math.cos(angle)/length)
      }
      uv.push(i / segments, profile[band].y / 3, (i+1)/segments, profile[band].y/3, i/segments, profile[band+1].y/3,
        (i+1)/segments, profile[band].y/3, (i+1)/segments, profile[band+1].y/3, i/segments, profile[band+1].y/3)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geometry.setAttribute('normal',new Float32BufferAttribute(normals,3))
  return geometry
}

const commandSkin = ringSections(shellProfile, 0, true, false)
const commandLiner = ringSections(shellProfile, -.054, true, false)
const commandGlass = ringSections(shellProfile, -.025, true, true)
const dampGlazing = ringSections(shellProfile, -.036, true, true)
const bell = ringSections(bellProfile, 0, false, false)
const commandWindowTrim=glassZones.map(zone=>{
  const coords=(slot:number,y:number,r:number):Position=>{
    const theta=(slot-24)*Math.PI/24
    return [Math.sin(theta)*r,y,Math.cos(theta)*r]
  }
  return [coords(zone,1.11,1.371),coords(zone+1,1.11,1.371),coords(zone+2,1.11,1.371),coords(zone+3,1.11,1.371),
    coords(zone+3,1.70,1.068),coords(zone+2,1.70,1.068),coords(zone+1,1.70,1.068),coords(zone,1.70,1.068),coords(zone,1.11,1.371)]
})

function hullPoint(angle: number, y: number, offset: number): Position {
  const index = shellProfile.findIndex(section => section.y >= y)
  const base = shellProfile[index - 1], top = shellProfile[index]
  const radius = MathUtils.lerp(base.r, top.r, (y - base.y) / (top.y - base.y)) + offset
  return [Math.sin(angle) * radius, y, Math.cos(angle) * radius]
}

const hatchAngle = -Math.PI + Math.PI / 16
const latchOffset = -.38
const hatchPerimeter: Position[] = [
  [-.398,.59],[-.387,1.12],[-.337,1.65],[-.229,1.791],[0,1.803],[.229,1.791],[.337,1.65],[.387,1.12],
  [.398,.59],[.348,.49],[0,.471],[-.348,.49],[-.398,.59],
].map(([angle,y]) => hullPoint(hatchAngle+angle,y,.013))
const hatchGrip: Position[] = [
  hullPoint(hatchAngle + latchOffset,.835,-.073),
  hullPoint(hatchAngle + latchOffset,.885,-.150),
  hullPoint(hatchAngle + latchOffset,1.031,-.150),
  hullPoint(hatchAngle + latchOffset,1.084,-.073),
]

function GlazingMarks() {
  return <Fittings pieces={[5,42].flatMap(slot => {
    const angle = (slot - 24) * Math.PI / 24 + .175
    return Array.from({ length: 5 }, (_, i) => ({
      at: hullPoint(angle, 1.235 + i*.061, -.083),
      size: [i%2 === 0 ? .024 : .015, .0032, .009] as Position,
      turn: [-.35, angle, .015] as Position,
      color: '#a69a58',
    }))
  })} />
}

export function ApolloDisplay({ at, size, label, value, tint=lime, mode }: {
  at:Position; size:[number,number]; label:string; value:string; tint?:string; mode?:'grid'|'scope'
}) {
  const [faceWidth,faceHeight]=size
  const map=useMemo(()=>paintDisplay([faceWidth,faceHeight],220,(ctx,w)=>{
    const pad=Math.min(15,w*.08), inner=w-pad*2
    ctx.fillStyle='#111b18';ctx.fillRect(0,0,w,220)
    ctx.fillStyle='#26352b';ctx.fillRect(4,4,w-8,212)
    ctx.fillStyle='#0b1410';ctx.fillRect(8,8,w-16,204)
    ctx.fillStyle='#b7c8b8';fittedLine(ctx,label.toUpperCase(),pad,38,inner,24)
    ctx.fillStyle=tint;fittedLine(ctx,value,pad,90,inner,43)
    if(mode){
      ctx.strokeStyle='#48584d';ctx.lineWidth=1.2
      for(let i=0;i<=8;i++){
        const x=pad+i*inner/8
        ctx.beginPath();ctx.moveTo(x,113);ctx.lineTo(x,186);ctx.stroke()
      }
      for(let i=0;i<=4;i++){
        const y=113+i*73/4
        ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(w-pad,y);ctx.stroke()
      }
      const critical=value.includes('OSCILLATION')||value.includes('ALARM')||value.includes('OFF')
      ctx.strokeStyle=tint;ctx.lineWidth=2.2
      ctx.beginPath()
      for(let n=0;n<=75;n++){
        const signal=mode==='scope'?Math.sin(n*.61)*(critical?Math.max(0,n*.43-2):5)
          :(Math.sin(n*.23)*Math.cos(n*.19)+(critical?Math.cos(n*.88)*2.2:0))*6.6
        if(n===0)ctx.moveTo(pad,150-signal)
        else ctx.lineTo(pad+n*inner/75,150-signal)
      }
      ctx.stroke()
    }else{
      for(let i=0;i<6;i++){
        ctx.fillStyle=i%3===0?tint:'#3d5447'
        ctx.fillRect(pad+i*inner/6,150,inner*.128,10)
      }
    }
    ctx.fillStyle='#778c7c';fittedLine(ctx,'APOLLO FLIGHT INSTRUMENTS',pad,203,inner,13)
  }),[faceWidth,faceHeight,label,value,tint,mode])
  useEffect(()=>()=>map.dispose(),[map])
  return <mesh position={at}>
    <planeGeometry args={size}/>
    <meshStandardMaterial map={map} emissiveMap={map} emissive="#bcd6b7" emissiveIntensity={.62} metalness={.06} roughness={.58}/>
  </mesh>
}

function RivetedPanel({ at, size, turn, children }: { at: Position; size: Position; turn?: Position; children?: ReactNode }) {
  return <group position={at} rotation={turn}>
    <Plate at={[0,0,0]} size={size} color={graphite} finish="paint" radius={.022}/>
    <Plate at={[0,0,size[2]/2]} size={[size[0]-.037,size[1]-.036,.018]} color="#66706c" finish="alloy" radius={.024}/>
    <Fittings shape="hex" pieces={[-1,1].flatMap(x=>[-1,1].map(y=>({ at:[x*(size[0]/2-.039),y*(size[1]/2-.037),size[2]/2+.011],size:[.023,.013,.023],turn:[halfPi,0,0],color:'#d1cabb' })))}/>
    {children}
  </group>
}

export function InstrumentBank({ at, size, name, value, tint = lime, turn, channels = 6 }: {
  at: Position; size: [number,number]; name: string; value: string; tint?: string; turn?: Position; channels?: number
}) {
  const [w,h] = size
  return <RivetedPanel at={at} size={[w,h,.066]} turn={turn}>
    <ApolloDisplay at={[0,h*.19,.056]} size={[w-.085,h*.48]} label={name} value={value} mode="grid" tint={tint}/>
    <Fittings pieces={Array.from({length:channels*2},(_,i)=>({
      at:[(i%channels-(channels-1)/2)*w/(channels+1),-h*(i>=channels?.33:.14),.053],
      size:[Math.min(.028,w/(channels+1)*.65),.019,.019],color:i<channels?(i%4? '#e4d1a4':tint):'#243637',
    }))}/>
  </RivetedPanel>
}

export function Lever({ at, label, active, turn, color = '#bfd7aa', detail, guarded=false }: {
  at: Position; label: string; active: boolean; turn?: Position; color?: string; detail?:string; guarded?:boolean
}) {
  const lever=useRef<Group>(null)
  const angle=active?1.03:2.13
  useFrame((_,dt)=>{if(lever.current)lever.current.rotation.x=MathUtils.damp(lever.current.rotation.x,angle,18,dt)})
  return <group position={at} rotation={turn}>
    <Plate at={[0,0,.038]} size={[.162,.142,.062]} color="#535e5a" finish="alloy" radius={.013}/>
    <PanelPlaque at={[0,.102,.070]} size={[.205,.058]} label={label} detail={detail??(active?'ENGAGED':'STANDBY')} tint={active?color:'#eee4cb'} bright={active}/>
    <Fittings shape="hex" pieces={[-1,1].map(side=>({at:[side*.067,-.052,.074],size:[.016,.009,.017],turn:[halfPi,0,0],color:'#9e9e8b'}))}/>
    <Tube at={[0,-.023,.082]} radius={.032} length={.031} turn={[halfPi,0,0]} color="#aaa99a" finish="alloy"/>
    <group ref={lever} position={[0,-.024,.10]} rotation={[angle,0,0]}>
      <Tube at={[0,.028,0]} radius={.012} length={.066} color="#d7d3c3" finish="alloy"/>
      <Tube at={[0,.066,0]} radius={.021} length={.028} color={active?'#e1dcc0':'#c4ad8d'} finish="rubber"/>
    </group>
    <Block at={[.051,.033,.076]} size={[.025,.017,.011]} color={active?color:'#805c39'} glow={active?color:undefined}/>
    {guarded&&[-1,1].map(side=><Cable key={side} points={[[side*.049,-.058,.074],[side*.049,-.048,.126],[side*.049,.039,.127],[side*.049,.055,.073]]}
      radius={.008} color={active?'#9b9a8a':'#d6a87d'} segments={9}/>)}
  </group>
}

export function RotaryControl({ at, position, label, turn, target = 3 }: {
  at: Position; position: number; label: string; turn?: Position; target?: number
}) {
  const active = position >= target
  return <group position={at} rotation={turn}>
    <Plate at={[0,0,0]} size={[.232,.20,.052]} color="#465453" finish="alloy"/>
    <PanelPlaque at={[0,.136,.038]} size={[.225,.060]} label={label} detail={active?'ALIGNED':'FINE ADJUST'} tint={active?'#c5e6ad':'#efe0be'} bright={active}/>
    <Tube at={[0,0,.037]} radius={.073} length={.034} turn={[halfPi,0,0]} color="#696d5e" finish="alloy"/>
    <Tube at={[0,0,.057]} radius={.065} end={.071} length={.041} turn={[halfPi,0,0]} color="#272e2b" finish="rubber"/>
    <Fittings pieces={Array.from({length:11},(_,i)=>{
      const a = i/10*4.7-2.35
      return { at:[Math.sin(a)*.086,Math.cos(a)*.083,.031],size:[.007,.013,.003],turn:[0,0,-a],color:i===target?'#d1ddb7':'#b2ac91' }
    })}/>
    <Fittings pieces={Array.from({length:16},(_,i)=>{
      const a=i*Math.PI/8
      return {at:[Math.sin(a)*.063,Math.cos(a)*.063,.061],size:[.009,.011,.022],turn:[0,0,-a],color:'#323934'}
    })}/>
    <Block at={[0,0,.082]} size={[.012,.105,.009]} turn={[0,0,position*.52-1.4]} color={active?'#b0e7a7':'#e7d5a3'} glow={active?'#79b985':undefined}/>
  </group>
}

function Couch({ at, number }: { at: Position; number: string }) {
  return <group position={at}>
    <Plate at={[0,.22,.29]} size={[.53,.72,.105]} turn={[-.28,0,0]} color="#b9b39d" finish="fabric"/>
    <Plate at={[0,-.119,-.047]} size={[.52,.09,.64]} turn={[-.13,0,0]} color="#b5aa92" finish="fabric"/>
    <Plate at={[0,.50,.405]} size={[.26,.236,.088]} color="#c2b9a0" finish="fabric"/>
    <Decal at={[0,.51,.458]} size={[.166,.064]} title={number} subtitle="CREW COUCH" branded={false}/>
    {[-1,1].map(side=><group key={side}>
      <Plate at={[side*.297,.02,.012]} size={[.055,.09,.54]} color="#5b6052" finish="alloy"/>
      <Cable points={[[side*.25,.45,.399],[side*.151,.215,.369],[side*.091,.03,.309],[0,-.065,.15]]} color="#dbca9e" radius={.018}/>
      <Tube at={[side*.255,-.129,.10]} radius={.025} length={.62} turn={[halfPi,0,0]} color="#aeb2a2" finish="alloy"/>
      <Cable points={[[side*.275,.509,.395],[side*.277,.346,.374],[side*.277,.166,.329],[side*.276,-.096,.259]]} color="#979584" radius={.013}/>
      <Tube at={[side*.251,-.179,-.103]} radius={.034} length={.131} turn={[.45,0,side*.17]} color="#7f867b" finish="alloy"/>
    </group>)}
    <Plate at={[0,-.022,.179]} size={[.119,.051,.037]} turn={[.02,.10,.14]} color="#435252" finish="alloy"/>
  </group>
}

function CommandInterior({ cabin, mission, fault, cold, children }: { cabin: string; mission: CommandMission; fault: boolean; cold: boolean; children?: ReactNode }) {
  const led=cold?'#b5d3d9':lime
  return <>
    <mesh geometry={commandLiner}><meshStandardMaterial color={cold ? '#838f8e' : liner} {...finishFor('paint')} side={DoubleSide}
      roughness={cold ? .43 : .65} bumpMap={cold ? condensationMap() : finishFor('paint').bumpMap} bumpScale={cold ? .028 : .013} /></mesh>
    <Tube at={[0,-.075,0]} radius={1.845} length={.133} color="#737d77" finish="rubber"/>
    <Plate at={[0,.015,.419]} size={[1.85,.066,.99]} color="#555e61" finish="alloy"/>
    <Fittings pieces={Array.from({length:13},(_,i)=>({at:[0,.055,.025+i*.063],size:[1.56,.015,.018],color:i%3?'#647479':'#9da49c'}))}/>
    <Plate at={[0,.674,-1.045]} size={[2.29,.867,.136]} color="#5f6460" finish="alloy" radius={.051}/>
    <Plate at={[0,.711,-.968]} size={[.93,.752,.091]} color="#747c73" finish="paint" radius={.013}/>
    <Plate at={[0,1.11,-1.032]} size={[2.10,.116,.216]} color="#3d4642" finish="rubber" radius={.028}/>
    <Fittings pieces={Array.from({length:12},(_,i)=>({
      at:[(i-5.5)*.17,1.162,-.941],size:[.124,.027,.071],turn:[-.12,0,0],color:i%2?'#78867a':'#9e9b8d',
    }))}/>
    <PanelPlaque at={[0,1.178,-.89]} size={[.57,.071]} label={cabin} detail={`APOLLO ${mission}  /  COMMAND MODULE`}/>
    <WarningBank at={[-.021,.988,-.919]} fault={fault} scale={.83}/>
    <ApolloDisplay at={[-.005,.562,-.912]} size={[.377,.124]} label="ELECTRICAL POWER" value={fault?'MASTER CAUTION':cold?'ENTRY CHECK':'SYSTEM CHECK'} tint={fault?'#ffb769':led}/>
    <Dsky at={[-.53,.684,-.806]} scale={.85} program={fault?'00':cold?'61':'00'} register={fault?'+00000':'+00109'} color={led}/>
    <AttitudeBall at={[-.795,1.025,-.864]} radius={.105} pitch={cold?.20:.07} roll={fault?.31:-.12}/>
    <MechGauge at={[.855,1.038,-.727]} radius={.091} sensor="VOLTS" title="MAIN BUS B" level={fault?.25:.71} turn={[0,-.25,0]} caution={fault}/>
    <MechGauge at={[1.041,.932,-.608]} radius={.073} sensor="AMP" title="DC LOAD" level={cold?.30:.46} turn={[0,-.43,0]}/>
    {[-1,1].map(side=><group key={side}>
      <Plate at={[side*.997,.675,-.823]} size={[.571,.708,.113]} color="#6c746d" finish="paint" turn={[-.046,-side*.48,0]} radius={.020}/>
      <Fittings pieces={Array.from({length:25},(_,i)=>({
        at:[side*(.827+(i%5)*.067),.461+Math.floor(i/5)*.053,-.742+(i%5)*.034],
        size:[.024,.016,.032],color:i%7?'#202625':fault?'#d18353':'#c6baa2',
      }))}/>
      <Fittings shape="hex" pieces={Array.from({length:10},(_,i)=>({
        at:[side*(.819+(i%5)*.073),i<5?.371:1.033,-.738+(i%5)*.038],
        size:[.021,.014,.020],turn:[halfPi,0,0],color:'#aaa690',
      }))}/>
      <PanelPlaque at={[side*.927,.378,-.662]} size={[.302,.058]} turn={[0,-side*.48,0]}
        label={side===1?'PANEL 3':'PANEL 1'} detail={side===1?'POWER / TELEMETRY':'GUIDANCE / FLIGHT'}/>
      <Stowage at={[side*1.36,.595,.447]} turn={[.12,-side*1.2,-side*.12]} letters={side===1?'SYSTEMS KIT':'FLIGHT DATA'}/>
      <Plate at={[side*1.144,1.29,.317]} size={[.126,.569,.493]} color="#a7a899" finish="fabric" turn={[.09,0,-side*.28]} />
      <Cable points={[[side*1.38,.265,.43],[side*1.27,.495,.50],[side*1.078,.924,.668],[side*.789,1.192,.83]]} radius={.029} color={side===1?'#b7ac87':'#799095'}/>
      <Cable points={[[side*1.29,.425,-.613],[side*1.241,.724,-.567],[side*.966,1.181,-.565],[side*.92,1.710,-.514]]} radius={.020} color="#97966f"/>
      <Plate at={[side*.920,1.707,-.514]} size={[.086,.05,.045]} turn={[-.3,-side*.91,0]} color="#73776a" finish="alloy" radius={.008}/>
      <Tube at={[side*.731,1.612,.554]} radius={.031} length={.81} color="#a0a194" turn={[.26,.04,side*.49]} finish="alloy"/>
      <Plate at={[side*.617,1.89,-.266]} size={[.268,.054,.088]} color="#626c62" turn={[.27,0,side*.20]} finish="alloy"/>
      <Block at={[side*.617,1.866,-.262]} size={[.226,.018,.064]} color={fault?'#ffb47a':cold?'#a6d3e2':'#eeebbf'} glow={fault?'#ce672d':cold?'#6d7f9c':'#b3ab72'} turn={[.26,0,side*.20]}/>
      <Controller at={[side*.715,.194,-.295]} turn={[.03,side*.24,0]} throttle={side===1} scale={.78}/>
    </group>)}
    <Fittings pieces={Array.from({length:18},(_,i)=>({at:[(i%9-4)*.062,.424-Math.floor(i/9)*.053,-.898],size:[.029,.018,.018],color:i%5?'#303837':'#adb29d'}))}/>
    <Couch at={[-.66,.307,.58]} number="1"/>
    <Couch at={[0,.307,.67]} number="2"/>
    <Couch at={[.66,.307,.58]} number="3"/>
    <mesh position={[0,2.766,0]} rotation={[halfPi,0,0]}>
      <torusGeometry args={[.395,.060,12,46]}/>
      <meshStandardMaterial color="#7b887d" metalness={.58} roughness={.54}/>
    </mesh>
    <Fittings shape="hex" pieces={Array.from({length:12},(_,i)=>{
      const a=i*Math.PI/6
      return {at:[Math.sin(a)*.418,2.756,Math.cos(a)*.418],size:[.066,.045,.06],color:'#9f9e83'}
    })}/>
    <Cable points={hatchGrip} radius={.022} color="#b3ad97" segments={18}/>
    <GlazingMarks />
    <CommandCabinHardware mission={mission} cold={cold}/>
    {children}
  </>
}

export function CommandModule({ name, code, mission, interior, fault = false, cold = false, children }: {
  name: string; code: string; mission: CommandMission; interior?: boolean; fault?: boolean; cold?: boolean; children?: ReactNode
}) {
  const tape = mylarTape()
  return <>
    <mesh geometry={commandSkin} castShadow receiveShadow><meshStandardMaterial color="#c0c3bb" map={tape} bumpMap={tape} bumpScale={.024}
      metalness={.77} roughness={.29} side={DoubleSide}/></mesh>
    <mesh geometry={commandGlass} renderOrder={7}><meshPhysicalMaterial color="#94b4be" transparent opacity={interior?.093:.64} roughness={.21} metalness={.06} depthWrite={false} side={DoubleSide} clearcoat={.73}/></mesh>
    {cold && interior && <mesh geometry={dampGlazing} renderOrder={8}><meshStandardMaterial map={condensationMap()} color="#b6c9d0"
      opacity={.80} transparent depthWrite={false} side={DoubleSide} roughness={.78} /></mesh>}
    {commandWindowTrim.map((points,i)=><Cable key={i} points={points} segments={28} radius={.033} color="#545f5b"/>)}
    <Cable points={hatchPerimeter} segments={66} radius={.009} color="#6b716e"/>
    <Tube at={[0,-.17,0]} radius={1.955} end={1.85} length={.207} color="#6c5542" finish="paint"/>
    <Tube at={[0,-.071,0]} radius={1.915} length={.064} color="#b7bdba" finish="alloy"/>
    <Tube at={[0,3.05,0]} radius={.467} length={.12} color="#b2b3a6" finish="alloy"/>
    {[-1,1].map(side=><group key={side} position={[side*1.361,.80,.538]} rotation={[.43,side*.95,side*-.12]}>
      <Plate at={[0,0,0]} size={[.16,.305,.11]} color="#888e86" radius={.03} finish="alloy"/>
      <Tube at={[0,.01,.073]} radius={.055} end={.037} length={.141} turn={[halfPi,0,0]} color="#5e6157" finish="alloy"/>
    </group>)}
    <Fittings pieces={Array.from({length:32},(_,i)=>{
      const a=i*Math.PI/16
      return { at:[Math.sin(a)*1.91,.035,Math.cos(a)*1.91],size:[.023,.078,.035],turn:[0,a,0],color:i%4?'#737b7a':'#bdbea9' }
    })}/>
    <Decal at={[0,.495,-1.734]} turn={[.47,Math.PI,0]} size={[.74,.20]} title={name} subtitle={code} branded={false}/>
    {interior&&<CommandInterior cabin={name} mission={mission} fault={fault} cold={cold}>{children}</CommandInterior>}
  </>
}

const serviceJoinY = -.273
const serviceSize = 7.366
const serviceScaleY = serviceSize / (serviceJoinY - (-8.432))
const sectorWidths = [50, 70, 60, 50, 70, 60]
const smSectors = sectorWidths.map((width, index) => ({
  width: MathUtils.degToRad(width),
  start: MathUtils.degToRad(-25 + sectorWidths.slice(0, index).reduce((sum, value) => sum + value, 0)),
}))
export const serviceNozzleY = serviceJoinY - serviceSize

export function ServiceModule({ mission, damaged = false, bayOpen = false, sounder = false, oscillation = false }: {
  mission: CommandMission; damaged?: boolean; bayOpen?: boolean; sounder?: boolean; oscillation?: boolean
}) {
  const removed = damaged ? 3 : bayOpen && mission >= 15 ? 0 : -1
  const gimbal=useRef<Group>(null)
  useFrame(({clock},dt)=>{
    if(gimbal.current)gimbal.current.rotation.z=MathUtils.damp(gimbal.current.rotation.z,oscillation?Math.sin(clock.elapsedTime*11.6)*.098:0,16,dt)
  })
  return <group position-y={serviceJoinY * (1-serviceScaleY)} scale={[1,serviceScaleY,1]}>
    {smSectors.map(({ start, width }, i) => i === removed
      ? <group key={i} rotation-y={start + width / 2}>
        <group position={[0,-3.69,1.11]}>
          {damaged ? <OdysseyDamageBay /> : <ScienceBay mission={mission as 15 | 16 | 17} />}
        </group>
      </group>
      : <mesh key={i} position-y={-3.58} castShadow receiveShadow>
        <cylinderGeometry args={[commandRadius,commandRadius,6.624,18,1,true,start+.002,width-.004]}/>
        <meshStandardMaterial color={i%2?'#b9bdbb':'#bfc4c2'} {...finishFor('alloy')} side={DoubleSide}/>
      </mesh>)}
    <Tube at={[0,-.327,0]} radius={1.957} length={.107} color="#9caaa8" finish="alloy"/>
    <group position={[.257,-.506,1.925]} rotation-y={.13}>
      <Block at={[-.081,0,.015]} size={[.070,.042,.042]} color="#69524b" glow="#ee6553" />
      <Block at={[.082,0,.015]} size={[.070,.042,.042]} color="#4f6453" glow="#82ba7f" />
    </group>
    {Array.from({length:4},(_,i)=><group key={i} rotation={[0,(i+.5)*halfPi,0]}>
      <Plate at={[0,-1.373,1.94]} size={[.55,.56,.161]} color="#b5b9b1" finish="alloy"/>
      {[-1,1].map(side=><group key={side}>
        <Tube at={[side*.284,-1.373,2.017]} radius={.081} end={.053} length={.204} turn={[0,0,-side*halfPi]} color="#424847" finish="alloy"/>
        <Tube at={[0,-1.373+side*.276,2.017]} radius={.081} end={.053} length={.187} turn={[side===1?0:Math.PI,0,0]} color="#424847" finish="alloy"/>
      </group>)}
      {!(damaged&&i===2)&&<Fittings pieces={Array.from({length:13},(_,j)=>({at:[(j-6)*.092,-3.97,1.894-Math.abs(j-6)*.011],size:[.035,2.45,.04],color:j%2?'#697875':'#b8bfbc'}))}/>}
    </group>)}
    <Tube at={[0,-6.88,0]} radius={1.948} end={1.888} length={.124} color="#475452" finish="alloy"/>
    <HighGainAntenna damaged={damaged}/>
    {mission === 17 && <SounderAntenna deployed={bayOpen && sounder}/>}
    <group ref={gimbal} position={[0,-6.922,0]}>
      <mesh geometry={bell}><meshStandardMaterial color="#45494a" {...finishFor('alloy')} side={DoubleSide}/></mesh>
      <Fittings pieces={Array.from({length:30},(_,i)=>{
        const a=i*Math.PI/15
        return { at:[Math.sin(a)*.728,-.718,Math.cos(a)*.728],size:[.046,.89,.035],turn:[.31,a,0],color:i%3?'#6f7271':'#957e69' }
      })}/>
    </group>
  </group>
}

const lmc = '#adb0a0'
const lmInside = '#a7a392'
const frame = new Shape()
frame.moveTo(-1.238,.767);frame.lineTo(1.238,.767);frame.lineTo(1.238,1.601);frame.lineTo(-1.238,1.601);frame.closePath()
const windows = [-1,1].map(side=>{
  const glass = new Shape()
  const hole = new Path()
  const edge: Position[] = [[side*.366,1.004,0],[side*.949,1.004,0],[side*.846,1.479,0],[side*.366,1.004,0]]
  for(const path of [glass,hole]){
    path.moveTo(edge[0][0],edge[0][1])
    edge.slice(1).forEach(([x,y])=>path.lineTo(x,y))
    path.closePath()
  }
  frame.holes.push(hole)
  return { glass,edge }
})

function LandingLeg({ angle, ladder }: { angle: number; ladder?: boolean }) {
  return <group rotation={[0,angle,0]}>
    <Tube at={[0,-4.065,4.23]} radius={.475} end={.451} length={.099} color="#a99d7d" finish="alloy"/>
    <Tube at={[0,-3.944,4.23]} radius={.246} end={.338} length={.154} color="#aaa784" finish="foil"/>
    <Tube at={[0,-3.135,3.39]} radius={.071} length={2.49} turn={[-.723,0,0]} color="#b8aa73" finish="foil"/>
    <Tube at={[0,-2.775,3.09]} radius={.142} length={1.64} turn={[-.723,0,0]} color="#a7986d" finish="alloy"/>
    {[-1,1].map(side=><Cable key={side} points={[[side*1.02,-2.21,1.68],[side*.604,-2.58,2.86],[side*.117,-3.204,3.541]]} radius={.047} color="#b5ab8c"/>)}
    <Tube at={[0,-4.366,4.25]} radius={.016} length={.591} color="#9d8670" turn={[-.09,0,0]}/>
    {ladder&&<Fittings pieces={Array.from({length:9},(_,i)=>({at:[0,-3.742+i*.279,3.86-i*.216],size:[.615,.033,.043],color:'#c8c5aa'}))}/>}
    {ladder&&[-1,1].map(side=><Tube key={side} at={[side*.309,-2.658,2.98]} radius={.027} length={3.212} turn={[-.63,0,0]} color="#adb0a4" finish="alloy"/>)}
  </group>
}

export function LunarModule({ name, code, interior, cold = false, children }: { name:string; code:string; interior?:boolean; cold?:boolean; children?: ReactNode }) {
  if(!interior)return <LunarExterior/>
  return <>
    <group>
      {[0,1,2,3].map(i=><group key={i} rotation={[0,halfPi*i,0]}>
        <Plate at={[0,-2.14,1.313]} size={[2.64,1.53,.697]} color={i%2?gold:darkGold} finish="foil" radius={.115}/>
        <Plate at={[0,-2.182,1.707]} size={[2.631,1.448,.105]} color={i===2?'#665039':brightGold} finish="foil"/>
        <Fittings pieces={Array.from({length:26},(_,j)=>({at:[(j%13-6)*.195,j<13?-1.477:-2.858,1.777],size:[.112,.021,.021],color:j%3?'#ab8150':'#e7ba68'}))}/>
        <Plate at={[.54,-1.772,1.751]} size={[.25,.32,.021]} color="#c19b59" finish="foil"/>
        <LandingLeg angle={Math.PI} ladder={i===0}/>
      </group>)}
      <Tube at={[0,-2.172,0]} radius={2.04} length={1.32} color={gold} finish="foil"/>
      <Tube at={[0,-3.185,0]} radius={.324} end={.65} length={.583} color="#54463a" finish="alloy"/>
      <Tube at={[0,-3.503,0]} radius={.598} end={.64} length={.072} color="#373938" finish="alloy"/>
      <Plate at={[0,-.84,.344]} size={[1.91,.655,1.209]} color="#97887a" finish="foil"/>
      <Plate at={[0,-.234,.218]} size={[2.61,.439,2.52]} color={lmc} finish="alloy"/>
      <Plate at={[0,1.99,.11]} size={[1.96,.269,2.19]} color={lmc} finish="alloy"/>
      <Plate at={[0,1.008,1.188]} size={[2.37,2.01,.217]} color="#a9aa9d" finish="alloy" />
      <Plate at={[0,1.643,1.233]} size={[2.37,.486,.212]} turn={[-.24,0,0]} color="#8f968a" finish="foil" />
      <Plate at={[0,.371,1.248]} size={[2.353,.536,.341]} turn={[.21,0,0]} color="#68736c" finish="foil"/>
      <Fittings pieces={Array.from({length:19},(_,i)=>({
        at:[(i-9)*.117,1.502,1.374],size:[.026,.112,.046],color:i%3?'#819087':'#baba9d',
      }))}/>
      <Plate at={[0,1.783,-1.153]} size={[2.44,.37,.165]} color="#8e948c" finish="alloy"/>
      <Plate at={[0,.391,-1.164]} size={[2.26,.802,.146]} color="#969d91" finish="alloy"/>
      <mesh position={[0,0,-1.196]} castShadow receiveShadow>
        <shapeGeometry args={[frame,1]}/>
        <meshStandardMaterial color="#828980" {...finishFor('alloy')} side={DoubleSide}/>
      </mesh>
      {windows.map(({glass,edge},i)=><group key={i} position={[0,0,-1.198]}>
        <mesh renderOrder={8}>
          <shapeGeometry args={[glass,1]}/>
          <meshPhysicalMaterial color="#6dabbf" transparent opacity={interior?.22:.73} side={DoubleSide} depthWrite={false} metalness={.23} roughness={.16}/>
        </mesh>
        <Cable points={edge} segments={11} radius={.021} color="#494e47"/>
      </group>)}
      {[-1,1].map(side=><group key={side}>
        <Plate at={[side*1.14,.965,.115]} size={[.185,1.92,2.25]} color={lmc} finish="alloy"/>
        <Plate at={[side*1.093,1.144,-1.148]} size={[.245,.752,.143]} color="#626b67" finish="alloy"/>
        <Plate at={[side*1.178,1.729,0]} size={[.293,.56,1.83]} color="#b2b2a4" turn={[0,0,side*.44]} finish="alloy"/>
        <Plate at={[side*1.194,.333,-.374]} size={[.308,.52,1.43]} color="#b3b2a4" turn={[0,0,-side*.43]} finish="foil"/>
        <Plate at={[side*1.159,1.20,-.826]} size={[.306,.82,.437]} color="#686e66" turn={[0,side*.58,0]} finish="alloy"/>
        <Plate at={[side*1.208,.506,.876]} size={[.322,.433,.847]} color="#93998c" turn={[.13,-side*.32,0]} finish="alloy"/>
        <Plate at={[side*1.38,1.23,.17]} size={[.56,1.12,.91]} color="#494e4a" finish="foil"/>
        <Plate at={[side*1.568,1.011,.397]} size={[.47,.41,.46]} color="#928d83" finish="alloy"/>
        <Tube at={[side*1.871,1.011,.397]} radius={.117} end={.075} length={.202} color="#353d3b" turn={[0,0,-side*halfPi]} finish="alloy"/>
        <Tube at={[side*1.561,1.271,.397]} radius={.11} end={.069} length={.158} color="#424a46" finish="alloy"/>
        <Tube at={[side*1.565,.778,.397]} radius={.109} end={.064} length={.153} color="#424a46" turn={[Math.PI,0,0]} finish="alloy"/>
        <Tube at={[side*1.562,1.016,.663]} radius={.105} end={.071} length={.163} color="#424a46" turn={[halfPi,0,0]} finish="alloy"/>
        <Fittings shape="hex" pieces={Array.from({length:12},(_,i)=>({
          at:[side*(i%2?1.271:1.222),.21+i*.12,-1.039+i%2*.17],size:[.031,.022,.031],turn:[0,0,halfPi],color:'#8d958a',
        }))}/>
        <Cable points={[[side*1.271,.372,.991],[side*1.305,.56,1.051],[side*1.279,.85,1.014],[side*1.252,1.546,.961]]} radius={.031} color="#6d6c54"/>
      </group>)}
      <Plate at={[0,.401,-1.248]} size={[.62,.568,.049]} color="#767f71" finish="alloy"/>
      <Decal at={[0,.562,-1.283]} turn={[0,Math.PI,0]} size={[.44,.133]} title={name} subtitle={code} branded={false}/>
      <Tube at={[0,2.203,.131]} radius={.472} end={.442} length={.377} color="#a6a89c" finish="alloy"/>
      <Tube at={[0,2.423,.131]} radius={.445} length={.117} color="#6a736c" finish="alloy"/>
      <Tube at={[-.83,2.394,-.408]} radius={.037} length={.847} color="#a8aba4" finish="alloy"/>
      <Tube at={[.852,2.148,.478]} radius={.417} end={.163} length={.116} color="#a0a297" turn={[.45,.25,-.44]} finish="alloy"/>
      <Tube at={[.923,2.352,.567]} radius={.043} length={.479} color="#626d66" turn={[.45,.25,-.44]} finish="alloy"/>
      <Tube at={[1.003,2.551,.65]} radius={.10} end={.062} length={.095} color="#bfad8a" turn={[.45,.25,-.44]} finish="alloy"/>
      <Cable points={[[.83,2.12,.478],[1.067,2.282,.485],[1.174,2.351,.416]]} color="#8f8975" radius={.025}/>
    </group>
    {interior&&<>
      <Plate at={[0,-.026,0]} size={[2.207,.122,2.17]} color={lmInside} finish="rubber"/>
      <Plate at={[0,1.932,.1]} size={[2.032,.109,2.118]} color="#898c7c" finish="fabric"/>
      <Fittings pieces={Array.from({length:10},(_,i)=>({at:[-1+i*.222,.041,.099],size:[.049,.015,1.77],color:i%2?'#839082':'#a4a391'}))}/>
      {[-1,1].map(side=><group key={side}>
        <Plate at={[side*1.047,.91,.32]} size={[.079,1.26,.88]} color="#9d9d8d" finish="alloy"/>
        <Fittings pieces={Array.from({length:19},(_,i)=>({at:[side*.994,.73+Math.floor(i/5)*.097,.055+i%5*.110],size:[.023,.051,.031],color:i%7?'#586864':'#b88f63'}))}/>
        <Plate at={[side*.654,.592,-.919]} size={[.743,.508,.104]} color="#68726a" radius={.023} finish="paint"/>
        <PanelPlaque at={[side*.688,.846,-.842]} size={[.436,.043]} label={side===1?'LUNAR MODULE PILOT':'COMMANDER'} detail={side===1?'ELECTRICAL / ENVIRONMENT':'ATTITUDE / DESCENT'}/>
        <MechGauge at={[side===1?.871:-.912,.713,-.854]} radius={.081} title={side===1?'SUIT LOOP':'DESCENT RATE'}
          sensor={side===1?'PSI':'FT / SEC'} level={cold?.42:.61}/>
        <MechGauge at={[side===1?.838:-.873,.482,-.847]} radius={.065} title={side===1?'BUS VOLTS':'DPS THRUST'}
          sensor={side===1?'VOLTS':'PCT'} level={cold?.36:.55}/>
        <Fittings pieces={Array.from({length:15},(_,i)=>({
          at:[side*(.41+(i%5)*.089),.392+Math.floor(i/5)*.046,-.852],size:[.025,.014,.027],color:i%6?'#282f2f':'#bdac9a',
        }))}/>
        <Controller at={[side*.645,.19,-.464]} throttle={side===-1} scale={.80}/>
        <PanelPlaque at={[side*.719,.306,-.796]} size={[.248,.045]} label={side===1?'ATTITUDE CONTROL':'THROTTLE'}/>
        <Stowage at={[side*.986,1.171,.552]} turn={[0,-side*halfPi,side*.065]} letters={side===1?'LIFE SUPPORT':'CHECKLISTS'} width={.36}/>
        <Cable points={[[side*1.034,.369,-.493],[side*.934,.683,-.351],[side*1.028,1.219,.131],[side*.896,1.751,.581]]} radius={.034} color={side===1?'#c9b278':'#718b7d'}/>
        <Tube at={[side*.68,1.815,-.683]} radius={.035} length={.579} turn={[halfPi,0,0]} color="#afada0" finish="alloy"/>
        <Plate at={[side*.709,1.864,-.191]} size={[.328,.056,.162]} color="#657167" finish="alloy"/>
        <Block at={[side*.709,1.831,-.19]} size={[.276,.017,.131]} color={cold?'#a8c5d2':'#e8e4be'} glow={cold?'#6c9ab7':'#a4a17b'}/>
      </group>)}
      <Dsky at={[.145,.554,-.842]} scale={.74} program={cold?'00':'63'} register={cold?'+00000':'+00425'} color={cold?'#a1c8ab':lime}/>
      <WarningBank at={[.144,.768,-.843]} scale={.48}/>
      <PanelPlaque at={[.123,.308,-.817]} size={[.258,.046]} label={name} detail={cold?'LIFEBOAT OPERATIONS':'POWERED DESCENT'}/>
      <CameraMount at={[1.035,1.375,-1.019]} turn={[.03,-.18,-.22]}/>
      <Plate at={[0,.42,1.055]} size={[.74,.602,.085]} color="#878d7f" finish="alloy"/>
      <Fittings pieces={Array.from({length:8},(_,i)=>({at:[((i%4)-1.5)*.173,.23+Math.floor(i/4)*.45,1.006],size:[.027,.024,.03],color:'#bfc0ab'}))}/>
      {children}
    </>}
  </>
}
