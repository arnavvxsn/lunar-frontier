import { useEffect, useMemo, useRef } from 'react'
import type { MutableRefObject, ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Stars } from '@react-three/drei'
import { AdditiveBlending, BufferAttribute, CanvasTexture, DoubleSide, MathUtils, SRGBColorSpace } from 'three'
import type { Group, Mesh } from 'three'
import { Astronaut, Block, Decal, Plate, Rover, Tube } from '../outpost/models'
import { Cable, Display, Fittings, Hatch } from '../outpost/hardware'
import { poseCrew, startWalk, walkTo } from '../outpost/crewMotion'
import { Earth } from '../outpost/HelmetScene'
import { random, regolithMaps } from '../outpost/materials'
import type { Position } from '../outpost/views'
import type { WeatherId } from '../weather/archive'
import type { Run } from './flightModel'
import { done, setting, signalPosition } from './flightModel'
import type { Fixture } from './playbook'

export type Travel = 'opening' | 'field' | 'middle' | 'ending' | 'complete'
const quarter = Math.PI / 2
const steel = '#596b74'
const white = '#cad8d4'
const ink = '#273840'
const bronze = '#ac8667'
const old = (id: WeatherId) => id === 'carrington'
const city = (id: WeatherId) => id === 'quebec' || id === 'gannon'
const orbit = (id: WeatherId) => !old(id) && !city(id) && id !== 'apollo'
const missionProfiles: Record<WeatherId,{ color:string; title:string }> = {
  carrington: {color:'#715342',title:'SOLAR OBSERVATORY'},
  apollo: {color:'#9bab9d',title:'LUNAR SHELTER'},
  quebec: {color:'#6c8891',title:'GRID CONTROL'},
  march91: {color:'#8b849b',title:'CRRES DETECTOR'},
  halloween: {color:'#81786a',title:'SATELLITE OPERATIONS'},
  stereo: {color:'#9eaba4',title:'STEREO-A FLIGHT DECK'},
  september: {color:'#9b9184',title:'SOLAR OBSERVATION'},
  crossworld: {color:'#6f9498',title:'RELAY STATION'},
  gannon: {color:'#75898d',title:'STORM TRACKING'},
}
const panelRuns = [-2.45, -1.46, -.48, .5, 1.49, 2.47]
const wallSide = [-1, 1] as const

