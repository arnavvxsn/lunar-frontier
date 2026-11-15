import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, MathUtils, SRGBColorSpace } from 'three'
import type { Group } from 'three'
import { Block, Plate, Tube } from '../../outpost/models'
import { Cable, Fittings } from '../../outpost/hardware'
import { fittedLine, paintDisplay } from '../../outpost/displayFace'
import type { Position } from '../../outpost/views'

const guidanceKeys=['VERB','+','7','8','9','CLR','NOUN','−','4','5','6','PRO','0','1','2','3','KEY','ENTR','RSET']

const quarterTurn=Math.PI/2
const enamel='#a6a6a0'
const etched='#e7e1cf'

export function PanelPlaque({at,size,label,detail,turn,tint=etched,bright=false}:{
  at:Position;size:[number,number];label:string;detail?:string;turn?:Position;tint?:string;bright?:boolean
}) {
  const [faceWidth,faceHeight]=size
  const map=useMemo(()=>paintDisplay([faceWidth,faceHeight],128,(ctx,w)=>{
    const left=Math.min(15,w*.08)
    ctx.fillStyle='#252a29';ctx.fillRect(0,0,w,128)
    ctx.strokeStyle='#788079';ctx.lineWidth=2;ctx.strokeRect(3,3,w-6,122)
    ctx.fillStyle=tint;fittedLine(ctx,label.toUpperCase(),left,detail?58:84,w-left*2,detail?46:55,'Arial')
    if(detail){
      ctx.fillStyle=bright?tint:'#c1c1ae'
      fittedLine(ctx,detail.toUpperCase(),left,103,w-left*2,27,'Arial',600)
    }
  }),[faceWidth,faceHeight,label,detail,tint,bright])
  useEffect(()=>()=>map.dispose(),[map])
  return <mesh position={at} rotation={turn} renderOrder={3}>
    <planeGeometry args={size}/>
    <meshStandardMaterial color="#fff" map={map} roughness={.63} metalness={.12}
      emissiveMap={map} emissive={bright?'#f4dbb3':'#bdbcb2'} emissiveIntensity={bright?.8:.32} polygonOffset polygonOffsetFactor={-2}/>
  </mesh>
}

export function MechGauge({at,radius,title,sensor,level,turn,caution=false}:{
  at:Position;radius:number;title:string;sensor:string;level:number;turn?:Position;caution?:boolean
}) {
  const dial=useMemo(()=>{
    const c=document.createElement('canvas');c.width=c.height=256
    const ctx=c.getContext('2d')
    if(ctx){
      const deco=ctx.createLinearGradient(0,0,0,256);deco.addColorStop(0,'#252c2b');deco.addColorStop(1,'#111a19')
      ctx.fillStyle=deco;ctx.fillRect(0,0,256,256)
      ctx.fillStyle='#eee8d1';ctx.strokeStyle='#e9dfcb';ctx.textAlign='center'
      for(let i=0;i<29;i++){
        const a=-2.28+i/28*4.56, x=Math.sin(a), y=-Math.cos(a)
        ctx.lineWidth=i%7===0?4:2
        ctx.beginPath();ctx.moveTo(128+x*(i%7===0?87:97),126+y*(i%7===0?87:97))
        ctx.lineTo(128+x*109,126+y*109);ctx.stroke()
        if(i%7===0){ctx.font='bold 16px monospace';ctx.fillText(String(i/7*25),128+x*73,132+y*73)}
      }
      ctx.font='bold 22px Arial';ctx.fillText(sensor,128,188,152)
      ctx.fillStyle='#b9b0a0';ctx.font='600 15px Arial';ctx.fillText(title,128,215,172)
      ctx.strokeStyle='#bc6332';ctx.lineWidth=5;ctx.beginPath();ctx.arc(128,126,99,.65,.96);ctx.stroke()
    }
    const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace
    return t
  },[title,sensor])
  useEffect(()=>()=>dial.dispose(),[dial])
  const needle=useRef<Group>(null)
  const angle=2.28-MathUtils.clamp(level,0,1)*4.56
  useFrame((_,dt)=>{if(needle.current)needle.current.rotation.z=MathUtils.damp(needle.current.rotation.z,angle,8,dt)})
  return <group position={at} rotation={turn}>
    <Tube at={[0,0,0]} radius={radius*1.10} length={.026} turn={[quarterTurn,0,0]} color="#686a62" finish="alloy"/>
    <mesh position={[0,0,.019]}>
      <circleGeometry args={[radius,44]}/>
      <meshStandardMaterial map={dial} emissiveMap={dial} emissive="#c5bd9d" emissiveIntensity={.21} roughness={.64}/>
    </mesh>
    <group ref={needle} position={[0,0,.022]} rotation={[0,0,angle]}>
      <Block at={[0,radius*.40,.005]} size={[radius*.039,radius*.94,.008]} color={caution?'#ffbb7f':'#f5e5bc'} glow={caution?'#9b472b':undefined}/>
    </group>
    <Tube at={[0,0,.028]} radius={radius*.098} length={.014} turn={[quarterTurn,0,0]} color="#97988e" finish="alloy"/>
    <mesh position={[0,0,.033]} renderOrder={6}>
      <circleGeometry args={[radius*.952,32]}/><meshPhysicalMaterial color="#e6f6ef" metalness={.19} roughness={.29} transparent opacity={.075} depthWrite={false} clearcoat={.9}/>
    </mesh>
  </group>
}

