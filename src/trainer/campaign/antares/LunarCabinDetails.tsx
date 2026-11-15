import { memo, useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { Cable, Fittings } from '../../outpost/hardware'
import { random } from '../../outpost/materials'
import { Plate, Tube } from '../../outpost/models'
import type { Position } from '../../outpost/views'
import { PanelMark } from './FlightInstruments'
import type { LunarModuleMission } from './LunarModuleConfig'

type Locker = { mark: string; color: string; depth: number }

const gear: Record<LunarModuleMission, { lockers: [Locker, Locker]; hammock: boolean; dust: number }> = {
  11: { lockers: [{ mark: 'CABIN CHECKLIST', color: '#a5a89b', depth: .079 }, { mark: 'SAMPLE RETURN', color: '#a8a795', depth: .126 }], hammock: false, dust: .24 },
  12: { lockers: [{ mark: 'ALSEP PROCEDURES', color: '#8c9b96', depth: .096 }, { mark: 'SURVEYOR RETURN', color: '#a59c7b', depth: .18 }], hammock: true, dust: .68 },
  14: { lockers: [{ mark: 'FRA MAURO TRAVERSE', color: '#b7a178', depth: .112 }, { mark: 'HAND TOOL STOWAGE', color: '#aaa18d', depth: .16 }], hammock: true, dust: .13 },
  15: { lockers: [{ mark: 'FOOD / WATER', color: '#b6ab87', depth: .215 }, { mark: 'GEOLOGY / CORE TUBES', color: '#948b70', depth: .211 }], hammock: true, dust: .58 },
  16: { lockers: [{ mark: 'SAMPLE RETURN BAGS', color: '#acaa9a', depth: .21 }, { mark: 'FIELD MAGNETOMETER', color: '#8b9292', depth: .18 }], hammock: true, dust: .99 },
  17: { lockers: [{ mark: 'LUNAR MAPS / LOG', color: '#a7997e', depth: .215 }, { mark: 'CORE RETURN STOWAGE', color: '#a09071', depth: .199 }], hammock: true, dust: .63 },
}

const quarter = Math.PI / 2

function DocumentLocker({ at, turn, locker, weathered }: {
  at: Position; turn: number; locker: Locker; weathered: boolean
}) {
  const { mark, color, depth } = locker
  const face = depth / 2
  return <group position={at} rotation-y={turn}>
    <Plate at={[0,0,0]} size={[.405,.373,depth]} color={color} finish="fabric" radius={.031}/>
    <Plate at={[0,.129,face+.004]} size={[.381,.078,.021]} color="#beb59d" finish="fabric" radius={.015}/>
    <Plate at={[0,-.125,face+.003]} size={[.378,.013,.015]} color="#7e7665" finish="fabric" radius={.004}/>
    <Plate at={[0,.076,face+.026]} size={[.285,.067,.014]} color={weathered?'#a3987d':'#c8c5af'} finish="fabric" radius={.008}/>
    <PanelMark at={[0,.075,face+.035]} size={[.258,.033]} text={mark} ink="#303932"/>
    <Fittings color="#d3c9ad" pieces={[-.177,.177].flatMap(x=>Array.from({length:13},(_,i)=>({at:[x,-.133+i*.022,face+.005],size:[.010,.007,.004]})))}/>
    {[-.126,.126].map(x=><group key={x} position={[x,0,face]}>
      <Plate at={[0,-.031,.021]} size={[.027,.224,.020]} color="#6e6b59" finish="fabric" radius={.004}/>
      <Plate at={[0,-.086,.038]} size={[.050,.049,.017]} color="#9e9e8b" finish="alloy" radius={.005}/>
      <Plate at={[0,-.087,.048]} size={[.028,.029,.007]} color="#4f554c" finish="rubber" radius={.003}/>
    </group>)}
  </group>
}

function RolledHammock({ side, color }: { side: number; color: string }) {
  return <group position={[side*.97,2.02,-1.225]} rotation={[.12,-side*.13,0]}>
    <Tube at={[0,0,0]} radius={.061} length={.572} turn={[quarter,0,0]} color={color} finish="fabric"/>
    {[-.184,.174].map(z=><group key={z}>
      <Tube at={[0,0,z]} radius={.067} length={.037} turn={[quarter,0,0]} color="#76796d" finish="fabric"/>
      <Tube at={[side*.027,.062,z]} radius={.026} length={.009} turn={[0,0,quarter]} color="#aaa998" finish="alloy"/>
    </group>)}
    <Cable points={[[0,.032,-.276],[-side*.022,.080,-.324],[side*.044,.113,-.327],[side*.061,.124,-.285]]} radius={.010} color="#d4c7a7"/>
    <PanelMark at={[0,-.044,.046]} size={[.156,.028]} text="REST HARNESS" turn={[-.38,0,0]}/>
  </group>
}

function DustFilm({ mission, amount }: { mission: LunarModuleMission; amount: number }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 384
    canvas.height = 448
    const ctx = canvas.getContext('2d')!
    const next = random(3860 + mission)
    for (let i = 0; i < 1060; i++) {
      const footpath = i < 830
      const x = footpath ? 192 + (next() + next() - 1) * 157 : next() * 384
      const y = footpath ? (1 - next() ** 1.8) * 447 : next() * 448
      const width = 2 + next() ** 3 * 10
      const brown = mission === 17 && i % 23 === 0
      ctx.fillStyle = brown ? `rgba(105,73,45,${.09 + next()*.16})` : `rgba(43,41,36,${.056 + next()*.21})`
      ctx.beginPath()
      ctx.ellipse(x,y,width,width * (.5 + next()*.7),next()*6.28,0,Math.PI*2)
      ctx.fill()
    }
    for (let step = 0; step < 6; step++) {
      ctx.save()
      ctx.translate(192 + (step%2===0?28:-28) + next() * 14, 374 - step*43)
      ctx.rotate((step%2===0?.14:-.16) + next()*.18)
      for (let rib = 0; rib < 7; rib++) {
        ctx.fillStyle = `rgba(49,47,42,${.19 + next()*.28})`
        ctx.fillRect(-14 + next()*4, rib*6, 25 + next()*5, 2 + next()*2)
      }
      ctx.restore()
    }
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 8
    return map
  }, [mission])
  useEffect(() => () => texture.dispose(), [texture])
  return <mesh position={[0,.052,.055]} rotation-x={-quarter} receiveShadow>
    <planeGeometry args={[2.054,2.328]}/>
    <meshStandardMaterial map={texture} opacity={amount} transparent depthWrite={false}
      polygonOffset polygonOffsetFactor={-1} roughness={1}/>
  </mesh>
}