export function ArchiveWorld({ id, accent, phase, stage, supportsMotion, run, children }: {
  id: WeatherId; accent: string; phase: Travel; stage: number; supportsMotion: boolean; run: Run; children: ReactNode
}) {
  const historic = old(id), lunar = id === 'apollo'
  const casing = missionProfiles[id].color
  const trim = historic ? '#c6a170' : '#8399a2'
  const glass = historic ? '#d3bfa1' : '#a4cbd2'
  const light = historic ? '#ffcc87' : id === 'halloween' ? '#f8cbab' : '#c8f3f1'
  const door = useRef<Group>(null)
  const station = orbit(id)

  useFrame((_, dt) => {
    if (!door.current) return
    const raised = id === 'apollo' ? run.values.seal !== 1 : phase !== 'field'
    const target = raised ? 1.92 : 0
    door.current.position.y = supportsMotion ? MathUtils.damp(door.current.position.y, target, 4.5, dt) : target
  })

  return <>
    <color attach="background" args={[historic ? '#131c24' : '#070e1b']} />
    <ambientLight intensity={historic ? .85 : .84} />
    <hemisphereLight color="#c5e6ff" groundColor="#676063" intensity={1.05}/>
    <directionalLight position={[6,8,6]} color={historic ? '#ffd197' : '#f8e8d4'} intensity={3.15} castShadow
      shadow-mapSize={[1024,1024]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9}
      shadow-camera-bottom={-9} shadow-camera-near={1} shadow-camera-far={35} shadow-normalBias={.035}/>
    <pointLight position={[0,2.65,.78]} intensity={9} distance={6.5} color={light}/>
    <pointLight position={[0,2.31,-2.37]} intensity={6.2} distance={6} color={accent}/>
    <Stars radius={52} depth={17} count={410} factor={2.1} fade speed={0}/>
    <Exterior id={id} phase={phase} run={run} accent={accent} motion={supportsMotion}/>
    <group>
      <ExteriorStructure id={id} accent={accent} casing={casing}/>
      <Plate at={[0,-.085,0]} size={[6.34,.17,6.34]} color={historic ? '#5d493d' : '#56666c'} finish={historic ? 'paint' : 'alloy'}/>
      <Plate at={[0,3.15,.15]} size={[6.49,.23,6.43]} color={casing} finish="alloy"/>
      <Plate at={[0,3.29,-.12]} size={[6.1,.13,6.04]} color={trim} finish="alloy"/>
      <Plate at={[0,.10,3.55]} size={[3.65,.19,1.39]} color={steel} finish="alloy"/>
      <Plate at={[0,.039,0]} size={[3.4,.056,5.95]} color={historic ? '#7f695b' : '#54676d'} finish={historic ? 'paint' : 'rubber'}/>
      <Fittings pieces={Array.from({length:18},(_,i)=>({at:[0,.071,-2.68+i*.309],size:[3.18,.018,.034],color:historic?'#4b3c33':'#6a797a'}))}/>
      {station && <FloorWindows accent={accent}/>}
      {wallSide.map(side=><group key={side}>
        <Plate at={[side*3.13,1.53,0]} size={[.19,3.16,6.48]} color={casing} finish="alloy"/>
        <Plate at={[side*2.95,1.57,-1.63]} size={[.15,1.76,1.82]} color={trim} finish="alloy" radius={.05}/>
        <Hatch at={[side*2.85,1.48,-1.64]} size={[1.51,1.63]} turn={[0,-side*quarter,0]} color={casing}/>
        <Plate at={[side*3.28,1.17,.84]} size={[.15,.76,2.86]} color="#405962" finish="alloy"/>
        <Fittings pieces={Array.from({length:12},(_,i)=>({
          at:[side*3.37,1.15,-.38+i*.219],size:[.05,.46,.047],color:i%3?'#6b8287':'#9f9279',
        }))}/>
        <Plate at={[side*3.02,.218,0]} size={[.095,.39,6.16]} color={trim} finish="alloy"/>
        <Plate at={[side*2.995,2.74,0]} size={[.18,.35,6.12]} color={trim} finish="alloy"/>
        <Plate at={[side*2.956,2.991,0]} size={[.26,.20,6.12]} color={trim} turn={[0,0,side*.50]} finish="alloy"/>
        <Cable points={[[side*2.93,2.44,-2.93],[side*2.93,2.43,-1.11],[side*2.93,2.47,1.37],[side*2.93,2.44,2.83]]} radius={.034} color={historic?'#a28968':'#967c59'}/>
        <Fittings pieces={panelRuns.flatMap((z,i)=>[
          {at:[side*3.015,1.48,z],size:[.114,2.58,.095],color:trim},
          {at:[side*2.956,2.43,z],size:[.11,.12,.14],color:ink},
          {at:[side*3.24,1.45,z],size:[.11,2.65,.093],color:i%2 ? trim : casing},
        ])}/>
        <Plate at={[side*1.88,2.997,-.21]} size={[.18,.083,4.8]} color={steel}/>
        <Block at={[side*1.88,2.951,-.21]} size={[.097,.021,4.59]} color={light} glow={light}/>
        <Plate at={[side*2.59,.78,1.33]} size={[.73,1.45,1.32]} color={historic?'#544032':'#687b80'} finish={historic?'paint':'alloy'}/>
        <Hatch at={[side*2.215,.88,1.33]} turn={[0,-side*quarter,0]} size={[1.03,.95]} color={historic?'#78604a':'#8c9fa2'}/>
        <Decal at={[side*2.201,1.225,1.89]} turn={[0,-side*quarter,0]} size={[.62,.16]} title={historic?'EQUIPMENT':'MAINTENANCE'} subtitle={historic?'OBSERVATORY':'ARCHIVE EXERCISE'} branded={false}/>
        <Plate at={[side*2.31,1.51,3.21]} size={[1.77,3.07,.21]} color={casing} finish="alloy"/>
        <Plate at={[side*1.41,1.43,3.16]} size={[.144,2.94,.222]} color={ink} finish="alloy"/>
        <Block at={[side*1.32,1.46,3.07]} size={[.034,2.75,.047]} color={accent} glow={accent}/>
        <Plate at={[side*2.52,1.98,-3.18]} size={[1.35,2.44,.21]} color={casing} finish="alloy"/>
        <Plate at={[side*1.74,1.89,-3.169]} size={[.10,1.37,.22]} color={trim} finish="alloy"/>
      </group>)}
      <Plate at={[0,2.81,3.20]} size={[2.85,.47,.21]} color={casing} finish="alloy"/>
      <group ref={door}>
        <Plate at={[0,1.29,3.24]} size={[2.75,2.60,.13]} color={historic?'#795f4e':'#707f84'} finish="alloy"/>
        <Fittings pieces={[-.93,-.47,0,.47,.93].map(x=>({at:[x,1.31,3.163],size:[.12,2.25,.036],color:trim}))}/>
        <Decal at={[0,1.93,3.162]} turn={[0,Math.PI,0]} size={[1.03,.257]} title={lunar?'PRESSURE HATCH':'ACCESS'} subtitle={lunar?'SIMULATED SHELTER':'OPERATIONS'} branded={false}/>
      </group>
      {lunar && <Block at={[1.56,2.09,3.328]} size={[.161,.14,.039]} color={run.values.seal?'#9bebb1':'#eea170'} glow={run.values.seal?'#59d69a':'#e5804d'}/>}
      <Plate at={[0,.44,-3.19]} size={[4,.93,.179]} color={casing} finish="alloy"/>
      <Plate at={[0,2.76,-3.19]} size={[4,.73,.19]} color={casing} finish="alloy"/>
      {[-1.71,-.59,.59,1.71].map(x=><Plate key={x} at={[x,1.67,-3.16]} size={[.094,1.45,.181]} color={trim} finish="alloy"/>)}
      <mesh position={[0,1.69,-3.143]}>
        <planeGeometry args={[3.42,1.31]}/>
        <meshPhysicalMaterial side={DoubleSide} transparent opacity={.19} depthWrite={false} color={glass} roughness={.25} clearcoat={.8}/>
      </mesh>
      <Decal at={[0,2.69,-3.08]} size={[1.91,.21]} title={missionProfiles[id].title} subtitle={lunar?'TRAINING SIMULATION':'HISTORICAL RECONSTRUCTION'} branded={false}/>
      <Plate at={[0,.36,-1.55]} size={[5.48,.69,1.09]} color={historic?'#544536':'#40515a'} finish="alloy"/>
      <Plate at={[0,.73,-1.55]} size={[5.61,.11,1.21]} color={historic?'#a4825a':'#758e94'} finish="alloy"/>
      <Fittings pieces={Array.from({length:12},(_,i)=>({at:[(i-5.5)*.41,.48,-.991],size:[.27,.041,.026],color:trim}))}/>
      <Block at={[0,.142,-.991]} size={[4.89,.036,.027]} color={accent} glow={accent}/>
      <SetDressing id={id} accent={accent} stage={stage} run={run} phase={phase} motion={supportsMotion}/>
      {id !== 'apollo' && <InstrumentBays id={id} accent={accent} run={run}/>}
      {children}
    </group>
  </>
}

function Exterior({ id, phase, run, motion, accent }: { id: WeatherId; phase: Travel; run: Run; motion: boolean; accent: string }) {
  const surface = id === 'apollo' || id === 'carrington' || city(id)
  const maps=useMemo(()=>regolithMaps(),[])
  useEffect(()=>()=>{maps.diffuse.dispose();maps.relief.dispose()},[maps])
  const blackout = id === 'quebec' && phase !== 'opening' && phase !== 'ending' && phase !== 'complete' && run.values.restore !== 1
  return <>
    <fog attach="fog" args={[id==='carrington'?'#1a2535':'#0d1e2d',19,surface?62:85]}/>
    {surface && <mesh rotation={[-quarter,0,0]} position={[0,-.195,0]} receiveShadow>
      <planeGeometry args={[140,140]} />
      <meshStandardMaterial color={id === 'apollo' ? '#989a91' : city(id) ? '#33444f' : '#495447'} map={maps.diffuse} bumpMap={maps.relief} bumpScale={.045} roughness={1} />
    </mesh>}
    {id === 'apollo' && <LunarSite phase={phase} motion={motion} run={run}/>}
    {id === 'carrington' && <ObservatoryYard phase={phase} accent={accent} motion={motion}/>}
    {city(id) && <Cityscape blackout={blackout} opening={phase==='opening'} storm={id === 'gannon'} motion={motion}/>}
    {orbit(id) && <OrbitalSet id={id} phase={phase} motion={motion} accent={accent} run={run}/>}
  </>
}

