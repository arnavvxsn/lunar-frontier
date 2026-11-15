import { memo, useEffect, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, MathUtils, Path, Quaternion, Shape, ShapeGeometry, SRGBColorSpace, Vector2, Vector3 } from 'three'
import type { Group } from 'three'
import { Fittings, Hatch } from '../../outpost/hardware'
import { Block, Decal, Plate, Tube } from '../../outpost/models'
import { finishFor, lunarReflection, random } from '../../outpost/materials'
import type { Position } from '../../outpost/views'
import { antaresDimensions, lunarModuleFootpadZ, lunarModuleLadder, lunarModuleRung } from './layout'
import { PanelMark } from './FlightInstruments'
import { lunarModuleProfiles } from './LunarModuleConfig'
import type { LunarModuleMission, LunarPayloadState } from './LunarModuleConfig'
import { AftLifeSupport, LunarModuleDeck } from './LunarModuleDeck'
import type { LunarFlightDeckState } from './LunarModuleDeck'
import { LunarModulePayload } from './LunarModulePayload'
import { LunarCabinDetails } from './LunarCabinDetails'

const halfTurn = Math.PI
const quarter = halfTurn / 2
const sides = [-1, 1] as const
const hues = {
  white: '#bcbcb2', forward: '#90948d', gold: '#ba8539', amber: '#835228', foil: '#cc9b52',
  seam: '#62665d', black: '#262826', enamel: '#a0a59a', interior: '#bcb7a7', nut: '#878679',
}
const windowHoles = sides.map(side => [
  [side * .16, 5.29], [side * 1.030, 5.25], [side * .956, 4.55],
] as [number, number][])

export function Strut({ a, b, radius = .066, color = hues.white }: { a: Position; b: Position; radius?: number; color?: string }) {
  const start = new Vector3(...a), delta = new Vector3(...b).sub(start)
  const quaternion = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), delta.clone().normalize())
  return <mesh position={start.addScaledVector(delta, .5)} quaternion={quaternion} castShadow receiveShadow>
    <cylinderGeometry args={[radius, radius, delta.length(), 10]} />
    <meshStandardMaterial color={color} {...finishFor('alloy')} />
  </mesh>
}

function Skin({ vertices, color, foil = false }: { vertices: readonly Position[]; color: string; foil?: boolean }) {
  const geometry = useMemo(() => {
    const mesh = new BufferGeometry()
    mesh.setAttribute('position', new Float32BufferAttribute(vertices.flat(), 3))
    mesh.setIndex([0, 1, 2, 0, 2, 3])
    mesh.setAttribute('uv', new Float32BufferAttribute([0, 0, 0, 1, 1, 1, 1, 0], 2))
    mesh.computeVertexNormals()
    return mesh
  }, [vertices])
  return <mesh geometry={geometry} castShadow receiveShadow>
    <meshStandardMaterial color={color} side={DoubleSide} {...finishFor(foil ? 'foil' : 'alloy')} />
  </mesh>
}

const Face = memo(function Face({ name, mission, egress }: { name: string; mission?: LunarModuleMission; egress?: boolean }) {
  const { face, cabinWidth, hatch } = antaresDimensions
  const hasEgress = egress !== undefined
  const outline = useMemo(() => {
    const w = cabinWidth / 2
    const shape = new Shape([[-w, 3.22], [w, 3.22], [w + .10, 4.77], [1.10, 5.49], [.89, 5.56], [-.89, 5.56], [-1.10, 5.49], [-w - .10, 4.77]].map(([x, y]) => new Vector2(x, y)))
    for (const triangle of windowHoles) {
      const hole = new Path(triangle.map(([x, y]) => new Vector2(x, y)))
      hole.closePath()
      shape.holes.push(hole)
    }
    if (hasEgress) {
      const opening = new Path([new Vector2(-hatch/2, 3.33), new Vector2(hatch/2, 3.33),
        new Vector2(hatch/2, 3.33+hatch), new Vector2(-hatch/2, 3.33+hatch)])
      opening.closePath()
      shape.holes.push(opening)
    }
    return new ShapeGeometry(shape)
  }, [cabinWidth, hatch, hasEgress])
  return <>
    <mesh position-z={face} geometry={outline} castShadow receiveShadow>
      <meshStandardMaterial color={hues.forward} side={DoubleSide} {...finishFor('alloy')} />
    </mesh>
    {windowHoles.map((points, index) => <group key={index}>
      {points.map(([x, y], i) => {
        const [ex, ey] = points[(i + 1) % points.length]
        return <group key={i}>
          <Strut a={[x, y, face + .012]} b={[ex, ey, face + .012]} radius={.023} color="#494f4b" />
          <Strut a={[x,y,face-.018]} b={[ex,ey,face-.018]} radius={.035} color="#7b7f76"/>
          <Strut a={[x,y,face-.036]} b={[ex,ey,face-.036]} radius={.021} color="#bcbcb2"/>
          <Fittings shape="hex" color="#74796d" pieces={Array.from({length:5},(_,bolt)=>{
            const t=(bolt+1)/6
            return {at:[x+(ex-x)*t,y+(ey-y)*t,face-.059],size:[.012,.008,.012],turn:[quarter,0,.14]}
          })}/>
        </group>
      })}
      <mesh position-z={face + .003}>
        <shapeGeometry args={[new Shape(points.map(([x, y]) => new Vector2(x, y)))]}/>
        <meshPhysicalMaterial color="#8cb1b6" transparent opacity={.073} depthWrite={false} roughness={.185} metalness={.10} side={DoubleSide} clearcoat={.72}/>
      </mesh>
      {index===1 && <Fittings color="#a4a48d" pieces={[
        {at:[.875,5.122,face-.008],size:[.005,.184,.0025]},
        ...Array.from({length:9},(_,i)=>({at:[.875,5.039+i*.021,face-.009] as Position,size:[i%2?.025:.045,.0035,.003] as Position})),
        ...Array.from({length:7},(_,i)=>({at:[.746+i*.028,5.130,face-.009] as Position,size:[.0035,i%2?.018:.031,.003] as Position})),
      ]}/>}
    </group>)}
    <Decal at={[0, 4.47, face + .016]} size={[.64, .157]} title={name}
      subtitle={mission ? `${lunarModuleProfiles[mission].serial} · APOLLO ${mission}` : name==='ANTARES'?'LM–8 · APOLLO 14':'APOLLO LUNAR MODULE'}
      accent="#3b3931" branded={false} />
    {hasEgress ? <EgressHatch open={egress === true} /> : <>
      <Plate at={[0, 3.78, face + .025]} size={[.841, .875, .107]} color="#c1bcab" finish="alloy" radius={.058} />
      <Hatch at={[0, 3.78, face + .09]} size={[.742, .778]} color="#b6b5aa" />
      <Plate at={[.32, 3.74, face + .126]} size={[.113, .164, .055]} color="#545952" finish="alloy" radius={.01} />
      <Plate at={[.325, 3.746, face + .158]} size={[.082, .118, .028]} color="#bdc0b2" finish="alloy" radius={.012} />
    </>}
    <Fittings color="#64685c" pieces={[-.455, .455].flatMap(x=>[3.31, 3.61, 3.91, 4.17, 4.50, 4.68].map(y=>({at:[x, y, face + .017], size:[.031, .034, .014]})))}/>
  </>
})

