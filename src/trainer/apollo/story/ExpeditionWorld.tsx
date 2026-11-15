import { memo, useEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, Float32BufferAttribute, IcosahedronGeometry, MathUtils, PlaneGeometry, SRGBColorSpace } from 'three'
import type { Group } from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { Strut } from '../../campaign/antares/AntaresVehicle'
import { PanelMark } from '../../campaign/antares/FlightInstruments'
import { Flag, MET } from '../../campaign/surface/Equipment'
import { HistoricalRover } from '../../campaign/surface/RovingVehicle'
import type { Rig } from '../../campaign/types'
import { Plate, Tube } from '../../outpost/models'
import { Cable, Fittings } from '../../outpost/hardware'
import { random, regolithMaps } from '../../outpost/materials'
import { InstrumentCase, SampleBag } from './EvaEquipment'
import type { Expedition } from './ExpeditionCatalog'
import type { EvaSite, Point } from './evaSite'
import { roverAtSite, roverOrigin } from './ExpeditionRover'

const halfPi = Math.PI / 2
const alloy = '#b7b5aa'
const rubber = '#413e37'
const photoArm: Point = [-.32, 1.94, .2]
const noRig = { x: 0, z: 0, yaw: 0, pitch: 0, roll: 0, speed: 0 }
const disabledRover = { rear: 0, loadLrv: 0 }
const enabledRover = { rear: 1, loadLrv: 1 }

function SurveyorCamera() {
  return <>
    <Tube at={[0,0,0]} radius={.142} length={.39} color="#736c5c" finish="alloy"/>
    <Tube at={[0,.200,0]} radius={.154} length={.053} color="#b9ae95" finish="alloy"/>
    <Plate at={[0,.132,.159]} size={[.211,.149,.118]} color="#e1d4b4" finish="alloy" radius={.019}/>
    <Tube at={[0,.135,.226]} radius={.058} length={.057} turn={[halfPi,0,0]} color="#555849" finish="alloy"/>
    <Tube at={[0,.135,.258]} radius={.042} length={.018} turn={[halfPi,0,0]} color="#121e1b" finish="alloy" glow="#4d7067"/>
    <Fittings color="#87775b" pieces={[-1,1].map(side=>({at:[side*.067,.092,.218],size:[.021,.019,.016]}))}/>
    <Plate at={[0,-.112,.139]} size={[.132,.10,.037]} color="#c7b99a" finish="alloy" radius={.012}/>
    <PanelMark at={[0,-.105,.161]} size={[.096,.026]} text="TV" ink="#30281c"/>
  </>
}