function ObservatoryYard({ phase, accent, motion }: { phase: Travel; accent: string; motion: boolean }) {
  const disk = useRef<Group>(null)
  useFrame(({clock}) => { if(motion && disk.current) disk.current.rotation.y=Math.sin(clock.elapsedTime*.16)*.18 })
  return <>
    <group position={[1.8,1.06,-5.49]}>
      <Plate at={[0,0,0]} size={[1.02,2.31,.87]} color="#635043" finish="alloy"/>
      <Tube at={[0,.81,0]} radius={.42} length={1.13} color="#8c6f4c" finish="alloy"/>
      <group ref={disk} position={[0,1.39,0]} rotation={[.31,-.28,.28]}>
        <Tube at={[0,.80,0]} radius={.23} length={1.91} color="#9b7849" finish="alloy"/>
        <Tube at={[0,1.68,0]} radius={.36} length={.16} color="#c5a26d" finish="alloy"/>
        <Tube at={[0,1.77,0]} radius={.26} length={.043} color="#233b53"/>
      </group>
      <Decal at={[0,.13,.475]} size={[.67,.19]} title="SOLAR PROJECTOR" subtitle="1859 RECONSTRUCTION" branded={false}/>
    </group>
    {[-4.1,4.1].map(x=><group key={x}>
      <Tube at={[x,1.42,-7.8]} radius={.112} length={2.96} color="#604839" finish="paint"/>
      <Block at={[x,2.44,-7.8]} size={[1.06,.097,.095]} color="#785b40"/>
      <Cable points={[[x-.40,2.48,-7.8],[x-.38,2.12,-12],[x-.39,2.1,-18],[x-.41,2.51,-24]]} radius={.014}/>
    </group>)}
    <group position={[-3.6,3.2,-19]}>
      {phase === 'ending' || phase === 'complete' ? <Aurora color="#d78bd1" motion={motion}/> : <Globe kind="sun" size={1.74}/>}
    </group>
    {phase==='middle' && <PulseRings at={[1.6,2.74,-8.14]} accent={accent} motion={motion}/>}
  </>
}

function Cityscape({ blackout, opening, storm, motion }: { blackout: boolean; opening: boolean; storm: boolean; motion: boolean }) {
  const skyline=useMemo(()=>{
    const rnd=random(613)
    return Array.from({length:26},(_,i)=>({x:(i-12)*1.13,z:-11-i%4*2.12,h:.39+rnd()*4.22,w:.67+rnd()*.54}))
  },[])
  const windows = useMemo(()=>skyline.flatMap(({x,z,h,w},i)=>Array.from({length:Math.floor(h*3.3)},(_,j)=>({
    at:[x+(j%2-.5)*w*.43,.15+j*.245,z+.43] as Position,size:[.115,.129,.022] as Position,color:i%3?'#f4bf75':'#b6d9dc',
  }))),[skyline])
  const tripped = useRef<Group>(null)
  const lit = useRef<Group>(null)
  const remaining = useRef<Group>(null)
  const age = useRef(0)
  useEffect(()=>{age.current=0},[opening])
  useFrame((_,delta)=>{
    age.current+=Math.min(delta,.05)
    const goesDark=!storm&&opening&&age.current>2.15
    if(lit.current)lit.current.visible=!blackout&&!goesDark
    if(remaining.current)remaining.current.visible=blackout||goesDark
    if(tripped.current)tripped.current.visible=motion&&opening&&!storm&&age.current>1.7&&age.current<2.25
  })
  return <>
    <Fittings pieces={skyline.map(({x,z,h,w},i)=>({at:[x,h/2-.13,z],size:[w,h,.84],color:i%2?'#20303b':'#33434b'}))}/>
    <group ref={remaining} visible={blackout}><Fittings pieces={windows.filter((_,i)=>i%17===0)}/></group>
    <group ref={lit} visible={!blackout}><Fittings pieces={windows}/>
      <pointLight position={[0,1.4,-10]} intensity={18} distance={14} color="#efbb77"/>
    </group>
    {[-6,0,6].map((x)=><group key={x} position={[x,0,-7.8]}>
      {wallSide.map(side=><Tube key={side} at={[side*.34,1.29,0]} radius={.046} length={2.96} turn={[0,0,side*.26]} color="#75858a" finish="alloy"/>)}
      {[.56,1.14,1.77,2.38].map(y=><Block key={y} at={[0,y,0]} size={[1.22-y*.31,.047,.066]} color="#738690"/>)}
      <Block at={[0,2.76,0]} size={[1.43,.063,.073]} color="#899b9e"/>
      <Cable points={[[0,2.76,0],[1.6,2.43,-.035],[3.52,2.39,-.01],[6,2.76,0]]} radius={.021} color="#687a82"/>
    </group>)}
    <group ref={tripped} position={[.07,2.73,-7.7]} visible={false}>
      <pointLight color="#ffd483" intensity={35} distance={8}/>
      <PulseRings at={[0,.09,0]} accent="#ffce81" motion={motion}/>
    </group>
    {(storm || blackout) && <group position={[0,6.8,-20]}><Aurora color={storm?'#73e6a2':'#83a8e6'} motion={motion}/></group>}
  </>
}

