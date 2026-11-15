import { Block, Plate, Tube } from '../../outpost/models'
import { Cable, Fittings } from '../../outpost/hardware'
import { CameraMount, MechGauge, PanelPlaque, Stowage } from './CockpitDetails'

export type CommandMission = 11 | 12 | 13 | 14 | 15 | 16 | 17

const quarterTurn = Math.PI / 2
const plan = {
  11: { pouch: 'FLIGHT PLAN', locker: 'CAMERA / MAPS', review: 'DOCKING TARGET', notes: 'COLLINS · RENDEZVOUS' },
  12: { pouch: 'LAUNCH CHECKLIST', locker: 'MULTISPECTRAL FILM', review: 'SCE / TELEMETRY', notes: 'MAIN  /  AUX' },
  13: { pouch: 'ENTRY CHECKLIST', locker: 'ENTRY BATTERIES', review: 'BATTERY POWER', notes: 'SHELTER IN AQUARIUS' },
  14: { pouch: 'DOCKING CHECKLIST', locker: 'LUNAR CAMERA', review: 'O₂ SUPPLY', notes: 'TANK 3 · ISOLATION' },
  15: { pouch: 'ORBITAL SCIENCE', locker: 'ORBITAL PHOTO FILM', review: 'MAPPING CAMERA', notes: 'SIM CAMERA  /  LASER' },
  16: { pouch: 'SPS CHECKLIST', locker: 'BIOSTACK / PHOTO FILM', review: 'PRIMARY / BACKUP', notes: 'SPS YAW CONTROL' },
  17: { pouch: 'SOUNDER CHECKLIST', locker: 'BIOCORE / PHOTO FILM', review: 'LUNAR SOUNDER', notes: 'RADAR  /  RECORDER' },
} satisfies Record<CommandMission, { pouch: string; locker: string; review: string; notes: string }>

function StenciledToggle({ at, tag, white = false }: { at: [number, number, number]; tag: string; white?: boolean }) {
  return <group position={at}>
    <Tube at={[0,0,.011]} radius={.019} length={.018} turn={[quarterTurn,0,0]} color="#aaa99d" finish="alloy" />
    <Tube at={[0,.012,.032]} radius={.007} length={.034} turn={[.80,0,0]} color="#c3c1ae" finish="alloy" />
    <Tube at={[0,.026,.047]} radius={.014} length={.016} color={white ? '#dedac2' : '#464640'} finish="fabric" />
    <PanelPlaque at={[0,.056,.013]} size={[.119,.027]} label={tag} />
  </group>
}

function Checklist({ mission }: { mission: CommandMission }) {
  const hardware = plan[mission]
  return <group position={[-.81,1.02,-.766]} rotation={[-.08,.19,.09]}>
    <Plate at={[0,0,0]} size={[.236,.239,.018]} color="#4e5652" finish="alloy" radius={.011} />
    <Plate at={[0,0,.014]} size={[.219,.224,.011]} color="#c5bea5" finish="fabric" radius={.004} />
    <Plate at={[0,.106,.020]} size={[.12,.022,.019]} color="#747a74" finish="alloy" radius={.007} />
    <PanelPlaque at={[0,.060,.025]} size={[.198,.043]} label={hardware.pouch} />
    <Fittings pieces={Array.from({ length: 7 }, (_, row) => ({
      at: [row % 3 ? .004 : -.019, .019 - row * .021, .022],
      size: [row % 3 ? .159 : .116, .003, .002],
      color: row % 3 ? '#7b7465' : '#484137',
    }))} />
  </group>
}