export function AttitudeBall({at,radius,pitch=0,roll=0,turn}:{
  at:Position;radius:number;pitch?:number;roll?:number;turn?:Position
}) {
  const face=useMemo(()=>{
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256
    const c=canvas.getContext('2d')
    if(c){
      const grad=c.createLinearGradient(0,0,0,256)
      grad.addColorStop(0,'#526c7c');grad.addColorStop(.47,'#3e647b');grad.addColorStop(.49,'#ffffff')
      grad.addColorStop(.51,'#332c21');grad.addColorStop(1,'#64483a')
      c.fillStyle=grad;c.fillRect(0,0,512,256)
      c.strokeStyle='#efecd8';c.fillStyle='#efecd8';c.font='bold 17px Arial'
      for(let n=0;n<8;n++){
        const x=n*64+32
        c.lineWidth=.95;c.beginPath();c.moveTo(x,15);c.lineTo(x+1,240);c.stroke()
        for(let step=-3;step<=3;step++){
          const y=128+step*21
          c.lineWidth=step===0?3:1.5;c.beginPath();c.moveTo(x-15,y);c.lineTo(x+15,y);c.stroke()
          if(step)c.fillText(String(Math.abs(step)*10),x+16,y+4)
        }
      }
    }
    const t=new CanvasTexture(canvas);t.colorSpace=SRGBColorSpace;return t
  },[])
  useEffect(()=>()=>face.dispose(),[face])
  return <group position={at} rotation={turn}>
    <Tube at={[0,0,0]} radius={radius*1.16} length={.045} turn={[quarterTurn,0,0]} color="#a0a096" finish="alloy"/>
    <Tube at={[0,0,.026]} radius={radius*1.05} length={.031} turn={[quarterTurn,0,0]} color="#272e2e" finish="rubber"/>
    <mesh position={[0,0,.059]} rotation={[pitch,1.46,roll]}>
      <sphereGeometry args={[radius,36,24]}/>
      <meshPhysicalMaterial map={face} roughness={.42} metalness={.07} clearcoat={.27}/>
    </mesh>
    {[-1,1].map(side=><Block key={side} at={[side*radius*.65,0,.089+radius*.64]} size={[radius*.66,.008,.009]} color="#f7ce85" turn={[0,0,side*.07]}/>)}
    <PanelPlaque at={[0,radius+ .048,.05]} size={[radius*2.17,.033]} label="ATTITUDE INDICATOR"/>
  </group>
}

export function Dsky({at,scale=1,program='00',register='+00000',color='#c5dc9c',turn}:{
  at:Position;scale?:number;program?:string;register?:string;color?:string;turn?:Position
}) {
  const keymap=useMemo(()=>paintDisplay([.24,.184],368,(ctx,w)=>{
    ctx.fillStyle='#222624';ctx.textAlign='center';ctx.textBaseline='middle'
    guidanceKeys.forEach((key,i)=>fittedLine(ctx,key,(i%5+.5)*w/5,(Math.floor(i/5)+.5)*92,w*.145,25,'Arial'))
  }),[])
  const bitmap=useMemo(()=>paintDisplay([.24,.153],332,(ctx,w,h)=>{
    ctx.fillStyle='#080e0d';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#788975';ctx.lineWidth=3;ctx.strokeRect(4,4,w-8,h-8)
    ctx.textAlign='center'
    ;[['PROG',program],['VERB','06'],['NOUN','62']].forEach(([name,value],i)=>{
      const x=(i+.5)*w/3
      ctx.fillStyle='#ccc8ac';fittedLine(ctx,name,x,39,w/3-18,22,'Arial')
      ctx.fillStyle=color;fittedLine(ctx,value,x,87,w/3-18,49)
    })
    for(let i=0;i<3;i++){
      ctx.fillStyle='#111c14';ctx.fillRect(10,109+i*66,w-20,59)
      ctx.fillStyle=color;fittedLine(ctx,i===0?register:i===1?'+00000':'−00000',w/2,151+i*66,w-36,44)
    }
  }),[program,register,color])
  useEffect(()=>()=>bitmap.dispose(),[bitmap])
  useEffect(()=>()=>keymap.dispose(),[keymap])
  return <group position={at} scale={scale} rotation={turn}>
    <Plate at={[0,0,0]} size={[.29,.405,.061]} color="#8e958b" radius={.013} finish="alloy"/>
    <Plate at={[.001,.102,.038]} size={[.251,.172,.018]} color="#272d2a" radius={.007} finish="rubber"/>
    <mesh position={[.001,.101,.049]}>
      <planeGeometry args={[.24,.153]}/>
      <meshStandardMaterial map={bitmap} emissiveMap={bitmap} emissive="#b5d39b" emissiveIntensity={.95} roughness={.61}/>
    </mesh>
    <Fittings pieces={guidanceKeys.map((_,i)=>({at:[(i%5-2)*.048,.001-Math.floor(i/5)*.046,.048],size:[.041,.039,.017],color:[0,5,6,11,15,17,18].includes(i)?'#e6ded0':'#bfc1ab'}))}/>
    <mesh position={[0,-.068,.057]}>
      <planeGeometry args={[.24,.184]}/><meshStandardMaterial map={keymap} transparent depthWrite={false}/>
    </mesh>
  </group>
}