function LunarSite({ phase, motion, run }: { phase: Travel; motion: boolean; run: Run }) {
  const crew = useRef<(Group|null)[]>([])
  const joints = useRef<(Group|null)[][]>([[], []])
  const walkers = useRef([startWalk(-3.9,5.5,1.5),startWalk(3.7,5.2,-.6)])
  useFrame(({clock},delta) => {
    walkers.current.forEach((walk,i)=>{
      const actor = crew.current[i]
      if (!actor) return
      const called = run.values[i===0?'ridge':'rover'] === 1 || phase === 'middle' || phase === 'ending'
      if(called && motion) walkTo(walk,i===0?-.55:.55,3.04,Math.PI,Math.min(.05,delta),1.45)
      actor.visible = !called || (run.values.seal !== 1 && walk.z > 3.14)
      actor.position.set(walk.x,.012+Math.abs(Math.sin(walk.phase))*walk.speed*.04,walk.z)
      actor.rotation.y=walk.yaw
      poseCrew(joints.current[i],walk,clock.elapsedTime,i,!motion)
    })
  })
  return <>
    <group position={[2.50,0,7.42]} rotation={[0,-.68,0]}><Rover powered/></group>
    <Earth position={[-1.2,3.5,32]} width={1.4}/>
    <group position={[0,-.28,14.2]}>
      <mesh position={[0,-4,9]} scale={[10,5.2,2.9]}><dodecahedronGeometry args={[1,1]}/><meshStandardMaterial color="#596263" roughness={1}/></mesh>
      <mesh position={[-8,-3.4,7]} scale={[7.2,4.55,2.9]}><dodecahedronGeometry args={[1,1]}/><meshStandardMaterial color="#4f5b60" roughness={1}/></mesh>
      <mesh position={[6,-3.8,5]} scale={[6.8,4.69,2.9]}><dodecahedronGeometry args={[1,1]}/><meshStandardMaterial color="#535d62" roughness={1}/></mesh>
      <Fittings pieces={Array.from({length:26},(_,i)=>({
        at:[-10+((i*4.31)%20),-.06,-6.2+((i*7.17)%15)],size:[.25+i%4*.16,.19+i%5*.10,.47],turn:[i*.12,i*.39,i*.24],color:i%2?'#686f6e':'#838782',
      }))}/>
    </group>
    {[-1,1].map((side,i)=><group key={side} position={[side*3.7,0,5.42]} ref={node=>{crew.current[i]=node}}>
      <Astronaut index={i} fictionalMarks={false} rig={(joint,node)=>{joints.current[i][joint]=node}}/>
    </group>)}
    <Fittings pieces={Array.from({length:44},(_,i)=>({
      at:[-21+((i*8.19)%44),-.11,-5-((i*3.81)%26)],size:[.27+i%4*.19,.15+i%5*.11,.46],turn:[i*.09,i*.24,i*.11],color:i%2?'#66686a':'#8a8981',
    }))}/>

  </>
}

const globeMaps = new Map<string,CanvasTexture>()
function surfaceTexture(kind:'earth'|'moon'|'mars'|'sun') {
  const saved = globeMaps.get(kind)
  if (saved) return saved
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=192
  const ctx=canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle={earth:'#275b86',moon:'#999593',mars:'#ae6549',sun:'#e5903d'}[kind]
    ctx.fillRect(0,0,384,192)
    const rng=random(229)
    if(kind==='earth'){
      ctx.fillStyle='#547f57'
      for (const coast of [[[31,44],[56,31],[85,38],[107,66],[88,82],[85,102],[65,92]],[[88,98],[128,105],[136,128],[115,160],[98,150]],[[186,62],[238,38],[279,46],[319,54],[331,91],[289,99],[261,83],[250,133],[212,128],[202,97],[168,79]],[[301,131],[331,121],[349,136],[344,156],[316,160]]]) {
        ctx.beginPath();coast.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill()
      }
    }
    for(let i=0;i<240;i++){
      const x=rng()*384,y=rng()*192,w=2+rng()*(kind==='earth'?39:20)
      ctx.fillStyle=kind==='earth'?'#e4f8ff55':i%2?'#f1d7a328':'#53363835'
      ctx.beginPath();ctx.ellipse(x,y,w,kind==='earth'?1+rng()*2:2+rng()*6,rng(),0,Math.PI*2);ctx.fill()
    }
  }
  const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace; texture.anisotropy=4
  globeMaps.set(kind,texture);return texture
}

function Globe({kind,size}: {kind:'earth'|'moon'|'mars'|'sun'; size:number}) {
  const map=surfaceTexture(kind)
  return <mesh rotation={[.15,-.46,.15]}>
    <sphereGeometry args={[size,40,24]}/>
    {kind==='sun' ? <meshBasicMaterial map={map} color="#ffdca4"/> : <meshStandardMaterial map={map} emissiveMap={map} emissive="#d8dadc" emissiveIntensity={.26} roughness={.9}/>}
  </mesh>
}

function Aurora({color,motion}:{color:string;motion:boolean}) {
  const ribbon=useRef<Group>(null)
  useFrame(({clock})=>{if(ribbon.current&&motion)ribbon.current.rotation.z=Math.sin(clock.elapsedTime*.41)*.11})
  const lines=useMemo(()=>Array.from({length:6},(_,i)=>Array.from({length:16},(_,j):Position=>[(j-7.5)*1.35,Math.sin(j*.51+i*.21)*.69-i*.24,-Math.cos(j*.2)*1.4-i*.19])),[])
  return <group ref={ribbon}>{lines.map((points,i)=><Cable key={i} points={points} color={color} radius={.078-i*.007} segments={48}/>)}
    <pointLight color={color} intensity={29} position={[0,0,0]} distance={23}/>
  </group>
}

function PulseRings({at,accent,motion}:{at:Position;accent:string;motion:boolean}) {
  const wave=useRef<Group>(null)
  useFrame(({clock})=>{
    wave.current?.children.forEach((ring,i)=>{
      const p=motion?signalPosition(clock.elapsedTime+i*.63):(.25+i*.21)
      ring.scale.setScalar(.7+p*2.1)
    })
  })
  return <group position={at} rotation={[.24,.39,-.25]} ref={wave}>
    {[0,1,2].map((k)=><mesh key={k} position={[0,0,k*-.42]}>
      <torusGeometry args={[.95,.024,6,40]}/><meshBasicMaterial color={accent} transparent opacity={.40-k*.075} depthWrite={false}/>
    </mesh>)}
  </group>
}

