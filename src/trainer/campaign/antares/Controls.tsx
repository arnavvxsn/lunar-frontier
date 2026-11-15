import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, MathUtils, SRGBColorSpace } from 'three'
import type { Group } from 'three'
import { fittedLine, paintDisplay } from '../../outpost/displayFace'
import { Cable, Fittings } from '../../outpost/hardware'
import { Block, Plate, Tube } from '../../outpost/models'
import type { Position } from '../../outpost/views'
import { Strut } from './AntaresVehicle'
import { antaresControlPositions } from './layout'
import { AttitudeDirector, ConsoleFrame, DskyConsole, LandingTapes, PanelMark } from './FlightInstruments'

const quarter = Math.PI / 2
const halfTurn = Math.PI
const brass = '#9f8e69'
const olive = '#585f55'
const steel = '#b7b5a6'
const navy = '#343e3a'
const soft = '#d0d0c4'
const faded = '#9b9e79'

function Label({ at, size, title, value, lit, amber = false }: { at: Position; size: [number,number]; title: string; value?: string; lit?: boolean; amber?: boolean }) {
  const [faceWidth,faceHeight]=size
  const texture=useMemo(()=>paintDisplay([faceWidth,faceHeight],144,(ctx,w)=>{
    const color=amber?'#ffbc82':'#c3f3ae'
    ctx.fillStyle=lit?'#223027':'#242824';ctx.fillRect(0,0,w,144)
    ctx.fillStyle=lit?color:'#aeae97'
    ctx.textAlign='center';ctx.textBaseline='middle'
    fittedLine(ctx,title,w/2,value?30:74,w*.94,title.length<=4&&!value?78:45)
    if(value){
      ctx.shadowColor=color;ctx.shadowBlur=lit?9:0
      fittedLine(ctx,value,w/2,94,w*.94,60)
    }
  }),[faceWidth,faceHeight,title,value,lit,amber])
  useEffect(() => () => texture.dispose(),[texture])
  return <mesh position={at}>
    <planeGeometry args={size} />
    <meshBasicMaterial map={texture} toneMapped={false}/>
  </mesh>
}

function Gauge({ at, caption, amber, value, reduced }: { at: Position; caption: string; amber?: boolean; value: number; reduced: boolean }) {
  const needle = useRef<Group>(null)
  const scale = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    if(ctx) {
      ctx.fillStyle = '#212923'
      ctx.fillRect(0,0,256,256)
      ctx.strokeStyle = '#67726a'
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.arc(128,123,113,0,Math.PI*2)
      ctx.stroke()
      for(let i=0;i<22;i++) {
        const a = Math.PI*(.74+i*.072)
        ctx.strokeStyle = i>=18&&amber ? '#e19365' : '#cae3ba'
        ctx.lineWidth = i%3===0 ? 3 : 2
        ctx.beginPath()
        ctx.moveTo(128+Math.cos(a)*101,122+Math.sin(a)*101)
        const radius = i%3===0 ? 79 : 92
        ctx.lineTo(128+Math.cos(a)*radius,122+Math.sin(a)*radius)
        ctx.stroke()
      }
      ctx.font = '700 20px monospace'
      ctx.textAlign = 'center'
      ctx.fillStyle = '#b7c0a2'
      ctx.fillText(caption,128,195,198)
    }
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    return map
  }, [caption,amber])
  useEffect(() => () => scale.dispose(),[scale])
  useFrame((_,dt)=>{
    if(!needle.current) return
    const target = -Math.PI*.76 + value*Math.PI*1.53
    needle.current.rotation.z = reduced ? target : MathUtils.damp(needle.current.rotation.z,target,8,dt)
  })
  return <group position={at}>
    <Tube at={[0,0,0]} radius={.133} length={.042} turn={[quarter,0,0]} color="#777e6a" finish="alloy"/>
    <mesh position-z={.026}>
      <circleGeometry args={[.113,36]}/>
      <meshBasicMaterial map={scale} toneMapped={false}/>
    </mesh>
    <group ref={needle} position-z={.036}>
      <Block at={[0,.05,0]} size={[.006,.096,.008]} color={amber ? '#f4be85' : '#d6eac8'} glow={amber ? '#e8a66b' : '#a6d3ae'}/>
      <Tube at={[0,0,.003]} radius={.015} length={.01} turn={[quarter,0,0]} color="#6e775c" finish="alloy"/>
    </group>
  </group>
}

