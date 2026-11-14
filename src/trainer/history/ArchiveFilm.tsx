import { useEffect, useRef } from 'react'
import type { WeatherId } from '../weather/archive'
import type { SceneBeat } from './chapters'

type Painter = CanvasRenderingContext2D
type Point = [number, number]
const W = 960, H = 540
const TAU = Math.PI * 2
const lerp = (a: number,b: number,t: number) => a + (b-a)*t
const ease = (v: number) => { const t = Math.max(0,Math.min(v,1)); return t*t*(3-2*t) }
const noise = (n: number) => { const v = Math.sin(n*128.19 + 7.27)*41358.23; return v-Math.floor(v) }
const stars = Array.from({length:168}, (_,i) => [noise(i*9+2)*W,noise(i*9+3)*H,noise(i*9+4)] as const)

function sphere(ctx: Painter,x: number,y: number,r: number,type: 'earth'|'moon'|'mars'|'sun',t: number) {
  const palette = {earth:['#b0dae4','#3e7d9f','#091e39'], moon:['#cbc7b7','#898c91','#252a34'],mars:['#f2ba8c','#b05e44','#381c25'],sun:['#fff1a4','#ef8c37','#a52b1a']}[type]
  const light = ctx.createRadialGradient(x-r*.32,y-r*.27,0,x+r*.14,y+r*.13,r*1.15)
  light.addColorStop(0,palette[0]);light.addColorStop(.52,palette[1]);light.addColorStop(1,palette[2])
  ctx.save()
  ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.clip()
  ctx.fillStyle=light;ctx.fillRect(x-r,y-r,r*2,r*2)
  if(type==='earth') {
    const regions = [[[-.59,-.45],[-.4,-.6],[-.21,-.55],[-.12,-.36],[-.28,-.27],[-.22,-.07],[-.42,-.11],[-.53,-.3]],
      [[-.29,-.09],[-.1,-.04],[.02,.12],[-.12,.35],[-.26,.58],[-.29,.36],[-.4,.1]],
      [[.09,-.34],[.34,-.44],[.61,-.38],[.82,-.12],[.54,-.02],[.44,-.1],[.39,.19],[.26,.35],[.1,.16],[.16,-.06],[.01,-.17]]]
    regions.forEach((region,i)=>path(ctx,region.map(([a,b])=>[x+(a+t*.013)*r,y+b*r]), i===1?'#657e5e':'#688a68',true))
    for(let i=0;i<16;i++) {
      ctx.beginPath()
      ctx.ellipse(x+(noise(i+22)-.5)*r*1.6,y+(noise(i+56)-.5)*r*1.68,r*(.1+noise(i+64)*.26),r*.036,(noise(i+78)-.5)*1.28,0,TAU)
      ctx.fillStyle=i%2?'#c6dfdd55':'#dae8ea26';ctx.fill()
    }
  } else {
    for(let i=0;i<105;i++) {
      const u=noise(i*5+4),v=noise(i*5+7),rr=r*(.01+noise(i*5+3)**3*.14)
      ctx.fillStyle= type==='sun' ? (i%2?'#ffdfa836':'#83361c39') : (i%2?'#170f1536':'#f4ddce27')
      ctx.beginPath();ctx.ellipse(x+(u-.5)*r*1.95,y+(v-.5)*r*1.95,rr,rr*.69,i*.83,0,TAU);ctx.fill()
    }
  }
  ctx.restore()
  ctx.beginPath();ctx.arc(x,y,r,0,TAU)
  ctx.strokeStyle=type==='sun'?'#ffd18b':type==='earth'?'#9ddefb93':'#c7b9a274';ctx.lineWidth=1.5;ctx.stroke()
}

function path(ctx:Painter,points: Point[],color:string,fill=false,width=1) {
  ctx.beginPath();points.forEach(([x,y],i)=>i===0?ctx.moveTo(x,y):ctx.lineTo(x,y))
  if(fill) {ctx.closePath(); ctx.fillStyle=color;ctx.fill()}
  else {ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
}

function light(ctx:Painter,x:number,y:number,r:number,color:string) {
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,'#00000000')
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
}