function EgressHatch({ open }: { open: boolean }) {
  const hinge = useRef<Group>(null)
  const face = antaresDimensions.face
  useFrame((_, delta) => {
    const door = hinge.current
    if (door) door.rotation.y = MathUtils.damp(door.rotation.y, open ? 1.77 : 0, 5.1, delta)
  })
  return <>
    {sides.map(side => <group key={side}>
      <Plate at={[side*.438,3.736,face]} size={[.064,.892,.092]} color="#c3beb0" finish="alloy" radius={.011}/>
      <Plate at={[0,3.736+side*.437,face]} size={[.826,.058,.092]} color="#a9aa9d" finish="alloy" radius={.009}/>
    </group>)}
    <group ref={hinge} position={[-.406,3.736,face-.012]}>
      <Plate at={[.406,0,0]} size={[.806,.806,.055]} color="#a9aa9d" finish="alloy" radius={.025}/>
      <Hatch at={[.406,0,.035]} size={[.753,.756]} color="#a2a496"/>
      <Hatch at={[.406,0,-.036]} size={[.743,.75]} color="#a5a699" turn={[0,Math.PI,0]}/>
      <PanelMark at={[.405,.263,-.062]} size={[.58,.038]} text="FORWARD EGRESS HATCH" turn={[0,Math.PI,0]} back/>
      <Tube at={[.645,.01,-.061]} radius={.062} length={.055} turn={[quarter,0,0]} color="#5c6356" finish="alloy"/>
      <Plate at={[.645,.01,-.103]} size={[.144,.029,.023]} color="#b8b39d" finish="alloy" radius={.006}/>
    </group>
  </>
}

function Gear({ rotate, ladder, sensor }: { rotate: number; ladder: boolean; sensor: boolean }) {
  const pad = lunarModuleFootpadZ
  const radius = .46
  return <group rotation={[0, rotate, 0]}>
    <Strut a={[0, 2.83, 1.63]} b={[0, .236, pad]} radius={.097} />
    <Strut a={[0, 1.04, pad - .767]} b={[0, 2.53, 1.936]} radius={.155} color={hues.seam} />
    <Strut a={[0, 1.47, pad - 1.09]} b={[0, 2.67, 1.786]} radius={.188} color={hues.foil} />
    {sides.map(side => <group key={side}>
      <Strut a={[side * .93, 1.89, 1.74]} b={[side * .109, .61, pad - .355]} radius={.047} color="#a8ab9c" />
      <Strut a={[side * .74, 2.69, 1.82]} b={[side * .154, 1.16, pad - .94]} radius={.037} color="#958f7d" />
      <Tube at={[side * .11, 2.80, 1.70]} radius={.08} length={.24} turn={[0, 0, quarter]} color="#a1a097" finish="alloy"/>
    </group>)}
    <Tube at={[0, .067, pad]} radius={radius - .059} end={radius} length={.136} color={hues.gold} finish="foil"/>
    <Tube at={[0, .152, pad]} radius={.279} end={.384} length={.063} color="#756546" finish="alloy"/>
    <Tube at={[0, .195, pad]} radius={.147} length={.073} color="#bcc0b0" finish="alloy"/>
    {sensor && <Strut a={[0, .063, pad + .36]} b={[.44, .004, pad + .20]} radius={.022} color="#adaf9f" />}
    {ladder && <>
      <Plate at={[0, 3.145, 1.76]} size={[.887, .086, .905]} color="#98998a" finish="alloy" radius={.016} />
      <Fittings pieces={Array.from({ length: 10 }, (_, idx) => ({ at:[(idx - 4.5) * .079, 3.192, 1.79], size:[.019, .013, .746], color:'#65685d' }))} />
      {sides.map(side => <Strut key={side} a={[side * .284, .696, pad - .101]} b={[side * .284, 3.20, lunarModuleLadder.topZ - .081]} radius={.034} />)}
      {Array.from({ length: lunarModuleLadder.count }, (_, idx) => (
        <Plate key={idx} at={lunarModuleRung(idx)} size={lunarModuleLadder.rungSize} color="#9c9c8c" finish="alloy" radius={.01} />
      ))}
      <Strut a={[-.39, 3.20, 1.52]} b={[-.39, 3.63, 1.52]} radius={.025} />
      <Strut a={[-.39, 3.63, 1.52]} b={[-.39, 3.57, 2.05]} radius={.025} />
    </>}
  </group>
}

