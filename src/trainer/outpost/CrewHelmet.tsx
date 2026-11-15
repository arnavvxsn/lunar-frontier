import { BufferGeometry, DoubleSide, Float32BufferAttribute } from 'three'
import type { Group } from 'three'
import type { Position } from './views'
import { Cable, Fittings } from './hardware'
import { helmetEnvironment } from './crewSurfaces'
import { finishFor } from './materials'

const quarter=Math.PI/2
const sides=[-1,1] as const
const crownTone='#f1eee5'
const edge='#433b2d'

type Form = (u:number,v:number) => Position
const visorFace:Form = (u,v) => {
  const h=(v-.5)*2
  const flank=Math.abs(u-.5)*2
  const turn=flank**4*.024
  const y=-.120+v*.246 + .022*Math.sin(u*Math.PI)**1.8*(1-v) + turn*(1-v*1.91)
  const wrap=(u-.5)*(2.33-v*.065)
  const curve=1-.205*h*h
  const x=.188*Math.sin(wrap)*curve
  const z=.023+.179*Math.cos(wrap)*curve
  return [x,y,z]
}
const visorBack:Form=(u,v)=>{
  const [x,y,z]=visorFace(1,v)
  const edge=(2.33-v*.065)*.5
  const turn=edge+u*(Math.PI*2-edge*2)
  return [x*Math.sin(turn)/Math.sin(edge),y,.023+(z-.023)*Math.cos(turn)/Math.cos(edge)]
}
const visorCrown:Form=(u,v)=>{
  const angle=u*Math.PI*2
  const radius=Math.cos(v*quarter)*.151
  return [radius*Math.sin(angle),.123+.074*Math.sin(v*quarter),.023+radius*Math.cos(angle)*.975]
}

function shellPatch(form:Form, columns=50, rows=22) {
  const mesh=new BufferGeometry()
  const xyz:number[]=[], uv:number[]=[], indices:number[]=[]
  for(let y=0;y<=rows;y++)for(let x=0;x<=columns;x++){
    const u=x/columns, v=y/rows
    xyz.push(...form(u,v));uv.push(u,v)
    if(x===columns||y===rows)continue
    const a=y*(columns+1)+x,b=a+columns+1
    indices.push(a,a+1,b,a+1,b+1,b)
  }
  mesh.setAttribute('position',new Float32BufferAttribute(xyz,3))
  mesh.setAttribute('uv',new Float32BufferAttribute(uv,2))
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  return mesh
}

const faceGeometry=shellPatch(visorFace)
const rearGeometry=shellPatch(visorBack)
const crownGeometry=shellPatch(visorCrown)
const browShade=shellPatch((u,v)=>{
  const [x,y,z]=visorFace(.18+u*.64,.76+v*.22)
  return [x*1.035,y+.006,z+.008]
},26,8)
const sideShade=shellPatch((u,v)=>{
  const [x,y,z]=visorFace(u*.135,.15+v*.79)
  return [x-.005,y,z+.004]
},14,16)

const visorEdge = [
  ...Array.from({length:17},(_,i)=>visorFace(i/16,0)),
  ...Array.from({length:9},(_,i)=>visorFace(1,(i+1)/9)),
  ...Array.from({length:16},(_,i)=>visorFace((15-i)/16,1)),
  ...Array.from({length:8},(_,i)=>visorFace(0,(7-i)/8)),
  visorFace(0,0),
]
const crownSeam = Array.from({length:43},(_,i)=>visorCrown(i/42,.29))
const collarDust = '#8e8c7e'

