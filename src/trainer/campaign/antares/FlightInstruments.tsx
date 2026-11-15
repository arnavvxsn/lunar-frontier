import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, MathUtils, SRGBColorSpace } from 'three'
import type { Group, MeshBasicMaterial } from 'three'
import { containFace, displayFace, fittedLine, paintDisplay } from '../../outpost/displayFace'
import { Fittings } from '../../outpost/hardware'
import { Block, Plate, Tube } from '../../outpost/models'
import type { Position } from '../../outpost/views'

const quarter = Math.PI / 2
const panel = '#4f5456'
const hardware = '#93978b'
const glyph = '#dad9c4'
const green = '#cdeea3'
const amber = '#ffbd68'

export type DskyState = {
  program: string
  verb?: string
  noun?: string
  rows?: readonly string[]
  warning?: 'program'|'altitude'|'velocity'
}
type Key = 'VERB' | 'NOUN' | 'ENTR'
type Readout = { altitude: number; rate: number; pitch: number; roll: number }

function instrumentFace(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return { texture, ctx: canvas.getContext('2d') }
}

export function PanelMark({ at, size, text, ink = glyph, back = false, turn }: {
  at: Position; size: [number,number]; text: string; ink?: string; back?: boolean; turn?: Position
}) {
  const [faceWidth,faceHeight]=size
  const map=useMemo(()=>paintDisplay([faceWidth,faceHeight],112,(ctx,w)=>{
    if(back){
      ctx.fillStyle='#282a27';ctx.fillRect(0,0,w,112)
      ctx.strokeStyle='#858275';ctx.lineWidth=3;ctx.strokeRect(3,3,w-6,106)
    }
    ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle'
    fittedLine(ctx,text,w/2,58,w*.90,60)
  }),[faceWidth,faceHeight,text,ink,back])
  useEffect(()=>()=>map.dispose(),[map])
  return <mesh position={at} rotation={turn}>
    <planeGeometry args={size}/>
    <meshBasicMaterial map={map} transparent={!back} toneMapped={false} depthWrite={back} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2}/>
  </mesh>
}

function studs(w: number, h: number, z: number) {
  return [-1,1].flatMap(x=>[-1,1].map(y=>({
    at:[x*w,y*h,z] as Position,size:[.009,.004,.009] as Position,turn:[quarter,0,quarter] as Position,
  })))
}

// Physical console layouts follow the LM display-and-control report and the Eagle cabin photographs.
export function ConsoleFrame({ at, edges, size }: { at: Position; edges: [number,number]; size: Position }) {
  return <group position={at}>
    <Plate at={[0,0,0]} size={size} color={panel} finish="paint" radius={.019}/>
    <Fittings pieces={studs(edges[0],edges[1],size[2]/2+.002)} shape="hex" color={hardware}/>
    <Block at={[0,-size[1]/2+.005,size[2]/2+.005]} size={[size[0]-.018,.006,.009]} color="#797d72"/>
  </group>
}

const dskyKeys = [
  ['VERB','+','7','8','9'],
  ['NOUN','−','4','5','6'],
  ['CLR','0','1','2','3'],
  ['PRO','KEY REL','','ENTR','RSET'],
]
const leftLamps = ['UPLINK', 'NO ATT', 'STBY', 'KEY REL', 'OPR ERR', ''];
const rightLamps = ['TEMP', 'GIMBAL', 'PROG', 'RESTART', 'TRACKER', 'ALT / VEL']

