import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { DoubleSide, Shape, ExtrudeGeometry, MathUtils } from 'three'
import type { Group } from 'three'
import { finishFor } from './materials'
import { cabins } from './roomLayout'
import { stations } from './views'
import type { Position } from './views'
import type { Room } from './helmet'
import { Block, Decal, MissionBadge, Plate, Ring, Tube } from './models'
import { Display, Fittings, Hatch } from './hardware'

type Section = [number, number]
const amber = '#eab978'
const gasket = '#253238'
const frame = '#8d9c9d'
const composite = '#bfc6be'
const lamps = '#bddfee'

function crossSection(room: Room): Section[] {
  const { halfWidth: w, shoulder, roof, upperWidth } = cabins[room]
  return [[-w, .08], [-w, shoulder], [-upperWidth, roof], [upperWidth, roof], [w, shoulder], [w, .08]]
}

function Bulkhead({ outline, hatchWidth, hatchHeight, depth }: {
  outline: Section[]; hatchWidth: number; hatchHeight: number; depth: number
}) {
  const geometry = useMemo(() => {
    const cut: Section[] = hatchWidth > 0 ? [
      ...outline,
      [hatchWidth / 2, .08], [hatchWidth / 2, hatchHeight - .13], [hatchWidth / 2 - .13, hatchHeight],
      [-hatchWidth / 2 + .13, hatchHeight], [-hatchWidth / 2, hatchHeight - .13], [-hatchWidth / 2, .08],
    ] : outline
    const shape = new Shape()
    cut.forEach(([x, y], i) => i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y))
    shape.closePath()
    return new ExtrudeGeometry(shape, { depth: .097, bevelEnabled: true, bevelThickness: .021, bevelSize: .021, bevelSegments: 1 })
  }, [outline, hatchWidth, hatchHeight])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh position={[0, 0, depth - .049]} geometry={geometry} castShadow receiveShadow>
    <meshStandardMaterial color={composite} {...finishFor('paint')}/>
  </mesh>
}

