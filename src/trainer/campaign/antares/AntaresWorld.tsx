import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Stars } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { BufferAttribute, Color, MathUtils, Object3D, PlaneGeometry, SRGBColorSpace, TextureLoader } from 'three'
import type { Group, InstancedMesh, Points, PointsMaterial } from 'three'
import { Cable, Fittings } from '../../outpost/hardware'
import { Block, Decal, Plate, Tube } from '../../outpost/models'
import { random, regolithMaps } from '../../outpost/materials'
import { Earth } from '../../outpost/HelmetScene'
import type { Position } from '../../outpost/views'
import type { WorldProps } from '../types'
import { AntaresVehicle, Strut } from './AntaresVehicle'
import { antaresDimensions } from './layout'
import { AntaresControls } from './Controls'
import lunarAlbedo from '../command/textures/moon.jpg'

const quarter = Math.PI / 2
const height = antaresDimensions.floor
const fraMauroTilt = MathUtils.degToRad(7.5)
const rockCount = 133
const dustCount = 180
const craters: readonly Position[] = [[11, -18, 5.6], [-13,-24,7.9], [23,-36,12.5], [-18,31,17.6], [-31,-32,9.5], [11,48,13.6], [42,10,19.6], [5,-59,28]]

function terrain(x:number, z:number) {
  const radius = Math.hypot(x,z)
  const noise = (Math.sin(x*.18+z*.13)*.546 + Math.cos(z*.204-x*.17)*.396 + Math.cos(x*.31+z*.075)*.272) * MathUtils.smoothstep(radius,5,25)
  const slope = Math.tan(fraMauroTilt) * x * Math.exp(-Math.max(0,radius-4.9)*.034)
  const bowls = craters.reduce((sum,[cx,cz,r]) => {
    const d = Math.hypot(x-cx,z-cz) / r
    const bowl = d < 1 ? -(1-d*d)*r*.12 : 0
    const rim = d < 1.7 ? Math.exp(-((d-1)**2)*33)*r*.070 : 0
    return sum + bowl + rim
  },0)
  const hills = Math.sin(x*.04 + Math.sin(z*.034)*1.3)*Math.sin(z*.055)*Math.min(2.7,radius*.025)
  return noise + slope + bowls + hills
}

function FraMauro({ visible, settled, reduced, elapsed }: { visible:boolean; settled:boolean; reduced:boolean; elapsed:WorldProps['elapsed'] }) {
  const ground = useRef<Group>(null)
  const rocks = useRef<InstancedMesh>(null)
  const maps = useMemo(() => regolithMaps(), [])
  const surface = useMemo(() => {
    const mesh = new PlaneGeometry(204, 190, 136, 127).rotateX(-quarter).translate(0, 0, -19)
    const points = mesh.attributes.position
    const tint = new Float32Array(points.count*3)
    const color = new Color()
    const seed = random(1955)
    for(let i=0;i<points.count;i++){
      const x=points.getX(i),z=points.getZ(i)
      points.setY(i,terrain(x,z))
      const rock = .33 + Math.sin(x*.15-z*.14)*.042 + seed()*.052
      const gray = MathUtils.clamp(rock + Math.cos(z*.41+x*.39)*.011,.1,.6)
      color.setRGB(gray*1.038,gray*1.01,gray*.952).toArray(tint,i*3)
    }
    mesh.computeVertexNormals()
    mesh.setAttribute('color',new BufferAttribute(tint,3))
    return mesh
  },[])
  useEffect(()=>()=>{surface.dispose();maps.diffuse.dispose();maps.relief.dispose()},[maps,surface])

  useLayoutEffect(()=>{
    if(!rocks.current)return
    const seed=random(14108), object=new Object3D(), color=new Color()
    for(let i=0;i<rockCount;i++){
      const r=5.3+seed()**1.14*65, angle=seed()*Math.PI*2
      const x=Math.sin(angle)*r,z=Math.cos(angle)*r
      const s=.07+seed()**2*(z< -24?1.65:.77)
      object.position.set(x,terrain(x,z)+s*.14,z)
      object.scale.set(s*(1.25+seed()*.67),s*(.49+seed()*.54),s*(.8+seed()*.55))
      object.rotation.set(.3+seed(),seed()*Math.PI*2,seed()*.7)
      object.updateMatrix()
      rocks.current.setMatrixAt(i,object.matrix)
      rocks.current.setColorAt(i,color.set(i%3===0?'#8e8272':'#b6a79a'))
    }
    rocks.current.instanceMatrix.needsUpdate=true
    if(rocks.current.instanceColor)rocks.current.instanceColor.needsUpdate=true
    rocks.current.computeBoundingSphere()
  },[])

  useFrame((_,delta)=>{
    if(!ground.current || !visible)return
    const target = settled ? -height-.075 : -height-2.1-7.04*Math.exp(-elapsed.current*.55)
    ground.current.position.y = reduced ? target : MathUtils.damp(ground.current.position.y,target,2.65,Math.min(.055,delta))
  })

  return <group ref={ground} visible={visible} position-y={-height-11.2}>
    <mesh geometry={surface} receiveShadow>
      <meshStandardMaterial map={maps.diffuse} bumpMap={maps.relief} bumpScale={.053} vertexColors roughness={1}/>
    </mesh>
    <instancedMesh ref={rocks} args={[undefined,undefined,rockCount]} castShadow receiveShadow>
      <dodecahedronGeometry args={[1,0]}/><meshStandardMaterial roughness={.98}/>
    </instancedMesh>
  </group>
}

