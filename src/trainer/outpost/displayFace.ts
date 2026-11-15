import { CanvasTexture, SRGBColorSpace } from 'three'

export type FaceSize = readonly [number,number]
type Painter = (ctx:CanvasRenderingContext2D,width:number,height:number) => void

// The bitmap follows the physical aperture, so a pixel is square on the mesh.
export function displayFace([w,h]:FaceSize, designHeight:number) {
  const width=h>0?designHeight*w/h:designHeight
  const canvas=document.createElement('canvas')
  const scale=Math.min(2,1024/Math.max(width,designHeight))
  canvas.width=Math.max(1,Math.round(width*scale))
  canvas.height=Math.max(1,Math.round(designHeight*scale))
  const ctx=canvas.getContext('2d')
  ctx?.scale(canvas.width/width,canvas.height/designHeight)
  const texture=new CanvasTexture(canvas)
  texture.colorSpace=SRGBColorSpace
  texture.anisotropy=8
  return {width,height:designHeight,ctx,texture}
}

export function paintDisplay(size:FaceSize,height:number,paint:Painter) {
  const face=displayFace(size,height)
  if(face.ctx)paint(face.ctx,face.width,face.height)
  return face.texture
}

export function fittedLine(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,maxWidth:number,size:number,family='monospace',weight=700) {
  ctx.font=`${weight} ${size}px ${family}`
  const width=ctx.measureText(text).width
  if(width>maxWidth)ctx.font=`${weight} ${size*maxWidth/width}px ${family}`
  ctx.fillText(text,x,y)
}

// Registers and gauges with a fixed layout retain its proportions within the aperture.
export function containFace(ctx:CanvasRenderingContext2D,w:number,h:number,designW:number,designH:number,fill:string,paint:()=>void) {
  const factor=Math.min(w/designW,h/designH)
  ctx.fillStyle=fill
  ctx.fillRect(0,0,w,h)
  ctx.save()
  ctx.translate((w-designW*factor)/2,(h-designH*factor)/2)
  ctx.scale(factor,factor)
  paint()
  ctx.restore()
}
