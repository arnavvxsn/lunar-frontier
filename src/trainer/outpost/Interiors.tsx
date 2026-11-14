import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { Cable, Display, Fittings, Hatch, Plant } from './hardware'
import { Block, Decal, MissionBadge, Plate, Tube } from './models'
import type { Room } from './helmet'

const wall = '#abb1a7'
const frame = '#5c6b6a'
const amber = '#dfa966'
const led = '#9cdbc8'
const bays = [-2.28, -1.36, -.44, .48, 1.4, 2.32]

export function CabinShell({ room, accent }: { room: Room; accent: string }) {
  const lander = room === 'lander'
  const front = lander ? -3.04 : -3.1
  const rear = -front
  return <>
    <Plate at={[0, -.082, 0]} size={[5.86, .15, 6.18]} color="#484e4c" finish="alloy" />
    <Plate at={[0, 2.97, 0]} size={[5.9, .15, 6.2]} color="#596362" />
    <Plate at={[0, 1.45, front]} size={[5.8, 2.95, .16]} color="#797e73" />
    <Plate at={[0, 1.45, rear]} size={[5.8, 2.95, .16]} color="#858b81" />
    {room==='habitat' && [-1.45,1.45].map(x=><group key={x} position={[x,2.17,rear-.115]} rotation={[0,Math.PI,0]}>
      <Plate at={[0,0,0]} size={[.75,.49,.12]} color="#5c747a" finish="alloy" radius={.045}/>
      <Plate at={[0,0,.068]} size={[.62,.36,.03]} color="#0a1b24" radius={.029} />
      <Block at={[0,-.104,.09]} size={[.56,.045,.009]} color="#a2a7a2" />
      <Block at={[.05,-.13,.1]} size={[.53,.026,.011]} color="#566068" />
    </group>)}
    <Plate at={[0, 1.28, rear - .13]} size={[1.68, 2.52, .2]} color="#536561" radius={.098} />
    <Plate at={[0, 1.19, rear - .24]} size={[1.39, 2.24, .12]} color="#778779" radius={.085} />
    <Plate at={[0, .069, rear - .33]} size={[1.52, .067, .41]} color="#b19a6a" finish="alloy" />
    <group rotation={[0, Math.PI, 0]} position={[0, 1.19, rear - .32]}>
      <Decal at={[0, .93, .009]} title="AIRLOCK" size={[.78, .228]} accent="#405c52" />
      <Tube at={[0, .08, 0]} radius={.27} length={.075} color="#495953" turn={[Math.PI / 2, 0, 0]} finish="alloy" />
      <Tube at={[0, .08, .044]} radius={.095} length={.065} color="#899a90" turn={[Math.PI / 2, 0, 0]} />
      <Fittings color="#adbaaa" pieces={[.45, -.45].map(x => ({ at: [x * .28, .08, .045], size: [.2, .051, .066] }))} />
    </group>
    <MissionBadge at={[.58,2.51,rear-.29]} turn={[0,Math.PI,0]} size={.33} />
    <Block at={[0, 2.67, rear - .16]} size={[1.37, .051, .079]} color={led} glow={led} />
    {[-1, 1].map(side => <group key={side}>
      <Plate at={[side * 2.94, 1.46, 0]} size={[.17, 2.93, 6.12]} color={wall} />
      <Plate at={[side * 2.69, 2.62, 0]} size={[.12, .7, 6.08]} color={frame} turn={[0, 0, side * .61]} />
      <Plate at={[side * 2.84, .27, 0]} size={[.29, .53, 6.15]} color="#526061" />
      <Cable points={[[side * 2.63, 2.37, -2.93], [side * 2.61, 2.42, -1.43], [side * 2.61, 2.42, 1.65], [side * 2.31, 2.38, 2.87]]} radius={.047} color="#a68957" />
      <Cable points={[[side * 2.64, 2.31, -2.93], [side * 2.62, 2.34, -1.43], [side * 2.62, 2.34, 1.65], [side * 2.41, 2.29, 2.9]]} radius={.022} color="#384d4b" />
      <Fittings pieces={bays.flatMap((z, i) => [
        { at: [side * 2.817, 1.4, z], size: [.13, 2.45, .083], color: '#71817a' },
        { at: [side * 2.772, .95, z], size: [.054, .111, .179], color: '#a0a497' },
        { at: [side * 2.772, 1.86, z], size: [.054, .111, .179], color: '#a0a497' },
        { at: [side * 2.617, 2.41, z], size: [.122, .111, .073], color: '#828676' },
        { at: [side * 1.28, .01, z], size: [.061, .015, .71], color: i % 3 === 0 ? '#8d917d' : '#aa8e53' },
      ])} />
      {[-1.78, 0, 1.78].map(z => <group key={z}>
        <Plate at={[side * 1.73, 2.853, z]} size={[.34, .102, 1.29]} color="#405153" />
        <Block at={[side * 1.73, 2.794, z]} size={[.24, .035, 1.11]} color={accent} glow={accent} />
      </group>)}
    </group>)}
    <Fittings pieces={Array.from({ length: 14 }, (_, i) => ({ at: [0, .007, -2.91 + i * .443], size: [2.44, .019, .031], color: '#282f2e' }))} />
  </>
}

