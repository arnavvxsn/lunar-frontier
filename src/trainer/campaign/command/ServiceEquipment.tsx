import { DoubleSide, LatheGeometry, Vector2 } from 'three'
import { Plate, Tube } from '../../outpost/models'
import { Cable, Fittings } from '../../outpost/hardware'
import { finishFor } from '../../outpost/materials'
import { PanelPlaque } from './CockpitDetails'

const halfPi = Math.PI / 2
const gold = '#ad8952'
const silver = '#aab0ab'
const dull = '#82837b'
const signalWire = '#c0aa82'
const dishSurface = new LatheGeometry(Array.from({ length: 13 }, (_, index) => {
  const radius = .258 * index / 12
  return new Vector2(radius, .81 * radius ** 2)
}), 28).rotateX(halfPi)

function Bulkhead({ damage = false }: { damage?: boolean }) {
  const rails = [[-.68,-2.08],[.68,-2.08],[-.68,1.83],[.68,1.83]] as const
  return <>
    <Plate at={[0,-.06,-.26]} size={[1.45,4.92,.23]} color={damage ? '#474440' : '#837447'} finish={damage ? 'alloy' : 'foil'} radius={.019} />
    <Fittings pieces={rails.map(([x,y]) => ({ at:[x,y,.275], size:[.135,.21,.177], color: silver }))} />
    {[-1,1].map(side => <group key={side}>
      <Plate at={[side*.729,-.08,.098]} size={[.111,4.76,.367]} color={damage ? '#74746b' : '#aba79a'} finish="alloy" radius={.009} />
      <Cable points={[[side*.662,2.25,.22],[side*.621,.90,.23],[side*.673,-.01,.27],[side*.655,-2.19,.21]]}
        radius={.024} color={damage ? '#8c7658' : signalWire} />
    </group>)}
    {[-2.402,-1.036,.955,2.358].map(y => <Plate key={y} at={[0,y,.128]} size={[1.34,.115,.331]} color={silver} finish="alloy" radius={.008} />)}
  </>
}

function CryogenicTank({ x, y, radius, color, damaged = false }: {
  x: number; y: number; radius: number; color: string; damaged?: boolean
}) {
  return <group position={[x,y,.05]}>
    <mesh rotation-z={damaged ? -.38 : 0}>
      <sphereGeometry args={[radius,22,12,damaged ? .18 : 0,damaged ? Math.PI * 1.57 : Math.PI * 2]} />
      <meshStandardMaterial color={color} {...finishFor('alloy')} side={DoubleSide} />
    </mesh>
    <mesh rotation-x={halfPi}>
      <torusGeometry args={[radius * .984, .026, 6, 26]} />
      <meshStandardMaterial color={dull} metalness={.53} roughness={.58} />
    </mesh>
    <Tube at={[0,radius+.014,.026]} radius={.053} length={.099} color={silver} finish="alloy" />
    <Cable points={[[0,radius+.063,.03],[-.057,radius+.17,.058],[-.19,radius+.19,.13],[-.27,radius+.38,.125]]} color={signalWire} radius={.026} />
  </group>
}

export function OdysseyDamageBay() {
  return <>
    <Bulkhead damage />
    <group position={[0,1.165,.038]} rotation-z={-.11}>
      <Plate at={[0,-.22,0]} size={[1.30,.104,.471]} color="#8c8579" finish="alloy" />
      {[-.445,0,.445].map((x,i) => <group key={x} position={[x,.097,.037]}>
        <Plate at={[0,0,0]} size={[.27,.54,.298]} color={i === 2 ? '#64645b' : '#9da298'} finish="alloy" radius={.030} />
        <Fittings pieces={Array.from({length: 4},(_,row) => ({ at:[0,-.15+row*.091,.159],size:[.209,.026,.029],color:'#565e56' }))} />
      </group>)}
    </group>
    <CryogenicTank x={-.351} y={.37} radius={.293} color="#8e8980" />
    <CryogenicTank x={.33} y={.32} radius={.280} color="#686359" damaged />
    <CryogenicTank x={-.347} y={-.876} radius={.326} color="#9b9a91" />
    <CryogenicTank x={.362} y={-.846} radius={.287} color="#858281" />
    {[-1,1].map(side => <group key={side}>
      <Plate at={[side*.512,.375,.334]} size={[.245,.978,.023]} color="#8f7351" finish="foil" turn={[.23,-side*.44,side*.43]} radius={.012} />
      <Plate at={[side*.588,-.864,.326]} size={[.289,.87,.028]} color="#ac8d63" finish="foil" turn={[-.17,side*.21,side*-.28]} radius={.009} />
      <Cable points={[[side*.45,.706,.37],[side*.17,.29,.35],[side*.37,-.195,.42],[side*.551,-.534,.551]]} color={side > 0 ? '#645b44' : '#b4a17a'} radius={.021} />
    </group>)}
    <Cable points={[[-.48,-.28,.25],[-.18,-.38,.498],[.387,-.66,.531],[.626,-1.21,.39],[.54,-1.54,.48]]} color="#927b65" radius={.036} />
  </>
}