function FoilBlanket({ side }: { side:number }) {
  const geometry=useMemo(()=>{
    const mesh=new BufferGeometry()
    const seed=random(1971+side*18)
    const columns=16, rows=12
    const points:number[]=[],uv:number[]=[],indices:number[]=[],colors:number[]=[]
    for(let y=0;y<=rows;y++)for(let x=0;x<=columns;x++){
      const localX=x/columns,localY=y/rows
      const edge=x===0||x===columns||y===0||y===rows
      const lift=edge?.004:.018+seed()*.032+Math.sin(x*.87+y*.39)*.014
      const gray=.64+seed()*.30
      points.push((localX-.5)*1.515+(edge?0:(seed()-.5)*.064),1.765+localY*1.071+(edge?0:(seed()-.5)*.052),2.043+lift)
      uv.push(localX,localY)
      colors.push(gray,gray*.94,gray*.83)
      if(x<columns&&y<rows){
        const a=y*(columns+1)+x,b=a+columns+1
        indices.push(a,a+1,b+1,a,b+1,b)
      }
    }
    mesh.setAttribute('position',new Float32BufferAttribute(points,3))
    mesh.setAttribute('uv',new Float32BufferAttribute(uv,2))
    mesh.setAttribute('color',new Float32BufferAttribute(colors,3))
    mesh.setIndex(indices)
    mesh.computeVertexNormals()
    return mesh
  },[side])
  useEffect(()=>()=>geometry.dispose(),[geometry])
  return <group>
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial {...finishFor('foil')} vertexColors flatShading color={side===1?'#958473':'#d8a94e'} metalness={.71} roughness={.45} envMap={lunarReflection(false)} envMapIntensity={.78}/>
    </mesh>
    <Fittings color="#b59a61" pieces={[-.755,.755].flatMap(x=>Array.from({length:13},(_,i)=>({at:[x,1.79+i*.083,2.054],size:[.018,.025,.012]})))}/>
  </group>
}