function MovingLever({ at, active, reduced, cover = false, onColor = soft }: { at: Position; active: boolean; reduced: boolean; cover?: boolean; onColor?: string }) {
  const lever = useRef<Group>(null)
  const guard = useRef<Group>(null)
  useFrame((_,dt)=>{
    if(lever.current) {
      const angle = active ? -.47 : .36
      lever.current.rotation.x = reduced ? angle : MathUtils.damp(lever.current.rotation.x,angle,12,dt)
    }
    if(guard.current) {
      const angle = active ? -1.7 : -.029
      guard.current.rotation.x = reduced ? angle : MathUtils.damp(guard.current.rotation.x,angle,10,dt)
    }
  })
  return <group position={at}>
    <Plate at={[0,0,0]} size={[.14,.14,.018]} color="#333a32" finish="alloy" radius={.012}/>
    <group ref={lever} position={[0,0,.019]}>
      <Tube at={[0,.026,.016]} radius={.0135} length={.075} color="#9da08a" finish="alloy"/>
      <Block at={[0,.064,.016]} size={[.045,.014,.029]} color={active ? onColor : steel}/>
    </group>
    {cover&&<group ref={guard} position={[0,.101,.031]}>
      <Plate at={[0,-.042,.037]} size={[.108,.086,.019]} color="#a05034" finish="alloy" radius={.012}/>
      <Fittings pieces={Array.from({length:4},(_,i)=>({at:[0,-.019-i*.017,.048],size:[.087,.007,.006],color:i%2?'#bf7d54':'#664034'}))}/>
    </group>}
  </group>
}

function BreakerBank({ pulled, restored, stage, reduced }: { pulled: boolean; restored: boolean; stage: number; reduced: boolean }) {
  const breaker = useRef<Group>(null)
  useFrame((_,dt)=>{
    if (!breaker.current) return
    const target = pulled&&!restored ? .056 : .004
    breaker.current.position.z = reduced ? target : MathUtils.damp(breaker.current.position.z,target,10,dt)
  })
  return <group position={[.918,1.391,-.248]} rotation={[0,-quarter,0]}>
    <Plate at={[0,0,0]} size={[.564,.475,.08]} color="#444b45" finish="alloy" radius={.017}/>
    <Label at={[0,.177,.048]} size={[.452,.062]} title="CB PANEL · LDG RADAR" lit={stage>=2} amber={!restored}/>
    <Fittings color="#929681" shape="hex" pieces={[-.172,-.056,.057,.171].flatMap(x=>[-.131,-.049,.036,.109].map(y=>({at:[x,y,.049],size:[.038,.021,.038],turn:[quarter,0,0]})))}/>
    <Fittings color="#383e34" pieces={[-.172,-.056,.057,.171].flatMap(x=>[-.131,-.049,.036,.109].map(y=>({at:[x,y,.065],size:[.024,.024,.026]})))}/>
    <group position={[.057,.036,.09]}>
      <Tube at={[0,0,0]} radius={.033} length={.017} turn={[quarter,0,0]} color="#c29262" finish="alloy"/>
      <group ref={breaker}>
        <Tube at={[0,0,.022]} radius={.019} length={.057} turn={[quarter,0,0]} color="#b7aa83" finish="alloy"/>
        <Tube at={[0,0,.054]} radius={.027} length={.020} turn={[quarter,0,0]} color={restored?'#b6cb99':'#ddc3a0'} finish="alloy"/>
      </group>
    </group>
    <Cable points={[[.262,-.163,-.047],[.305,-.236,-.058],[.253,-.381,-.1],[.09,-.518,-.13]]} color="#75765f" radius={.021} segments={10}/>
  </group>
}