function Bunks() {
  return <group position={[-2.15, 0, -.09]}>
    <Plate at={[-.39, 1.38, 0]} size={[.15, 2.49, 2.84]} color="#708781" />
    {[.61, 1.54].map(y => <group key={y} position={[0, y, 0]}>
      <Plate at={[0, 0, 0]} size={[1.1, .17, 2.62]} color="#3e5352" />
      <Plate at={[0, .127, 0]} size={[.92, .179, 2.48]} color="#a8aa8f" radius={.076} finish="fabric" />
      <Plate at={[-.035, .269, -.914]} size={[.73, .116, .46]} color="#d6cdb1" radius={.064} finish="fabric" />
      <Plate at={[.015, .233, .32]} size={[.89, .089, 1.48]} color={y > 1 ? '#678283' : '#778663'} finish="fabric" />
      <Block at={[.515, .149, .53]} size={[.044, .24, .027]} color="#b09b70" />
      <Block at={[.515, .149, -.37]} size={[.044, .24, .027]} color="#b09b70" />
    </group>)}
    <Tube at={[.522, 1.029, .801]} radius={.031} length={1.92} color="#acac9a" />
    <Tube at={[.522, 1.029, 1.216]} radius={.031} length={1.92} color="#acac9a" />
    <Fittings pieces={Array.from({ length: 6 }, (_, i) => ({ at: [.522, .3 + i * .29, 1.008], size: [.065, .037, .42], color: '#acac9a' }))} />
  </group>
}

function HabitatEquipment() {
  return <>
    <Bunks />
    <group position={[2.15, 0, .24]}>
      <Plate at={[0, .48, 0]} size={[1.12, .92, 2.59]} color="#648782" />
      <Plate at={[0, .98, 0]} size={[1.14, .129, 2.66]} color="#adab97" finish="alloy" />
      {[-.86, 0, .86].map(z => <Hatch key={z} at={[-.588, .49, z]} size={[.79, .73]} turn={[0, -Math.PI / 2, 0]} color="#6f8880" />)}
      <Plate at={[.12, 1.155, -.77]} size={[.66, .193, .66]} color="#252f30" />
      <Tube at={[.12, 1.26, -.77]} radius={.239} length={.024} color="#4d6060" />
      <Tube at={[.124, 1.405, -.76]} radius={.158} length={.269} color="#838d81" finish="alloy" />
      <Cable points={[[.29, 1.295, -.76], [.42, 1.305, -.76], [.45, 1.477, -.76], [.29, 1.49, -.76]]} radius={.023} />
      <Plate at={[.18, 1.19, .49]} size={[.62, .311, .39]} color="#a2936d" finish="fabric" />
      <Decal at={[-.141, 1.185, .49]} turn={[0, -Math.PI / 2, 0]} title="RATIONS" size={[.27, .105]} />
      <Plate at={[.36, 1.949, .46]} size={[.53, .69, 1.64]} color="#536661" />
      <Hatch at={[.077, 1.949, .46]} size={[1.52, .55]} turn={[0, -Math.PI / 2, 0]} color="#899888" />
    </group>
    <Plate at={[0, 1.22, -2.91]} size={[2.54, 1.86, .23]} color="#485d5e" />
    <Display at={[-.44, 1.63, -2.785]} size={[1.36, .67]} label="ENVIRONMENT" value="CABIN NORMAL" />
    <Display at={[.7, 1.63, -2.785]} size={[.61, .67]} label="AIR CYCLE" value="SYSTEM OK" mode="grid" />
    <Hatch at={[.48, .91, -2.777]} size={[1.18, .56]} color="#758881" />
    <Decal at={[-1.79, 2.25, -2.951]} title="CREW QUARTERS" size={[1.09, .286]} accent="#426763" />
  </>
}