function paintDsky(ctx:CanvasRenderingContext2D, state:DskyState) {
  ctx.fillStyle='#1b231e'
  ctx.fillRect(0,0,640,392)
  const shade=ctx.createLinearGradient(0,0,640,392)
  shade.addColorStop(0,'#869b672f')
  shade.addColorStop(.4,'#31453411')
  shade.addColorStop(1,'#06140d95')
  ctx.fillStyle=shade; ctx.fillRect(0,0,640,392)
  ctx.textAlign='center'; ctx.textBaseline='middle'
  const outline = (x:number,y:number,w:number,h:number) => {
    ctx.fillStyle='#131b16'; ctx.fillRect(x,y,w,h)
    ctx.strokeStyle='#697766'; ctx.lineWidth=1.25; ctx.strokeRect(x+.5,y+.5,w-1,h-1)
  }
  leftLamps.forEach((label,i)=>{
    const y=15+i*59
    const other=rightLamps[i]
    outline(14,y,111,52)
    outline(132,y,116,52)
    const hot=state.warning==='program'&&i===2||!!state.warning&&state.warning!=='program'&&i===5
    if(hot){ctx.fillStyle='#77513a';ctx.fillRect(134,y+2,112,48)}
    ctx.font='700 21px monospace'; ctx.fillStyle='#8b8e80'; ctx.fillText(label,69,y+27,98)
    ctx.fillStyle=hot ? amber : '#a4a898'; ctx.fillText(other,190,y+27,104)
  })
  const fields = [['PROG',state.program || '00'],['VERB',state.verb ?? '00'],['NOUN',state.noun ?? '00']] as const
  fields.forEach(([title,value],i)=>{
    const x=263+i*121
    outline(x,15,111,105)
    ctx.fillStyle=glyph; ctx.font='700 19px monospace'; ctx.fillText(title,x+55,36,100)
    ctx.fillStyle=green; ctx.font='700 51px monospace'; ctx.fillText(value,x+55,83,103)
  })
  const values=state.rows??['+00000','+00000','+00000']
  for(let i=0;i<3;i++){
    const y=132+i*78
    outline(263,y,353,67)
    ctx.fillStyle='#a4a898'; ctx.font='700 18px monospace'; ctx.fillText(`R${i+1}`,288,y+34,40)
    ctx.fillStyle=state.warning==='program'&&i===0 ? amber : green
    ctx.font='700 49px monospace'; ctx.fillText(values[i]??'+00000',466,y+36,274)
  }
}

export function DskyConsole({ at, scale = 1, read, state, highlight, pressed, onInspect, reduced = false }: {
  at: Position; scale?: number; read?: ()=>DskyState; state?: DskyState; highlight?: Key; pressed?: Key; reduced?: boolean; onInspect?:()=>void
}) {
  const screen=useMemo(()=>displayFace([.313,.171],392),[])
  const screenMaterial=useRef<MeshBasicMaterial>(null)
  const memory=useRef({ key: '', tick: 0, pressed: '', elapsed: 1 })
  const keys=useRef<Record<string,Group|null>>({})
  useEffect(()=>()=>screen.texture.dispose(),[screen])
  useFrame((_,delta)=>{
    const m=memory.current
    if((pressed??'')!==m.pressed){
      m.pressed=pressed??''
      m.elapsed=0
    }
    m.elapsed+=delta
    for (const key of ['VERB','NOUN','ENTR']){
      const cap=keys.current[key]
      if(cap)cap.position.z=reduced||key!==m.pressed ? .058 : .058-Math.sin(Math.min(1,m.elapsed*4.7)*Math.PI)*.017
    }
    m.tick+=delta
    if(!screen.ctx||m.key&&m.tick<.13)return
    m.tick=0
    const display=read?.()??state??{program:'00'}
    const key=[display.program,display.verb,display.noun,display.warning,...(display.rows??[])].join('/')
    if(key===m.key)return
    m.key=key
    const ctx=screen.ctx
    containFace(ctx,screen.width,screen.height,640,392,'#1b231e',()=>paintDsky(ctx,display))
    if(screenMaterial.current?.map)screenMaterial.current.map.needsUpdate=true
  })
  return <group position={at} scale={scale} onClick={onInspect ? event=>{event.stopPropagation();onInspect()} : undefined}>
    <ConsoleFrame at={[0,0,0]} size={[.367,.454,.10]} edges={[.168,.204]}/>
    <Plate at={[0,.115,.057]} size={[.332,.191,.027]} color="#242c27" finish="paint" radius={.011}/>
    <mesh position={[0,.115,.072]}>
      <planeGeometry args={[.313,.171]}/>
      <meshBasicMaterial ref={screenMaterial} map={screen.texture} toneMapped={false}/>
    </mesh>
    <mesh position={[0,.115,.074]}>
      <planeGeometry args={[.313,.171]}/>
      <meshPhysicalMaterial color="#8d9e8c" roughness={.22} metalness={.2} transparent opacity={.09} depthWrite={false} clearcoat={.65}/>
    </mesh>
    {dskyKeys.flatMap((row,r)=>row.map((caption,c)=>{
      if(!caption)return null
      const lit=caption===highlight
      return <group key={caption} position={[(c-2)*.056,.013-r*.05,.058]} ref={g=>{keys.current[caption]=g}}>
        <Plate at={[0,0,0]} size={[.050,.043,.022]} color={lit?'#b2a771':'#76796d'} finish="paint" radius={.006}/>
        <PanelMark at={[0,.002,.012]} size={[.041,.023]} text={caption} ink={lit?'#fff1ad':'#f5eccd'}/>
      </group>
    }))}
    <PanelMark at={[0,-.201,.054]} size={[.215,.028]} text="GUIDANCE COMPUTER" ink="#a5aa99"/>
  </group>
}