function OpticalInstrument({ at, title, large = false, close = false }: {
  at: [number,number,number]; title:string; large?:boolean; close?:boolean
}) {
  const width = large ? 1.04 : .55
  return <group position={at}>
    <Plate at={[0,0,0]} size={[width,.683,.32]} color={large ? '#8a8a79' : '#adab9b'} finish="alloy" radius={.027} />
    <Plate at={[0,.025,.172]} size={[width - .06,.49,.035]} color={close ? '#c1aa77' : '#595e58'} finish="alloy" radius={.015} />
    {[-1,1].map(side => <group key={side}>
      <Tube at={[side * width * .166,.044,.198]} radius={large ? .108 : .059} length={.104} turn={[halfPi,0,0]} color={close ? '#71746a' : '#494e47'} finish="alloy" />
      {!close && <Tube at={[side * width * .166,.044,.254]} radius={large ? .078 : .040} length={.017} turn={[halfPi,0,0]} color={side===1 ? '#27363a' : '#1c282b'} finish="alloy" />}
    </group>)}
    <PanelPlaque at={[0,-.249,.194]} size={[width-.111,.077]} label={title} />
  </group>
}

function InstrumentCase({ at, label, metal = false }: { at: [number,number,number]; label: string; metal?: boolean }) {
  return <group position={at}>
    <Plate at={[0,0,0]} size={[.589,.513,.331]} color={metal ? silver : gold} finish={metal ? 'alloy' : 'foil'} radius={.027} />
    <Plate at={[0,0,.172]} size={[.468,.45,.018]} color="#777d72" finish="alloy" radius={.009} />
    <Fittings pieces={[-1,1].flatMap(x=>[-1,1].map(y=>({at:[x*.194,y*.17,.182],size:[.028,.026,.024],color:'#a0a293'})))}/>
    <PanelPlaque at={[0,-.05,.187]} size={[.398,.094]} label={label} />
  </group>
}

export function ScienceBay({ mission }: { mission: 15 | 16 | 17 }) {
  const sounder = mission === 17
  return <>
    <Bulkhead />
    <CryogenicTank x={0} y={1.906} radius={.384} color="#a9aaa1" />
    <OpticalInstrument at={[-.334,1.043,.1]} title="MAPPING CAMERA" close={mission === 16} />
    <OpticalInstrument at={[.355,1.044,.1]} title="LASER ALTIMETER" />
    <OpticalInstrument at={[0,.236,.11]} title="PANORAMIC CAMERA" large />
    <InstrumentCase at={[-.346,-.537,.019]} label={sounder ? 'FAR UV SPECTRUM' : 'SUBSATELLITE'} metal={!sounder} />
    <InstrumentCase at={[.366,-.537,.017]} label={sounder ? 'INFRARED SCAN' : 'MASS SPECTRUM'} metal={sounder} />
    <InstrumentCase at={[-.344,-1.471,.02]} label={sounder ? 'RADAR SOUNDER' : 'GAMMA RAY'} metal />
    <InstrumentCase at={[.361,-1.471,.02]} label={sounder ? 'OPTICAL RECORDER' : 'X-RAY / ALPHA'} />
    <Tube at={[0,-1.921,.31]} radius={.047} length={.54} turn={[0,0,halfPi]} color={silver} finish="alloy" />
    <Cable points={[[.62,1.874,-.02],[.602,1.066,.09],[.621,.29,.16],[.348,-.19,.18],[.333,-.324,.203]]} radius={.018} color={signalWire} />
    <Cable points={[[-.625,1.88,.036],[-.693,.687,.131],[-.637,-.679,.153],[-.63,-1.467,.1],[-.54,-1.933,.076]]} radius={.035} color="#5d6255" />
    <Plate at={[0,-2.178,.302]} size={[.31,.275,.069]} color="#a8a694" finish="alloy" />
    <Fittings pieces={Array.from({length:5},(_,i)=>({at:[0,-2.276+i*.042,.347],size:[.26,.017,.024],color:'#4b5148'}))}/>
  </>
}

export function HighGainAntenna({ damaged }: { damaged: boolean }) {
  return <group position={[0,-6.82,-1.49]} rotation={[.51,Math.PI,damaged ? -.27 : 0]}>
    <Tube at={[0,.033,.39]} radius={.062} length={1.04} turn={[halfPi,0,0]} color="#a4a69a" finish="alloy" />
    <group position={[0,0,.94]} rotation={[.27,.19,0]}>
      {[-1,1].flatMap(x => [-1,1].map(y => <group key={`${x}-${y}`} position={[x * .231, y * .231,0]} rotation={[y*.165,-x*.16,0]}>
        <Cable points={[[0,0,0],[-x*.234,-y*.234,-.142],[0,0,-.204]]} color="#9a9e96" radius={.014} />
        {!(damaged && x === 1 && y === 1) && <mesh geometry={dishSurface}>
          <meshStandardMaterial color="#bbbbac" {...finishFor('alloy')} side={DoubleSide} />
        </mesh>}
        <Tube at={[0,0,.087]} radius={.014} length={.175} turn={[halfPi,0,0]} color="#95958b" finish="alloy" />
      </group>))}
    </group>
  </group>
}

export function SounderAntenna({ deployed }: { deployed: boolean }) {
  return <group position={[0,-6.38,1.906]}>
    <Plate at={[0,0,0]} size={[.456,.247,.16]} color={silver} finish="alloy" radius={.028} />
    {deployed && <>
      {[1,-1].map(side => <Tube key={side} at={[side*6.1,0,.082]} radius={.022} length={12.19} turn={[0,0,halfPi]} color="#aaa698" finish="alloy" />)}
      <Tube at={[0,-.29,.614]} radius={.023} length={1.043} turn={[1.155,0,0]} color={dull} finish="alloy" />
      {[.57,.92,1.27].map((z,index) => <Tube key={z} at={[0,-.38,z]} radius={.013} length={1.05-index*.161} turn={[0,0,halfPi]} color={silver} finish="alloy" />)}
    </>}
  </group>
}