function FraMauroOrbit({ powered, visible, reduced }: { powered: boolean; visible: boolean; reduced: boolean }) {
  const world = useRef<Group>(null)
  const map = useMemo(()=>{
    const image = new TextureLoader().load(lunarAlbedo)
    image.colorSpace = SRGBColorSpace
    image.anisotropy=8
    return image
  },[])
  useEffect(()=>()=>map.dispose(),[map])
  useFrame((_,delta)=>{
    if(!world.current || !visible || reduced)return
    world.current.rotation.y+=delta*(powered?.016:.004)
  })
  return <group ref={world} visible={visible} position={[-53,-62,48]} rotation={[.32,-.42,.17]}>
    <mesh>
      <sphereGeometry args={[68,72,54]}/>
      <meshStandardMaterial map={map} color="#b4aca4" roughness={1}/>
    </mesh>
  </group>
}

function KittyHawk({visible,reduced,elapsed}: { visible:boolean;reduced:boolean;elapsed:WorldProps['elapsed'] }) {
  const far = useRef<Group>(null)
  useFrame(()=>{
    if(!far.current||!visible||reduced)return
    const t = elapsed.current*.85
    far.current.position.set(-9.1-t*.44,1.98+t*.075,-5.75-t*.33)
    far.current.rotation.set(.67+Math.sin(t*.23)*.07,.41,-.63)
  })
  return <group ref={far} position={[-9.1,1.98,-5.75]} visible={visible} rotation={[.67,.41,-.63]} scale={.85}>
    <Tube at={[0,-.43,0]} radius={1.95} length={5.52} color="#8a9b9c" finish="alloy"/>
    <Tube at={[0, 2.49, 0]} radius={1.83} end={1.95} length={.286} color="#acada4" finish="alloy"/>
    <Tube at={[0, 3.87, 0]} radius={.58} end={1.84} length={2.52} color="#c8c9bf" finish="alloy"/>
    <Tube at={[0, 5.14, 0]} radius={.318} end={.58} length={.222} color="#b0b4aa" finish="alloy"/>
    <Tube at={[0,-4.08,0]} radius={.6} end={.99} length={1.25} color="#4a4c49" finish="alloy"/>
    <Tube at={[0,-4.719,0]} radius={1.014} length={.064} color="#30302c" />
    {[0,quarter,Math.PI,-quarter].map(y=><group key={y} rotation={[0,y,0]}>
      <Plate at={[0,-.06,1.96]} size={[.167,3.68,.081]} color="#b1b6b0" finish="alloy"/>
      <Plate at={[.69,1.94,1.65]} size={[.217,.183,.279]} color="#a2a6a5" finish="alloy"/>
      <Tube at={[.69,2.094,1.72]} radius={.079} end={.098} length={.142} color="#515952" finish="alloy"/>
      <Tube at={[.69,1.793,1.72]} radius={.098} end={.063} length={.13} color="#515952" finish="alloy"/>
      <Fittings color="#7c8989" pieces={Array.from({length:10},(_,i)=>({at:[0,-2.05+i*.405,2.023],size:[.084,.056,.018]}))}/>
    </group>)}
    <Decal at={[.33,1.42,1.976]} size={[1.34,.393]} title="KITTY HAWK" subtitle="CM–110" branded={false}/>
    <Cable points={[[0,-3.31,-.27],[.47,-3.66,-.72],[.68,-3.85,-1.27],[.97,-4.15,-2.1]]} color="#83877c" radius={.045}/>
    <Strut a={[.9,-3.66,-.63]} b={[1.32,-5.45,-2.58]} radius={.045} />
    {[.81,1.18,1.53].map(x=><Tube key={x} at={[x,-5.11,-2.48]} radius={.305} end={.17} length={.088} turn={[1.94,0,0]} color="#909c94" finish="alloy"/>)}
  </group>
}

