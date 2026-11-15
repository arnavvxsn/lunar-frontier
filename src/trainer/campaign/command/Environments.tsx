import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer, Stars, useTexture } from '@react-three/drei'
import { AdditiveBlending, BackSide, CanvasTexture, Color, DoubleSide, MathUtils, Object3D, PlaneGeometry, SRGBColorSpace } from 'three'
import type { BufferAttribute, Group, InstancedMesh, Mesh, PointLight, Sprite, Texture } from 'three'
import { Block, Decal, Plate, Tube } from '../../outpost/models'
import { Cable, Fittings } from '../../outpost/hardware'
import { random, regolithMaps } from '../../outpost/materials'
import type { Position } from '../../outpost/views'
import type { WorldProps } from '../types'
import { SaturnExterior } from './FlightAssets'
import relief from './assets/descartes-relief.json'
import earthMap from './textures/earth.jpg'
import moonMap from './textures/moon.jpg'

type Situation = Pick<WorldProps,'phase'|'stage'|'elapsed'|'reduced'>
const halfPi = Math.PI / 2
function prepareGlobeMap(map: Texture) {
  map.colorSpace=SRGBColorSpace
  map.anisotropy=8
  map.needsUpdate=true
}

function vaporTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const rng = random(224)
    for (let i=0;i<65;i++) {
      const a = rng()*Math.PI*2, r = rng()**.8*31, x = 48 + Math.sin(a)*r, y = 48 + Math.cos(a)*r
      const g = ctx.createRadialGradient(x,y,1,x,y,8+rng()*17)
      g.addColorStop(0,'rgba(255,255,255,.17)')
      g.addColorStop(1,'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(0,0,96,96)
    }
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  return map
}

function Vapor({ at, count, scale, color, pulse, vertical = false, reduced = false }: { at: Position; count:number; scale:number; color:string; pulse?:boolean; vertical?:boolean; reduced?:boolean }) {
  const texture = useMemo(()=>vaporTexture(),[])
  useEffect(()=>()=>texture.dispose(),[texture])
  const cloud = useRef<(Sprite|null)[]>([])
  const puffs = useMemo(()=>{
    const rng=random(39)
    return Array.from({length:count},(_,i)=>{
      const angle=rng()*Math.PI*2, spread=vertical ? .4+rng()*.57 : .46+rng()*6, height=vertical? -i*.28 : (rng()-.5)*.88
      return [Math.sin(angle)*spread*scale,height*scale,Math.cos(angle)*spread*scale, .25+rng()*1.82] as const
    })
  },[count,scale,vertical])
  useFrame(({clock})=>{
    if(reduced||!pulse)return
    const t=clock.elapsedTime
    puffs.forEach(([x,y,z,opacity],i)=>{
      const instance=cloud.current[i]
      if(!instance)return
      const drift=1+Math.sin(t*(vertical?4:.73)+i*.51)*.145
      instance.position.set(x*drift+Math.sin(t*.61+i)*scale*.09,y*(vertical?drift:1)+Math.sin(t*.67+i)*scale*.10,z*drift)
      instance.material.opacity=Math.min(.7,opacity*.46*drift)
    })
  })
  return <group position={at}>
    {puffs.map(([x,y,z,amount],i)=><sprite key={i} position={[x,y,z]} scale={scale*(vertical?1.4:2.1)*(.8+amount*.49)}
      ref={node=>{cloud.current[i]=node}}>
      <spriteMaterial map={texture} opacity={Math.min(.84,amount*.55)} color={color} transparent depthWrite={false} fog={!vertical}/>
    </sprite>)}
  </group>
}