function NeckHardware({flight}:{flight:boolean}) {
  const material=finishFor('alloy')
  return <>
    <mesh position={[0,-.142,.007]} rotation={[quarter,0,0]} scale={[1,1.04,1]}>
      <torusGeometry args={[.134,.015,8,52]}/>
      <meshStandardMaterial color="#afb0a5" {...material}/>
    </mesh>
    <mesh position={[0,-.155,.006]} rotation={[quarter,0,0]} scale={[1,1.02,1]}>
      <torusGeometry args={[.143,.011,7,48]}/>
      <meshStandardMaterial color={flight?'#646660':collarDust} {...material}/>
    </mesh>
    <Fittings shape="hex" pieces={Array.from({length:10},(_,i)=>{
      const theta=i*Math.PI/5
      return {at:[.133*Math.sin(theta),-.131,.011+.135*Math.cos(theta)],size:[.018,.009,.014],color:i%2?'#555951':'#959683'}
    })}/>
    <Fittings pieces={[{at:[0,-.139,.146],size:[.082,.024,.024],color:'#555650'},
      {at:[0,-.137,.163],size:[.044,.013,.017],color:'#c6bc9f'}]}/>
  </>
}

export default function CrewHelmet({external,future,late=false,rig}:{
  external:boolean;future:boolean;late?:boolean;rig:(slot:number,part:Group|null)=>void
}) {
  const film=helmetEnvironment(external)
  const hinge=finishFor('alloy')
  return <>
    <group scale={external?1:.93} position={[0,external?0:-.006,0]} ref={node=>rig(1,node)}>
      <mesh geometry={rearGeometry} castShadow>
        <meshStandardMaterial color={crownTone} {...finishFor('fabric')} side={DoubleSide}/>
      </mesh>
      <mesh geometry={crownGeometry} castShadow>
        <meshStandardMaterial color={crownTone} {...finishFor('fabric')} side={DoubleSide}/>
      </mesh>
      <mesh geometry={faceGeometry}>
        <meshPhysicalMaterial color="#ffd174" emissive="#9e5d24" emissiveIntensity={.16}
          envMap={film} envMapIntensity={external?1.28:1.47} side={DoubleSide}
          metalness={.94} roughness={.14} clearcoat={.93} clearcoatRoughness={.08}/>
      </mesh>
      {!future&&<>
        {sides.map(side=><mesh key={side} geometry={sideShade} scale={[side,1,1]} castShadow>
          <meshStandardMaterial color="#e0d9c5" {...finishFor('fabric')} side={DoubleSide}/>
        </mesh>)}
        {late&&<mesh geometry={browShade} castShadow><meshStandardMaterial color="#e0d6ba" {...finishFor('fabric')} side={DoubleSide}/></mesh>}
        {[-1,1].map(side=><group key={side}>
          <Fittings pieces={[{at:[side*.115,.112,.148],size:[.027,.019,.010],turn:[.12,side*.50,0],color:'#c9baa0'},
            {at:[side*.128,.107,.150],size:[.011,.006,.017],color:'#6a655a'}]}/>
          <Cable points={[[side*.153,.086,.106],[side*.167,.031,.101],[side*.161,-.020,.101]]} radius={.0038} color="#b5a98e"/>
        </group>)}
      </>}
      <Cable points={visorEdge} radius={.0062} color={edge} segments={66} />
      <Cable points={crownSeam} radius={.0028} color="#b1ac9f" segments={30} />
      {sides.map(side=><group key={side} position={[side*.161,-.023,.070]} rotation={[0,0,-side*quarter]}>
        <mesh rotation={[0,0,0]}>
          <cylinderGeometry args={[.035,.035,.027,24]}/>
          <meshStandardMaterial color="#bbb6a7" {...hinge}/>
        </mesh>
        <mesh position={[0,.018,0]}>
          <cylinderGeometry args={[.025,.025,.015,18]}/>
          <meshStandardMaterial color="#494940" {...hinge}/>
        </mesh>
        <Fittings pieces={[{at:[0,.028,0],size:[.023,.006,.010],color:'#a09a85'}]}/>
      </group>)}
    </group>
    <mesh position={[0,-.126,.008]} castShadow>
      <cylinderGeometry args={[.122,.134,.051,44]}/>
      <meshStandardMaterial color={crownTone} {...finishFor('fabric')}/>
    </mesh>
    <NeckHardware flight={!external}/>
  </>
}