export const LunarCabinDetails = memo(function LunarCabinDetails({ mission, postEva = false }: { mission: LunarModuleMission; postEva?: boolean }) {
  const { hammock, lockers, dust } = gear[mission]
  return <>
    {[-1,1].map((side,index) => <group key={side}>
      <DocumentLocker at={[side*1.071,1.25,-1.051]} turn={-side*quarter} locker={lockers[index]} weathered={postEva}/>
      <Cable points={[[side*1.19,1.986,-1.38],[side*1.18,2.091,-.89],[side*1.16,2.139,-.28],[side*1.12,2.101,.48],[side*1.08,2.146,.90]]}
        radius={.013} color={index===0?'#b5a993':'#7c7769'}/>
      {hammock && <RolledHammock side={side} color={index===0?'#cfc5ab':'#aca997'}/>}
      <Fittings shape="hex" color="#a1a092" pieces={Array.from({length:7},(_,i)=>({at:[side*1.17,2.12,-1.31+i*.29],size:[.021,.028,.032],turn:[0,0,.25]}))}/>
      <Plate at={[side*1.078,.229,-.921]} size={[.075,.128,.205]} color="#8e8c78" finish="fabric" radius={.012}/>
    </group>)}
    {mission === 14 && <group position={[1.048,.83,-1.188]} rotation-y={-quarter}>
      <Tube at={[.025,-.015,.054]} radius={.017} length={.205} turn={[0,0,.21]} color="#b1aa9c" finish="alloy"/>
      <Plate at={[-.016,-.099,.043]} size={[.096,.059,.033]} color="#898779" finish="alloy" turn={[.41,0,-.21]} radius={.008}/>
      <Plate at={[.017,.025,.060]} size={[.055,.037,.025]} color="#645d4a" finish="fabric" radius={.006}/>
      <PanelMark at={[0,.115,.02]} size={[.185,.030]} text="6-IRON HEAD" back/>
    </group>}
    {mission >= 15 && <group position={[.59,.642,-1.47]}>
      <Plate at={[0,0,0]} size={[.455,.35,.132]} color="#a6a597" finish="alloy" radius={.014}/>
      <PanelMark at={[0,.116,.077]} size={[.403,.048]} text={mission===17?'SHORTY CORE / SAMPLES':mission===16?'DESCARTES SAMPLE BAGS':'PLSS / WATER SPARES'} ink="#dfdbc7"/>
      {[-.141,0,.141].map((x,i)=><group key={x} position={[x,-.038,.087]}>
        <Tube at={[0,0,0]} radius={.031} length={.196} color={i===1?'#bbac8b':'#929584'} finish="alloy"/>
        <Tube at={[0,.081,0]} radius={.034} length={.037} color={mission===17?'#87926f':'#73756a'} finish="alloy"/>
        <Plate at={[0,-.044,.032]} size={[.064,.034,.012]} color="#6b675b" finish="fabric" radius={.004}/>
      </group>)}
    </group>}
    {postEva && <DustFilm mission={mission} amount={dust}/>}
  </>
})
