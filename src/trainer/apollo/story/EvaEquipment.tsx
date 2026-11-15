import { memo } from 'react'
import { Fittings } from '../../outpost/hardware'
import { Plate, Tube } from '../../outpost/models'
import { PanelMark } from '../../campaign/antares/FlightInstruments'
import { Strut } from '../../campaign/antares/AntaresVehicle'

export const SampleSampler = memo(function SampleSampler() {
  return <>
    <Tube at={[0,-.24,0]} radius={.0125} length={.73} color="#c7c0ad" finish="alloy"/>
    <Tube at={[0,.056,0]} radius={.027} length={.19} color="#6d6656" finish="rubber"/>
    <Plate at={[0,-.64,0]} size={[.18,.087,.155]} color="#d8d3bf" finish="fabric" radius={.024}/>
    <mesh position={[0,-.588,0]} rotation-x={Math.PI / 2}>
      <torusGeometry args={[.079,.008,8,24]}/>
      <meshStandardMaterial color="#a6a59b" metalness={.67} roughness={.29}/>
    </mesh>
  </>
})

export const SampleBag = memo(function SampleBag({ mission = 11 }: { mission?: number }) {
  return <>
    <Plate at={[0,.066,0]} size={[.188,.112,.216]} color="#d1cbbf" finish="fabric" radius={.018}/>
    <Plate at={[0,.124,0]} size={[.149,.015,.166]} color="#c4baa4" finish="fabric"/>
    <PanelMark at={[0,.136,0]} text={`CSMPL · A${mission}`} turn={[-Math.PI / 2,0,0]} size={[.137,.034]} ink="#35312b"/>
  </>
})

export const InstrumentCase = memo(function InstrumentCase({ carried = false, label = 'LRRR · EASEP' }: { carried?: boolean; label?: string }) {
  return <group rotation={carried ? [0,0,-.17] : [0,0,0]}>
    <Plate at={[0,.18,0]} size={[.59,.353,.48]} color="#938f80" finish="alloy" radius={.021}/>
    <Plate at={[0,.368,0]} size={[.565,.026,.457]} color="#b5b2a3" finish="alloy" radius={.009}/>
    <Plate at={[0,.198,.245]} size={[.558,.016,.017]} color="#504f45" finish="rubber"/>
    <Fittings color="#c3baa6" pieces={[-.23,.23].map(x=>({at:[x,.258,.257],size:[.068,.108,.023]}))}/>
    <PanelMark at={[0,.114,.247]} size={[.35,.077]} text={label} ink="#242622"/>
    <Strut a={[-.112,.381,0]} b={[-.112,.444,0]} radius={.012} color="#313432"/>
    <Strut a={[.112,.381,0]} b={[.112,.444,0]} radius={.012} color="#313432"/>
    <Strut a={[-.112,.444,0]} b={[.112,.444,0]} radius={.017} color="#595a52"/>
  </group>
})

const cubes = Array.from({ length: 100 }, (_, i) => ({
  at: [(i%10-4.5)*.04, .021, (Math.floor(i/10)-4.5)*.04] as [number,number,number],
  size: [.029,.011,.029] as [number,number,number],
  color: ['#acafad','#726f66','#d4d0c3'][i%3],
}))
export const LaserReflector = memo(function LaserReflector({ level, aim, locked, raised = true }: {
  level: number; aim: number; locked: boolean; raised?: boolean
}) {
  const azimuth = -Math.PI / 2 + aim * Math.PI / 180
  return <group rotation-y={azimuth}>
    <Plate at={[0,.071,0]} size={[.59,.075,.528]} color="#746f62" finish="alloy" radius={.017}/>
    <group rotation-z={level * Math.PI / 180}>
      <Strut a={[-.216,.12,.14]} b={[-.216,.37,-.056]} radius={.015} color="#b1ad9f"/>
      <Strut a={[.216,.12,.14]} b={[.216,.37,-.056]} radius={.015} color="#b1ad9f"/>
      <Strut a={[-.247,.096,-.123]} b={[-.225,.372,-.083]} radius={.011} color="#b1ad9f"/>
      <Strut a={[.247,.096,-.123]} b={[.225,.372,-.083]} radius={.011} color="#b1ad9f"/>
      <group position={[0,.332,-.051]} rotation-x={raised ? .43 : 0}>
        <Plate at={[0,0,0]} size={[.46,.039,.46]} color="#bec0b9" finish="alloy" radius={.008}/>
        <Plate at={[0,.021,0]} size={[.421,.008,.419]} color="#4b4e49" finish="alloy" radius={.006}/>
        <Fittings shape="hex" pieces={cubes}/>
      </group>
      <Plate at={[.285,.168,.166]} size={[.116,.036,.096]} color="#b5aa8f" finish="alloy"/>
      <Plate at={[.285,.19,.17]} size={[.094,.01,.027]} color={locked ? '#abcf9d' : '#d2c28c'} finish="alloy"/>
      <Strut a={[.295,.11,-.129]} b={[.295,.34,-.129]} radius={.006} color="#cbc3ac"/>
    </group>
  </group>
})