function ShipEarth({ at, size }: { at: Position; size:number }) {
  const map = useTexture(earthMap,prepareGlobeMap)
  return <group position={at}>
    <mesh rotation={[.22,-.49,.34]}>
      <sphereGeometry args={[size,80,52]}/>
      <meshStandardMaterial map={map} emissiveMap={map} emissive="#b7d5ff" emissiveIntensity={.10} roughness={.89}/>
    </mesh>
    <mesh>
      <sphereGeometry args={[size*1.019,60,34]}/>
      <shaderMaterial transparent depthWrite={false} blending={AdditiveBlending}
        vertexShader={`varying vec3 n; varying vec3 e;
          void main(){vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`}
        fragmentShader={`varying vec3 n; varying vec3 e;
          void main(){float rim=pow(max(0.,1.-dot(normalize(n),normalize(e))),2.8);gl_FragColor=vec4(.20,.53,.87,rim*.7);}`}/>
    </mesh>
  </group>
}

function OrbitalMoon({ at, radius }: { at:Position; radius: number }) {
  const map=useTexture(moonMap,prepareGlobeMap)
  return <mesh position={at} rotation={[.6,.24,-.18]}>
    <sphereGeometry args={[radius,122,76]}/>
    <meshStandardMaterial color="#b1aaa2" map={map} roughness={1}/>
  </mesh>

}

function MetalReflections({ cabin }: { cabin:boolean }) {
  return <Environment resolution={128} frames={1} environmentIntensity={cabin?.70:.82}>
    <Lightformer position={[0,3,-3.3]} rotation={[.93,0,0]} scale={[5.2,1.18,1]} intensity={cabin?2.7:3.8} color={cabin?'#e4e9d9':'#ffdfad'}/>
    <Lightformer position={[-4,1.1,.46]} rotation={[0,1.49,0]} scale={[4.6,3.3,1]} intensity={cabin?1.07:1.8} color="#9fb9d3"/>
    <Lightformer position={[3,1.8,2.5]} rotation={[0,-1.2,0]} scale={[4.3,1.48,1]} intensity={.92} color="#d7c5a4"/>
  </Environment>
}

export function FlightLight({ cold=false, fault=false, drained=false, at=[0,1.64,.48] }: { cold?:boolean; fault?:boolean; drained?:boolean; at?:Position }) {
  return <>
    <pointLight position={at} color={cold?'#b9d9ef':fault?'#f4b080':'#fff0d3'} intensity={drained ? .69 : cold ? 3.2 : fault ? 3.0 : 4.3} distance={6} decay={1.7}/>
    <pointLight position={[-.85,1.48,-.64]} color={cold?'#7aafd1':'#cbdde3'} intensity={drained ? .51 : cold ? 1.37 : 1.68} distance={3.6} decay={1.35}/>
    <pointLight position={[.71,.71,-.62]} color={fault?'#f0793c':'#f3ba7c'} intensity={drained ? .12 : fault ? 1.62 : .62} distance={2.28}/>
  </>
}

export function SpaceBackdrop({ moon, earth, atmosphere = false, stars = true, surface = false, cabin=false }: {
  moon?:{at:Position;radius:number}; earth?:{at:Position;size:number}; atmosphere?:boolean; stars?:boolean; surface?:boolean; cabin?:boolean
}) {
  return <>
    <color attach="background" args={['#03050e']}/>
    <ambientLight intensity={cabin?.26:.39}/>
    <hemisphereLight color={atmosphere?'#dce5f5':'#dbe6f7'} groundColor="#6a6860" intensity={cabin?.37:.55}/>
    <directionalLight position={[24,29,17]} color="#fff1d6" intensity={cabin?1.62:4.1} castShadow={surface}
      shadow-mapSize={[2048,2048]} shadow-camera-top={22} shadow-camera-bottom={-22}
      shadow-camera-left={-22} shadow-camera-right={22} shadow-camera-far={82} shadow-normalBias={.025}/>
    <directionalLight position={[-17,7,-12]} color="#91abc6" intensity={cabin?.39:.98}/>
    <MetalReflections cabin={cabin}/>
    {stars&&<Stars radius={77} depth={41} count={990} factor={3} saturation={.1} fade speed={0}/>}
    {moon&&<OrbitalMoon {...moon}/>}
    {earth&&<ShipEarth {...earth}/>}
  </>
}