const DescentStage = memo(function DescentStage({ mission, payload }: { mission?: LunarModuleMission; payload?: LunarPayloadState }) {
  const extension = mission && lunarModuleProfiles[mission].endurance === 'extended' ? .254 : 0
  return <>
    <mesh position={[0, 2.125, 0]} rotation={[0, Math.PI / 8, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[2.08, 2.08, 1.82, 8]} />
      <meshStandardMaterial color={hues.gold} {...finishFor('foil')} />
    </mesh>
    <Tube at={[0, .896, 0]} radius={.384} end={.687} length={.683} color="#44413b" finish="alloy"/>
    <Tube at={[0, .544-extension/2, 0]} radius={.659} end={.701} length={.084+extension} color="#392d22" finish="alloy"/>
    <Tube at={[0, .441-extension, 0]} radius={.631} end={.612} length={.062} color="#181813"/>
    <Plate at={[.59, 1.16, -.16]} size={[.07, .18, 1.20]} color="#9c8d70" finish="alloy"/>
    {[0, quarter, halfTurn, -quarter].map((rotate, i) => <group key={rotate} rotation={[0, rotate, 0]}>
      <Plate at={[0, 2.31, 1.938]} size={[1.635, 1.214, .198]} color={i === 1 ? '#3d3530' : hues.foil} finish="foil" radius={.051} />
      <FoilBlanket side={i}/>
      <Plate at={[0, 1.465, 1.943]} size={[1.657, .269, .20]} color={hues.amber} finish="foil" radius={.027}/>
      <Plate at={[.47,2.30,2.099]} size={[.128,.692,.019]} color={i%2?'#806231':'#bc9457'} finish="foil" radius={.009}/>
      {(i===0||i===2)&&<PanelMark at={[.347,2.688,2.112]} size={[.553,.105]} text="UNITED STATES" back/>}
      <Plate at={[0, 3.011, 1.01]} size={[1.64, .089, 1.87]} color="#9d631f" finish="foil" radius={.024}/>
      <Plate at={[.841, 2.36, 1.94]} size={[.107, .938, .187]} color="#bf9043" finish="alloy" radius={.024}/>
      <Strut a={[-.49, 1.62, 2.069]} b={[-.49, 2.881, 2.069]} radius={.014} color="#a78655" />
      <Fittings color="#a3936d" pieces={[-.682,.662].flatMap(x=>Array.from({length:8},(_,idx)=>({at:[x,1.713 + idx * .147,2.047],size:[.038,.023,.023]})))} />
      <Gear rotate={0} ladder={i === 0} sensor={i !== 0} />
    </group>)}
    <Plate at={[-1.32, 2.145, .81]} size={[.94, .335, .689]} color="#7c6f4e" finish="foil"/>
    <group position={[-.82, 1.35, -1.65]} rotation={[.548, .92, -.16]}>
      <Tube at={[0, 0, 0]} radius={.327} end={.212} length={.157} color="#d5d1b7" finish="alloy" />
      <Tube at={[0, .115, 0]} radius={.297} length={.019} color="#363b39" />
      <Fittings pieces={[-.14, .14].flatMap(x=>[-.14,.14].map(z=>({at:[x,.158,z], size:[.105,.089,.105], color:'#a6aaa0'})))}/>
    </group>
    {mission && <LunarModulePayload mission={mission} payload={payload}/>}
  </>
})

const dockingWindow = [[.353,.44],[.775,.412],[.758,.823],[.387,.914]]

function roofHeight(z:number) {
  return 5.56 + (antaresDimensions.face-z)*(.07/(antaresDimensions.face+.762))
}

// Geometry and aperture are shared by the cabin and exterior renderers.
function roofShape(outline: number[][], hole?: number[][]) {
  const shape = new Shape(outline.map(([x,z])=>new Vector2(x,z)))
  if (hole) shape.holes.push(new Path(hole.map(([x,z])=>new Vector2(x,z))))
  const mesh = new ShapeGeometry(shape)
  const points = mesh.attributes.position
  for (let i=0; i<points.count; i++) {
    const z = points.getY(i)
    points.setXYZ(i,points.getX(i),roofHeight(z),z)
  }
  mesh.computeVertexNormals()
  return mesh
}

const DockingViewport = memo(function DockingViewport() {
  const geometry = useMemo(()=>roofShape([[0,1.26],[.89,1.26],[.83,-.762],[0,-.762]],dockingWindow),[])
  const glazing = useMemo(()=>roofShape(dockingWindow),[])
  useEffect(()=>()=>{geometry.dispose();glazing.dispose()},[geometry,glazing])
  return <>
    <mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial color={hues.enamel} side={DoubleSide} {...finishFor('alloy')}/></mesh>
    <mesh geometry={glazing}><meshPhysicalMaterial color="#718c98" side={DoubleSide} transparent opacity={.28}
      depthWrite={false} roughness={.24} metalness={.29} clearcoat={.65}/></mesh>
    {dockingWindow.map(([x,z],i)=>{
      const [ex,ez] = dockingWindow[(i+1)%dockingWindow.length]
      return <Strut key={i} a={[x,roofHeight(z),z]} b={[ex,roofHeight(ez),ez]} radius={.026} color="#a4a799"/>
    })}
  </>
})

function ReactionControlQuad({ at, yaw }: { at: Position; yaw: number }) {
  return <group position={at} rotation-y={yaw}>
    <Plate at={[0,-.08,0]} size={[.29,.245,.31]} color="#747871" finish="alloy" radius={.023}/>
    <Tube at={[0,.137,0]} radius={.058} end={.101} length={.181} color="#6e6e64" finish="alloy"/>
    <Tube at={[0,-.225,0]} radius={.095} end={.056} length={.165} color="#565c54" finish="alloy"/>
    <Tube at={[0,-.017,.183]} radius={.092} end={.049} length={.171} turn={[quarter,0,0]} color="#686a61" finish="alloy"/>
    <Tube at={[0,-.017,-.174]} radius={.049} end={.087} length={.168} turn={[quarter,0,0]} color="#686a61" finish="alloy"/>
    <Fittings shape="hex" color="#a6a896" pieces={[
      {at:[0,.224,0],size:[.074,.014,.074]}, {at:[0,-.305,0],size:[.122,.017,.122]},
      {at:[0,-.017,.266],size:[.115,.014,.115],turn:[quarter,0,0]},
      {at:[0,-.017,-.258],size:[.119,.014,.119],turn:[quarter,0,0]},
    ]}/>
  </group>
}

const HullSide = memo(function HullSide({ side, mission }: { side: number; mission?: LunarModuleMission }) {
  const { face, cabinWidth, ascentWidth } = antaresDimensions
  const w = cabinWidth / 2
  const max = ascentWidth / 2
  const x = (v: number) => v * side
  const viewport = mission !== undefined
  const extended = mission !== undefined && mission >= 15
  return <>
    <Skin vertices={[[x(w),3.22,face],[x(w+.10),4.77,face],[x(1.34),4.741,-.753],[x(1.251),3.19,-.749]]} color={hues.enamel}/>
    <Skin vertices={[[x(w+.10),4.77,face],[x(1.10),5.49,face],[x(1.19),5.51,-.762],[x(1.34),4.741,-.753]]} color={hues.white}/>
    <Skin vertices={[[x(1.10),5.49,face],[x(.89),5.56,face],[x(.83),5.63,-.762],[x(1.19),5.51,-.762]]} color={hues.forward}/>
    {viewport && side>0 ? <DockingViewport/> : <Skin vertices={[[x(.89),5.56,face],[0,5.56,face],[0,5.63,-.762],[x(.83),5.63,-.762]]} color={hues.enamel}/>}
    <Skin vertices={[[x(1.25),3.19,-.749],[x(1.34),4.741,-.753],[x(1.17),4.74,-1.76],[x(1.183),3.19,-1.762]]} color={hues.forward}/>
    <Skin vertices={[[x(1.34),4.741,-.753],[x(1.19),5.51,-.762],[x(1.07),5.46,-1.79],[x(1.17),4.74,-1.76]]} color={hues.forward}/>
    <Skin vertices={[[x(1.19),5.51,-.762],[x(.83),5.63,-.762],[x(.72),5.63,-1.79],[x(1.07),5.46,-1.79]]} color={hues.enamel}/>
    <Skin vertices={[[x(.83),5.63,-.762],[0,5.63,-.762],[0,5.63,-1.79],[x(.72),5.63,-1.79]]} color={hues.forward}/>
    <Skin vertices={[[x(1.38),4.31,.60],[x(1.33),5.08,.52],[x(max-.13),4.72,.02],[x(max-.31),3.70,.093]]} color={side > 0 ? '#464844' : '#272b28'} foil />
    <Skin vertices={[[x(max-.31),3.70,.093],[x(max-.13),4.72,.02],[x(max-.16),4.58,-.85],[x(max-.45),3.52,-.68]]} color={extended?'#c0beb5':hues.forward} />
    {mission===16 && side<0 && <Fittings color="#86877e" pieces={Array.from({length:17},(_,i)=>({
      at:[x(max-.17-i*.004),4.47-(i%6)*.104,-.69+(i%5)*.137],size:[.008,.025+(i%3)*.013,.030],turn:[.79,.13,-.20],
    }))}/>}
    <Skin vertices={[[x(1.36),3.19,-1.10],[x(max-.45),3.52,-.68],[x(max-.16),4.58,-.85],[x(1.37),4.53,-1.522]]} color={hues.black} foil />
    <ReactionControlQuad at={[x(max-.17),4.96,-.112]} yaw={-side*quarter}/>
    {viewport && <>
      <ReactionControlQuad at={[x(1.395),5.28,-1.46]} yaw={side*.61}/>
      <Strut a={[x(1.258),4.83,-1.19]} b={[x(1.414),5.17,-1.46]} radius={.083} color="#787e71"/>
      <Strut a={[x(1.142),5.39,-1.56]} b={[x(1.38),5.28,-1.47]} radius={.047} color="#a39e8c"/>
      <Strut a={[x(1.36),4.336,.615]} b={[x(max-.31),3.738,.139]} radius={.022} color="#b0aca0"/>
      <Strut a={[x(1.34),5.022,.586]} b={[x(max-.14),4.67,.069]} radius={.023} color="#92968a"/>
      <Strut a={[x(max-.34),3.718,.133]} b={[x(max-.13),4.707,.064]} radius={.026} color="#a7a79b"/>
      <Strut a={[x(max-.137),4.716,.050]} b={[x(max-.17),4.58,-.867]} radius={.021} color="#93988b"/>
      <Strut a={[x(max-.31),3.714,.109]} b={[x(max-.44),3.544,-.681]} radius={.021} color="#949a8c"/>
      <Fittings color="#c5bc9f" pieces={Array.from({length:8},(_,i)=>({
        at:[x(max-.314+(i+.5)*.021),3.75+(i+.5)*.116,.154-i*.009],
        size:[.025,.023,.016],turn:[0,side*.66,-side*.15],
      }))}/>
    </>}
    {[-.72,-.96,-1.18].map(z=><Strut key={z} a={[x(1.29),3.76,z]} b={[x(1.44),4.66,z+.28]} radius={.019} color="#95998f"/>)}
  </>
})

function Dish() {
  const ribs = Array.from({length:8}, (_,i)=>i * Math.PI / 4)
  return <group position={[-1.76, 6.10, -.54]} rotation={[.46, -.70, -.31]}>
    <Tube at={[0, .214, 0]} radius={.035} length={.63} color="#b8b7a1" finish="alloy"/>
    <mesh position={[0,.096,0]} castShadow>
      <sphereGeometry args={[.623, 36, 16, 0, Math.PI * 2, 2.29, .8516]}/>
      <meshStandardMaterial color="#bcbeb1" side={DoubleSide} roughness={.66} metalness={.55} />
    </mesh>
    <mesh position={[0,-.312,0]} rotation={[-quarter,0,0]}>
      <torusGeometry args={[.47, .015, 8, 48]}/><meshStandardMaterial color="#959990" metalness={.48} roughness={.55}/>
    </mesh>
    {ribs.map(rotation=><group key={rotation} rotation={[0,rotation,0]}>
      <Strut a={[0,-.497,0]} b={[.254,-.47,0]} radius={.009} />
      <Strut a={[.254,-.47,0]} b={[.467,-.313,0]} radius={.009} />
    </group>)}
    <Tube at={[0,-.315,0]} radius={.026} length={.428} color="#777b71" />
    <Plate at={[0,-.127,0]} size={[.089,.066,.098]} color="#c6af76" finish="alloy" />
  </group>
}

export const AntaresVehicle = memo(function AntaresVehicle({ interior = false, name = 'ANTARES', mission, cabinProps, flightDeck, egress, segment, payload }: {
  interior?: boolean; name?: string; mission?: LunarModuleMission; cabinProps?: ReactNode; egress?: boolean
  segment?: 'ascent' | 'descent'; flightDeck?: LunarFlightDeckState; payload?: LunarPayloadState
}) {
  const { floor, height } = antaresDimensions
  if (segment === 'descent') return <DescentStage mission={mission} payload={payload}/>
  return <>
    {segment === 'ascent' ? <group position-y={2.45}>
      <Tube at={[0, .34, 0]} radius={.265} end={.48} length={.63} color="#796652" finish="alloy" />
      <Tube at={[0, .007, 0]} radius={.459} end={.491} length={.049} color="#353332" finish="alloy" />
    </group> : <DescentStage mission={mission} payload={payload}/> }
    <Face name={name} mission={mission} egress={egress} />
    {sides.map(side => <HullSide key={side} side={side} mission={mission}/>)}
    <Plate at={[0, floor-.03, -.23]} size={[2.35, .064, 2.922]} color="#7b7a70" finish="alloy" radius={.028}/>
    <Plate at={[0, 4.311, -1.78]} size={[2.39, 2.19, .175]} color="#9ca098" finish="alloy" radius={.069}/>
    <Plate at={[0, 4.397, -1.911]} size={[1.72, 1.71, .523]} color="#535a55" finish="alloy" radius={.18}/>
    <Plate at={[0, 4.581, -2.238]} size={[1.53, .917, .071]} color="#a7a59a" finish="alloy" radius={.029}/>
    <Fittings pieces={Array.from({length:18},(_,i)=>({at:[-.67+i*.079,4.45,-2.282],size:[.025,.504,.031],color:'#66716b'}))}/>
    <Tube at={[0, 5.776, -.533]} radius={.449} end={.521} length={.371} color="#999a89" finish="alloy"/>
    <Tube at={[0, 5.956, -.533]} radius={.435} length={.063} color="#b2b6ad" finish="alloy"/>
    <Tube at={[0, 5.988, -.533]} radius={.389} end={.328} length={.03} color="#535650"/>
    {mission===undefined && <Plate at={[.83,5.49,.205]} size={[.292,.11,.400]} color="#555a56" radius={.016} finish="alloy"/>}
    <Strut a={[-1.26,5.46,-.54]} b={[-1.72,5.92,-.541]} radius={.053} color="#8d958b"/>
    <Dish/>
    <Strut a={[.765,5.634,-1.385]} b={[.902,height,-1.260]} radius={.018} color="#8e978e"/>
    <Strut a={[-.745,5.56,-1.492]} b={[-.946,6.42,-1.512]} radius={.018} color="#8e978e" />
    <Fittings shape="hex" pieces={Array.from({length:12},(_,i)=>({
      at:[Math.cos(i*halfTurn/6)*.403,6.000,-.533+Math.sin(i*halfTurn/6)*.403],size:[.032,.025,.032],color:'#74796e'
    }))}/>
    {interior && <group position={[0, floor, 0]}>
      <AntaresCabin physicalHatch={egress !== undefined} mission={mission} flight={flightDeck}/>
      {cabinProps}
    </group>}
  </>
})

const MeshStowage = memo(function MeshStowage({ at, size, mark }: {at:Position;size:[number,number];mark:string}) {
  const texture=useMemo(()=>{
    const canvas=document.createElement('canvas')
    canvas.width=320;canvas.height=320
    const ctx=canvas.getContext('2d')
    if(ctx){
      ctx.strokeStyle='#a2a59f'
      for(let i=-320;i<=640;i+=8){
        ctx.lineWidth=i%24===0?1.4:.75
        ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+320,320);ctx.stroke()
        ctx.beginPath();ctx.moveTo(i,320);ctx.lineTo(i+320,0);ctx.stroke()
      }
    }
    const map=new CanvasTexture(canvas)
    map.colorSpace=SRGBColorSpace;map.anisotropy=8
    return map
  },[])
  useEffect(()=>()=>texture.dispose(),[texture])
  const [w,h]=size
  return <group position={at}>
    <Plate at={[0,0,-.029]} size={[w,h,.050]} color="#546369" finish="fabric" radius={.025}/>
    <mesh position-z={.008}><planeGeometry args={[w-.046,h-.08]}/>
      <meshStandardMaterial map={texture} transparent alphaTest={.16} color="#b9b8ab" roughness={.93}/>
    </mesh>
    {sides.map(side=><group key={side}>
      <Plate at={[side*(w/2-.023),0,.016]} size={[.043,h-.028,.018]} color="#b4aa95" finish="fabric" radius={.007}/>
      <Plate at={[0,side*(h/2-.037),.018]} size={[w-.035,.047,.018]} color="#c2b49c" finish="fabric" radius={.007}/>
      <Fittings shape="hex" color="#73776e" pieces={[-.22,0,.22].map(offset=>({at:[side*(w/2-.029),offset*h,.027],size:[.012,.009,.012],turn:[quarter,0,0]}))}/>
    </group>)}
    <Plate at={[0,0,.026]} size={[.054,h-.079,.015]} color="#d2c6ae" finish="fabric" turn={[0,0,-.32]} radius={.006}/>
    <Plate at={[.016,.08,.038]} size={[.087,.056,.028]} color="#7d7970" finish="alloy" radius={.008}/>
    <PanelMark at={[0,h*.36,.044]} size={[w-.128,.034]} text={mark} back/>
  </group>
})