function SatelliteModel({accent,covered}: {accent:string;covered?:boolean}) {
  const cover=useRef<Mesh>(null)
  useFrame((_,dt)=>{if(cover.current)cover.current.rotation.x=MathUtils.damp(cover.current.rotation.x,covered?0:-1.35,5.2,dt)})
  return <>
    <Plate at={[0,0,0]} size={[1.05,.89,.88]} color="#aa8e60" finish="foil"/>
    <Plate at={[0,.13,.493]} size={[.79,.49,.104]} color="#809594" finish="alloy"/>
    <Plate at={[0,.504,-.07]} size={[.52,.115,.65]} color="#455f66" finish="alloy"/>
    <Tube at={[0,.19,.582]} radius={.185} length={.09} turn={[quarter,0,0]} color={ink}/>
    <mesh position={[0,.31,.659]} ref={cover}><boxGeometry args={[.46,.29,.045]}/><meshStandardMaterial color="#96acae" roughness={.43} metalness={.48}/></mesh>
    {wallSide.map(side=><group key={side} position={[side*1.83,0,0]}>
      <Plate at={[0,0,0]} size={[2.02,.05,.92]} color="#4e6777" finish="alloy"/>
      <Fittings pieces={Array.from({length:14},(_,i)=>({at:[(i%7-3)*.262,.035,(Math.floor(i/7)-.5)*.42],size:[.237,.034,.386],color:i%2?'#2e4868':'#355274'}))}/>
      <Tube at={[-side*1.14,.014,.01]} radius={.049} length={.60} turn={[0,0,quarter]} color="#a3b3b1" finish="alloy"/>
    </group>)}
    <Tube at={[0,.82,.05]} radius={.038} length={.61} color="#8e9e9c"/>
    <Tube at={[0,1.14,.05]} radius={.295} end={.198} length={.113} turn={[.42,0,0]} color="#c5cbc1" finish="alloy"/>
    <Block at={[.19,-.207,.557]} size={[.13,.064,.038]} color={accent} glow={accent}/>
  </>
}

function OrbitalSet({id,phase,motion,accent,run}:{id:WeatherId;phase:Travel;motion:boolean;accent:string;run:Run}) {
  const ship=useRef<Group>(null)
  useFrame(({clock})=>{
    if(!ship.current || !motion)return
    ship.current.rotation.y=Math.sin(clock.elapsedTime*.19)*.39
    ship.current.rotation.z=Math.sin(clock.elapsedTime*.16)*.11
    ship.current.position.y=2.28+Math.sin(clock.elapsedTime*.36)*.33
  })
  const world = id === 'stereo' || id === 'september' && (phase==='opening' || phase==='field' && !run.values.flare) ? 'sun' : id==='september' && (phase==='ending' || phase==='complete') ? 'mars' : 'earth'
  return <>
    <group position={[-3.9,2.65,-14.2]}><Globe kind={world} size={4.25}/></group>
    {id==='stereo' && <group position={[-1.2,1.8,-11.9]}><Globe kind="earth" size={.67}/></group>}
    <group ref={ship} position={[2.18,2.28,-7.21]} rotation={[.33,.14,-.28]} scale={.83}>
      <SatelliteModel accent={accent} covered={id==='halloween'&&(run.values.again===1||run.values.safe===1&&run.values.open!==0)}/>
    </group>
    {id==='crossworld' && <><group position={[.12,2.04,-12.3]}><Globe kind="moon" size={.82}/></group>
      <group position={[4.1,2.24,-14.6]}><Globe kind="mars" size={1.17}/></group></>}
    {id==='march91' && (phase!=='opening'||run.values.sweep===4) && <ParticleBelt accent={accent} motion={motion}/>}
    {id==='crossworld' && <RelayLinks run={run} accent={accent} motion={motion}/>}
    {id==='stereo' && (phase!=='opening'||run.values.aim===3) && <FrontPath accent="#efb175" motion={motion}/>}
    {id==='halloween' && phase!=='field' && <group>
      <PulseRings at={[2.68,2.37,-9.59]} accent={accent} motion={motion}/>
      {phase!=='opening' && <PulseRings at={[-.38,2.97,-10.55]} accent="#a8ade4" motion={motion}/>}
    </group>}
    {id==='september' && phase!=='complete' && <PulseRings at={phase==='opening'||!run.values.flare?[-1.27,3.15,-12.4]:[2.68,2.37,-9.59]} accent={accent} motion={motion}/>}

  </>
}

