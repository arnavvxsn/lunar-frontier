import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils } from 'three'
import type { Group } from 'three'
import { Astronaut, Block, Decal, Plate, Tube } from '../../outpost/models'
import { Cable, Fittings } from '../../outpost/hardware'
import { Earth } from '../../outpost/HelmetScene'
import type { Position } from '../../outpost/views'
import { AntaresVehicle } from '../antares/AntaresVehicle'
import type { WorldProps } from '../types'
import { AnalogMeter, Flag, GeologyStation, MET, RestGear } from './Equipment'
import { HistoricalRover } from './RovingVehicle'
import { ApolloTerrain } from './Terrain'
import { RoverTracks } from './Tracks'
import { airlock, antaresTilt, coreSite, elbowSample, elbowStop, metPark, onFraMauro, onHadley, roverGround, roverPark, saddle } from './sites'

const turn = Math.PI / 2
const cabinBase = 3.18
function SurfaceLight({site}: {site:'cone'|'rover'|'slope'}) {
  const tilted = site === 'slope'
  return <>
    <color attach="background" args={['#030508']}/>
    <ambientLight color="#c6c1b8" intensity={tilted?.43:.252}/>
    <hemisphereLight color="#f1e7d5" groundColor="#525559" intensity={tilted?.54:.45}/>
    <directionalLight position={site==='rover'?[-24,12,18]:[-35,11,18]} intensity={3.35} color="#fff3d6"
      castShadow shadow-mapSize={[2048,2048]} shadow-bias={-.00019} shadow-normalBias={.027}
      shadow-camera-left={-27} shadow-camera-right={25} shadow-camera-top={34} shadow-camera-bottom={-37} shadow-camera-far={130}/>
    <Earth position={site==='rover'?[-68,260,-108]:[66,288,-68]} width={12.2}/>
  </>
}

function SlopeIndicators({values,at,reduced}: {values:Record<string,number>;at:Position;reduced:boolean}) {
  const bubble=useRef<Group>(null)
  const read=Boolean(values.cabinAttitude)
  useFrame((_,dt)=>{
    if(bubble.current)bubble.current.position.x=MathUtils.damp(bubble.current.position.x,read?-.07:.02,4.3,dt)
  })
  const safe=Boolean(values.cabinPressure), prepared=Boolean(values.cabinRest)
  return <group position={at}>
    <Plate at={[.277,1.092,.842]} size={[.29,.231,.062]} color="#61665d" finish="paint" radius={.011}/>
    <Plate at={[.277,1.112,.799]} size={[.231,.068,.017]} color="#363935" finish="alloy" radius={.008}/>
    <Plate at={[.278,1.115,.785]} size={[.209,.034,.017]} color="#777158" finish="paint" radius={.006}/>
    <Fittings pieces={Array.from({length:7},(_,i)=>({at:[.20+i*.026,1.117,.772],size:[.008, .024,.007],color:i===3?'#ded4ba':'#aaa583'}))}/>
    <group ref={bubble}><Block at={[.282,1.115,.762]} size={[.016,.017,.009]} color="#f2d7a2" glow="#d39852"/></group>
    <Decal at={[.277,1.026,.796]} size={[.202,.042]} title="ATTITUDE" subtitle={read?'7° RIGHT':'CHECK ROLL'} accent="#625542" branded={false} turn={[0,Math.PI,0]}/>
    <Plate at={[-.268,1.081,.866]} size={[.278,.203,.095]} color="#4f5a56" finish="alloy" radius={.013}/>
    <AnalogMeter at={[-.267,1.081,.814]} size={[.211,.143]} turn={[0,Math.PI,0]} label="CABIN PRESS" needle={.53}/>
    <Block at={[-.271,1.178,.812]} size={[.052,.023,.016]} color={safe?'#b4cc91':'#a08561'} glow={safe?'#92ba68':undefined}/>
    <group position={[-.68,1.13,-.60]} rotation={[0,turn,0]}>
      <Block at={[0,0,.02]} size={[.22,.164,.048]} color="#414b46"/>
      <Block at={[0,.037,.051]} size={[.12,.021,.017]} color={prepared?'#b7d59a':'#d2ae7b'} glow={prepared?'#8ab575':'#cf8a4b'}/>
      <Fittings pieces={[-.072,-.022,.028,.078].map(x=>({at:[x,-.042,.051],size:[.027,.026,.026],color:'#afaa93'}))}/>
    </group>
    <RestGear open={prepared} secure={Boolean(values.cabinLockers)} at={[.0,0,-.71]} reduced={reduced}/>
  </group>
}

