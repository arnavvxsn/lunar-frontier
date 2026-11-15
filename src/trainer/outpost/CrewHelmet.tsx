import { BufferGeometry, DoubleSide, Float32BufferAttribute } from 'three'
import type { Group } from 'three'
import type { Position } from './views'
import { Cable, Fittings } from './hardware'
import { clothShape, helmetEnvironment } from './crewSurfaces'
import { finishFor } from './materials'

const quarter=Math.PI/2
const sides=[-1,1] as const
const crownTone='#dedbd0'
const edge='#393732'

// The clear Lexan pressure shell is fixed to the neck ring. The head moves inside it.
const pressureProfile = [
  [-.150,.119,.122,.116,.008],[-.129,.140,.149,.139,.007],[-.099,.156,.163,.143,.003],
  [-.052,.160,.167,.151,0],[.012,.158,.161,.151,0],[.077,.141,.145,.135,-.002],
  [.122,.101,.108,.104,-.006],[.153,.056,.060,.059,-.008],[.164,.004,.006,.006,-.008],
] as const

const skullProfile = [
  [-.132,.050,.051,.061,-.005],[-.107,.062,.075,.072,.006],[-.084,.083,.100,.090,.005],
  [-.048,.099,.121,.099,.001],[-.002,.105,.122,.105,-.008],[.040,.108,.112,.112,-.009],
  [.084,.097,.097,.105,-.014],[.116,.076,.077,.083,-.016],[.132,.044,.053,.048,-.016],[.143,.007,.008,.007,-.013],
] as const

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
const cabinGlass=clothShape(pressureProfile,0,0)
const headGeometry=clothShape(skullProfile,.012,18)

const visorEdge = [
  ...Array.from({length:17},(_,i)=>visorFace(i/16,0)),
  ...Array.from({length:9},(_,i)=>visorFace(1,(i+1)/9)),
  ...Array.from({length:16},(_,i)=>visorFace((15-i)/16,1)),
  ...Array.from({length:8},(_,i)=>visorFace(0,(7-i)/8)),
  visorFace(0,0),
]
const crownSeam = Array.from({length:43},(_,i)=>visorCrown(i/42,.29))
const collarDust = '#8e8c7e'

function SphereDetail({at,scale,color,roughness=.72}:{
  at:Position;scale:Position;color:string;roughness?:number
}) {
  return <mesh position={at} scale={scale}>
    <sphereGeometry args={[1,22,14]} />
    <meshStandardMaterial color={color} roughness={roughness}/>
  </mesh>
}

function CommsHead({index,rig}:{
  index:number;rig:(slot:number,part:Group|null)=>void
}) {
  const skin=['#a97561','#9b715f','#ab8269','#8f634f'][index%4]
  const headset='#35332f'
  return <group ref={node=>rig(1,node)}>
    <mesh geometry={headGeometry}><meshStandardMaterial color={skin} roughness={.87}/></mesh>
    <SphereDetail at={[0,.087,-.020]} scale={[.109,.065,.109]} color="#b2a48c"/>
    <SphereDetail at={[0,.045,-.067]} scale={[.113,.076,.073]} color={headset}/>
    <SphereDetail at={[0,.003,.100]} scale={[.022,.042,.045]} color={skin}/>
    <SphereDetail at={[0,-.028,.121]} scale={[.025,.012,.023]} color={skin}/>
    <SphereDetail at={[0,-.064,.112]} scale={[.036,.0032,.010]} color="#674941"/>
    <SphereDetail at={[0,-.084,.097]} scale={[.050,.015,.018]} color={skin}/>
    {sides.map(side=><group key={side}>
      <SphereDetail at={[side*.092,.002,-.018]} scale={[.035,.099,.082]} color={headset}/>
      <SphereDetail at={[side*.111,.005,.002]} scale={[.020,.046,.050]} color="#51493d"/>
      <SphereDetail at={[side*.043,.026,.105]} scale={[.025,.010,.014]} color="#463831"/>
      <SphereDetail at={[side*.043,.023,.113]} scale={[.014,.004,.009]} color="#999084"/>
      <SphereDetail at={[side*.042,.023,.119]} scale={[.0046,.0047,.003]} color="#313538" roughness={.35}/>
      <SphereDetail at={[side*.041,.046,.109]} scale={[.029,.005,.009]} color="#534039"/>
      <Cable points={[[side*.104,.024,.027],[side*.103,-.039,.053],[side*.080,-.049,.111],[side*.057,-.051,.130]]} radius={.005} color="#302c29" segments={12}/>
      <SphereDetail at={[side*.056,-.051,.133]} scale={[.009,.006,.007]} color="#252620"/>
    </group>)}
  </group>
}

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

function CabinBubble({index,rig}:{
  index:number;rig:(slot:number,part:Group|null)=>void
}) {
  return <>
    <CommsHead index={index} rig={rig}/>
    <mesh geometry={cabinGlass} renderOrder={5}>
      <meshPhysicalMaterial color="#273137" envMap={helmetEnvironment(false)} envMapIntensity={1.36}
        roughness={.16} metalness={.52} transparent opacity={.89} depthWrite={false}
        clearcoat={.91} clearcoatRoughness={.18}/>
    </mesh>
    <Cable points={[[-.129,.034,-.025],[-.12,.096,-.057],[-.065,.134,-.088],[0,.14,-.106],[.066,.13,-.092],[.124,.083,-.062]]} radius={.007} color="#acada0" segments={21}/>
    <NeckHardware flight/>
  </>
}

function LunarVisor({rig,future,late}:{
  rig:(slot:number,part:Group|null)=>void;future:boolean;late:boolean
}) {
  const film=helmetEnvironment(true)
  const hinge=finishFor('alloy')
  return <group ref={node=>rig(1,node)}>
    <mesh geometry={rearGeometry} castShadow>
      <meshStandardMaterial color={crownTone} {...finishFor('fabric')} side={DoubleSide}/>
    </mesh>
    <mesh geometry={crownGeometry} castShadow>
      <meshStandardMaterial color="#dfdbcf" {...finishFor('fabric')} side={DoubleSide}/>
    </mesh>
    <mesh geometry={faceGeometry}>
      <meshPhysicalMaterial color={future?'#6f8486':'#a18860'} envMap={film} envMapIntensity={1.06} side={DoubleSide}
        metalness={.96} roughness={.10} clearcoat={1} clearcoatRoughness={.07} reflectivity={.72}/>
    </mesh>
    {!future&&<>
      {sides.map(side=><mesh key={side} geometry={sideShade} scale={[side,1,1]} castShadow>
        <meshStandardMaterial color="#c3bba5" {...finishFor('fabric')} side={DoubleSide}/>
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
    <NeckHardware flight={false}/>
  </group>
}

export default function CrewHelmet({external,index,future,late=false,rig}:{
  external:boolean;index:number;future:boolean;late?:boolean;rig:(slot:number,part:Group|null)=>void
}) {
  return external?<LunarVisor rig={rig} future={future} late={late}/>:<CabinBubble index={index} rig={rig}/>
}