export const AntaresCabin = memo(function AntaresCabin({ physicalHatch = false, mission, flight }: {
  physicalHatch?: boolean; mission?: LunarModuleMission; flight?: LunarFlightDeckState
} = {}) {
  const profile = mission && lunarModuleProfiles[mission]
  return <>
    <Plate at={[0,.019,.067]} size={[2.098,.044,2.396]} color="#74776d" finish="alloy" radius={.009}/>
    <Fittings pieces={Array.from({length:16},(_,i)=>({at:[0,.044,-1.04+i*.137],size:[1.977,.012,.014],color:i%2?'#62675e':'#75796e'}))}/>
    {!physicalHatch && <><Plate at={[0,.445,1.203]} size={[.759,.818,.071]} color="#b1b0a2" finish="alloy" radius={.044}/>
    <Hatch at={[0,.43,1.158]} size={[.679,.759]} color="#a19f91" turn={[0,halfTurn,0]} />
    <Plate at={[0,.588,1.126]} size={[.582,.126,.023]} color="#798173" finish="paint" radius={.014}/>
    <PanelMark at={[0,.59,1.112]} size={[.49,.052]} text="FORWARD EGRESS HATCH" turn={[0,halfTurn,0]} back/>
    <Tube at={[.156,.451,1.111]} radius={.070} length={.035} turn={[quarter,0,0]} color="#555d57" finish="rubber"/>
    <Tube at={[.156,.451,1.091]} radius={.052} length={.025} turn={[quarter,0,0]} color="#aeaca0" finish="alloy"/>
    <Block at={[.156,.450,1.072]} size={[.074,.017,.023]} color="#424c46" turn={[0,0,.3]}/>
    <Fittings color="#7a8276" pieces={sides.flatMap(side=>[.16,.37,.59,.77].map(y=>({at:[side*.325,y,1.110],size:[.041,.03,.029]})))}/></>}
    {sides.map(side=><group key={side}>
      {!profile && <>
        <Plate at={[side*.73,1.162,1.01]} size={[.885,.486,.218]} color="#555f58" finish="alloy" radius={.028} />
        <Plate at={[side*.734,.94,1.08]} size={[.831,.057,.235]} color="#b9b1a1" finish="alloy" radius={.012} />
      </>}
      <Plate at={[side*1.076,.815,.296]} size={[.206,1.023,1.089]} color={hues.interior} finish="alloy" radius={.045} />
      <Plate at={[side*1.091,1.288,-.424]} size={[.191,.514,.458]} color="#817f71" finish="fabric" radius={.028} />
      {!profile && <>
        <Plate at={[side*.996,.569,-.91]} size={[.315,.984,.538]} color="#afa99a" finish="fabric" radius={.059} />
        <Plate at={[side*.83,.9,-.906]} size={[.017,.12,.322]} color="#5c6357" finish="fabric" radius={.009} />
      </>}
      <Strut a={[side*1.155,1.45,.784]} b={[side*1.155,1.64,-1.18]} radius={.029} color="#b0aa9a" />
      <Strut a={[side*.915,.978,.941]} b={[side*.759,.978,.510]} radius={.025} color="#ada797" />
      <Block at={[side*.73,.98,.485]} size={[.118,.079,.201]} color="#3c443e"/>
      {!profile && <Plate at={[side*1.143,1.521,.833]} size={[.042,.513,.420]} color="#363e37" finish="rubber" turn={[0,0,side*.13]} radius={.017}/>}
      <Strut a={[side*.73,1.773,.98]} b={[side*1.023,1.402,1.174]} radius={.015} color="#a6b1aa"/>
      <group position={[side*1.071,1.66,-.505]} rotation={[0,-side*quarter,0]}>
        <Plate at={[0,0,0]} size={[.557,.22,.032]} color="#b7b8a6" finish="alloy" radius={.007}/>
        <Fittings color="#5e645b" pieces={Array.from({length:54},(_,n)=>({at:[(n%18-8.5)*.026,(Math.floor(n/18)-1)*.044,.019],size:[.014,.014,.003]}))}/>
        <PanelMark at={[0,-.083,.018]} size={[.436,.024]} text={side<0?'CABIN AIR SUPPLY':'CABIN RETURN AIR'} ink="#313a37"/>
      </group>
      <group position={[side*1.127,.795,-.378]} rotation={[0,-side*quarter,0]}>
        <Plate at={[0,0,0]} size={[.41,.27,.060]} color="#52605b" finish="paint" radius={.015}/>
        <PanelMark at={[0,.083,.032]} size={[.354,.036]} text="SUIT HOSE CONNECTIONS" back/>
        {[-.094,.094].map((x,index)=><group key={x}>
          <Tube at={[x,-.037,.056]} radius={.044} length={.041} turn={[quarter,0,0]} color={index?'#957073':'#6c8b9d'} finish="alloy"/>
          <Tube at={[x,-.037,.085]} radius={.029} length={.014} turn={[quarter,0,0]} color="#333c39" finish="rubber"/>
        </group>)}
      </group>
      <Plate at={[side*.48,.069,.363]} size={[.399,.029,.343]} color="#3d4540" finish="rubber" radius={.012}/>
      <Fittings color="#6e7467" pieces={[.26,.32,.381,.44].map(z=>({at:[side*.48,.086,z],size:[.285,.012,.021]}))}/>
      {!profile && <Fittings color="#474e46" pieces={Array.from({length:27},(_,i)=>({at:[side*(.402+(i%9)*.08),1.285-Math.floor(i/9)*.075,.886],size:[.033,.036,.023]}))}/>}
      <Fittings color="#857e6d" pieces={Array.from({length:15},(_,i)=>({at:[side*.964,.468+(i%5)*.134,.757-Math.floor(i/5)*.27],size:[.016,.037,.041]}))}/>
    </group>)}
    <Tube at={[0, 2.475, -.533]} radius={antaresDimensions.dockingTunnel/2} length={.105} color="#8e9285" finish="alloy" />
    <Tube at={[0,2.418,-.533]} radius={.380} length={.031} color="#333e38" finish="rubber"/>
    <Tube at={[0,2.403,-.533]} radius={.352} length={.022} color="#b1ac9f" finish="alloy"/>
    {[0,.79,1.57,2.37].map(angle=><group key={angle} position={[0,2.388,-.533]} rotation={[0,angle,0]}>
      <Plate at={[0,0,0]} size={[.039,.025,.619]} color="#8e958c" finish="alloy" radius={.004}/>
    </group>)}
    <Plate at={[0,2.367,-.54]} size={[.246,.045,.079]} color="#778079" finish="alloy" radius={.01}/>
    <Strut a={[-.132,2.363,-.586]} b={[.170,2.343,-.438]} radius={.013} color="#303b36"/>
    <Fittings color="#d2cbbb" shape="hex" pieces={Array.from({length:20},(_,i)=>({at:[Math.cos(i*Math.PI/10)*.365,2.397,-.533+Math.sin(i*Math.PI/10)*.365],size:[.018,.008,.018]}))}/>
    {profile ? <>
      <Tube at={[0,2.28,.947]} radius={.047} length={.274} color="#a3a697" finish="alloy"/>
      <Plate at={[0,2.135,.931]} size={[.149,.109,.126]} color="#8f8775" finish="alloy" radius={.013}/>
      <Tube at={[0,2.133,.839]} radius={.046} length={.061} turn={[quarter,0,0]} color="#242824" finish="alloy"/>
      <Tube at={[0,2.133,.805]} radius={.031} length={.008} turn={[quarter,0,0]} color="#758586" finish="alloy"/>
      <PanelMark at={[0,2.083,.861]} size={[.133,.019]} text="ALIGNMENT TELESCOPE" turn={[0,halfTurn,0]} back/>
      <Strut a={[-.087,2.169,.963]} b={[-.138,2.373,.934]} radius={.013} color="#b1aca0"/>
      <Strut a={[.087,2.169,.963]} b={[.138,2.373,.934]} radius={.013} color="#b1aca0"/>
    </> : <>
      <Tube at={[0,1.99,.582]} radius={.066} length={.534} color="#a3a697" finish="alloy"/>
      <Plate at={[0,1.75,.57]} size={[.208,.146,.237]} color="#8f8775" finish="alloy" radius={.025}/>
      <Tube at={[0,1.749,.425]} radius={.062} length={.13} turn={[quarter,0,0]} color="#242824" finish="alloy"/>
      <Tube at={[0,1.749,.353]} radius={.049} length={.015} turn={[quarter,0,0]} color="#758586" finish="alloy"/>
      <PanelMark at={[0,1.687,.441]} size={[.189,.027]} text="ALIGNMENT TELESCOPE" turn={[0,halfTurn,0]} back/>
    </>}
    <Fittings pieces={[-.66,.66].flatMap(x=>[-.89,-.34,.23,.78].map(z=>({at:[x,2.36,z],size:[.064,.036,.43],color:'#bdb49c'})))}/>
    <Fittings pieces={[-.419,.419].flatMap(x=>[-1.28,-.90,-.54].map(z=>({at:[x,2.322,z],size:[.043,.055,.061],color:'#757870'})))}/>
    <Plate at={[-.61,2.304,-.17]} size={[.33,.063,.19]} color="#ded7bd" finish="alloy" radius={.015}/>
    <Block at={[-.61,2.267,-.17]} size={[.265,.012,.135]} color="#ffe4b5" glow="#ffa65e"/>
    <Plate at={[.63,2.305,.59]} size={[.33,.063,.191]} color="#ded7bd" finish="alloy" radius={.015}/>
    <Block at={[.63,2.27,.59]} size={[.263,.016,.143]} color="#f0dfbd" glow="#ffbe7d"/>
    <group position={[0,1.195,-1.618]}>
      <MeshStowage at={[-.67,-.079,0]} size={[.494,1.38]} mark="IN-FLIGHT STOWAGE"/>
      <MeshStowage at={[.67,.019,0]} size={[.489,1.20]} mark="LIFE SUPPORT SPARES"/>
      <Plate at={[0,.435,-.009]} size={[.693,.413,.103]} color="#8e9a8d" finish="alloy" radius={.028}/>
      <Hatch at={[0,.435,.051]} size={[.605,.336]} color="#a1a799"/>
      <PanelMark at={[0,.58,.071]} size={[.459,.044]} text="ENVIRONMENTAL CONTROL" back/>
    </group>
    {profile && <>
      <LunarModuleDeck mission={mission!} serial={profile.serial} flight={flight}/>
      <LunarCabinDetails mission={mission!} postEva={flight?.postEva}/>
      <AftLifeSupport recharge={profile.aft==='recharge'} transfer={mission===14} flight={flight}/>
    </>}
  </>
})