function Surveyor({ site, center, cut, fill, reduced }: {site: EvaSite;center: Point;cut:number;fill:number;reduced:boolean}) {
  const camera = useRef<Group>(null)
  useFrame((_, dt) => {
    const node = camera.current
    if (!node) return
    const drop = cut >= 2 ? 1 : Math.max(0, fill - .56) * .2
    const target: Point = [.82 * drop - .32, 1.94 - 1.5 * drop, .20 + .8 * drop]
    node.position.set(
      MathUtils.damp(node.position.x, target[0], reduced ? 35 : 4.8, dt),
      MathUtils.damp(node.position.y, target[1], reduced ? 35 : 4.8, dt),
      MathUtils.damp(node.position.z, target[2], reduced ? 35 : 4.8, dt),
    )
    node.rotation.z = MathUtils.damp(node.rotation.z, .31 + drop * 1.31, 5.3, dt)
  })
  return <group position={center}>
    <Tube at={[0,.495,0]} radius={.462} length={.394} color="#65615a" finish="alloy"/>
    <Plate at={[0,.772,0]} size={[.805,.218,.731]} color="#9f8e6e" finish="alloy" radius={.034}/>
    {[0, 1, 2].map(index => {
      const angle = index * Math.PI * 2 / 3 - .32
      const x = Math.sin(angle) * 1.77, z = Math.cos(angle) * 1.77
      const y = site.ground(center[0] + x, center[2] + z) - center[1] + .06
      const joint: Point = [x * .58,.59,z * .58]
      return <group key={index}>
        <Tube at={[x,y,z]} radius={.275} end={.317} length={.09} color="#b9a876" finish="alloy"/>
        <Strut a={[0,.86,0]} b={[x,y+.072,z]} radius={.051} color={alloy}/>
        <Strut a={[z*.22,.65,-x*.22]} b={joint} radius={.025} color="#9e9f97"/>
        <Strut a={[-z*.24,.79,x*.24]} b={joint} radius={.027} color={alloy}/>
        <Strut a={[x*.83, y+.14, z*.83]} b={joint} radius={.086} color="#7b7465"/>
        <Fittings shape="hex" pieces={[{ at:[x,y+.060,z],size:[.083,.036,.08],color:'#bab29b' }]}/>
      </group>
    })}
    <Strut a={[-.30,.85,-.11]} b={[-.18,2.48,-.22]} radius={.038} color={alloy}/>
    <Strut a={[.27,.76,-.19]} b={[-.18,2.48,-.22]} radius={.035} color={alloy}/>
    <Strut a={[.35,.86,.20]} b={[-.18,2.48,-.22]} radius={.032} color={alloy}/>
    <Strut a={[-.46,1.08,.29]} b={[.39,1.43,-.15]} radius={.026} color="#716d60"/>
    <Plate at={[-.34,1.09,.14]} size={[.331,.454,.28]} color="#9c8753" finish="foil" radius={.028}/>
    <Plate at={[.42,.88,-.19]} size={[.268,.327,.428]} color="#c2b995" finish="alloy" radius={.026}/>
    <Cable points={[[.36,.74,-.18],[.55,1.15,-.38],[.31,1.64,-.34],[-.12,2.42,-.23]]} color={rubber} radius={.017}/>
    <group position={[-.18,2.47,-.22]} rotation={[.25,.31,-.36]}>
      <Plate at={[0,0,0]} size={[.751,.055,.832]} color="#aaa28c" finish="alloy" radius={.012}/>
      <Plate at={[0,.03,0]} size={[.705,.012,.789]} color="#3b5663" finish="alloy" radius={.009}/>
      <Fittings pieces={Array.from({length:10},(_,i)=>({at:[(i-4.5)*.066,.046,0],size:[.005,.006,.765],color:'#819da0'}))}/>
      <Fittings pieces={Array.from({length:8},(_,i)=>({at:[0,.046,(i-3.5)*.1],size:[.7,.005,.006],color:'#9aaaa8'}))}/>
    </group>
    <group position={[-.02,2.12,-.37]} rotation={[.61,-.11,.31]}>
      <mesh position={[0,.04,0]} castShadow>
        <sphereGeometry args={[.42,40,22,0,Math.PI * 2,Math.PI * .68,Math.PI * .32]}/>
        <meshStandardMaterial color="#aaa994" emissive="#493b23" emissiveIntensity={.15} roughness={.64} metalness={.43} side={2}/>
      </mesh>
      <Tube at={[0,-.145,0]} radius={.022} length={.265} color={alloy}/>
    </group>
    <Tube at={[.76,1.24,.37]} radius={.014} length={.815} turn={[.175,0,-.66]} color="#a89876"/>
    <Strut a={[.07,.803,.43]} b={[.40,.51,1.38]} radius={.035} color="#8a7f64"/>
    <Plate at={[.48,.49,1.49]} size={[.18,.097,.252]} color="#777263" finish="alloy" radius={.013}/>
    <PanelMark at={[.11,.792,.388]} size={[.29,.062]} text="SURVEYOR III" ink="#2e2922"/>
    {cut < 3 && <group ref={camera} position={photoArm} rotation-z={.31}><SurveyorCamera/></group>}
    {cut < 1 && <Strut a={[-.24,1.66,.19]} b={[.05,.97,.25]} radius={.025} color="#ab9f81"/>}
    {cut < 2 && <Cable points={[[-.30,1.78,.33],[-.51,1.31,.46],[-.34,.96,.38]]} color={rubber} radius={.018}/>}
    {cut >= 2 && <group position={[.50,.02,1.04]}><InstrumentCase label="SURVEYOR III"/></group>}
  </group>
}

