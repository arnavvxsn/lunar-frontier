import { useMemo } from 'react'
import { Cable, Fittings, Hatch } from './hardware'
import { Block, Decal, Plate, Tube } from './models'
import { cabins, cabinPoint } from './roomLayout'
import { terrainHeight } from './helmet'
import { stations } from './views'
import type { Position } from './views'

const graphite = '#353e42'
const sand = '#ccaa69'
const lamp = '#d9e4d0'

function Crate({ at, yaw, type }: { at: Position; yaw: number; type: 'CARGO' | 'TOOL KIT' | 'SAMPLE CASE' }) {
  const shell = type === 'CARGO' ? '#858d83' : '#717d7a'
  return <group position={at} rotation={[0,yaw,0]}>
    <Plate at={[0,.227,0]} size={[.74,.43,.49]} color={shell} radius={.052} finish="alloy"/>
    <Plate at={[0,.443,0]} size={[.76,.07,.505]} color="#454e49" radius={.047}/>
    <Hatch at={[0,.223,.249]} size={[.426,.21]} color="#969b8b"/>
    <Decal at={[0,.226,.288]} size={[.27,.098]} title={type}/>
    <Fittings pieces={[-.309,.309].flatMap(x => [-.21,.21].map(z => ({
      at: [x,.256,z], size: [.089,.416,.128], color: '#555e56',
    })))}/>
    <Fittings pieces={[-.227,.227].map(x => ({ at: [x,.282,.271], size: [.061,.139,.063], color: sand }))}/>
  </group>
}

export function WorksiteDressing({ active }: { active: boolean }) {
  const guideStrips = useMemo(() => (['habitat','greenhouse'] as const).flatMap(room => [-1,1].flatMap(side =>
    Array.from({ length: 4 }, (_, i) => {
      const [x, , z] = cabinPoint(room, side * (.64 + i * .048), 0, cabins[room].halfDepth + .67 + i * .232)
      return {
        at: [x,terrainHeight(x,z)+.019,z] as Position,
        size: [.19,.018,.123] as Position,
        turn: [0,side*.19,0] as Position,
        color: i % 2 ? '#86806e' : sand,
      }
    })
  )), [])
  return <>
    <Fittings pieces={guideStrips}/>
    {([-1,1] as const).map(side => <group key={side} position={[7.1+side*1.88,.02,3.2]}>
      <Plate at={[0,.071,0]} size={[.39,.11,.44]} color={graphite}/>
      <Tube at={[0,.235,0]} radius={.072} length={.36} color="#707e7d" finish="alloy"/>
      <Block at={[0,.423,.028]} size={[.097,.063,.124]} color={active ? lamp : graphite} glow={active ? lamp : undefined}/>
    </group>)}
    <Crate at={[-6.23,-.037,2.83]} yaw={-.16} type="CARGO"/>
    <Crate at={[-6.29,.412,2.77]} yaw={.12} type="TOOL KIT"/>
    <Crate at={[-.8,-.04,5.84]} yaw={-.384} type="SAMPLE CASE"/>
    <Crate at={[5.32,-.04,-6.02]} yaw={.44} type="CARGO"/>
    <Cable points={[[-6.15,.15,2.77],[-5.821,.05,2.71],[-5.83,.045,2.41],[-5.41,.07,2.27]]} radius={.023} color="#625848"/>
    <WorkLight at={[stations.shelter.position[0] - 1.51,0,stations.shelter.position[2] + 1.81]} active={active}/>
    <WorkLight at={[stations.lab.position[0] - 1.82,0,stations.lab.position[2] + .67]} active={active}/>
  </>
}

function WorkLight({ at, active }: { at: Position; active: boolean }) {
  return <group position={at}>
    <Tube at={[0,.05,0]} radius={.15} length={.10} color={graphite} finish="alloy"/>
    <Tube at={[0,1.15,0]} radius={.038} length={2.25} color="#8b9086" finish="alloy"/>
    <Tube at={[0,.23,0]} radius={.061} length={.25} color={sand}/>
    <Plate at={[0,2.27,.04]} size={[.38,.138,.226]} color={graphite} radius={.026} turn={[-.41,0,0]}/>
    <Block at={[0,2.238,.154]} size={[.28,.073,.028]} color={active ? lamp : '#4c5756'} glow={active ? lamp : undefined} turn={[-.41,0,0]}/>
  </group>
}