export function AntaresControls({ stage, values, reduced }: { stage: number; values: Record<string,number>; reduced: boolean }) {
  const c = antaresControlPositions
  const diagnosed = (values['abort-contact'] ?? 0) > 0
  const guarded = (values['backup-ready'] ?? 0) > 0
  const verb = (values['dsky-verb'] ?? 0) > 0
  const noun = (values['dsky-noun'] ?? 0) > 0
  const loaded = (values['dsky-preload'] ?? 0) > 0
  const manual = (values['manual-throttle'] ?? 0) > 0
  const patched = (values['dsky-confirm'] ?? 0) > 0
  const radarOut = (values['radar-out'] ?? 0) > 0
  const radarIn = (values['radar-in'] ?? 0) > 0
  const radarData = (values['radar-data'] ?? 0) > 0
  const landing = (values['align-target'] ?? 0) > 0
  const cutoff = (values['engine-cutoff'] ?? 0) > 0
  const highlight = stage===1 && guarded && !patched ? !verb ? 'VERB' : !noun ? 'NOUN' : !loaded || manual ? 'ENTR' : undefined : undefined
  const pressed = loaded ? 'ENTR' : noun ? 'NOUN' : verb ? 'VERB' : undefined
  const altitude = cutoff ? 0 : landing ? 112 : radarData ? 22486 : 0
  const register = loaded ? patched ? '63' : '71' : '00'
  const rows = patched ? [`+${String(altitude).padStart(5,'0')}`,'-00003','+00000']
    : loaded ? ['+01010',manual?'+00400':'+00107','+00000'] : ['+00000','+00000','+00000']
  return <group rotation={[0,halfTurn,0]}>
    <ConsoleFrame at={[-.60,1.172,-.881]} size={[.704,.62,.052]} edges={[.338,.294]}/>
    <ConsoleFrame at={[.635,1.178,-.884]} size={[.683,.62,.047]} edges={[.323,.295]}/>
    <AttitudeDirector at={[-.535,1.402,-.843]} read={()=>({pitch:manual?-.12:0,roll:landing?.09:0})} reduced={reduced}/>
    <Gauge at={[-.867,1.419,-.850]} caption="FUEL" value={cutoff?.29:landing?.36:manual?.54:.71} reduced={reduced}/>
    <LandingTapes at={[.805,1.411,-.837]} read={()=>({altitude,rate:cutoff?0:landing?-3.6:-18.2})} radar={stage>=2&&radarIn} flag={stage<2?'STBY':'NO LOCK'}/>
    <PanelMark at={[-.676,.991,-.835]} size={[.50,.026]} text="PANEL 1  ·  COMMANDER'S FLIGHT INSTRUMENTS"/>
    <PanelMark at={[.635,.991,-.831]} size={[.48,.026]} text="PANEL 2  ·  GUIDANCE AND RADAR"/>
    <MovingLever at={c.backup} active={guarded} reduced={reduced} cover onColor="#9cbb87"/>
    <Label at={[.475,1.139,-.751]} size={[.177,.046]} title="ABORT GUIDANCE"/>
    <MovingLever at={c.circuit} active={diagnosed} reduced={reduced}/>
    <Label at={[.700,1.024,-.778]} size={[.18,.057]} title="ABORT INPUT" value={patched?'BLOCKED':diagnosed?'OPEN':'HIGH'} lit amber={!patched}/>
    <MovingLever at={c.data} active={radarData} reduced={reduced} onColor="#94b98e"/>
    <Label at={[.643,1.197,-.727]} size={[.119,.045]} title="RADAR DATA"/>
    <DskyConsole at={[.061,1.257,-.739]} state={{program:register,verb:verb?(manual?'25':'21'):'00',noun:noun?(manual?'07':'01'):'00',rows,
      warning:!diagnosed?'program':stage>=2&&!radarIn?'altitude':undefined}} highlight={highlight} pressed={pressed} reduced={reduced}/>
    <BreakerBank pulled={radarOut} restored={radarIn} stage={stage} reduced={reduced}/>
    <group position={c.throttle}>
      <Plate at={[0,-.043,-.011]} size={[.202,.094,.20]} color="#484d46" finish="alloy" radius={.022}/>
      <group rotation={[manual ? -.47 : .19, 0, 0]}>
        <Strut a={[0,0,-.025]} b={[0,.132,.023]} radius={.022} color={steel}/>
        <Plate at={[0,.142,.035]} size={[.12,.058,.08]} color={navy} finish="rubber" radius={.01}/>
        <Block at={[-.021,.176,.061]} size={[.038,.008,.029]} color="#9c6251"/>
      </group>
    </group>
    <Label at={[-.645,1.051,-.749]} size={[.165,.057]} title="ENGINE STOP" lit={cutoff} amber={!cutoff}/>
    <MovingLever at={c.cutoff} active={cutoff} reduced={reduced} cover onColor="#afcc91"/>
    <Label at={[-.324,1.219,-.783]} size={[.181,.058]} title="LANDING RADAR" value={radarData?'ACCEPT':radarIn?'LOCK':'LOW SCALE'} lit amber={!radarIn}/>
    <Label at={[.735,1.585,-.812]} size={[.222,.054]} title="MASTER CAUTION" lit={!patched} amber/>
    <Label at={[-.675,1.591,-.825]} size={[.225,.055]} title={cutoff?'ENGINE OFF':landing?'CONTACT LIGHT':'DESCENT SYSTEM'} lit={landing}/>
    <Fittings color={olive} pieces={Array.from({length:11},(_,i)=>({at:[-.531+i*.098,.954,-.838],size:[.063,.031,.026],color:i%3?olive:brass}))}/>
    <Fittings color={faded} pieces={Array.from({length:9},(_,i)=>({at:[-.496+i*.128,.904,-.843],size:[.067,.018,.024]}))}/>
  </group>
}