const stoneColors = ['#9f9380','#c6c4a5','#9d9486','#b7a389','#a88b6b']
const chipped = ['#bab2a3','#f1edcf','#dfdfcb','#756c60','#c5b9a2']
let fieldRockMaps: ReturnType<typeof regolithMaps> | undefined

function getFieldRockMaps() {
  if (!fieldRockMaps) {
    fieldRockMaps = regolithMaps()
    fieldRockMaps.diffuse.repeat.set(.88, .88)
    fieldRockMaps.relief.repeat.set(1.35, 1.35)
  }
  return fieldRockMaps
}

function FieldRock({ position, size, seed, pale = false, color }: {position:Point;size:Point;seed:number;pale?:boolean;color?:string}) {
  const maps = getFieldRockMaps()
  const shape = useMemo(() => {
    const raw = new IcosahedronGeometry(1, 8)
    const p = raw.attributes.position
    const grains = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
      const bedding = Math.cos(x * (5.18 + seed) + z * 2.45) * Math.sin(y * 8.2 - z * 3.1)
      const d = .9 + bedding * .126 + .061 * Math.sin(x * 16 + y * 11 - seed)
      p.setXYZ(i, x * d + .124 * y, Math.min(.86,y*d) + .14*x, z * d)
      const seam = Math.cos(20 * (y + .28 * x + .21 * z) + 2 * bedding)
      const tone = .72 + .16 * bedding + .12 * seam ** 3
      grains.set([tone, tone * .98, tone * .94], i * 3)
    }
    raw.setAttribute('color', new Float32BufferAttribute(grains, 3))
    raw.deleteAttribute('normal')
    const result = mergeVertices(raw)
    result.computeVertexNormals()
    raw.dispose()
    return result
  }, [seed])
  useEffect(() => () => shape.dispose(), [shape])
  return <mesh geometry={shape} position={position} scale={size} rotation={[.08,seed * .84,-.04]} castShadow receiveShadow>
    <meshStandardMaterial color={color ?? (pale ? chipped : stoneColors)[seed % stoneColors.length]} roughness={.96}
      map={maps.diffuse} bumpMap={maps.relief} bumpScale={.075} vertexColors />
  </mesh>
}

function ReferenceScale({ position }: {position:Point}) {
  return <group position={position}>
    {[0, 1, 2].map(i=>{
      const angle = i * Math.PI * 2 / 3
      return <Strut key={i} a={[0,.26,0]} b={[Math.sin(angle)*.18,.02,Math.cos(angle)*.18]} radius={.011} color="#b3ac93"/>
    })}
    <Tube at={[0,.278,0]} radius={.018} length={.323} color="#b7af97" finish="alloy"/>
    {['#b3ad9e', '#847463', '#4e5148', '#d3cbb5'].map((color,i)=><Plate key={color} at={[.038,.275+i*.034,.012]} size={[.052,.025,.073]} color={color} finish="paint"/>)}
    <Plate at={[.11,.37,.0]} size={[.12,.02,.089]} color="#a19c83" finish="alloy" />
  </group>
}

function RockStation({ center, number, progress }: {center: Point;number: Expedition['number'];progress:number}) {
  const saddle = number === 14
  const muley = number === 16
  const genesis = number === 15
  return <group position={center}>
    {saddle && <>
      <FieldRock position={[.20,.51,-.84]} size={[1.08,.61,.71]} seed={0}/>
      <FieldRock position={[-.53,.37,-1.12]} size={[.85,.52,.63]} seed={3}/>
      <FieldRock position={[.02,.49,-1.55]} size={[.71,.49,.59]} seed={1}/>
    </>}
    <FieldRock position={[-.76,.21,-.13]} size={[.38,.29,.25]} seed={2}/>
    <FieldRock position={[.59,.12,-.24]} size={[.25,.155,.25]} seed={3} color={genesis ? '#5d564b' : undefined}/>
    {genesis && <FieldRock position={[.13,.075,.047]} size={[.25,.11,.22]} seed={0} color="#746955"/>}
    {progress < (muley ? 3 : 2) && <FieldRock position={[.13,muley ? .16 : genesis ? .20 : .10,.047]} size={muley ? [.22,.18,.16] : [.135,.105,.12]} seed={muley ? 2 : saddle ? 0 : 1} pale/>}
    {(progress > 0 || !muley) && <ReferenceScale position={[.36,.014,.36]}/>}
    {progress >= 2 && <group position={[-.35,.015,.18]}><SampleBag mission={number}/></group>}
  </group>
}