const cues=['MAIN BUS','FUEL CELL','AC BUS','SPS','GUIDANCE','OXYGEN','SUIT','CO₂','GYRO','TEMP','RADAR','COMM']
export function WarningBank({at,fault=false,turn,scale=1}:{at:Position;fault?:boolean;turn?:Position;scale?:number}) {
  return <group position={at} rotation={turn} scale={scale}>
    <Plate at={[0,0,0]} size={[.44,.161,.04]} radius={.013} color="#6d7264" finish="alloy"/>
    {cues.map((cue,i)=>{
      const active=fault && [0,1,2,4,5].includes(i)
      const x=(i%4-1.5)*.104, y=(1-Math.floor(i/4))*.045
      return <group key={cue} position={[x,y,.029]}>
        <Block at={[0,0,0]} size={[.095,.034,.013]} color={active?'#db8d52':'#313834'} glow={active?'#b25731':undefined}/>
        <PanelPlaque at={[0,0,.008]} size={[.089,.027]} label={cue} tint={active?'#ffc478':'#c8c7a9'} bright={active}/>
      </group>
    })}
  </group>
}

export function Controller({at,turn,throttle=false,scale=1}:{at:Position;turn?:Position;throttle?:boolean;scale?:number}) {
  return <group position={at} rotation={turn} scale={scale}>
    <Plate at={[0,0,0]} size={[.19,.076,.188]} color="#7a7f73" finish="alloy"/>
    {[.045,.028,.016].map((radius,i)=><Tube key={radius} at={[0,.053+i*.016,-.034]} radius={radius} length={.023} color="#363b36" finish="rubber"/>)}
    <Tube at={[0,.137,-.013]} radius={.021} length={.142} turn={[.18,0,-.13]} color="#81877b" finish="alloy"/>
    <Plate at={[.014,.223,.02]} size={throttle?[.142,.049,.068]:[.079,.122,.076]}
      color={throttle?'#cbc8b2':'#424643'} radius={.022} turn={[.29,0,-.08]} finish={throttle?'alloy':'rubber'}/>
    <Block at={[.013,.235,.06]} size={[.032,.024,.016]} color={throttle?'#b98758':'#92594b'}/>
    <Cable points={[[.031,.047,-.03],[.134,.01,-.03],[.138,-.081,-.081],[.19,-.1,-.09]]} color="#323d33" radius={.012}/>
  </group>
}

export function CameraMount({at,turn}: {at:Position;turn?:Position}) {
  return <group position={at} rotation={turn}>
    <Tube at={[0,.145,-.033]} radius={.017} length={.23} color="#a8a697" finish="alloy"/>
    <Plate at={[0,.035,0]} size={[.124,.108,.17]} color="#343735" finish="rubber" radius={.014}/>
    <Tube at={[0,.028,-.101]} radius={.041} length={.067} turn={[quarterTurn,0,0]} color="#777c74" finish="alloy"/>
    <Tube at={[0,.028,-.143]} radius={.033} length={.016} turn={[quarterTurn,0,0]} color="#263741" finish="alloy"/>
    <PanelPlaque at={[0,.034,.086]} size={[.087,.037]} label="16 MM" detail="DAC"/>
    <Cable points={[[.047,.07,.015],[.074,.15,.018],[.068,.215,-.058]]} radius={.008} color="#6d6651"/>
  </group>
}

export function Stowage({at,turn,letters,width=.45}:{at:Position;turn?:Position;letters:string;width?:number}) {
  return <group position={at} rotation={turn}>
    <Plate at={[0,0,0]} size={[width,.49,.141]} color="#acab94" finish="fabric" radius={.056}/>
    <Plate at={[0,.04,.084]} size={[width-.057,.324,.041]} color="#c1bfab" finish="fabric" radius={.021}/>
    {[-1,1].map(side=><group key={side}>
      <Plate at={[side*width*.32,.005,.109]} size={[.047,.451,.014]} color="#6e7469" finish="fabric"/>
      <Plate at={[side*width*.32,.018,.119]} size={[.065,.044,.015]} color={enamel} radius={.008} finish="alloy"/>
    </group>)}
    <PanelPlaque at={[0,.044,.11]} size={[width*.48,.069]} label={letters} detail="CREW EQUIPMENT"/>
  </group>
}