export function PressureCabin({ room, powered, selected, evacuation, onSelect, children }: {
  room: Room; powered: boolean; selected: boolean; evacuation?: string; onSelect?: () => void; children: React.ReactNode
}) {
  const spec = cabins[room]
  const [x, , z] = stations[room].position
  const { halfWidth: w, halfDepth: d, hatchWidth, hatchHeight, color, floor, yaw } = spec
  const outline = useMemo(() => crossSection(room), [room])
  const ribs = [-d + .06, -d / 2, 0, d / 2, d - .06]
  const bio = room === 'greenhouse'
  const lander = room === 'lander'
  const windows = room === 'habitat' || room === 'lab'
  const glassTint = bio ? '#a1c5c8' : '#9fbcc7'
  const frameLight = powered ? bio ? '#e0a9e7' : lamps : '#54615d'
  const doorCenter = hatchHeight / 2 + .04
  const door = useRef<Group>(null)
  const clock = useRef(0)
  const invalidate = useThree(state => state.invalidate)
  useEffect(() => {
    clock.current = 0
    if (door.current) door.current.position.x = 0
    invalidate()
  }, [evacuation, invalidate])
  useFrame((_, delta) => {
    if (!evacuation || !door.current || clock.current >= 3.7) return
    clock.current = Math.min(clock.current + Math.min(delta,.075), 3.7)
    const t = clock.current
    door.current.position.x = .99 * (MathUtils.smoothstep(t,0,.61) - MathUtils.smoothstep(t,3.03,3.7))
    invalidate()
  })
  return <group position={[x, floor, z]} rotation={[0, yaw, 0]} onClick={onSelect && (event => {
    event.stopPropagation()
    if (event.delta < 5) onSelect()
  })}>
    {selected && <Ring at={[0,-floor + .045,0]} radius={Math.hypot(w,d) + .22}/>}
    <Plate at={[0, -.076, 0]} size={[w * 2 + .09, .144, d * 2 + .17]} color="#555d5e" finish="alloy"/>
    {!lander && <>
      {[-1, 1].map(side => <group key={side}>
        <Plate at={[side * (w - .26), -.21, 0]} size={[.55, .23, d * 2 + .28]} color="#3c464a" finish="alloy"/>
        <Plate at={[side * (w - .2), -.27, d - .06]} size={[.63, .13, .44]} color="#746954" finish="alloy"/>
      </group>)}
      <Plate at={[0, -.18, d + .29]} size={[hatchWidth + .34, .29, .61]} color="#646961" finish="alloy"/>
      <Fittings pieces={Array.from({ length: 9 }, (_, i) => ({ at: [(i - 4) * .136, -.028, d + .54], size: [.105, .013, .07], color: i % 2 ? gasket : amber }))}/>
    </>}
    {outline.slice(0, -1).map(([ax, ay], index) => {
      const [bx, by] = outline[index + 1]
      const height = Math.hypot(bx - ax, by - ay)
      const turn: Position = [0, 0, Math.atan2(by - ay, bx - ax) - Math.PI / 2]
      const mid: Section = [(ax + bx) / 2, (ay + by) / 2]
      return <group key={index} position={[...mid, 0]} rotation={turn}>
        {ribs.slice(0, -1).map((start, bay) => {
          const end = ribs[bay + 1]
          const span = end - start
          const at = (start + end) / 2
          const window = bio ? index !== 2 || bay === 1 || bay === 2 : windows && (index === 0 || index === 4) && bay > 0 && bay < 3
          return <group key={start} position={[0, 0, at]}>
            {window ? <>
              <Plate at={[0, -height * .40, 0]} size={[.107, height * .20, span - .065]} color={composite} radius={.025}/>
              <Plate at={[0, height * .42, 0]} size={[.087, height * .16, span - .065]} color={color} radius={.023}/>
              <mesh rotation={[0, Math.PI / 2, 0]} position={[.006, height * .02, 0]}>
                <planeGeometry args={[span - .058, height * .65]}/>
                <meshPhysicalMaterial color={glassTint} side={DoubleSide} transparent opacity={bio ? .23 : .26}
                  roughness={.21} metalness={.25} clearcoat={1} depthWrite={false}/>
              </mesh>
              <Block at={[.016, height * .327, 0]} size={[.014,.012,span - .128]} color="#a6bdc1"/>
              <Block at={[.012, -height * .30, 0]} size={[.093, .046, span - .05]} color={gasket}/>
              <Block at={[.012, height * .34, 0]} size={[.093, .046, span - .05]} color={gasket}/>
            </> : <>
              <Plate at={[0, 0, 0]} size={[.11, height + .013, span - .035]} color={bay % 2 ? composite : '#aab8b4'} radius={.024}/>
              <Plate at={[.059, -height * .32, 0]} size={[.024, .12, span - .115]} color={color} radius={.007}/>
            </>}
          </group>
        })}
        {ribs.map(at => <group key={at} position={[0, 0, at]}>
          <Plate at={[0, 0, 0]} size={[.163, height + .075, .093]} color={frame} finish="alloy" radius={.021}/>
          <Block at={[.084, 0, 0]} size={[.016, height - .14, .031]} color={gasket}/>
        </group>)}
      </group>
    })}
    <Bulkhead outline={outline} hatchWidth={hatchWidth} hatchHeight={hatchHeight} depth={d}/>
    <group ref={door}>
      <Plate at={[0, doorCenter, d]} size={[hatchWidth - .039, hatchHeight - .085, .12]} color={color} radius={.08} finish="alloy"/>
      {[1,-1].map(side => <group key={side} position={[0,0,d + side * .079]} rotation={[0,side === 1 ? 0 : Math.PI,0]}>
        <Hatch at={[0, doorCenter - .11, 0]} size={[hatchWidth * .78, hatchHeight * .61]} color="#778987"/>
        <Decal at={[0, hatchHeight * .78, .024]} size={[hatchWidth * .69, .165]} title={spec.code} subtitle={stations[room].title.toUpperCase()} accent={color}/>
        <MissionBadge at={[-hatchWidth * .29, hatchHeight * .46, .04]} size={.17}/>
      </group>)}
    </group>
    {[1,-1].map(side => <group key={side} position={[0,0,d + side * .079]} rotation={[0,side === 1 ? 0 : Math.PI,0]}>
      <Block at={[0, hatchHeight + .105, .018]} size={[hatchWidth * .74, .045, .043]} color={frameLight} glow={powered ? frameLight : undefined}/>
      <Plate at={[hatchWidth / 2 + .16, 1.16, 0]} size={[.193, .29, .1]} color={gasket} radius={.028}/>
      <Display at={[hatchWidth / 2 + .16, 1.17, .057]} size={[.145, .197]} label="AIRLOCK" value="SEALED" tint={frameLight}/>
      <Fittings shape="hex" pieces={[-1, 1].flatMap(x => [.26, .67, 1.23, hatchHeight - .11].map(y => ({
        at: [x * (hatchWidth / 2 + .041), y, .045], turn: [Math.PI / 2, 0, 0], size: [.044, .03, .044], color: '#4e5b5c',
      })))}/>
    </group>)}
    {lander && <CockpitBulkhead />}
    {!lander && <group position={[0, 0, -d]}>
      <Bulkhead outline={outline} hatchWidth={0} hatchHeight={0} depth={0}/>
      <Fittings pieces={[-1,1].flatMap(side=>[0,1,2,3,4].map(i=>({
        at:[side*.646,1.58+i*.073,-.073], size:[.283,.028,.046], color:'#687e82',
      })))}/>
      <Decal at={[0, 1.82, -.088]} turn={[0,Math.PI,0]} size={[.91,.225]} title={spec.code} subtitle={stations[room].title.toUpperCase()} accent={color}/>
    </group>}
    <Plate at={[0,.001,0]} size={[spec.aisle*1.78,.024,d*1.91]} color="#515f65" finish="rubber" radius={.009}/>
    <Fittings pieces={Array.from({ length: Math.floor(d / .105) }, (_, i) => ({
      at: [0, .019, -d + .12 + i * .21], size: [spec.aisle * 1.66, .011, .013], color: '#242e32',
    }))}/>
    {[-1, 1].map(side => <group key={side}>
      <Block at={[side * spec.aisle, .008, 0]} size={[.025, .013, d * 1.86]} color={amber}/>
      <Tube at={[side * spec.upperWidth * .82, spec.roof - .122, 0]} radius={.029} length={d * 1.8} turn={[Math.PI / 2,0,0]}
        color={frameLight} glow={powered ? frameLight : undefined}/>
    </group>)}
    {children}
  </group>
}

function CockpitBulkhead() {
  const d = cabins.lander.halfDepth
  return <group position={[0, 0, -d]}>
    <Plate at={[0,.66,0]} size={[2.89,1.36,.112]} color="#a8b2b1" finish="alloy"/>
    <Plate at={[0,2.04,0]} size={[2.32,.33,.114]} color="#a8b2b1" finish="alloy"/>
    {[-1, -.36, .36, 1].map(x => <Plate key={x} at={[x * 1.28, 1.57, 0]} size={[.18, .58, .142]} color={frame} finish="alloy"/>)}
    {[-.866, 0, .866].map((x,index) => <group key={x} position={[x,1.589,0]}>
      <mesh>
        <planeGeometry args={[index === 1 ? .76 : .64, .451]}/>
        <meshPhysicalMaterial color="#81adb8" metalness={.3} roughness={.19} side={DoubleSide} transparent opacity={.28} depthWrite={false}/>
      </mesh>
      {[-1,1].map(y => <Block key={y} at={[0, y * .229, 0]} size={[index === 1 ? .8 : .712,.039,.116]} color={gasket}/>)}
    </group>)}
  </group>
}