function Magnetometer({ center, work, dial }: {center:Point;work:number;dial:number}) {
  return <group position={center}>
    {[0, 1, 2].map(i=>{
      const angle = i * Math.PI * 2 / 3
      return <Strut key={i} a={[0,.59,0]} b={[Math.sin(angle)*.32,.024,Math.cos(angle)*.32]} radius={.017} color={alloy}/>
    })}
    <group position={[0,.62,0]} rotation-z={(work >= 1 ? 0 : dial) * Math.PI / 180}>
      <Tube at={[0,.04,0]} radius={.062} length={.40} color="#d0c6a7" finish="alloy"/>
      <Plate at={[0,-.144,0]} size={[.127,.064,.172]} color="#808174" finish="alloy" radius={.017}/>
      <Plate at={[0,.035,.068]} size={[.055,.134,.023]} color="#8f9478" finish="alloy" radius={.008}/>
    </group>
    <Cable points={[[0,.488,0],[.05,.15,.042],[.37,.035,.15],[.60,.085,.303]]} radius={.012} color={rubber}/>
    <Plate at={[.68,.103,.35]} size={[.33,.19,.29]} color="#9ba097" finish="alloy" radius={.025}/>
    <PanelMark at={[.68,.108,.499]} size={[.284,.100]} text={work >= 2 ? 'FIELD LOGGED' : 'MAGNETOMETER'} ink="#25312a"/>
  </group>
}

let shortySoil: CanvasTexture | undefined

function getShortySoil() {
  if (shortySoil) return shortySoil
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const paint = canvas.getContext('2d')!
  const layer = paint.createImageData(canvas.width, canvas.height)
  const noise = random(74002)
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const u = x / 128 - 1, v = y / 64 - 1
      const grain = noise()
      const width = .58 + .18 * Math.sin(u * 5.2 + .4) + .07 * Math.sin(u * 18)
      const exposed = Math.hypot(u * 1.12, (v - .13 * Math.sin(u * 5)) / width) + .17 * grain
      const color = 149 + 34 * Math.sin(u * 8.1 - v * 8.9) + 41 * grain
      const offset = (y * canvas.width + x) * 4
      layer.data[offset] = color
      layer.data[offset + 1] = color * .55
      layer.data[offset + 2] = color * .29
      layer.data[offset + 3] = 242 * (1 - MathUtils.smoothstep(exposed, .58, 1.05))
    }
  }
  paint.putImageData(layer, 0, 0)
  shortySoil = new CanvasTexture(canvas)
  shortySoil.colorSpace = SRGBColorSpace
  shortySoil.anisotropy = 8
  return shortySoil
}

