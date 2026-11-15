import { useEffect, useMemo } from 'react'
import { fittedLine, paintDisplay } from '../outpost/displayFace'
import type { Position } from '../outpost/views'
import { Block, Plate } from '../outpost/models'
import { Fittings } from '../outpost/hardware'

export const marsIvory = '#d2c1a4'
export const marsDark = '#303943'
export const safetyGold = '#dca760'
export const statusGreen = '#88d1ba'
export const halfTurn = Math.PI / 2

export function MarsLabel({at, size, title, detail, ink='#e0ded0', background='#243134', turn}: {
  at: Position; size: [number, number]; title: string; detail?: string; ink?: string; background?: string; turn?: Position
}) {
  const [w,h] = size
  const map = useMemo(() => paintDisplay([w,h],160,(ctx,width,height) => {
    const margin = Math.min(26, width * .10)
    ctx.fillStyle = background
    ctx.fillRect(0,0,width,height)
    ctx.strokeStyle = ink
    ctx.globalAlpha = .42
    ctx.lineWidth = 2.2
    ctx.strokeRect(5,5,width-10,height-10)
    ctx.globalAlpha = 1
    ctx.fillStyle = ink
    fittedLine(ctx,title,margin,detail ? 88 : 107,width-margin*2,78,'Arial')
    if (detail) fittedLine(ctx,detail,margin,131,width-margin*2,29,'monospace',600)
  }), [w,h,title,detail,ink,background])
  useEffect(() => () => map.dispose(), [map])
  return <mesh position={at} rotation={turn}>
    <planeGeometry args={size}/>
    <meshStandardMaterial map={map} roughness={.81} emissiveMap={map} emissive="#aaafb5" emissiveIntensity={.19}
      polygonOffset polygonOffsetFactor={-3}/>
  </mesh>
}

export function MarsDisplay({at, size, label, value, active=true}: {
  at: Position; size:[number,number]; label:string; value:string; active?:boolean
}) {
  const [w,h] = size
  const map = useMemo(() => paintDisplay([w,h],196,(ctx,width,height) => {
    ctx.fillStyle = '#121e25'
    ctx.fillRect(0,0,width,height)
    const margin = Math.min(15,width*.085), inner = width-margin*2
    ctx.strokeStyle = '#4c6569'
    ctx.lineWidth = 2
    ctx.strokeRect(margin,106,inner,68)
    for(let i=1;i<5;i++){
      ctx.fillStyle = '#273c41'
      ctx.fillRect(margin+i*inner/5,106,1,68)
    }
    ctx.fillStyle = '#cfe1de'
    fittedLine(ctx,label,margin,35,inner,23)
    ctx.fillStyle = active ? '#97dbbb' : '#f7ba6a'
    fittedLine(ctx,value,margin,83,inner,39)
    ctx.beginPath()
    ctx.moveTo(margin,154)
    ctx.lineWidth = 2.6
    ctx.strokeStyle = ctx.fillStyle
    for(let i=1; i<=44; i++){
      const span = i / 44
      const y = active ? 152-span*18-Math.sin(i*.89)*3-Math.sin(i*.38)*6 : 151-Math.sin(i*.59)*3
      ctx.lineTo(margin+span*inner,y)
    }
    ctx.stroke()
  }),[w,h,label,value,active])
  useEffect(() => () => map.dispose(), [map])
  return <group position={at}>
    <Plate at={[0,0,0]} size={[w+.12,h+.11,.062]} color="#232b2b" radius={.019} finish="paint"/>
    <mesh position-z={.035}>
      <planeGeometry args={size}/>
      <meshStandardMaterial map={map} emissiveMap={map} emissive="#c0d4cd" emissiveIntensity={.92} roughness={.47}/>
    </mesh>
  </group>
}

export function TreadPlate({at,size,color='#4b4a45'}: {at:Position;size:Position;color?:string}) {
  const [w,h,d] = size
  return <group position={at}>
    <Plate at={[0,0,0]} size={size} color={color} radius={.04} finish="alloy"/>
    <Fittings pieces={Array.from({length:Math.floor(d/.16)},(_,row) => Array.from({length:Math.floor(w/.16)},(_,col) => ({
      at: [-w/2+.1+col*.16,h/2+.005,-d/2+.1+row*.16] as Position, size:[.081,.018,.018] as Position,
      turn: [0,(row+col)%2===0?.78:-.78,0] as Position, color: (row+col)%4===0?'#827665':'#67645b',
    }))).flat()}/>
  </group>
}

export function StatusStrip({at, active}: {at:Position;active:boolean}) {
  const glow=active?statusGreen:safetyGold
  return <group position={at}>
    <Block at={[0,0,0]} size={[.29,.086,.04]} color={marsDark}/>
    {[-.086,0,.086].map((x,i)=><Block key={x} at={[x,0,.024]} size={[.035,.044,.016]}
      color={i===2&&!active?'#774c39':glow} glow={i===2&&!active?undefined:glow}/>)}
  </group>
}

export function SupplyCase({at, build='sand', tag}: {at:Position;build?:'sand'|'rust'|'cool';tag?:string}) {
  const color=build==='rust'?'#9d5b37':build==='cool'?'#5e7881':'#8f8271'
  return <group position={at}>
    <Plate at={[0,.19,0]} size={[.7,.38,.48]} radius={.055} color={color} finish="paint"/>
    <Plate at={[0,.383,0]} size={[.71,.08,.49]} radius={.018} color={color} finish="paint"/>
    <Fittings pieces={[-.239,.239].flatMap(x => [
      {at:[x,.31,.25],size:[.082,.10,.034],color:'#323b3d'},
      {at:[x,.23,.252],size:[.023,.075,.022],color:'#b9b19b'},
      {at:[x,.052,-.18],size:[.13,.092,.13],color:'#524f47'},
    ])}/>
    <Plate at={[0,.353,.266]} size={[.134,.051,.034]} color="#454844" radius={.02}/>
    {tag&&<MarsLabel at={[0,.187,.245]} size={[.27,.096]} title={tag} ink="#282c29" background="#c6b89e"/>}
  </group>
}