function label(ctx:Painter,text:string,x:number,y:number,color='#b6d5da') {
  ctx.font='600 12px monospace';ctx.fillStyle=color;ctx.fillText(text,x,y)
}

function sweep(ctx:Painter,x:number,y:number,ry:number,rx:number,t:number,color:string) {
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,-.20,t,t+Math.PI*1.52)
  ctx.strokeStyle=color;ctx.lineWidth=1.1;ctx.stroke()
}

function spacecraft(ctx:Painter,x:number,y:number,scale:number,roll:number) {
  ctx.save();ctx.translate(x,y);ctx.rotate(roll);ctx.scale(scale,scale)
  for(const side of [-1,1]){
    ctx.fillStyle='#112337';ctx.fillRect(side<0?-100:29,-16,71,30)
    ctx.strokeStyle='#75a2b3';ctx.strokeRect(side<0?-100:29,-16,71,30)
    for(let k=0;k<7;k++)path(ctx,[[side*(30+k*10),-15],[side*(30+k*10),13]],'#6081a0')
    path(ctx,[[side*17,0],[side*30,0]],'#cdb89d',false,3)
  }
  const coat=ctx.createLinearGradient(-20,-20,19,18);coat.addColorStop(0,'#dfd6ba');coat.addColorStop(.6,'#ac8d59');coat.addColorStop(1,'#4d4137')
  ctx.fillStyle=coat;ctx.fillRect(-21,-22,42,47)
  ctx.fillStyle='#435361';ctx.fillRect(-15,-15,24,15)
  ctx.fillStyle='#9cb3b1';ctx.fillRect(-11,-12,13,7)
  ctx.beginPath();ctx.ellipse(13,-29,18,10,-.5,0,TAU);ctx.fillStyle='#c1c9c3';ctx.fill()
  path(ctx,[[13,-28],[20,-42]],'#e6ddd0',false,2)
  ctx.restore()
}

function waves(ctx: Painter,t:number,color:string,x=552,y=124) {
  for(let i=0;i<3;i++) {
    const phase=(t*.24+i*.33)%1
    ctx.beginPath();ctx.ellipse(x+phase*126,y+phase*26,70+phase*250,31+phase*82,.19,-1.49,1.55)
    ctx.globalAlpha=(1-phase)*.74
    ctx.strokeStyle=color;ctx.lineWidth=4-phase*3;ctx.stroke()
  }
  ctx.globalAlpha=1
}

function aurora(ctx:Painter,t:number,color:string,x:number,y:number,scale:number) {
  for(let i=0;i<15;i++){
    const points=Array.from({length:50},(_,j):Point=>[x+j*9*scale,y+Math.sin(j*.19+t*.59+i*.08)*24*scale+Math.cos(j*.35+t+i*.11)*9*scale+i*2.2])
    ctx.globalAlpha=.51-i*.028
    path(ctx,points,color,false,2.7+i*.24)
  }
  ctx.globalAlpha=1
}

function city(ctx:Painter,t:number,beat:number) {
  const ground=380
  ctx.fillStyle='#111925';ctx.fillRect(0,ground,W,H-ground)
  for(let i=0;i<24;i++){
    const x=i*46-20,w=34+noise(i+38)*27,h=27+noise(i+33)*105
    ctx.fillStyle=i%3?'#1d2c38':'#293a45';ctx.fillRect(x,ground-h,w,h)
    for(let a=0;a<3;a++) for(let j=0;j<Math.floor(h/14)-1;j++){
      const alive=beat===0 ? t < .8+i*.06 : beat===1 ? i%9===0 : t > .55+i*.052
      ctx.fillStyle=alive&&noise(i*21+a*5+j)>.36?'#f1be6f':'#101d24'
      ctx.fillRect(x+7+a*9,ground-h+9+j*14,3,5)
    }
  }
  for(const x of [493,714,899]){
    path(ctx,[[x-38,366],[x,159],[x+36,366]],'#6d8589',false,3)
    for(const y of [216,247,278])path(ctx,[[x-45,y],[x+45,y]],'#6d8589',false,1.6)
  }
  for(let j=0;j<3;j++){
    const y=217+j*31
    ctx.beginPath();ctx.moveTo(447,y);ctx.quadraticCurveTo(607,y+78,714,y);ctx.quadraticCurveTo(817,y+78,944,y)
    ctx.strokeStyle=beat===0&&t<1.3?'#aec3bb':'#405660';ctx.lineWidth=1.2;ctx.stroke()
  }
}