function OrangeCore({ center, ground, work, dial, fill }: {center:Point;ground:EvaSite['ground'];work:number;dial:number;fill:number}) {
  const tubeAngle = work >= 2 ? 0 : dial * Math.PI / 180
  const depth = work === 2 ? fill * .57 : 0
  const exposure = useMemo(() => {
    const patch = new PlaneGeometry(2.3, 1.15, 22, 12).rotateX(-halfPi).rotateY(.19)
    const vertices = patch.attributes.position
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i), z = vertices.getZ(i)
      vertices.setY(i, ground(center[0] + x, center[2] + z) - center[1] + .055)
    }
    patch.computeVertexNormals()
    return patch
  }, [center, ground])
  useEffect(() => () => exposure.dispose(), [exposure])
  const onSoil = (x: number, y: number, z: number): Point => [x, y + ground(center[0] + x, center[2] + z) - center[1], z]
  return <group position={center}>
    <mesh geometry={exposure} receiveShadow>
      <meshStandardMaterial map={getShortySoil()} roughness={1} transparent alphaTest={.08} depthWrite={false} polygonOffset polygonOffsetFactor={-2}/>
    </mesh>
    <FieldRock position={onSoil(.51,.104,-.39)} size={[.29,.14,.24]} seed={2}/>
    <FieldRock position={onSoil(-.57,.035,-.20)} size={[.12,.06,.18]} seed={4}/>
    <ReferenceScale position={onSoil(.91,.014,-.22)}/>
    {work >= 3 ? <group position={onSoil(-.52,.045,.46)} rotation-z={halfPi}>
      {[-1,1].map(side => <group key={side} position-z={side * .063}>
        <Tube at={[0,0,0]} radius={.028} length={.35} color="#abaaa0" finish="alloy"/>
        <Tube at={[0,side * .1,0]} radius={.030} length={.045} color="#baaa8e" finish="alloy"/>
        {work >= 4 && [-.172,.172].map(y=><Tube key={y} at={[0,y,0]} radius={.037} length={.031} color="#9cab79" finish="alloy"/>)}
      </group>)}
    </group> : <group position={onSoil(.04,.05-depth,-.01)} rotation-z={tubeAngle}>
      <Tube at={[0,.357,0]} radius={.028} length={.694} color={alloy} finish="alloy"/>
      <Tube at={[0,.699,0]} radius={.039} length={.057} color="#6d7162" finish="rubber"/>
      <Tube at={[0,.270,0]} radius={.030} length={.044} color="#a58954" finish="alloy"/>
      <Plate at={[.036,.512,.001]} size={[.014,.103,.047]} color="#d0c4a4" finish="paint"/>
    </group>}
  </group>
}

function EquipmentCart({ point, live, ground, rig, reduced, handleAngle, onMove }: {
  point: Point; live: boolean; ground: EvaSite['ground']; rig: RefObject<Rig>; reduced: boolean; handleAngle: number; onMove?: (x:number,z:number)=>void
}) {
  const cart = useRef<Group>(null)
  const travel = useRef(0)
  useFrame((_,dt) => {
    const ref = cart.current
    if (!ref || !live) return
    const p = rig.current
    const x = p.x - Math.sin(p.yaw)*1.79, z = p.z - Math.cos(p.yaw)*1.79
    const tolerance = Math.hypot(ref.position.x - p.x, ref.position.z - p.z)
    if (tolerance < 1.2 && p.speed < .12) return
    const startingX = ref.position.x, startingZ = ref.position.z
    const nextX = MathUtils.damp(startingX,x,6.3,dt), nextZ = MathUtils.damp(startingZ,z,6.3,dt)
    if (Math.hypot(nextX-p.x,nextZ-p.z) < .89) return
    ref.position.x = nextX
    ref.position.z = nextZ
    travel.current += Math.hypot(ref.position.x-startingX,ref.position.z-startingZ)
    ref.position.y = ground(ref.position.x,ref.position.z)
    onMove?.(nextX,nextZ)
    const facing = Math.atan2(p.x - ref.position.x,p.z - ref.position.z)
    const turn = Math.atan2(Math.sin(facing-ref.rotation.y),Math.cos(facing-ref.rotation.y))
    ref.rotation.y += turn * Math.min(1,dt * 5.7)
  })
  return <group ref={cart} position={point}><MET at={[0,0,0]} inUse={live} towed={false} rig={rig} reduced={reduced}
    rollingDistance={travel} handleAngle={handleAngle}/></group>
}

function FoldedRover({ point, work, fill, rig, reduced }: {
  point:Point;work:number;fill:number;rig:RefObject<Rig>;reduced:boolean
}) {
  const frame = useRef<Group>(null)
  useFrame((_,dt)=>{
    const node = frame.current
    if (!node) return
    const extended = work >= 2 ? 1 : work === 1 ? fill : 0
    node.rotation.x = MathUtils.damp(node.rotation.x,-(1-extended)*.57,reduced ? 30 : 5.6,dt)
    node.scale.z = MathUtils.damp(node.scale.z,.46 + extended*.54,reduced ? 30 : 5.6,dt)
  })
  return <group position={point} rotation-y={-.51}>
    <group ref={frame}><HistoricalRover park={[0,0,0]} active={false} rig={rig} reduced={reduced}
      ground={()=>0} label="APOLLO 15" values={work >= 2 ? enabledRover : disabledRover}/></group>
    {work < 2 && <group position={[0, .14, -.7]}>
      <Strut a={[-.32,1.02,-.37]} b={[-.53,.22,-.86]} color="#a8a18e" radius={.018}/>
      <Strut a={[.32,1.02,-.37]} b={[.53,.22,-.86]} color="#a8a18e" radius={.018}/>
      <PanelMark at={[0,.95,-.78]} size={[.22,.065]} text={work===0?'LATCH':'REEL'} ink="#eee4c8"/>
    </group>}
  </group>
}