function StageShell({ center, radius, height, color, end=radius }: { center:number; radius:number; height:number; color:string; end?:number }) {
  return <Tube at={[0,center,0]} radius={radius} end={end} length={height} color={color} finish="alloy"/>
}

function LaunchStack({ lifted, elapsed, reduced }: { lifted:boolean; elapsed:Situation['elapsed']; reduced:boolean }) {
  const thrust = useRef<Group>(null)
  useFrame(()=>{
    if(!thrust.current)return
    thrust.current.visible = lifted
    thrust.current.scale.y = reduced?1:1+Math.sin(elapsed.current*24)*.19
  })
  return <>
    <SaturnExterior/>
    <group ref={thrust} position={[0,-99.24,0]} visible={lifted}>
      <pointLight intensity={2300} color="#ff953e" distance={85} decay={1.3}/>
      <mesh position={[0,-4.85,0]} rotation={[Math.PI,0,0]}>
        <coneGeometry args={[3.55,13.1,30,1,true]}/>
        <meshBasicMaterial color="#ffe0a4" side={DoubleSide} opacity={.83} transparent blending={AdditiveBlending} depthWrite={false}/>
      </mesh>
      <Vapor at={[0,-2.7,0]} count={20} scale={2.07} color="#ffbc73" pulse vertical reduced={reduced}/>
    </group>
  </>
}

function LaunchComplex({ height = -100.3, reduced }: { height?:number; reduced:boolean }) {
  const rise=14.2, width=4.9
  return <group position={[0,height,0]}>
    <mesh position={[0,-.45,0]} rotation={[-halfPi,0,0]}>
      <planeGeometry args={[650,650]}/>
      <meshStandardMaterial color="#495052" roughness={.88}/>
    </mesh>
    <Plate at={[0,-.953,0]} size={[48,2.45,45]} color="#565858" finish="alloy"/>
    <Plate at={[0,0,0]} size={[18,1.19,17]} color="#75756d" finish="alloy"/>
    <Plate at={[0,-.33,54]} size={[12,.19,72]} color="#505755" finish="alloy"/>
    <Fittings pieces={Array.from({length:24},(_,i)=>({at:[i%2?5.21:-5.21,-.18,18+Math.floor(i/2)*5.2],size:[.068,.018,3.46],color:'#b4a079'}))}/>
    {[-1,1].map(side=><group key={side} position={[side*28,-.1,22]}>
      <Plate at={[0,1.31,2]} size={[8.75,2.74,5.04]} color="#6a7373" finish="alloy"/>
      <Plate at={[0,2.64,2]} size={[9.01,.27,5.21]} color="#858985" finish="alloy"/>
      <Fittings pieces={Array.from({length:5},(_,i)=>({at:[-3.1+i*1.56,1.76,4.66],size:[.85,.33,.063],color:'#3c494d'}))}/>
      <Tube at={[side*5.2,1.72,2.7]} radius={.095} length={3.46} color="#8a8d83" finish="alloy"/>
      <Block at={[side*5.2,3.42,2.7]} size={[.409,.107,.237]} color="#eee7bc" glow="#c7b06d"/>
    </group>)}
    <Fittings pieces={Array.from({length:16},(_,i)=>({ at:[(i-7.5)*2.45,.30,23.1],size:[.115,.063,4.36],color:'#a69e77' }))}/>
    <group position={[11,0,-2]}>
      {Array.from({length:8},(_,i)=><group key={i} position={[0,4.4+i*rise,0]}>
        {[-1,1].flatMap(x=>[-1,1].map(z=><Plate key={`${x}-${z}`} at={[x*width/2,0,z*width/2]} size={[.48,rise,.48]} color="#a25f4b" finish="alloy"/>))}
        <Plate at={[0,-6.91,0]} size={[5.64,.72,5.64]} color="#9e6c59" finish="alloy"/>
        {[-1,1].map(side=><group key={side}>
          <Plate at={[side*width/2,0,0]} size={[.31,.29,5.13]} color="#a77058"/>
          <Plate at={[side*width/2,0,0]} size={[.246,14.84,.259]} turn={[side*.332,0,0]} color="#ac6b53" finish="alloy"/>
          <Plate at={[0,0,side*width/2]} size={[.249,14.85,.264]} turn={[0,0,-.332]} color="#985747" finish="alloy"/>
        </group>)}
        {i>2&&<>
          <Plate at={[-4.29,-3.19,1.56]} size={[7.9,.435,1.25]} color="#a8654e" finish="alloy"/>
          <Cable points={[[-.24,-2.12,1.62],[-2.78,-2.21,1.62],[-6.01,-3.09,1.62],[-8.16,-3.81,1.62]]} color="#a9705a" radius={.17}/>
        </>}
        <Block at={[2.54,-6.4,2.48]} size={[.19,.25,.21]} color="#ffe7a4" glow="#dbae69"/>
      </group>)}
      <Plate at={[-1.83,101.85,1.29]} size={[8.1,2.39,2.53]} color="#a6876e" finish="paint"/>
      <Decal at={[-6.01,102.11,1.29]} turn={[0,-halfPi,0]} size={[1.79,.61]} title="LC 39A" subtitle="WHITE ROOM" branded={false}/>
    </group>
    <Vapor at={[-7,.5,7]} count={20} scale={3.55} color="#e0dfd2" pulse reduced={reduced}/>
  </group>
}

