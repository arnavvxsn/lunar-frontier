import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { CanvasTexture, Color, Float32BufferAttribute, IcosahedronGeometry, MathUtils, Object3D, PlaneGeometry, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three'
import type { InstancedMesh } from 'three'
import { random, regolithMaps } from '../../outpost/materials'

import { coneGround, roverGround, roverObstacles, swell } from './sites'
import type { Site } from './sites'

function surfaceColor(x: number, z: number, y: number, site: Site) {
  const contour = .035 * Math.sin(x*.19-z*.37) + .035 * Math.sin(x*.38+z*.22)
  const ridge = MathUtils.clamp(y / 31,-.11,.12)
  const disturbance = site === 'rover'
    ? .27 * Math.exp(-(((x-1.4+Math.sin(z*.11)*2.5)/3.9)**2 + ((z+12)/26)**2))
    : .25 * Math.exp(-(((x+1)/(1.8 + Math.abs(z)*.12))**2 + ((z+12)/32)**2))
  return { contour, ridge, disturbance }
}

function Ground({site}:{site:Site}) {
  const maps = useMemo(() => {
    const maps=regolithMaps()
    maps.diffuse.repeat.set(1,1)
    maps.relief.repeat.set(1,1)
    return maps
  }, [])
  const height = site === 'rover' ? roverGround : coneGround
  const ground = useMemo(() => {
    const span = site === 'slope' ? 145 : 160
    const mesh = new PlaneGeometry(span, 165, 176, 183).rotateX(-Math.PI/2).translate(1,0,-27)
    const { position, uv } = mesh.attributes
    const colors = new Float32Array(position.count * 3)
    const sample = new Color()
    const next = random(1418)
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), z = position.getZ(i)
      const y = height(x,z)
      const { contour, ridge, disturbance } = surfaceColor(x,z,y,site)
      const grain = Math.sin(x*3.47-z*1.12)*.029*Math.cos(x*.43+z*2.98)
      const wash = Math.sin(x*.48+Math.cos(z*.17)*3.1)*Math.cos(z*.19+x*.18)*.026
      const tint = .485 + next()*.063 + contour + ridge + grain + wash - disturbance*.22
      const v = site === 'rover' ? .979 : .948
      sample.setRGB(tint,tint*v,tint*(v-.033)).toArray(colors,i*3)
      position.setY(i,y)
      uv.setXY(i,x*.245,z*.245)
    }
    mesh.setAttribute('color', new Float32BufferAttribute(colors,3))
    mesh.computeVertexNormals()
    return mesh
  },[height,site])
  useEffect(() => () => {ground.dispose();maps.diffuse.dispose();maps.relief.dispose()},[ground,maps])
  return <mesh geometry={ground} receiveShadow>
    <meshStandardMaterial vertexColors map={maps.diffuse} bumpMap={maps.relief} bumpScale={.043} roughness={.96} metalness={0}/>
  </mesh>
}

function FarHorizon({site}:{site:Site}) {
  const landform = useMemo(() => {
    const mesh = new PlaneGeometry(680, 540, 128, 112).rotateX(-Math.PI/2).translate(0,-.42,-100)
    const pos = mesh.attributes.position
    const colors=new Float32Array(pos.count*3)
    const color=new Color()
    const rng=random(1621)
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i)
      const distance = Math.hypot(x*.89,z)
      const baseline = .64 * Math.sin(x*.023 + z*.073) + Math.sin(x*.056-z*.042)
      const rugged = 3.8 * Math.sin(x*.061+z*.04) * Math.cos(z*.040) + rng() * 2.6
      const hadleyDelta = swell(x,z,85,-120,66,66,51) + swell(x,z,11,-159,108,34,13)
      const apennines = swell(x,z,-95,-166,54,31,37) + swell(x,z,63,-228,181,29,34)
      const fraMauroHills = swell(x,z,-49,-109,73,32,17) + swell(x,z,69,-110,49,38,19) + swell(x,z,66,23,26,28,9)
      const blend=MathUtils.smoothstep(distance,65,133)
      const y=site==='rover'?hadleyDelta+apennines:fraMauroHills
      pos.setY(i,-9.8+blend*(8.2+baseline+y+rugged))
      const gray=.22+y*.002+nextColor(i)*.025
      color.setRGB(gray,gray*.97,gray*.91).toArray(colors,i*3)
    }
    mesh.setAttribute('color',new Float32BufferAttribute(colors,3))
    mesh.computeVertexNormals()
    return mesh
  },[site])
  useEffect(() => () => landform.dispose(),[landform])
  return <mesh geometry={landform}><meshStandardMaterial vertexColors roughness={1}/></mesh>
}
const nextColor = (i:number) => Math.sin(i * 2.71828) * .5 + .5