export function MachineModel({ fixture, run, accent, signal }: { fixture: Fixture; run: Run; accent: string; signal: MutableRefObject<number> }) {
  const moving=useRef<Group>(null)
  const pulse=useRef<Mesh>(null)
  const isDone=done(run,fixture)
  const current=setting(run,fixture)
  const group=fixture.kind
  const dial=fixture.action==='turn'
  const lever=fixture.action==='switch'
  const state= dial ? isDone ? fixture.above ?? 'ALIGNED' : fixture.below ?? 'SEARCHING' : fixture.id==='arena' || fixture.id==='clinic' || fixture.id==='radio' && lever ? current?'ON':'OFF' : isDone ? 'COMPLETE' : fixture.action==='press' ? `${current} / 3 FRONTS` : 'STANDBY'
  useFrame((_,dt)=>{
    if(moving.current) {
      moving.current.rotation.x=MathUtils.damp(moving.current.rotation.x,lever ? -.43+current*.83 : 0,11,dt)
      moving.current.rotation.y=MathUtils.damp(moving.current.rotation.y,dial ? (current-(fixture.target??1))*.34 : 0,10,dt)
      moving.current.rotation.z=MathUtils.damp(moving.current.rotation.z,dial ? current*.27 : 0,11,dt)
    }
    if(pulse.current)pulse.current.position.x=(signal.current-.5)*.96
  })
  const position: Position = [fixture.at[0],fixture.at[1]-.74,fixture.at[2]]
  const side = Math.abs(position[0])>2 ? Math.sign(position[0]) : 0
  return <group position={position} rotation={[0,position[2]>3.5?Math.PI:-side*quarter,0]}>
    {position[2]>3.5 && <>
      <Plate at={[0,.346,-.33]} size={[.73,.66,.68]} color="#596e76" finish="alloy"/>
      <Tube at={[-.42,1.30,-.49]} radius={.034} length={1.34} color="#9caaa7" finish="alloy"/>
      <Block at={[-.42,1.99,-.49]} size={[.11,.103,.12]} color={accent} glow={accent}/>
    </>}
    <Plate at={[0,.798,-.33]} size={[1.33,.129,.85]} color={steel} finish="alloy"/>
    <Plate at={[0,1.039,-.478]} size={[1.17,.48,.51]} color={group==='scope'||group==='key'?bronze:ink} finish="alloy"/>
    <Fittings shape="hex" pieces={[-.52,.52].flatMap(x=>[-.53,-.16].map(z=>({at:[x,.891,z],size:[.043,.023,.043],color:white})))}/>
    <Decal at={[0,1.272,-.214]} size={[1.08,.162]} title={fixture.label.toUpperCase()} branded={false} subtitle="OPERATIONS"/>
    <Display at={[0,1.115,-.208]} size={[.99,.227]} label={state} value={fixture.action==='hold'?'HOLD TO OPERATE':dial?'FOCUS CONTROL':'SYSTEM CONTROL'} tint={isDone?'#afe4be':accent} mode={group==='capture'?'scope':'grid'}/>
    <group ref={moving} position={[0,.98,.202]}>
      {lever ? <>
        <Plate at={[0,.033,-.019]} size={[.209,.153,.19]} color="#4b5555" finish="alloy"/>
        <Tube at={[0,.166,.021]} radius={.028} length={.273} color="#b1b9b4" finish="alloy"/>
        <Plate at={[0,.299,.025]} size={[.224,.074,.118]} color={current?'#7bba9d':'#d39b67'} finish="rubber"/>
      </> : dial ? <>
        <Tube at={[0,.143,.003]} radius={.18} length={.125} turn={[quarter,0,0]} color="#9b9a85" finish="alloy"/>
        <Tube at={[0,.143,.074]} radius={.132} length={.05} turn={[quarter,0,0]} color="#52666d" finish="rubber"/>
        <Block at={[0,.214,.107]} size={[.036,.077,.019]} color={accent}/>
      </> : <>
        <Plate at={[0,.083,.024]} size={[.32,.19,.259]} color="#394e56" finish="alloy"/>
        <Plate at={[0,.177,.055]} size={[.235,.052,.164]} color={isDone?'#a3d8bc':accent} finish="alloy"/>
      </>}
    </group>
    {fixture.action==='press'&&<group position={[0,1.43,-.238]}>
      <Block at={[0,0,0]} size={[1.06,.051,.072]} color="#394e58"/>
      <Block at={[.226,0,.044]} size={[.24,.067,.031]} color="#e9bf72"/>
      <mesh ref={pulse} position={[-.48,0,.071]}><boxGeometry args={[.061,.054,.038]}/><meshBasicMaterial color="#fff4c6"/></mesh>
    </group>}
    {(group==='receiver'||group==='relay'||group==='beacon')&&<group position={[-.41,1.43,-.50]}>
      <Tube at={[0,.15,0]} radius={.026} length={.34} color="#869a9b" finish="alloy"/>
      <Tube at={[0,.35,0]} radius={.093} end={.056} length={.085} color="#abb8ac" turn={[.48,.37,0]}/>
      <Block at={[.087,.02,.047]} size={[.049,.03,.045]} color={isDone?accent:'#607376'} glow={isDone?accent:undefined}/>
    </group>}
    {(group==='key'||group==='hatch')&&<group position={[-.43,1.12,-.11]}>
      <Cable points={[[.02,.01,.04],[.19,.087,.087],[.34,.067,.078],[.39,-.08,.083]]} color={group==='key'?'#b18954':'#89a8a5'} radius={.019}/>
      <Block at={[.04,.096,.071]} size={[.14,.069,.077]} color="#939182"/>
    </group>}
    {(group==='scope'||group==='dish') && <group position={[0,1.695,-.59]} rotation={[.31,0,dial?current*.14:0]}>
      <Tube at={[0,-.18,0]} radius={.054} length={.40} color="#b9b49d" finish="alloy"/>
      <Tube at={[0,.055,0]} radius={group==='dish'?.30:.176} end={.123} length={.23} turn={[quarter,0,0]} color="#a4b1a1" finish="alloy"/>
      <Tube at={[0,.055,.129]} radius={group==='dish'?.21:.122} length={.03} turn={[quarter,0,0]} color={isDone?accent:'#263b49'}/>
    </group>}
  </group>
}