function Lightning({ elapsed, phase, reduced }: Omit<Situation,'stage'>) {
  const spark=useRef<Group>(null)
  const flash=useRef<PointLight>(null)
  const traces: Position[][] = [
    [[-28,23,-28],[-16,10,-17],[-10,13,-13],[-4,5,-8],[.22,9,-.12]],
    [[-10,13,-13],[-8,2,-18],[-15,-3,-25],[-11,-12,-28]],
    [[.22,9,-.12],[2,-5,.4],[-1,-12,1.3],[3,-22,2],[-5,-43,7],[-10,-62,13]],
    [[24,14,-28],[17,9,-16],[11,10,-12],[4,2,-8],[.6,4,0]],
  ]
  useFrame(()=>{
    const t = elapsed.current
    const strike = phase==='film' ? t>=1.35&&t<=1.64 || t>=3.64&&t<=3.93 : false
    const visual = strike && !reduced
    if(spark.current)spark.current.visible=visual
    if(flash.current)flash.current.intensity=visual?230:0
  })
  return <>
    <pointLight ref={flash} position={[1,9,-5]} intensity={0} distance={32} color="#b8d1ff" decay={1.35}/>
    <group ref={spark} visible={false}>
      {traces.map((points,i)=><group key={i}>
        <Cable points={points} radius={i===1?.039:.10} color="#fffaf3" segments={29}/>
        <Cable points={points} radius={i===1?.075:.17} color="#c3dfff" segments={29}/>
      </group>)}
    </group>
  </>
}

function RainStreaks({ elapsed, force }: { elapsed:Situation['elapsed']; force:number }) {
  const positions=useRef<BufferAttribute>(null)
  const rain=useMemo(()=>{
    const rng=random(168)
    return Array.from({length:640},()=>[rng()*126-32,rng()*155-94,rng()*108+7,.9+rng()*1.1] as const)
  },[])
  const vertices=useMemo(()=>new Float32Array(rain.length*6),[rain.length])
  useFrame(()=>{
    const lines=positions.current
    if(!lines)return
    const t=elapsed.current
    for(let i=0;i<rain.length;i++){
      const [x,y,z,len]=rain[i],i2=i*2
      const drop=60+MathUtils.euclideanModulo(y-t*(24+len*5)-60,155)-155
      const wind=x+t*2.4
      lines.setXYZ(i2,wind,drop,z)
      lines.setXYZ(i2+1,wind+.29*len,drop+len,z-.19)
    }
    lines.needsUpdate=true
  })
  return <lineSegments frustumCulled={false}>
    <bufferGeometry><bufferAttribute ref={positions} attach="attributes-position" args={[vertices,3]}/></bufferGeometry>
    <lineBasicMaterial color="#bfcfe2" transparent opacity={force} depthWrite={false}/>
  </lineSegments>
}