export const ExpeditionWorld = memo(function ExpeditionWorld({ site, expedition, fieldIndex, work, fill, dial, reduced, player, rover, equipmentOffloaded = true, mobileCart, onCartMove }: {
  site: EvaSite; expedition: Expedition; fieldIndex: number; work: number; fill: number; dial: number; reduced: boolean
  player: RefObject<Rig>; rover: RefObject<Rig>; equipmentOffloaded?: boolean; mobileCart:boolean; onCartMove?: (x:number,z:number)=>void
}) {
  const [primary, secondary] = site.fieldPoints
  if (!primary || !secondary) return null
  const before = fieldIndex > 0 ? expedition.stations[0].actions.length : work
  const after = fieldIndex === 0 ? 0 : fieldIndex > 1 ? expedition.stations[1].actions.length : work
  if (expedition.number === 12) return <Surveyor site={site} center={secondary} cut={after} fill={fieldIndex === 1 ? fill : 0} reduced={reduced}/>
  if (expedition.number === 14) return <>
    {equipmentOffloaded && <EquipmentCart point={primary} live={fieldIndex > 0 && mobileCart} ground={site.ground} rig={player} reduced={reduced}
      handleAngle={before === 0 ? dial : 68} onMove={onCartMove}/>}
    <RockStation center={secondary} number={14} progress={after}/>
  </>
  if (expedition.number === 15) return <>
    {equipmentOffloaded && (fieldIndex > 0
      ? <ParkedRover site={site} rover={rover} number={15} reduced={reduced}/>
      : <FoldedRover point={primary} work={before} fill={fill} rig={player} reduced={reduced}/>)}
    <RockStation center={secondary} number={15} progress={after}/>
  </>
  if (expedition.number === 16) return <>
    <RockStation center={primary} number={16} progress={before}/>
    <Magnetometer center={secondary} work={after} dial={dial}/>
    {equipmentOffloaded && <ParkedRover site={site} rover={rover} number={16} reduced={reduced}/>}
  </>
  return <>
    <OrangeCore center={primary} ground={site.ground} work={before} dial={dial} fill={fieldIndex === 0 ? fill : 0}/>
    <group position={secondary}>
      {after > 0 ? <SampleBag mission={17}/> : <FieldRock position={[.24,.11,.028]} size={[.147,.111,.127]} seed={4} color="#5b5550"/>}
    </group>
    <Flag at={[secondary[0] - 1.6, site.ground(secondary[0] - 1.6, secondary[2] + .9), secondary[2] + .9]}/>
    {equipmentOffloaded && <ParkedRover site={site} rover={rover} number={17} reduced={reduced}/>}
  </>
})

function ParkedRover({ site, rover, number, reduced }: {site: EvaSite;rover: RefObject<Rig>;number:15|16|17;reduced:boolean}) {
  return <HistoricalRover park={roverOrigin(site)} active rig={rover} reduced={reduced} repairedFender={number === 17}
    ground={site.ground} label={`APOLLO ${number}`} values={enabledRover}/>
}

export function ExpeditionArtifacts({ site, expedition }: {site: EvaSite;expedition: Expedition}) {
  const rig = useRef<Rig>(noRig)
  const rover = useRef(roverAtSite(site))
  return <ExpeditionWorld site={site} expedition={expedition} fieldIndex={2} work={0} fill={0} dial={0}
    reduced player={rig} rover={rover} mobileCart={false}/>
}