function paintBall(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle='#c1c4bc'; ctx.fillRect(0,0,512,256)
  ctx.fillStyle='#555d61'; ctx.fillRect(0,128,512,128)
  ctx.strokeStyle='#202925'
  ctx.lineWidth=2.6
  for(let x=0;x<512;x+=64){
    ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,256);ctx.stroke()
  }
  for(let y=26;y<256;y+=25.5){
    ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke()
  }
  ctx.fillStyle='#202623';ctx.font='700 22px monospace';ctx.textAlign='center'
  for(let x=32,i=0;x<512;x+=64,i++){
    ctx.fillText(String(i*45).padStart(2,'0'),x,116)
    ctx.fillText('30',x,72)
  }
  ctx.fillStyle='#e9e7cf';ctx.fillRect(0,126,512,3)
  ctx.font='700 20px monospace'
  for(let x=32;x<512;x+=64)ctx.fillText('30',x,185)
}

export function AttitudeDirector({ at, read, reduced = false }: { at:Position; read:()=>Pick<Readout,'pitch'|'roll'>; reduced?:boolean }) {
  const ball=useRef<Group>(null)
  const texture=useMemo(()=>{
    const {texture:map,ctx}=instrumentFace(512,256)
    if(ctx)paintBall(ctx)
    map.needsUpdate=true
    return map
  },[])
  useEffect(()=>()=>texture.dispose(),[texture])
  useFrame((_,dt)=>{
    if(!ball.current)return
    const attitude=read()
    const p=MathUtils.clamp(attitude.pitch,-.84,.84)
    const r=MathUtils.clamp(attitude.roll,-.83,.83)
    ball.current.rotation.x=reduced?p:MathUtils.damp(ball.current.rotation.x,p,6.5,dt)
    ball.current.rotation.z=reduced?r:MathUtils.damp(ball.current.rotation.z,r,6.5,dt)
  })
  return <group position={at}>
    <ConsoleFrame at={[0,0,-.015]} size={[.26,.254,.044]} edges={[.111,.104]}/>
    <Tube at={[0,0,.015]} radius={.112} length={.049} turn={[quarter,0,0]} color="#272e29" finish="alloy"/>
    <group ref={ball} position={[0,0,.005]}>
      <mesh><sphereGeometry args={[.087,32,20]}/><meshStandardMaterial map={texture} roughness={.68}/></mesh>
    </group>
    <mesh position-z={.054}><torusGeometry args={[.087,.011,7,36]}/><meshStandardMaterial color="#444c43" roughness={.57} metalness={.29}/></mesh>
    <mesh position-z={.092}><circleGeometry args={[.079,36]}/><meshPhysicalMaterial color="#c1cec4" transparent opacity={.097} depthWrite={false} roughness={.17} clearcoat={.68}/></mesh>
    <Fittings color="#e9bb73" pieces={[
      {at:[-.046,0,.093],size:[.039,.007,.006]},{at:[.046,0,.093],size:[.039,.007,.006]},
      {at:[0,0,.093],size:[.011,.014,.006]},{at:[0,-.063,.092],size:[.007,.027,.006]},
    ]}/>
    <PanelMark at={[0,-.106,.012]} size={[.158,.024]} text="ATTITUDE" ink="#ddd9bc"/>
  </group>
}