function stoneShape(rounded:boolean,subdivision:number) {
  const geometry=new IcosahedronGeometry(1,subdivision)
  const vertices=geometry.attributes.position
  const colors=new Float32Array(vertices.count*3)
  const tint=new Color()
  const normalBands=new Map<string,Vector3>()
  const bands:string[]=[]
  for (let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i)
    const wrap=Math.cos(x*4.4+1.6)+Math.sin(y*6.2+z*1.38)
    const fracture=Math.sin(x*8.2-y*5+z*7.1)*.067 + Math.sin(x*14.7+y*11.8-z*6.1)*.037
    const shell=1+wrap*.097+fracture
    const flat=rounded ? .12 : .31
    const px=MathUtils.lerp(x*shell,MathUtils.clamp(x*shell,-.81,.91),flat)
    const py=MathUtils.lerp(y*shell,MathUtils.clamp(y*shell,-.64,.73),flat)
    const pz=z*shell+(y*x)*.13
    vertices.setXYZ(i,px,py,pz)
    bands.push([px,py,pz].map(value=>Math.round(value*5000)).join('/'))
    const clast=.5+.5*Math.sin(x*17.8+z*11.4)*Math.cos(y*22.9-z*5.7)
    const veins=Math.exp(-((y*.79+x*.16+z*.31-.2+Math.sin(x*10)*.04)**2)/.008)
    const shade=.69 + clast*.13 + veins*(rounded?.045:.17) + Math.max(y,0)*.11
    tint.setRGB(shade,shade*(rounded?.987:.967),shade*.946).toArray(colors,i*3)
  }
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals()
  const {normal}=geometry.attributes
  const value=new Vector3()
  for(let i=0;i<normal.count;i++){
    value.fromBufferAttribute(normal,i)
    const band=normalBands.get(bands[i])
    if(band)band.add(value);else normalBands.set(bands[i],value.clone())
  }
  for(const band of normalBands.values())band.normalize()
  for(let i=0;i<normal.count;i++){
    value.fromBufferAttribute(normal,i).lerp(normalBands.get(bands[i])!,rounded?.86:.72).normalize()
    normal.setXYZ(i,value.x,value.y,value.z)
  }
  return geometry
}

function rockGrain() {
  const size=256
  const layer=document.createElement('canvas')
  layer.width=size;layer.height=size
  const ctx=layer.getContext('2d')
  if(ctx){
    const rng=random(17715)
    const image=ctx.createImageData(size,size)
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const fragment=Math.sin(x*.16+y*.10+2*Math.sin(y*.12))*Math.cos(x*.17-y*.14)
      const shade=209 + fragment*23 + (rng()-.5)*50
      const at=(y*size+x)*4
      image.data[at]=shade;image.data[at+1]=shade;image.data[at+2]=shade;image.data[at+3]=255
    }
    ctx.putImageData(image,0,0)
    for(let i=0;i<350;i++){
      const x=rng()*size,y=rng()*size, radius=.35+rng()**2*3.8
      ctx.fillStyle=i%4?'#38342b60':'#f6efe1b2'
      ctx.beginPath()
      ctx.ellipse(x,y,radius,radius*(.4+rng()*.6),rng()*Math.PI,0,Math.PI*2)
      ctx.fill()
    }
  }
  const map=new CanvasTexture(layer)
  const bump=map.clone()
  map.colorSpace=SRGBColorSpace
  for(const texture of [map,bump]){
    texture.wrapS=RepeatWrapping;texture.wrapT=RepeatWrapping
    texture.repeat.set(1.8,1.8)
    texture.anisotropy=8
    texture.needsUpdate=true
  }
  return {map,bump}
}