function SetDressing({id,stage,phase,accent,run,motion}: {id:WeatherId;stage:number;phase:Travel;accent:string;run:Run;motion:boolean}) {
  const view=useRef<Group>(null)
  useFrame(({clock},dt)=>{
    if(!view.current)return
    if(id==='carrington'&&stage===0) {
      const focus=run.values.focus??0
      view.current.scale.setScalar(MathUtils.damp(view.current.scale.x,1.23-focus*.072,6,dt))
    } else if(motion) view.current.rotation.y=Math.sin(clock.elapsedTime*.32)*.16
  })
  if(id==='carrington')return <>
    <group position={[0,1.55,-2.89]}>
      <Plate at={[0,0,0]} size={[1.97,1.48,.105]} color="#815e43" finish="alloy"/>
      <Plate at={[0,0,.066]} size={[1.76,1.27,.034]} color="#d1b68a"/>
      <group ref={view} position={[0,.04,.09]} scale={1.23}><Tube at={[0,0,0]} radius={.48} length={.023} turn={[quarter,0,0]} color="#e5c980"/>
        {[-.18,-.01,.17].map((x,i)=><mesh key={x} position={[x,.09-i*.057,.02]}><circleGeometry args={[.025+i*.006,10]}/><meshBasicMaterial color={run.values.focus===3&&i===1?'#fffbe1':'#69543d'}/></mesh>)}
      </group>
    </group>
    <Plate at={[-2.29,.685,.72]} size={[.91,.132,1.90]} color="#967557"/>
    <Plate at={[2.29,.685,.72]} size={[.91,.132,1.90]} color="#967557"/>
  </>
  if(id==='apollo'||id==='crossworld')return <>{wallSide.map(side=><Plate key={side} at={[side*2.34,.685,.72]} size={[.96,.14,1.61]} color="#6d8490" finish="alloy"/>)}
    {id==='apollo'&&stage===1&&<group position={[0,1.48,-2.98]} scale={.61}>
      <Decal at={[0,.62,.015]} size={[1.67,.24]} title="STORM SHELTER" subtitle="TRAINING SIMULATION" branded={false}/>
      {[-.72,.72].map((x,i)=><group key={x} position={[x,-1.87,.03]}><Astronaut index={i} seated fictionalMarks={false} rig={()=>{}}/></group>)}
    </group>}
  </>
  if(id==='quebec'||id==='gannon')return <group position={[0,1.68,-2.91]}>
    <Plate at={[0,0,0]} size={[2.17,1.09,.09]} color="#344c55" finish="alloy"/>
    <Decal at={[0,.39,.056]} size={[1.65,.20]} title={id==='quebec'?'BACKUP LOAD MAP':'STORM TRACKING'} subtitle="PRACTICE DISPLAY" branded={false}/>
    {[-.67,0,.67].map((x,i)=><group key={x}>
      <Cable points={[[x,.31,.057],[x,.12,.057],[x,-.17,.057]]} radius={.018} color="#87b8ba"/>
      <Block at={[x,-.25,.066]} size={[.24,.123,.029]} color={(id==='quebec'?[run.values.clinic,run.values.radio,run.values.arena][i]===1:(run.values.arrivals??0)>i)?accent:'#4d626b'}/>
    </group>)}
  </group>
  return <group position={[0,2.03,-2.65]} ref={view}>
    <Plate at={[0,.73,0]} size={[1.65,.089,.47]} color="#9caeb2" finish="alloy"/>
    <Tube at={[0,.46,.08]} radius={.047} length={.53} color="#b1b6af" finish="alloy"/>
    <Tube at={[0,.12,.07]} radius={.29} end={.24} length={.18} turn={[quarter,0,0]} color="#8c998d" finish="alloy"/>
    <Block at={[.28,.33,.14]} size={[.095,.05,.052]} color={accent} glow={phase==='field'?accent:undefined}/>
  </group>
}

const bayLabels: Record<Exclude<WeatherId,'apollo'>,[string,string]> = {
  carrington:['OBSERVING LOG','LINE TERMINALS'],
  quebec:['INCOMING FEED','BACKUP CIRCUITS'],
  march91:['PARTICLE COUNTER','MAGNETIC FIELD'],
  halloween:['INSTRUMENT COVER','EVENT RECORDER'],
  stereo:['SOLAR IMAGER','RADIO DOWNLINK'],
  september:['FLARE IMAGER','GOES RECEIVER'],
  crossworld:['EARTH / MOON','MARS / MASTER'],
  gannon:['SOLAR WIND','GROUND REFERENCE'],
}

function InstrumentBays({id,accent,run}:{id:Exclude<WeatherId,'apollo'>;accent:string;run:Run}) {
  if(id==='carrington')return <group position={[-2.49,.83,.9]} rotation={[0,quarter,0]}>
    {[-.49,-.32,-.2,.31,.45].map((x,i)=><Plate key={x} at={[x,.15,-.08]} size={[.09,.31+i*.013,.24]} turn={[0,0,i*.036]} color={i%2?'#60564b':'#a58258'} finish="paint"/>)}
    <Plate at={[.05,.021,.13]} size={[.38,.035,.27]} turn={[0,.20,0]} color="#dfcba5" finish="paint"/>
    <Cable points={[[.32,.088,-.24],[.24,.077,-.04],[.104,.049,.05]]} color="#47342a" radius={.018}/>
  </group>
  const reads=id==='quebec'
    ? [run.values.isolate?'ISOLATED':'FEED STATUS',run.values.restore?'GRID ONLINE':'BUS STATUS']
    : id==='crossworld'
      ? [`${Number(!!run.values.earth)+Number(!!run.values.moon)} / 2 LINKS`,run.values.mars?'MARS LINKED':'STANDBY']
      : [bayLabels[id][0],bayLabels[id][1]]
  return <>{wallSide.map((side,index)=><group key={side} position={[side*2.66,0,-.87]} rotation={[0,-side*quarter,0]}>
    <Plate at={[0,1.06,-.036]} size={[.92,1.79,.31]} color="#3f535e" finish="alloy"/>
    <Plate at={[0,1.29,.129]} size={[.84,1.14,.038]} color="#263c48" finish="alloy"/>
    <Display at={[0,1.63,.156]} size={[.70,.37]} label={reads[index]} value={index?'RELAY B':'INPUT A'} tint={accent} mode={index?'grid':'scope'}/>
    <Fittings pieces={Array.from({length:15},(_,j)=>({at:[(j%5-2)*.111,1.35-Math.floor(j/5)*.09,.172],size:[.055,.033,.016],color:j%4?'#7e999a':accent}))}/>
    <Fittings pieces={Array.from({length:7},(_,j)=>({at:[0,.42+j*.068,.153],size:[.69,.026,.019],color:'#697b83'}))}/>
    <Cable points={[[.3,.12,-.06],[.41,.31,-.19],[.54,.67,-.22],[.58,2.22,-.23]]} radius={.025} color={index?'#a48c64':'#637e86'}/>
  </group>)}</>
}

