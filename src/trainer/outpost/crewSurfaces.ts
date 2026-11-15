import {
  BufferGeometry, CanvasTexture, EquirectangularReflectionMapping, Float32BufferAttribute, RepeatWrapping, SRGBColorSpace,
} from 'three'

export type ClothSection = readonly [y:number, side:number, front:number, back:number, drift?:number]
const ringSegments = 32
const circle = Math.PI * 2
const clothShapes = new Map<string,BufferGeometry>()

export function clothShape(profile: readonly ClothSection[], ripple: number, frequency: number) {
  const key=JSON.stringify([profile,ripple,frequency])
  const found=clothShapes.get(key)
  if(found)return found

  const surface=new BufferGeometry()
  const positions:number[]=[], uv:number[]=[], indices:number[]=[]
  for(let row=0;row<profile.length;row++){
    const [y,side,front,back,drift=0]=profile[row]
    for(let col=0;col<=ringSegments;col++){
      const u=col/ringSegments, a=u*circle
      const direction=Math.cos(a)
      const wave=(Math.sin(a*5+y*frequency)*.58 + Math.sin(a*10-y*frequency*.73)*.42)*ripple
      const oval=direction>=0?front:back, fabric=1+wave
      positions.push(Math.sin(a)*side*fabric,y,drift+direction*oval*fabric)
      uv.push(u*2,y*2)
      if(row===profile.length-1||col===ringSegments)continue
      const point=row*(ringSegments+1)+col
      const top=point+ringSegments+1
      indices.push(point,point+1,top,point+1,top+1,top)
    }
  }
  surface.setAttribute('position',new Float32BufferAttribute(positions,3))
  surface.setAttribute('uv',new Float32BufferAttribute(uv,2))
  surface.setIndex(indices)
  surface.computeVertexNormals()
  const normal=surface.attributes.normal
  for(let row=0;row<profile.length;row++){
    const first=row*(ringSegments+1),last=first+ringSegments
    const x=normal.getX(first)+normal.getX(last),y=normal.getY(first)+normal.getY(last),z=normal.getZ(first)+normal.getZ(last)
    const len=Math.hypot(x,y,z)||1
    normal.setXYZ(first,x/len,y/len,z/len)
    normal.setXYZ(last,x/len,y/len,z/len)
  }
  clothShapes.set(key,surface)
  return surface
}

function addReflection(
  ctx:CanvasRenderingContext2D, x:number, y:number, reach:number, center:string, fade:string,
) {
  const source=ctx.createRadialGradient(x,y,1,x,y,reach)
  source.addColorStop(0,center)
  source.addColorStop(1,fade)
  ctx.fillStyle=source
  ctx.fillRect(x-reach,y-reach,reach*2,reach*2)
}

const finishEnvironment = new Map<'cabin'|'lunar', CanvasTexture>()

/** The helmet owns its environment map, leaving lighting in the scene unchanged. */
export function helmetEnvironment(lunar: boolean) {
  const place=lunar?'lunar':'cabin'
  const existing=finishEnvironment.get(place)
  if(existing)return existing
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=512
  const ctx=canvas.getContext('2d')
  if(ctx){
    const gradient=ctx.createLinearGradient(0,0,0,512)
    gradient.addColorStop(0,lunar?'#090a0b':'#221e1a')
    gradient.addColorStop(.36,lunar?'#050608':'#363935')
    gradient.addColorStop(.496,lunar?'#070b10':'#272826')
    gradient.addColorStop(.515,lunar?'#5e5240':'#25292c')
    gradient.addColorStop(.66,lunar?'#595043':'#202326')
    gradient.addColorStop(1,lunar?'#302820':'#101214')
    ctx.fillStyle=gradient
    ctx.fillRect(0,0,1024,512)
    if(lunar){
      ctx.beginPath()
      ctx.moveTo(0,270)
      for(let x=0;x<=1024;x+=8)ctx.lineTo(x,257+8*Math.sin(x*Math.PI/256)+3*Math.sin(x*Math.PI/64))
      ctx.lineTo(1024,515)
      ctx.lineTo(0,515)
      ctx.closePath()
      ctx.fillStyle='#82745b'
      ctx.fill()
      addReflection(ctx,197,234,26,'#fff5ddff','#f9ca8600')
      addReflection(ctx,708,297,128,'#e6d2a2ad','#30252100')
      ctx.fillStyle='#ffefd0'
      ctx.beginPath()
      ctx.arc(197,234,4.5,0,circle)
      ctx.fill()
      ctx.fillStyle='#181918a3'
      ctx.fillRect(787,278,42,25)
      ctx.fillRect(811,267,11,19)
      ctx.fillRect(831,295,21,5)
    }else{
      ctx.fillStyle='#a6b1a9'
      ctx.fillRect(138,92,182,20)
      ctx.fillStyle='#ffe6be'
      ctx.fillRect(156,96,143,11)
      ctx.fillStyle='#6d7c77'
      ctx.fillRect(610,155,168,35)
      ctx.fillStyle='#e5f0e5'
      ctx.fillRect(624,160,136,13)
      ctx.fillStyle='#656967'
      ctx.beginPath()
      ctx.moveTo(606,226)
      ctx.lineTo(677,208)
      ctx.lineTo(670,259)
      ctx.closePath()
      ctx.fill()
      addReflection(ctx,288,140,139,'#ffe2ad62','#b49c6800')
      addReflection(ctx,673,195,117,'#cee8f382','#61748100')
      for(let i=0;i<12;i++){
        ctx.fillStyle=i%4===0?'#bb8e5b':'#6f8e86'
        ctx.fillRect(387+i*10,305+(i%3)*6,6,4)
      }
    }
  }
  const reflection=new CanvasTexture(canvas)
  reflection.colorSpace=SRGBColorSpace
  reflection.mapping=EquirectangularReflectionMapping
  finishEnvironment.set(place,reflection)
  return reflection
}

let weave: {map:CanvasTexture;bumpMap:CanvasTexture;bumpScale:number;roughness:number;metalness:number}|undefined

export function pressureFabric() {
  if(weave)return weave
  function cloth(relief:boolean) {
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=256
    const ctx=canvas.getContext('2d')
    if(ctx){
      const pixels=ctx.createImageData(256,256)
      for(let y=0;y<256;y++)for(let x=0;x<256;x++){
        const offset=(y*256+x)*4
        const warp=Math.sin((x+y*.18)*Math.PI/2)*Math.cos(y*Math.PI/4)
        const grain=Math.sin(x*27.1+y*17.63)*Math.cos(y*31.83-x*15.21)
        const folds=Math.sin(x*.073+y*.041)*Math.sin(y*.095)*3
        const tone=relief?129+warp*41+grain*16:211+warp*12+grain*9+folds
        pixels.data.set([tone,tone-(relief?0:2),tone-(relief?0:7),255],offset)
      }
      ctx.putImageData(pixels,0,0)
    }
    const texture=new CanvasTexture(canvas)
    texture.wrapS=texture.wrapT=RepeatWrapping
    texture.anisotropy=8
    if(!relief)texture.colorSpace=SRGBColorSpace
    return texture
  }
  weave={map:cloth(false),bumpMap:cloth(true),bumpScale:.0024,roughness:.87,metalness:.02}
  return weave
}