export function LaunchBackdrop({ phase, stage, elapsed, reduced }: Situation) {
  const outside = phase === 'film' || phase==='ending'||phase==='report'
  const climbing=useRef<Group>(null)
  useFrame(()=>{
    if(!climbing.current)return
    const t=reduced?1.1:Math.min(elapsed.current,6)
    const lifting=stage===1
    climbing.current.position.set(lifting?t*.33:0,lifting?t*3.05:0,lifting?-t*1.2:0)
    climbing.current.rotation.z=lifting?-t*.008:0
  })
  if(stage>=2)return <>
    <SpaceBackdrop earth={{at:[9,-15,-29],size:15.7}} atmosphere cabin={!outside}/>
    {outside&&<group position={[0,-20,1.25]} rotation={[.03,.02,-.27]}>
      <StageShell center={0} radius={3.34} height={12} color="#ebe6db"/>
      <Tube at={[0,-6.31,0]} radius={.72} end={1.03} length={1.39} color="#59564d" finish="alloy"/>
      <Fittings pieces={Array.from({length:10},(_,i)=>({at:[i*.22-1,-3.85,3.26],size:[.11,3.12,.08],color:i%2?'#a29a8a':'#b5b0a1'}))}/>
    </group>}
  </>
  const sky=stage===0?'#737e8b':'#3e4d66'
  return <>
    <color attach="background" args={[sky]}/>
    <fog attach="fog" args={[sky,45,226]}/>
    <hemisphereLight color="#d9e8f6" groundColor="#726c61" intensity={outside?1.51:.55}/>
    <directionalLight position={[-17,26,18]} color="#e5edf5" intensity={outside?2.6:.77}/>
    <MetalReflections cabin={!outside}/>
    {outside&&<group ref={climbing}>
      <LaunchStack lifted={stage===1} elapsed={elapsed} reduced={reduced}/>
      {stage===1&&<Lightning elapsed={elapsed} phase={phase} reduced={reduced}/>}
    </group>}
    {stage===0&&outside&&<LaunchComplex reduced={reduced}/>}
    {outside&&!reduced&&<RainStreaks elapsed={elapsed} force={stage===0?.16:.12}/>}
    <Vapor at={[-8,stage===0?-24:-12,-26]} count={24} scale={9} color={stage===0?'#d2d8e0':'#929dac'} pulse reduced={reduced}/>
    <Vapor at={[9,stage===0?21:15,9]} count={15} scale={7.8} color={stage===0?'#8d9aa8':'#54627b'} pulse reduced={reduced}/>
  </>
}

const crater = {x:.6,z:-25.5,r:7.18,d:1.75}
const descentGround=(x:number,z:number)=>{
  const f=Math.hypot(x-crater.x,z-crater.z)/crater.r
  const height=.29*Math.sin(x*.137+z*.045)+.48*Math.cos(z*.105+x*.052)-.57+z*.016
    -(f<1?crater.d*(1-f*f)**2:0)+.81*Math.exp(-((f-1.01)**2)/.059)
  return MathUtils.lerp(-.14,height,MathUtils.smoothstep(Math.hypot(x-3.74,z+4.73),4.95,9))
}