function LandingEquipment({rover=false,slope=false}: {rover?:boolean;slope?:boolean}) {
  const at = rover?onHadley:onFraMauro
  return <>
    {!slope&&<Flag at={at(-5.12,3.38)}/>}
    <group position={at(rover?-4.75:-5.9,1.04)}>
      {[-1,1].map(side=><Tube key={side} at={[side*.169,.309,0]} radius={.016} length={.68} color="#a6a89c" turn={[.25,0,.37*side]} finish="alloy"/>)}
      <Tube at={[0,.29,.126]} radius={.013} length={.65} color="#a6a89c" turn={[-.36,0,0]} finish="alloy"/>
      <Plate at={[0,.656,0]} size={[.29,.169,.184]} color="#b7b5a6" finish="alloy" radius={.016}/>
      <Tube at={[0,.658,-.112]} radius={.067} length={.095} color="#4c5351" turn={[turn,0,0]} finish="alloy"/>
      <Tube at={[0,.658,-.168]} radius={.04} length={.014} color="#254044" turn={[turn,0,0]}/>
      <Cable points={[[.11,.581,.07],[.09,.32,.16],[.19,.13,.34],[.21,.031,.45]]} radius={.012} color="#54554d"/>
    </group>
  </>
}

export function ConeWorld({stage,phase,values,rig,reduced}: WorldProps) {
  const packing=Boolean(values.met)
  const cart=stage===0?onFraMauro(metPark.x,metPark.z):onFraMauro(6.63,-26.38)
  return <>
    <SurfaceLight site="cone"/>
    <ApolloTerrain site="cone"/>
    <group rotation={[0,0,-antaresTilt]}><AntaresVehicle/></group>
    <LandingEquipment />
    <MET at={cart} inUse={packing} towed={phase==='play'&&packing&&!values.returnAntares} rig={rig} reduced={reduced}/>
    <GeologyStation at={onFraMauro(coreSite.x,coreSite.z)} sampled={!!values.core}/>
    <GeologyStation at={onFraMauro(saddle.x,saddle.z)} sampled={!!values.saddleRock} saddle/>
    {values.returnAntares===1&&<pointLight position={onFraMauro(airlock.x,airlock.z,2.2)} color="#fff0c7" intensity={16} distance={5.2}/>}
  </>
}

export function SlopeWorld({phase,values,reduced}: WorldProps) {
  const rest=Boolean(values.cabinLights)
  const cabinPivot:Position=[-Math.sin(antaresTilt)*cabinBase,-Math.cos(antaresTilt)*cabinBase,0]
  return <>
    <SurfaceLight site="slope"/>
    <group position={[0,-cabinBase,0]}><ApolloTerrain site="slope"/></group>
    <group position={[0,-cabinBase,0]}><LandingEquipment slope/></group>
    <group position={cabinPivot}>
      <group rotation={[0,0,-antaresTilt]}>
        <AntaresVehicle interior cabinProps={<>
          <pointLight position={[-.49,1.95,-.68]} color={rest?'#dba16a':'#ffdeb8'} intensity={rest?4.1:10} distance={4.6}/>
          <pointLight position={[.59,1.56,.61]} color="#abad9f" intensity={rest?.55:4.9} distance={3.45}/>
          <SlopeIndicators values={values} at={[0,0,0]} reduced={reduced}/>
          {phase==='ending'&&<pointLight position={[0,1.62,2.4]} color="#ffd19b" intensity={3.75} distance={3.7}/>}
        </>}/>
      </group>
    </group>
  </>
}

function Passenger({rig,reduced}: Pick<WorldProps,'rig'|'reduced'>) {
  const seated = useRef<Group>(null)
  const torso = useRef<Group>(null)
  useFrame(({clock})=>{
    if(!seated.current)return
    const state=rig.current
    const x = state.x + .403 * Math.cos(state.yaw) + .40 * Math.sin(state.yaw)
    const z = state.z - .403 * Math.sin(state.yaw) + .40 * Math.cos(state.yaw)
    seated.current.position.set(x,roverGround(x,z)-.085,z)
    seated.current.rotation.set(state.pitch,state.yaw + Math.PI,state.roll,'YXZ')
    if(torso.current&&!reduced)torso.current.rotation.y = Math.sin(clock.elapsedTime*.95)*.12
  })
  return <group ref={seated} scale={.97}>
    <Astronaut index={1} seated fictionalMarks={false} late surname="Irwin" rig={(joint,part)=>{if(joint===0)torso.current=part}}/>
  </group>
}

export function HadleyWorld(props: WorldProps) {
  const {stage,phase,values,rig,reduced}=props
  const active=stage===1||stage===3
  const park=stage===0?roverPark:onHadley(elbowStop.x,elbowStop.z)
  return <>
    <SurfaceLight site="rover"/>
    <ApolloTerrain site="rover" />
    <RoverTracks {...props}/>
    <group rotation={[.07,0,.055]}><AntaresVehicle name="FALCON"/></group>
    <LandingEquipment rover/>
    <HistoricalRover rig={rig} values={values} reduced={reduced} active={active} park={park}/>
    {active&&phase!=='report'&&<Passenger rig={rig} reduced={reduced}/>}
    <GeologyStation at={onHadley(elbowSample.x,elbowSample.z)} sampled={!!values.elbowSample} basalt/>
  </>
}