function ScienceConsole({ mission }: { mission: 15 | 16 | 17 }) {
  const radar = mission === 17
  const legends = radar ? ['HF', 'VHF', 'RECORD'] : ['MAPPING', 'PANORAMIC', 'LASER']
  return <group position={[1.09,.642,-.172]} rotation={[0,-1.08,0]}>
    <Plate at={[0,0,0]} size={[.471,.572,.061]} color="#626663" finish="paint" radius={.028} />
    <Plate at={[0,.082,.034]} size={[.398,.285,.030]} color="#3e4644" finish="alloy" radius={.012} />
    <PanelPlaque at={[0,.218,.055]} size={[.37,.065]} label={radar ? 'LUNAR SOUNDER' : 'SIM CONTROL'} detail={mission === 16 ? 'CASPER  ·  ORBITAL SCIENCE' : radar ? 'FREQUENCY / RECORD' : 'CAMERA / ALTIMETER'} />
    <Fittings shape="hex" pieces={[-1,1].flatMap(x => [-1,1].map(y => ({
      at: [x * .205, y * .251, .046], size: [.024,.023,.009], color: '#b5b2a5',
    })))} />
    {legends.map((tag, i) => <StenciledToggle key={tag} at={[(i - 1) * .122,.037,.054]} tag={tag} white={i !== 1} />)}
    {['POWER', radar ? 'TAPE' : 'FRAME', radar ? 'STANDBY' : 'RETRACT'].map((label, i) => <group key={label} position={[(i - 1) * .124,-.131,.041]}>
      <PanelPlaque at={[0,-.046,.011]} size={[.103,.029]} label={label} />
      <Block at={[0,0,.007]} size={[.048,.031,.014]} color={i === 0 ? '#a7a38b' : '#8d7a58'} />
    </group>)}
    <Cable points={[[.184,-.151,-.004],[.237,-.217,-.012],[.219,-.323,-.026],[.12,-.437,-.046]]} radius={.018} color="#8a8875" />
  </group>
}

function OxygenReserve() {
  return <group position={[1.060,.633,-.236]} rotation={[0,-1.08,0]}>
    <Plate at={[0,0,0]} size={[.433,.481,.051]} color="#626763" finish="alloy" radius={.028} />
    <PanelPlaque at={[0,.169,.036]} size={[.37,.062]} label="O₂ TANK 3" detail="ISOLATED SUPPLY" />
    <MechGauge at={[-.104,.032,.046]} radius={.065} sensor="PSI" title="PRESSURE" level={.79} />
    <MechGauge at={[.107,.032,.046]} radius={.065} sensor="O₂ %" title="QUANTITY" level={.92} />
    <StenciledToggle at={[0,-.109,.04]} tag="ISOLATE" white />
  </group>
}

export function CommandCabinHardware({ mission, cold }: { mission: CommandMission; cold: boolean }) {
  const hardware = plan[mission]
  return <group>
    <Plate at={[-.238,.797,-.899]} size={[.319,.222,.029]} color="#5b625c" finish="alloy" radius={.009} />
    <PanelPlaque at={[-.238,.870,-.88]} size={[.279,.043]} label="REACTION CONTROL" />
    <StenciledToggle at={[-.320,.779,-.88]} tag="SYSTEM A" white />
    <StenciledToggle at={[-.152,.779,-.88]} tag="SYSTEM B" />
    <Plate at={[0,.848,1.431]} size={[.941,.448,.072]} radius={.039} color="#a5a48e" finish="fabric" />
    <Fittings pieces={[-.37,.37].flatMap(x => [.70,.80,.90,.99].map(y => ({ at:[x,y,1.383], size:[.047,.033,.028], color:'#7f8377' })))} />
    <Stowage at={[.81,.480,.977]} turn={[.05,-2.32,.10]} letters={hardware.locker} width={.461} />
    {mission !== 11 && <Checklist mission={mission} />}
    <PanelPlaque at={[-.548,.253,-.654]} size={[.301,.061]} turn={[-.09,.26,0]} label={hardware.review} detail={hardware.notes} tint={cold ? '#c3d8de' : '#e6ddc8'} />
    <Plate at={[-1.395,.947,-.169]} size={[.044,.132,.183]} color="#71776d" finish="alloy" radius={.014} />
    <Tube at={[-1.291,.945,-.163]} radius={.021} length={.21} turn={[0,0,quarterTurn]} color="#747b70" finish="alloy" />
    <CameraMount at={[-1.163,.939,-.164]} turn={[.21,1.183,-.20]} />
    {mission === 14 && <OxygenReserve />}
    {(mission === 15 || mission === 16 || mission === 17) && <ScienceConsole mission={mission} />}
  </group>
}