function DescentDust({ active, reduced, elapsed }: { active:boolean; reduced:boolean; elapsed:WorldProps['elapsed'] }) {
  const cloud = useRef<Points>(null)
  const material = useRef<PointsMaterial>(null)
  const positions = useMemo(() => new BufferAttribute(new Float32Array(dustCount*3),3),[])
  const grains = useMemo(()=>{
    const next=random(14115)
    return Array.from({length:dustCount},()=>({angle:next()*Math.PI*2,height:next()*.34,start:next(),speed:.68+next()*3.48}))
  },[])
  useFrame(()=>{
    if(!material.current||!cloud.current)return
    if(!active || reduced){cloud.current.visible=false;return}
    const e=elapsed.current
    cloud.current.visible=true
    material.current.opacity=.26+Math.sin(e*.85)*.067
    const attribute = cloud.current.geometry.getAttribute('position')
    grains.forEach(({angle,height,start,speed},i)=>{
      const life=(start+e*speed*.17)%1
      const r=.44+life*7.5
      const x=Math.cos(angle)*r,z=Math.sin(angle)*r
      attribute.setXYZ(i,x,terrain(x,z)-antaresDimensions.floor+.19+height*Math.sin(life*Math.PI),z)
    })
    attribute.needsUpdate=true
  })
  return <points ref={cloud} frustumCulled={false} visible={false}>
    <bufferGeometry><primitive object={positions} attach="attributes-position"/></bufferGeometry>
    <pointsMaterial ref={material} size={.083} color="#b5a99c" transparent opacity={.16} depthWrite={false}/>
  </points>
}

function Lighting({ warning, reduced }: { warning: boolean; reduced: boolean }) {
  const flash = useRef<Group>(null)
  useFrame(({clock})=>{
    if(flash.current)flash.current.visible=warning && (reduced || Math.sin(clock.elapsedTime*2.8)>.03)
  })
  return <>
    <ambientLight intensity={.24}/>
    <hemisphereLight intensity={1.15} color="#e8ecff" groundColor="#555953"/>
    <directionalLight position={[-22,9,-12]} color="#fff2d9" intensity={3.4} castShadow
      shadow-mapSize={[2048,2048]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={8}
      shadow-camera-bottom={-8} shadow-camera-near={1} shadow-camera-far={70} shadow-normalBias={.037}/>
    <pointLight position={[-.52,1.95,.47]} intensity={2.8} distance={2.8} color="#eed4a5"/>
    <pointLight position={[.62,1.84,-.45]} intensity={2.1} distance={2.6} color="#c6d7af"/>
    <group ref={flash} visible={false}><pointLight position={[.81,1.575,-.59]} intensity={.56} distance={1.42} color="#ef8e55"/></group>
  </>
}

export function AntaresWorld({ phase, stage, values, reduced, elapsed }: WorldProps) {
  const hull = useRef<Group>(null)
  const inOrbit = stage <= 2
  const powered = !!values['manual-throttle']
  const aligned = !!values['align-target']
  const shutdown = !!values['engine-cutoff']
  const settled = aligned || phase==='ending' || phase==='report'
  const exterior = phase==='ending'||phase==='report'

  useFrame((_,dt)=>{
    if(!hull.current)return
    const lean = exterior ? -fraMauroTilt : 0
    hull.current.rotation.z = reduced ? lean : MathUtils.damp(hull.current.rotation.z,lean,3,dt)
  })

  return <>
    <color attach="background" args={['#020508']}/>
    <Lighting warning={!values['dsky-confirm']} reduced={reduced}/>
    <Stars radius={92} depth={24} count={420} factor={1.5} fade speed={0}/>
    <Earth position={[21,12,-64]} width={4.3}/>
    <FraMauroOrbit powered={powered} visible={inOrbit} reduced={reduced}/>
    <FraMauro visible={!inOrbit} settled={settled} reduced={reduced} elapsed={elapsed}/>
    <KittyHawk visible={stage===0&&phase==='film'} reduced={reduced} elapsed={elapsed}/>
    <DescentDust active={!inOrbit&&aligned&&!shutdown} reduced={reduced} elapsed={elapsed}/>
    <group ref={hull} position={[0,-height,0]} rotation={[0,Math.PI,0]}>
      <AntaresVehicle interior/>
      <group position-y={height}><AntaresControls stage={stage} values={values} reduced={reduced}/></group>
    </group>
    {powered&&!shutdown&&<pointLight position={[0,-height+.30,0]} intensity={inOrbit?15:25} distance={12} color="#efbb82"/>}
    {shutdown&&<Block at={[0,-height+.08,-3.94]} size={[.047,.037,.053]} color="#8d754d"/>}
  </>
}