function ExteriorStructure({id,accent,casing}:{id:WeatherId;accent:string;casing:string}) {
  const historic=id==='carrington'
  const orbital=orbit(id)
  return <>
    <Decal at={[0,2.77,3.317]} size={[2.42,.22]} title={missionProfiles[id].title} subtitle={historic?'1859 RECONSTRUCTION':'ARCHIVE RECONSTRUCTION'} branded={false}/>
    {wallSide.map(side=><group key={side}>
      <Plate at={[side*2.9,2.45,3.332]} size={[.35,.38,.15]} color="#354750" radius={.032}/>
      <Block at={[side*2.9,2.443,3.415]} size={[.152,.085,.029]} color={accent} glow={accent}/>
      <Plate at={[side*2.45,.111,3.47]} size={[1.095,.18,.62]} color="#56635e" finish="alloy"/>
      <Fittings shape="hex" pieces={[.33,.94,1.55,2.16].map(y=>({at:[side*3.125,y,3.335],size:[.076,.061,.076],turn:[quarter,0,0],color:'#859491'}))}/>
    </group>)}
    {orbital ? <group position={[0,3.94,-.45]}>
      <Tube at={[0,0,0]} radius={.56} end={.39} length={.66} color="#788d98" finish="alloy"/>
      <Tube at={[0,.42,0]} radius={1.05} end={.52} length={.19} turn={[.36,0,.12]} color="#a9b4b0" finish="alloy"/>
      <Tube at={[0,.83,0]} radius={.067} length={.64} color="#e0c590"/>
      {wallSide.map(side=><group key={side} position={[side*4.48,-1.81,-.16]} rotation={[0,.12,.09*side]}>
        <Tube at={[-side*1.31,0,0]} radius={.076} length={1.65} turn={[0,0,quarter]} color="#829ba4" finish="alloy"/>
        <Plate at={[0,0,0]} size={[2.64,.101,1.95]} color="#677f91" finish="alloy"/>
        <Fittings pieces={Array.from({length:30},(_,i)=>({at:[(i%10-4.5)*.248,.064,(Math.floor(i/10)-1)*.62],size:[.216,.023,.576],color:i%3?'#264367':'#37587a'}))}/>
      </group>)}
    </group> : historic ? <>
      {wallSide.map(side=><Plate key={side} at={[side*1.53,3.74,-.01]} size={[3.56,.145,6.72]} turn={[0,0,-side*.31]} color="#4f4037" finish="paint"/>)}
      <Plate at={[2.27,3.57,-2.09]} size={[.41,1.11,.46]} color="#806251" finish="paint"/>
    </> : <group position={[0,3.37,-.54]}>
      <Plate at={[0,.105,0]} size={[3.2,.19,2.37]} color="#495e65" finish="alloy"/>
      {wallSide.map(side=><group key={side} position={[side*.89,0,.26]}>
        <Plate at={[0,.295,0]} size={[1.35,.55,1.57]} color={casing} finish="alloy"/>
        <Fittings pieces={Array.from({length:9},(_,i)=>({at:[(i-4)*.12,.302,.807],size:[.055,.27,.05],color:'#3f5359'}))}/>
      </group>)}
      <Tube at={[-1.71,.54,-1.2]} radius={.043} length={.79} color="#879a9f" finish="alloy"/>
    </group>}
  </>
}

function FloorWindows({accent}: {accent:string}) {
  return <group position={[0,.094,-2.7]}>
    <Fittings pieces={Array.from({length:11},(_,i)=>({at:[(i-5)*.42,0,0],size:[.29,.022,.13],color:'#8d9b94'}))}/>
    <Block at={[0,-.005,-.115]} size={[4.5,.017,.029]} color={accent} glow={accent}/>
  </group>
}

function ParticleBelt({accent,motion}:{accent:string;motion:boolean}) {
  const group=useRef<Group>(null)
  const vertices=useMemo(()=>{
    const rng=random(183)
    const points=new Float32Array(480*3)
    for(let i=0;i<480;i++){
      const a=rng()*Math.PI*2,r=4.65+rng()*1.58
      points.set([Math.cos(a)*r,Math.sin(a)*r*.46+(rng()-.5)*.49,Math.sin(a)*r*.68],i*3)
    }
    return new BufferAttribute(points,3)
  },[])
  useFrame(({clock})=>{if(group.current && motion)group.current.rotation.y=clock.elapsedTime*.11})
  return <group position={[-3.9,2.65,-14.2]} rotation={[.27,-.18,.34]}>
    <group ref={group}>
      <points><bufferGeometry><primitive object={vertices} attach="attributes-position"/></bufferGeometry>
        <pointsMaterial color={accent} size={.075} opacity={.68} transparent blending={AdditiveBlending} depthWrite={false}/>
      </points>
      <mesh rotation={[.66,0,0]}><torusGeometry args={[5.36,.031,4,76]}/>
        <meshBasicMaterial color={accent} transparent opacity={.36} depthWrite={false}/>
      </mesh>
    </group>
  </group>
}

function FrontPath({accent,motion}:{accent:string;motion:boolean}) {
  const moving=useRef<Mesh>(null)
  const start:Position=[-1.7,3.72,-14.3]
  const end:Position=[2.18,2.30,-7.21]
  useFrame(({clock})=>{
    if(!moving.current)return
    const t=motion?signalPosition(clock.elapsedTime*.77):.56
    moving.current.position.set(MathUtils.lerp(start[0],end[0],t),MathUtils.lerp(start[1],end[1],t)+Math.sin(t*Math.PI)*.78,MathUtils.lerp(start[2],end[2],t))
  })
  return <>
    <Cable points={[start,[-.36,4.01,-11.7],[.93,3.49,-9.6],end]} radius={.051} color={accent}/>
    <mesh ref={moving}><sphereGeometry args={[.234,16,9]}/><meshBasicMaterial color="#ffe2ac"/></mesh>
  </>
}

function RelayLinks({run,accent,motion}:{run:Run;accent:string;motion:boolean}) {
  const origin:Position=[2.10,2.42,-7.45]
  const links = [
    { key:'earth', at:[-1.3,3.48,-10.50] as Position, color:'#83c8e7' },
    { key:'moon', at:[.12,2.04,-11.45] as Position, color:'#c8daed' },
    { key:'mars', at:[4.1,2.24,-13.35] as Position, color:'#e4a687' },
  ]
  return <>{links.map(({key,at,color})=>{
    if(run.values[key]!==1)return null
    return <group key={key}>
      <Cable points={[origin,[(origin[0]+at[0])*.5,3.38,(origin[2]+at[2])*.5],at]} radius={.035} color={color}/>
      <PulseRings at={at} accent={run.values.merge===1?accent:color} motion={motion}/>
    </group>
  })}</>
}