function paintTapes(ctx: CanvasRenderingContext2D, altitudeFt:number, rateFps:number, radar:boolean, flag:string) {
  ctx.fillStyle='#17201c';ctx.fillRect(0,0,432,376)
  const columns=[{x:7,caption:'ALTITUDE',unit:'FT',v:altitudeFt,step:10},{x:220,caption:'VERT SPEED',unit:'FT/S',v:rateFps,step:2.5}]
  for(const {x,caption,unit,v,step} of columns){
    ctx.fillStyle='#293330';ctx.fillRect(x+7,39,193,281)
    ctx.lineWidth=2;ctx.strokeStyle='#737c6d';ctx.strokeRect(x+7,39,193,281)
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillStyle='#e3e3c8';ctx.font='700 24px monospace';ctx.fillText(caption,x+102,22,184)
    ctx.save()
    ctx.beginPath();ctx.rect(x+9,42,189,274);ctx.clip()
    const base=Math.floor(v/step)
    for(let i=-4;i<=4;i++){
      const tick=(base+i)*step
      const y=180+(v-tick)/step*36
      ctx.strokeStyle='#95a191';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+27,y);ctx.lineTo(x+48,y);ctx.stroke()
      if(radar){ctx.fillStyle='#d2d8b9';ctx.font='700 30px monospace';ctx.fillText(String(Math.round(tick)),x+94,y,92)}
    }
    ctx.restore()
    ctx.fillStyle=radar?'#e6ba71':'#cd704a'
    ctx.beginPath();ctx.moveTo(x+169,172);ctx.lineTo(x+188,161);ctx.lineTo(x+188,183);ctx.closePath();ctx.fill()
    ctx.fillStyle='#101914';ctx.fillRect(x+102,143,76,57)
    ctx.fillStyle=radar?green:amber;ctx.font='700 29px monospace'
    ctx.fillText(radar?String(v):flag,x+140,171,70)
    ctx.fillStyle='#9ba397';ctx.font='700 24px monospace';ctx.fillText(unit,x+103,342,150)
  }
}

export function LandingTapes({ at, read, radar = true, flag = 'NO LOCK' }: { at:Position; read:()=>Pick<Readout,'altitude'|'rate'>; radar?:boolean; flag?:string }) {
  const film=useMemo(()=>displayFace([.197,.177],376),[])
  const filmMaterial=useRef<MeshBasicMaterial>(null)
  const last=useRef('')
  useEffect(()=>()=>film.texture.dispose(),[film])
  useFrame(()=>{
    const ctx=film.ctx
    if(!ctx)return
    const {altitude,rate}=read()
    const altitudeFt=Math.max(0,Math.round(altitude))
    const rateFps=Math.round(rate*10)/10
    const key=radar?`${altitudeFt}/${rateFps}`:flag
    if(last.current===key)return
    last.current=key
    containFace(ctx,film.width,film.height,432,376,'#17201c',()=>paintTapes(ctx,altitudeFt,rateFps,radar,flag))
    if(filmMaterial.current?.map)filmMaterial.current.map.needsUpdate=true
  })
  return <group position={at}>
    <ConsoleFrame at={[0,0,0]} size={[.245,.226,.055]} edges={[.110,.099]}/>
    <Plate at={[0,0,.031]} size={[.219,.200,.016]} color="#262c28" finish="alloy" radius={.009}/>
    <mesh position-z={.041}><planeGeometry args={[.197,.177]}/><meshBasicMaterial ref={filmMaterial} map={film.texture} toneMapped={false}/></mesh>
  </group>
}

export function HandController({ at, read }: { at:Position; read?:()=>{pitch:number;roll:number} }) {
  const stick=useRef<Group>(null)
  useFrame((_,delta)=>{
    if(!stick.current)return
    const control=read?.()??{pitch:0,roll:0}
    stick.current.rotation.x=MathUtils.damp(stick.current.rotation.x,control.pitch,13,delta)
    stick.current.rotation.z=MathUtils.damp(stick.current.rotation.z,control.roll,13,delta)
  })
  return <group position={at}>
    <Plate at={[0,-.018,0]} size={[.15,.07,.146]} color="#62665b" finish="alloy" radius={.019}/>
    <Tube at={[0,.015,0]} radius={.055} end={.071} length={.047} color="#2d342d" finish="rubber"/>
    <group ref={stick} rotation={[.18,0,-.14]}>
      <Tube at={[0,.067,.016]} radius={.020} end={.028} length={.155} color="#a7a897" finish="alloy" turn={[.21,0,0]}/>
      <Plate at={[0,.154,.037]} size={[.108,.059,.093]} color="#313831" finish="rubber" radius={.021}/>
      <Fittings pieces={[-.033,-.011,.011,.033].map(x=>({at:[x,.176,.046],size:[.006,.004,.05],color:'#727a67'}))}/>
      <Block at={[-.017,.159,.076]} size={[.029,.026,.011]} color="#a06a52"/>
    </group>
  </group>
}