export function DescartesTerrain({ offset=-4.02 }: { offset?:number }) {
  const rocks=useRef<InstancedMesh>(null)
  const maps=useMemo(()=>regolithMaps(),[])
  useEffect(()=>()=>{maps.diffuse.dispose();maps.relief.dispose()},[maps])
  const geometry=useMemo(()=>{
    const geom=new PlaneGeometry(254,200,127,100).rotateX(-halfPi).translate(0,0,-35)
    const p=geom.getAttribute('position'),c=new Float32Array(p.count*3),col=new Color(),rng=random(442)
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i)
      p.setY(i,descentGround(x,z))
      const distance=Math.hypot(x-crater.x,z-crater.z)/crater.r
      const rim = .096 * Math.exp(-((distance-1.065)**2)/.073)
      const s=.388+Math.cos(x*.059+z*.04)*.053+rng()*.107+rim
      col.setRGB(s*1.042,s,s*.96).toArray(c,i*3)
    }
    geom.computeVertexNormals()
    return {geom,c}
  },[])
  useEffect(()=>()=>geometry.geom.dispose(),[geometry])
  const highlands=useMemo(()=>{
    const {size,samples}=relief
    const mesh=new PlaneGeometry(1350,1050,size-1,size-1).rotateX(-halfPi).translate(0,0,-470)
    const p=mesh.getAttribute('position'),colors=new Float32Array(p.count*3),tint=new Color()
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),height=samples[i]/255
      const foreground=MathUtils.smoothstep(Math.max(Math.abs(x)*.79,-z),88,230)
      p.setY(i,-12+(height-.27)*56*foreground)
      tint.setRGB(.31+height*.12,.305+height*.105,.299+height*.09).toArray(colors,i*3)
    }
    mesh.computeVertexNormals()
    return {mesh,colors}
  },[])
  useEffect(()=>()=>highlands.mesh.dispose(),[highlands])
  useLayoutEffect(()=>{
    const mesh=rocks.current
    if(!mesh)return
    const build=new Object3D(),rng=random(487),color=new Color()
    for(let i=0;i<218;i++){
      const a=i*2.39996,r=3.7+Math.sqrt(rng())*(i<84?24:89)
      const x=Math.sin(a)*r,z=Math.cos(a)*r-8.2
      const scale=(.045+rng()**2*.90)*((i%8===0)?2.2:1)
      build.position.set(x,descentGround(x,z)+scale*.34,z)
      build.scale.set(scale*(1.15+rng()*.42),scale*(.51+rng()*.6),scale)
      build.rotation.set(rng()*.63,rng()*6.28,rng()*.48)
      build.updateMatrix()
      mesh.setMatrixAt(i,build.matrix)
      mesh.setColorAt(i,color.set(i%3?'#a4a097':'#766f65'))
    }
    mesh.instanceMatrix.needsUpdate=true
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    mesh.computeBoundingSphere()
  },[])
  return <group position={[0,offset,0]}>
    <mesh geometry={geometry.geom} receiveShadow>
      <bufferAttribute attach="geometry-attributes-color" args={[geometry.c,3]}/>
      <meshStandardMaterial map={maps.diffuse} bumpMap={maps.relief} bumpScale={.05} vertexColors roughness={1}/>
    </mesh>
    <mesh geometry={highlands.mesh} receiveShadow>
      <bufferAttribute attach="geometry-attributes-color" args={[highlands.colors,3]}/>
      <meshStandardMaterial vertexColors roughness={1} map={maps.diffuse}/>
    </mesh>
    <instancedMesh ref={rocks} args={[undefined,undefined,218]} castShadow>
      <dodecahedronGeometry args={[1,1]}/><meshStandardMaterial roughness={.93} map={maps.diffuse} bumpMap={maps.relief} bumpScale={.046}/>
    </instancedMesh>
  </group>
}

export function Venting({ reduced, at=[-.72,-2.37,-2.03] }: { reduced:boolean; at?:Position }) {
  return <group position={at} rotation={[-.59,0,-.41]}><Vapor at={[0,0,0]} count={14} scale={.60} color="#d4e6eb" pulse vertical reduced={reduced}/></group>
}