function Stones({site}:{site:Site}) {
  const boulders = useRef<InstancedMesh>(null)
  const cobbles = useRef<InstancedMesh>(null)
  const pebbles = useRef<InstancedMesh>(null)
  const mare=site==='rover'
  const height = mare ? roverGround : coneGround
  const shapes=useMemo(()=>[stoneShape(mare,3),stoneShape(!mare,2),stoneShape(true,1)], [mare])
  const surface=useMemo(()=>rockGrain(),[])
  useEffect(()=>()=>shapes.forEach(shape=>shape.dispose()),[shapes])
  useEffect(()=>()=>{surface.map.dispose();surface.bump.dispose()},[surface])
  const large = useMemo(() => {
    const rng=random(14193)
    const fragments=Array.from({length:520},()=>{
      const x=-44+rng()*103,z=22-rng()*112
      const coneEjecta=site!=='rover'&&z < -21&&x>-5
      const n=rng(), y=.10+n**3*(coneEjecta?1.36:site==='rover'?.46:.74)
      const size=Math.hypot(x,z)<5.4?.015:y
      return {x,z,size}
    })
    return site === 'rover' ? [...fragments,...roverObstacles.map(([x,z,size])=>({x,z,size}))] : fragments
  },[site])
  const small=useMemo(()=>{
    const rng=random(7181)
    return Array.from({length:520},(_,i)=>{
      const cluster=large[(61*i+95)%520]
      const radial=rng()*(mare?1.37:2.03)
      const angle=rng()*Math.PI*2
      const x=cluster.x+radial*Math.sin(angle),z=cluster.z+radial*Math.cos(angle)
      return {x,z,size:.031+rng()**2.8*(cluster.size>.6?.21:.115)}
    })
  },[large,mare])
  const count=2320
  useLayoutEffect(()=>{
    const tint=new Color(), transform=new Object3D(), randomize=random(6124)
    const setup=(mesh:InstancedMesh|null,{x,z,size}:{x:number;z:number;size:number},i:number,isSmall:boolean)=>{
      transform.position.set(x,height(x,z)+size*(isSmall?.12:.24),z)
      transform.rotation.set(randomize()*1.8,randomize()*Math.PI*2,randomize()*2.5)
      transform.scale.set(size*(1.04+randomize()*.93),size*(.62+randomize()*.59),size*(.78+randomize()*.69))
      transform.updateMatrix()
      mesh?.setMatrixAt(i,transform.matrix)
      const gray=mare ? .44 + randomize()*.16 : .47 + randomize()*.18
      const clay=i%4===0?.979:.932
      mesh?.setColorAt(i,tint.setRGB(gray,gray*clay,gray*(clay-.042)))
    }
    large.forEach((fragment,i)=>setup(boulders.current,fragment,i,false))
    small.forEach((fragment,i)=>setup(cobbles.current,fragment,i,true))
    for (let i=0;i<count;i++){
      const start=i%2===0 ? -12 : -21, reach=i%2===0 ? 28 : 50
      const x=start+randomize()*reach,z=15-randomize()*58, size=.010+randomize()**2.3*(mare?.073:.089)
      transform.position.set(x,height(x,z)+size*.09,z)
      transform.rotation.set(randomize(),randomize()*6.28,randomize())
      transform.scale.set(size*(1+randomize()),size*.65,size)
      transform.updateMatrix()
      pebbles.current?.setMatrixAt(i,transform.matrix)
      pebbles.current?.setColorAt(i,tint.set(i%3===0?'#777269':'#a79f90'))
    }
    for (const mesh of [boulders.current,cobbles.current,pebbles.current]){
      if(!mesh)continue
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
      mesh.computeBoundingSphere()
    }
  },[height,large,small,mare])
  return <>
    <instancedMesh ref={boulders} args={[undefined,undefined,large.length]} geometry={shapes[0]} castShadow receiveShadow>
      <meshStandardMaterial vertexColors map={surface.map} bumpMap={surface.bump} bumpScale={.022} roughness={.99}/>
    </instancedMesh>
    <instancedMesh ref={cobbles} args={[undefined,undefined,small.length]} geometry={shapes[1]} receiveShadow>
      <meshStandardMaterial vertexColors roughness={.99}/>
    </instancedMesh>
    <instancedMesh ref={pebbles} args={[undefined,undefined,count]} geometry={shapes[2]} receiveShadow>
      <meshStandardMaterial vertexColors roughness={1}/>
    </instancedMesh>
  </>
}

export function ApolloTerrain({site}:{site:Site}) {
  return <>
    <FarHorizon site={site}/>
    <Ground site={site}/>
    <Stones site={site}/>
  </>
}