function render(ctx: Painter,id:WeatherId,beat:number,t:number,color:string) {
  const backgrounds: Record<WeatherId, [string,string]> = {
    carrington:['#44291e','#100f16'],apollo:['#263647','#090e18'],quebec:['#164052','#101222'],
    march91:['#211e43','#0d1224'],halloween:['#32251f','#10121d'],stereo:['#122f37','#07151c'],
    september:['#52271f','#161121'],crossworld:['#152d4d','#0a1427'],gannon:['#143a39','#081622'],
  }
  const [hue,black]=backgrounds[id]
  const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,black);g.addColorStop(.48,hue);g.addColorStop(1,'#070b12')
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H)
  for(const [x,y,n] of stars){
    ctx.globalAlpha=.22+n*.6;ctx.fillStyle='#c5d4e4';ctx.fillRect(x-t*(.8+n*2),y,1+n,1+n)
  }
  ctx.globalAlpha=1
  ctx.save()
  const cut=ease(t*.19)
  ctx.translate(678,253)
  ctx.scale(1+cut*.071,1+cut*.071)
  ctx.translate(-678+Math.sin(t*.27)*7,-253+cut*(beat===1?11:-7))
  if(id==='carrington') {
    if(beat===0){
      ctx.fillStyle='#262722';ctx.fillRect(516,52,318,330)
      ctx.fillStyle='#cdb78b';ctx.fillRect(529,65,292,304)
      ctx.strokeStyle='#716349';ctx.strokeRect(538,73,273,287)
      ctx.beginPath();ctx.arc(675,208,96,0,TAU);ctx.fillStyle='#e4cd98';ctx.fill();ctx.stroke()
      for(const [x,y] of [[649,211],[663,223],[682,202],[708,165],[631,177]]){
        ctx.beginPath();ctx.ellipse(x,y,5,2,.3,0,TAU);ctx.fillStyle='#514538';ctx.fill()
      }
      if(t>.8){
        light(ctx,676,212,48+6*Math.sin(t),'#fff5ce')
        ctx.strokeStyle='#fff4cf';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(676,212,15,7,.8,0,TAU);ctx.stroke()
      }
      label(ctx,'SOLAR SKETCH · 1859',548,340,'#493e30')
    } else if(beat===1) {
      ctx.fillStyle='#644737';ctx.fillRect(485,326,458,52)
      path(ctx,[[558,252],[678,253],[678,311],[903,311]],'#bb9357',false,5)
      ctx.fillStyle='#a38159';ctx.fillRect(586,309,151,23)
      ctx.save();ctx.translate(601,304);ctx.rotate(-.11+.11*Math.sin(5*t));ctx.fillStyle='#bd9b64';ctx.fillRect(0,-6,118,12);ctx.restore()
      for(const x of [562,687,887]){ctx.fillStyle='#b08a54';ctx.fillRect(x,223,12,68)}
      if(t>.65){light(ctx,681,268,34,'#ffe3ac');path(ctx,[[676,257],[685,264],[677,270],[687,278]],'#fff3c6',false,1.6)}
      label(ctx,'TELEGRAPH LINE',576,209,color)
    } else { sphere(ctx,713,326,145,'earth',t);aurora(ctx,t,'#e18d78',503,203,.93) }
  } else if(id==='quebec') {
    city(ctx,t,beat)
    if(beat!==2)aurora(ctx,t,beat===0?'#74d6be':'#527f91',499,129,1.1)
    if(beat===0&&t>1.1&&t<2)light(ctx,755,259,57,'#ffe3bba8')
    if(beat===1)label(ctx,'TRANSMISSION LINES · PROTECTION TRIPPED',510,151,color)
    if(beat===2)label(ctx,'RESTORATION · SEQUENCE RECONSTRUCTION',502,137,color)
  } else if(id==='apollo') {
    path(ctx,[[370,402],[521,344],[632,354],[718,320],[806,343],[960,282],[960,540],[370,540]],'#323b49',true)
    path(ctx,[[371,424],[521,388],[655,404],[803,365],[960,394],[960,540],[371,540]],'#515360',true)
    sphere(ctx,776,124,35,'earth',t)
    for(const x of [654,671,688]){
      ctx.fillStyle='#d8d6c5';ctx.fillRect(x-2,356,4,17);ctx.fillRect(x-5,348,10,10)
    }
    ctx.fillStyle='#6f7f80';ctx.fillRect(722,302,126,65)
    ctx.strokeStyle='#abc0bf';ctx.strokeRect(721,297,128,69)
    if(beat===1){ctx.fillStyle='#2a3841';ctx.fillRect(730,310,107,53);path(ctx,[[730,305],[838,305],[838,363]],'#e3ba85',false,5)}
    if(beat===0)waves(ctx,t,color,531,141)
    if(beat===1){
      for (const x of [750,772,794,816]) {
        ctx.fillStyle='#d6caba'
        ctx.beginPath();ctx.arc(x,329,4,0,TAU);ctx.fill();ctx.fillRect(x-3,335,6,13)
      }
      path(ctx,[[741,345],[829,345]],'#9faf9a',false,2)
      if (t>1) label(ctx,'SHELTER · PRACTICE CUTAWAY',691,280,color)
    }
    if (beat===2) label(ctx,'AUGUST 1972 · APOLLO FLIGHTS ON EARTH',505,190,color)
  } else if(id==='march91') {
    const center = beat===2 ? 754 : 700
    sphere(ctx,center,256,beat===2 ? 106 : 83,'earth',t)
    for(let i=0;i<4;i++) sweep(ctx,center,259,79+i*16,133+i*18,t*.17+i*.19, i<2?'#8fc7e286':'#caa4eb95')
    if(beat>0)for(let i=0;i<78;i++){
      const a=t*.31+i*.59,r=117+(i%9)*5 + (beat===2?18:0)
      ctx.fillStyle=i%2===0?'#d7b2ff':'#7fabd6'
      ctx.fillRect(center+Math.cos(a)*r,258+Math.sin(a)*r*.67,2.2,2.2)
    }
    if (beat < 2) {
      spacecraft(ctx,572+t*11,154+t*3,.51,-.6+t*.04)
      label(ctx,'CRRES',514,127,color)
      if(beat===1) waves(ctx,t,'#d4aaff',537,180)
    } else {
      path(ctx,[[801,125],[826,104],[917,104]],'#c7aaeb7d',false,1.2)
      label(ctx,'INJECTED PARTICLES',795,89,color)
    }
  } else if(id==='stereo') {
    sphere(ctx,585,282,67,'sun',t)
    sweep(ctx,605,268,146,218,0,'#84aab47d')
    sweep(ctx,605,268,179,277,.16,'#71939e66')
    sphere(ctx,836,326,24,'earth',t)
    const n=ease(t*.32+.14)
    path(ctx,[[589,267],[663,216],[714,154],[824,85]],'#eba87786',false,1.7)
    light(ctx,lerp(596,820,n),lerp(269,93,n),60,'#ff99755b')
    if(beat===1) {
      spacecraft(ctx,799,164,.63,-.38+t*.025)
      waves(ctx,t,'#eda17e',662,123)
      label(ctx,'STEREO-A · DIRECT HIT',734,233,color)
    } else {
      spacecraft(ctx,775,128,.29,-.38)
      label(ctx,'STEREO-A',758,175,color)
    }
    label(ctx,beat===2 ? 'EARTH · MISSED' : 'EARTH',816,367,color)
  } else if(id==='halloween') {
    sphere(ctx,753,344,146,'earth',t)
    spacecraft(ctx,636+Math.sin(t*.61)*33,186+Math.sin(t*.26)*24,.78,-.08+t*.041)
    if(beat<2)waves(ctx,t+beat*2,color,456,137)
    if(beat>0)waves(ctx,t+.85,'#a784de',543,105)
    if(beat===2)label(ctx,'MULTIPLE DISTURBANCES',546,113,color)
  } else if(id==='september') {
    if(beat===0){
      sphere(ctx,755,237,132,'sun',t)
      const extent=ease(t*.46)
      light(ctx,839,157,89+extent*50,'#ffc087a5')
      ctx.beginPath();ctx.moveTo(846,163);ctx.bezierCurveTo(868,77,911,103,900,161)
      ctx.strokeStyle='#ffe2a6';ctx.lineWidth=3;ctx.stroke()
    }else if(beat===1) {
      sphere(ctx,790,301,109,'earth',t);spacecraft(ctx,716+t*4,152,.68,-.34)
      path(ctx,Array.from({length:15},(_,i)=>[530+i*25,377-Math.sin(i*.66)*5-(i>6?Math.min((i-6)*17,80):0)]),color,false,2)
      label(ctx,'GOES-13 · 16:45 UTC',555,115,color)
    }else{
      sphere(ctx,744,268,117,'mars',t);aurora(ctx,t,'#a694e3',584,174,.7);spacecraft(ctx,866,145,.35,-.29)
    }
  } else if(id==='crossworld') {
    const objects = [[552,216,45,'earth','EARTH'],[698,155,24,'moon','MOON'],[850,269,47,'mars','MARS']] as const
    objects.forEach(([x,y,r,name,title],i)=>{
      const progress=(t*.43 + .42*i)%1
      path(ctx,[[474,369],[x,y]],'#8fcdd449',false,1.5)
      light(ctx,lerp(474,x,progress),lerp(369,y,progress),22,color)
      sphere(ctx,x,y,r,name,t)
      label(ctx,title,x-r*.62,y+r+27,color)
      if(beat===2) {
        ctx.fillStyle='#172a39cc';ctx.fillRect(x-43,y+r+38,86,27)
        label(ctx,['GOES','LRO','TGO'][i],x-13,y+r+56,color)
      }
      if(beat>0)spacecraft(ctx,x+r*.76,y-r*.9,.2+i*.024,-.45)
    })
    sphere(ctx,469,380,38,'sun',t)
  } else {
    sphere(ctx,beat===0?535:625,beat===0?273:195,beat===0?92:42,'sun',t)
    sphere(ctx,beat===0?827:756,beat===0?282:280,beat===0?51:123,'earth',t)
    if(beat===0)waves(ctx,t,color,561,234)
    else aurora(ctx,t,beat===1?'#78eea7':'#8ac7e5',551,189,.93)
    if(beat===1){ path(ctx,[[795,148],[826,127],[864,109]],'#b0e8da',false,1.8);spacecraft(ctx,873,106,.32,.33) }
    if(beat===2)label(ctx,'SOLAR IMAGERS · SPACECRAFT · GROUND OBSERVERS',490,413,color)
  }
  ctx.restore()
  const vignette=ctx.createLinearGradient(0,0,W,0)
  vignette.addColorStop(0,'#060911ed');vignette.addColorStop(.3,'#080b12d6');vignette.addColorStop(.55,'#080b1214');vignette.addColorStop(1,'#080b1224')
  ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H)
}

export default function ArchiveFilm({ id, beat, color, shot, paused }: { id: WeatherId; beat: number; color: string; shot: SceneBeat; paused: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let start = performance.now()
    const draw = (now: number) => {
      const time = (now - start) / 1000
      render(ctx,id,beat,media.matches || paused ? 2.1 : Math.min(time, 10),color)
      if (!media.matches && !paused && time < 10) frame = requestAnimationFrame(draw)
    }
    const reset = () => { cancelAnimationFrame(frame); start = performance.now(); draw(start) }
    reset()
    media.addEventListener('change', reset)
    return () => { cancelAnimationFrame(frame); media.removeEventListener('change',reset) }
  }, [id, beat, color, paused])
  return <canvas className="archive-film" ref={canvas} width={W} height={H} role="img" aria-label={`Animated reconstruction of ${shot.title.toLowerCase()}`}/>
}