export function OxygenFailure({ elapsed, reduced }: Pick<Situation,'elapsed'|'reduced'>) {
  const debris=useRef<(Group|null)[]>([])
  const flash=useRef<PointLight>(null)
  const location:Position=[-.11,-3.59,-2.04]
  useFrame(()=>{
    const time = reduced ? 2.55 : elapsed.current
    const t = Math.max(0,time-1.32)
    if(flash.current)flash.current.intensity=!reduced && time>1.32 && time<1.59 ? (1-t/.27)*95 : 0
    debris.current.forEach((piece,i)=>{
      if(!piece)return
      piece.visible=time>=1.32
      piece.position.set(t*(i%2?-.7:.8),t*(-.85+i*.31),-t*(.73+i*.22))
      piece.rotation.set(t*.52*(i+1),-t*.73,t*(i%2?.27:-.67))
    })
  })
  return <group position={location}>
    <pointLight ref={flash} intensity={0} distance={11} color="#ffd7a7"/>
    {[.29,.48,.12,.37,.21].map((size,i)=><group key={i} ref={node=>{debris.current[i]=node}} visible={false}>
      <Plate at={[0,0,0]} size={[size,.24+i*.09,.06]} color={i%2?'#7b7c73':'#b3a78e'} finish="alloy"/>
    </group>)}
  </group>
}

export function Exhaust({ at, reduced, length=1 }: { at:Position; reduced:boolean; length?:number }) {
  const jet=useRef<Mesh>(null)
  useFrame(({clock})=>{
    if(jet.current&&!reduced){
      const t=clock.elapsedTime
      jet.current.scale.set(.94+Math.sin(t*31)*.085,1+Math.sin(t*23)*.11,.95+Math.sin(t*38)*.078)
    }
  })
  return <group position={at} scale={length}>
    <mesh ref={jet} position={[0,-.81,0]} rotation={[Math.PI,0,0]}>
      <coneGeometry args={[.395,1.584,30,1,true]}/>
      <meshBasicMaterial color="#f9c796" transparent opacity={.72} depthWrite={false} blending={AdditiveBlending} side={DoubleSide}/>
    </mesh>
    <pointLight position={[0,-.426,0]} intensity={6} color="#ffb78a" distance={5}/>
    <Vapor at={[0,-.883,0]} count={11} scale={.44} color="#f8c699" pulse vertical reduced={reduced}/>
  </group>
}

export function AlignmentReticle({ at, locked }: { at:Position;locked:boolean }) {
  const tint=locked?'#b4eab5':'#e6c989'
  return <group position={at}>
    <Block at={[0,0,0]} size={[.47,.018,.018]} color={tint} glow={tint}/>
    <Block at={[0,0,0]} size={[.018,.47,.018]} color={tint} glow={tint}/>
    <mesh>
      <ringGeometry args={[.21,.22,44]}/><meshBasicMaterial color={tint} transparent opacity={.82} side={DoubleSide}/>
    </mesh>
  </group>
}

function Parachute() {
  return <>
    {Array.from({length:12},(_,sector)=><mesh key={sector} scale={[1,.59,1]} rotation={[0,sector*Math.PI/6,0]}>
      <sphereGeometry args={[3.6,6,13,0,Math.PI/6,0,Math.PI*.44]}/>
      <meshStandardMaterial color={sector%2?'#ead7b8':'#be5d25'} side={DoubleSide} roughness={.95}/>
    </mesh>)}
    {Array.from({length:12},(_,i)=>{
      const a=i*Math.PI/6
      return <Cable key={i} points={[[Math.sin(a)*3.54,.40,Math.cos(a)*3.54],[Math.sin(a)*2.01,-3.5,Math.cos(a)*2.01],[0,-6.7,0]]} radius={.012} color="#b9a587" segments={9}/>
    })}
  </>
}