function Hydroponics() {
  return <>
    {[-1,1].map(x=><group key={x} position={[x*1.93,1.93,-2.97]}>
      <Plate at={[0,0,0]} size={[.86,.59,.12]} color="#75959a" radius={.053} finish="alloy" />
      <Plate at={[0,0,.068]} size={[.73,.46,.04]} color="#10242f" radius={.03} />
      <Block at={[0,-.137,.093]} size={[.65,.055,.013]} color="#7b8585" />
    </group>)}
    <Plate at={[0, 1.51, -2.9]} size={[2.52, 1.5, .22]} color="#425944" />
    <Display at={[-.5, 1.65, -2.779]} size={[1.12, .7]} label="NUTRIENT LOOP" value="RECIRCULATE" tint="#cfe79a" mode="grid" />
    <Display at={[.56, 1.65, -2.779]} size={[.83, .7]} label="GROW LIGHTS" value="SEED TO LEAF" tint="#e4aff2" />
    <Decal at={[0, 2.461, -2.994]} title="HYDROPONICS" size={[1.41, .301]} accent="#54734c" />
    {[-1, 1].map(side => <group key={side} position={[side * 2.11, 0, -.23]}>
      <Plate at={[side * .26, 1.16, 0]} size={[.27, 2.27, 3.84]} color="#667e68" />
      {[.71, 1.52].map((y, row) => <group key={y} position={[0, y, 0]}>
        <Plate at={[0, 0, 0]} size={[1.07, .14, 3.8]} color="#45615b" />
        <Plate at={[0, -.079, 0]} size={[1.03, .051, 3.7]} color="#dec4ef" />
        <Block at={[-side * .403, -.113, 0]} size={[.052, .025, 3.62]} color="#e6b6ef" glow="#dc95f2" />
        <Cable points={[[side * .424, .124, 1.87], [side * .4, .14, .92], [side * .4, .14, -.92], [side * .53, .18, -1.87]]} radius={.032} color="#82a98a" />
        {Array.from({ length: 6 }, (_, i) => <group key={i} position={[0, .101, (i - 2.5) * .585]}>
          <Plate at={[0, 0, 0]} size={[.82, .117, .525]} color="#5b6b53" radius={.031} />
          <Plant at={[-.19, .063, .027]} seed={i + row} scale={.81} />
          <Plant at={[.19, .063, -.036]} seed={i * 2 + row} scale={.89} />
        </group>)}
      </group>)}
      <Plate at={[0, 2.257, 0]} size={[1.04, .12, 3.8]} color="#6c8271" />
      <Block at={[-side * .374, 2.176, 0]} size={[.072, .042, 3.62]} color="#ebc7f3" glow="#e4a7fa" />
    </group>)}
  </>
}