export function WaterRecovery({ reduced, phase, elapsed }: Pick<Situation,'reduced'|'phase'|'elapsed'>) {
  const air = useRef<Group>(null)
  const sea = useRef<Group>(null)
  const canopies = useRef<Group>(null)
  useFrame(()=>{
    const t=phase==='report'||reduced?6.8:elapsed.current
    if(air.current)air.current.visible=t<2.55
    if(sea.current){
      sea.current.visible=t>=2.55
      sea.current.position.y=MathUtils.lerp(-13,-.11,MathUtils.smootherstep(t,2.9,5.5))
    }
    if(canopies.current){
      canopies.current.visible=t>2.2&&t<5.65
      canopies.current.scale.setScalar(MathUtils.lerp(.18,1,MathUtils.smoothstep(t,2.2,3.25)))
      canopies.current.rotation.z=Math.sin(t*2.6)*.024
    }
  })
  return <>
    <group ref={air} visible={false}>
      <ShipEarth at={[2,-38,-49]} size={40.6}/>
      <pointLight position={[.3,-.23,.49]} intensity={18} color="#f5894c" distance={10}/>
      <Vapor at={[.12,-1.4,0]} count={17} scale={1.12} color="#e67936" pulse vertical reduced={reduced}/>
    </group>
    <group ref={canopies} visible={false} position={[0,3,0]}>
      {[-1,0,1].map((side,i)=><group key={side} position={[side*5.64,i===1?8.61:7.24,i===1?-2.78:1.01]} rotation={[.12,0,-side*.29]}>
        <Parachute/>
      </group>)}
      {[-1,1].map(side=><Cable key={side} points={[[side*3.72,.87,.25],[side*1.88,.47,.14],[0,.063,0]]} radius={.023} color="#b6a787" segments={6}/>)}
      <Cable points={[[0,1.96,-3.58],[0,.98,-1.78],[0,.063,0]]} radius={.023} color="#b6a787" segments={6}/>
    </group>
    <group ref={sea} position={[0,-13,0]} visible={false}>
      <mesh position={[0,5,0]}>
        <sphereGeometry args={[650,24,15]}/>
        <shaderMaterial side={BackSide} depthWrite={false}
          vertexShader={`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={`varying vec3 d;
            void main(){
              vec3 v=normalize(d);
              float zenith=smoothstep(-.035,.56,v.y);
              float sun=pow(max(0.,dot(v,normalize(vec3(-.76,.19,-.61)))),16.);
              vec3 haze=vec3(.58,.72,.77)+vec3(.21,.15,.09)*sun;
              gl_FragColor=vec4(mix(haze,vec3(.15,.33,.56),zenith),1.);
            }`}/>
      </mesh>
      <mesh position={[0,-.22,0]} rotation={[-halfPi,0,0]}>
        <planeGeometry args={[980,980,1,1]}/>
        <shaderMaterial vertexShader={`varying vec3 w;void main(){vec4 point=modelMatrix*vec4(position,1.);w=point.xyz;gl_Position=viewMatrix*point;gl_Position=projectionMatrix*gl_Position;}`}
          fragmentShader={`varying vec3 w;
            void main(){
              vec2 p=w.xz;
              float fog=1.-exp(-length(p)*.013);
              float waves=sin(p.x*3.1+sin(p.y*2.57))*.24+sin(p.x*5.3+p.y*2.1)*.14+sin(p.y*9.1+p.x*1.93)*.09;
              float foam=pow(max(0.,waves*1.95),4.)*.37;
              float wash=exp(-abs(length(p)-1.83-sin(p.x*5.9)*.083)*6.);
              vec3 deep=vec3(.093,.26,.39)+waves*.11+foam;
              vec3 surface=mix(deep,vec3(.82,.93,.90),wash*.52);
              gl_FragColor=vec4(mix(surface,vec3(.38,.57,.65),fog*.91),1.);
            }`}/>
      </mesh>
      {[-1,1].map(side=><Tube key={side} at={[side*1.43,-.033,.2]} radius={.28} length={2.68} turn={[halfPi,0,side*.06]} color="#ca673c" finish="rubber"/>)}
    </group>
  </>
}