export function LivingModule({ room, paused, reduced }: { room: 'habitat' | 'greenhouse'; paused: boolean; reduced: boolean }) {
  const fan = useRef<Group>(null)
  const plants = room === 'greenhouse'
  useFrame((_, delta) => { if (fan.current && !paused && !reduced) fan.current.rotation.z += Math.min(delta, .06) * 3 })
  return <group>
    <ambientLight intensity={.69} />
    <pointLight position={[0, 2.65, .97]} intensity={19} color={plants ? '#e6bddf' : '#ffe4be'} />
    <pointLight position={[0, 2.55, -1.74]} intensity={14} color={plants ? '#ffe4ef' : '#c5ece6'} />
    <CabinShell room={room} accent={plants ? '#e0b9ec' : '#caf0e5'} />
    {plants ? <Hydroponics /> : <HabitatEquipment />}
    <Tube at={[1.74, 2.125, -2.923]} radius={.32} length={.108} turn={[Math.PI / 2, 0, 0]} color="#354c4c" />
    <group ref={fan} position={[1.74, 2.125, -2.849]}>
      <Fittings pieces={Array.from({ length: 7 }, (_, i) => {
        const angle = i * Math.PI * 2 / 7
        return { at: [.15 * Math.cos(angle), .15 * Math.sin(angle), 0], size: [.212, .073, .026], turn: [0, .24, angle + .43], color: '#859d97' }
      })} />
      <Tube at={[0, 0, .028]} radius={.067} length={.039} turn={[Math.PI / 2, 0, 0]} color="#adb8ab" />
    </group>
    <Decal at={[1.74, 1.695, -2.954]} title="AIR RETURN" size={[.53, .12]} />
  </group>
}

export function CockpitEquipment({ ready }: { ready: boolean }) {
  const light = ready ? led : amber
  return <>
    {[-1, 1].map(side => <group key={side}>
      <Plate at={[side * 2.02, .54, 1.85]} size={[.81, .21, .92]} color="#616a64" finish="alloy" />
      <Plate at={[side * 2.04, .706, 1.85]} size={[.72, .18, .77]} color="#525e5d" finish="fabric" />
      <Plate at={[side * 2.085, 1.128, 2.209]} size={[.72, .94, .21]} color="#536564" finish="fabric" turn={[-.15, 0, 0]} radius={.095} />
      <Fittings pieces={[-.22, .22].map(x => ({ at: [side * 2.085 + x, 1.211, 2.067], size: [.092, .65, .036], turn: [-.15, 0, .06 * x], color: '#af996f' }))} />
      <Plate at={[side * 1.65, 1.013, 1.838]} size={[.092, .091, .56]} color="#727c70" />
      <Plate at={[side * 2.18, 1.235, -.68]} size={[.77, .73, 2.08]} color="#535e5e" />
      <Plate at={[side * 2.15, 1.646, -.68]} size={[.84, .152, 2.18]} color="#394a4d" turn={[0, 0, side * .15]} />
      <Display at={[side * 2.12, 1.735, -.98]} turn={[-Math.PI / 2, 0, side * .15]} size={[.57, .41]} mode={side > 0 ? 'scope' : 'grid'} label={side > 0 ? 'NAVIGATION' : 'DESCENT'} value={side > 0 ? 'SITE LOCK' : 'STANDBY'} tint={light} />
      <Fittings pieces={Array.from({ length: 16 }, (_, i) => ({ at: [side * 2.14 + (i % 4 - 1.5) * .13, 1.741, -.18 + Math.floor(i / 4) * .107], size: [.073, .028, .061], color: i % 5 ? '#a0aa95' : '#bf8951' }))} />
      <Hatch at={[side * 1.769, 1.259, -.67]} size={[1.58, .51]} turn={[0, -side * Math.PI / 2, 0]} color="#78887d" />
      <Cable points={[[side * 1.77, .947, -.09], [side * 1.75, .783, -.71], [side * 1.84, .755, -1.49], [side * 2.37, .79, -2.96]]} radius={.042} color="#8a704e" />
      <Display at={[side * 1.053, 1.61, -2.389]} size={[.41, .23]} label={side > 0 ? 'CABIN' : 'FLIGHT COMMS'} value={ready ? 'BUS ONLINE' : 'RESERVE'} tint={light} />
    </group>)}
    <Plate at={[0, 2.74, -2.11]} size={[1.49, .144, .7]} color="#404f50" />
    <Fittings pieces={Array.from({ length: 22 }, (_, i) => ({ at: [(i % 11 - 5) * .12, 2.657, -1.947 - Math.floor(i / 11) * .271], size: [.06, .027, .075], color: i % 5 === 0 ? '#e6b464' : '#b0baaa' }))} />
  </>
}
