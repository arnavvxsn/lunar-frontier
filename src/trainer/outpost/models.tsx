import { useEffect, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BufferGeometry, CanvasTexture, DoubleSide, MathUtils, Shape, ExtrudeGeometry, SRGBColorSpace } from 'three'
import type { Group } from 'three'
import { Cable, Display, Fittings, Hatch, Plant } from './hardware'
import { finishFor, solarMap } from './materials'
import type { Finish } from './materials'
import { stationHeight, stations } from './views'
import type { Position, Station, WorldState } from './views'

const shell = '#e2ddd0'
const metal = '#87939a'
const dark = '#303d44'
const blue = '#2c5f6a'
const black = '#222729'
const cyan = '#70d6ff'
const amber = '#ffc87d'
const stripes = [blue, '#ad6546', '#4b8577', '#7764aa']

type Motion = { run: boolean; replay: string; still: boolean }

const bevelUnit = new Map<string, BufferGeometry>()
function beveledBox(size: Position, radius: number) {
  const [w, h, d] = size
  const edge = Math.min(radius, w * .24, h * .24, d * .24)
  const key = `${size.join(',')}/${edge}`
  const saved = bevelUnit.get(key)
  if (saved) return saved
  const face = new Shape()
  const left = w / 2 - edge, top = h / 2 - edge
  face.moveTo(-left, -top)
  face.lineTo(left, -top)
  face.lineTo(left, top)
  face.lineTo(-left, top)
  face.closePath()
  const geometry = new ExtrudeGeometry(face, { depth: d - 2 * edge, bevelEnabled: true, bevelSize: edge,
    bevelThickness: edge, bevelSegments: 2, steps: 1, curveSegments: 1 })
  geometry.center()
  bevelUnit.set(key, geometry)
  return geometry
}

export function Plate({ at, size, color = shell, radius = .07, turn, finish = 'paint' }: {
  at: Position; size: Position; color?: string; radius?: number; turn?: Position; finish?: Finish
}) {
  return <mesh position={at} rotation={turn} castShadow receiveShadow>
    <primitive object={beveledBox(size, radius)} attach="geometry" />
    <meshStandardMaterial color={color} {...finishFor(finish)} />
  </mesh>
}

export function Decal({ at, size, title, accent = '#314771', turn }: {
  at: Position; size: [number, number]; title: string; accent?: string; turn?: Position
}) {
  const map = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 184
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.scale(2, 2)
      ctx.fillStyle = '#e0e3e6'
      ctx.fillRect(0, 0, 256, 92)
      ctx.fillStyle = accent
      ctx.fillRect(0, 0, 14, 92)
      ctx.font = 'bold 29px sans-serif'
      ctx.fillText(title, 26, 43, 217)
      ctx.font = 'bold 12px sans-serif'
      ctx.fillText('SHACKLETON OUTPOST', 26, 65)
      for (let i = 0; i < 8; i++) ctx.fillRect(26 + i * 15, 74, i % 2 ? 8 : 5, 4)
    }
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 12
    return texture
  }, [title, accent])

  useEffect(() => () => map.dispose(), [map])
  return <mesh position={at} rotation={turn}>
    <planeGeometry args={size} />
    <meshStandardMaterial map={map} roughness={.78} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
  </mesh>
}

function animatedTime(elapsed: number, delta: number, still: boolean, limit: number) {
  return still ? limit : Math.min(limit, elapsed + Math.min(delta, .065))
}

export function Block({ at, size, color = shell, glow, turn }: { at: Position; size: Position; color?: string; glow?: string; turn?: Position }) {
  return <mesh position={at} rotation={turn} castShadow={!glow} receiveShadow={!glow}>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} emissive={glow} emissiveIntensity={glow ? .75 : 0} roughness={.72} metalness={.12} />
  </mesh>
}

export function Tube({ at, radius, end = radius, length, color = shell, turn, glow, finish }: {
  at: Position; radius: number; end?: number; length: number; color?: string; turn?: Position; glow?: string; finish?: Finish
}) {
  return <mesh position={at} rotation={turn} castShadow={!glow} receiveShadow={!glow}>
    <cylinderGeometry args={[radius, end, length, 24]} />
    <meshStandardMaterial color={color} emissive={glow} emissiveIntensity={glow ? .9 : 0} roughness={.65} metalness={.2} {...(finish ? finishFor(finish) : null)} />
  </mesh>
}

function Ball({ at, radius, color, glow, scale }: { at: Position; radius: number; color: string; glow?: string; scale?: Position }) {
  return <mesh position={at} scale={scale} castShadow={!glow}>
    <sphereGeometry args={[radius, 16, 10]} />
    <meshStandardMaterial color={color} emissive={glow} emissiveIntensity={glow ? .65 : 0} roughness={.56} metalness={.15} />
  </mesh>
}

export function Ring({ at, radius, color = cyan, turn = [-Math.PI / 2, 0, 0], opacity = .85 }: {
  at: Position; radius: number; color?: string; turn?: Position; opacity?: number
}) {
  return <mesh position={at} rotation={turn}>
    <torusGeometry args={[radius, .023, 6, 64]} />
    <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
  </mesh>
}

export function Platform({ width, depth }: { width: number; depth: number }) {
  return <>
    <Plate at={[0, .095, 0]} size={[width, .18, depth]} color="#4d5668" radius={.095} />
    <Plate at={[0, .165, 0]} size={[width - .12, .06, depth - .12]} color="#747773" radius={.03} finish="alloy" />
    <Fittings pieces={[-1, 1].flatMap(side => Array.from({ length: Math.floor(width / .23) }, (_, i) => ({
      at: [(i - (Math.floor(width / .23) - 1) / 2) * .23, .204, side * (depth / 2 - .09)],
      size: [.11, .018, .035], color: i % 4 === 0 ? '#b9a058' : '#394143',
    })))} />
    {[-1, 1].map(side => <group key={side}>
      <Block at={[0, .199, side * (depth / 2 - .16)]} size={[width - .31, .02, .045]} color="#bd9a64" />
      {[-1, 1].map(x => <Tube key={x} at={[x * (width / 2 - .23), .21, side * (depth / 2 - .23)]}
        radius={.055} length={.024} color="#b9c1cd" />)}
    </group>)}
  </>
}

function Capsule({ wide, radius, powered }: { wide: number; radius: number; powered: boolean }) {
  const y = radius + .49
  return <>
    <Tube at={[0, y, 0]} radius={radius} length={wide} turn={[0, 0, Math.PI / 2]} finish="paint" />
    {[-1, 1].map(side => <group key={side}>
      <Ball at={[wide / 2 * side, y, 0]} radius={radius} scale={[.42, 1, 1]} color={shell} />
      <Tube at={[(wide / 2 - .18) * side, y, 0]} radius={radius + .045} length={.12} turn={[0, 0, Math.PI / 2]} color={metal} finish="alloy" />
      <group position={[(wide / 2 + radius * .39) * side, y, 0]} rotation={[0, side * Math.PI / 2, 0]}>
        <Tube at={[0, 0, -.054]} radius={radius * .563} length={.099} turn={[Math.PI / 2, 0, 0]} color="#7f8e89" finish="alloy" />
        <Tube at={[0, 0, .006]} radius={radius * .453} length={.038} turn={[Math.PI / 2, 0, 0]} color="#4e5c5f" />
        <Hatch at={[0, 0, .032]} size={[radius * .54, radius * .47]} color="#687b78" />
        <Fittings shape="hex" pieces={Array.from({ length: 14 }, (_, i) => ({
          at: [Math.cos(i * Math.PI / 7) * radius * .509, Math.sin(i * Math.PI / 7) * radius * .509, .014],
          size: [.053, .024, .053], turn: [Math.PI / 2, 0, 0], color: '#b6b5a5',
        }))} />
        <Decal at={[0, radius * .155, .053]} size={[radius * .419, radius * .123]} title={wide > 3 ? 'SERVICE PORT' : 'LAB ACCESS'} />
        {[-1, 1].map(mark => <Tube key={mark} at={[mark * radius * .284, radius * -.367, .033]} radius={.051} length={.041}
          turn={[Math.PI / 2, 0, 0]} color={powered ? cyan : dark} glow={powered && mark === 1 ? cyan : undefined} />)}
      </group>
      <Block at={[side * (wide / 2 - .1), .3, 0]} size={[.3, .35, radius * 1.8]} color={dark} />
      <Plate at={[side * wide * .27, y + .13, radius * .98]} size={[.66, .38, .13]} color={dark} />
      <Plate at={[side * wide * .27, y + .13, radius + .04]} size={[.55, .29, .065]} color="#748094" />
      <Block at={[side * wide * .27, y + .13, radius + .082]} size={[.42, .2, .025]} color={powered ? amber : '#4d5567'} glow={powered ? amber : undefined} />
      {[-1, 1].map(fastener => <Tube key={fastener} at={[(wide / 2 - .18) * side, y + fastener * radius * .62, radius * .8]}
        radius={.046} length={.03} turn={[Math.PI / 2, 0, 0]} color="#4d596e" />)}
    </group>)}
    {[-.71, 0, .71].map(index => <Tube key={index} at={[index * wide / 2, y, 0]} radius={radius + .045}
      length={.033} turn={[0, 0, Math.PI / 2]} color="#a9b5c5" />)}
    {[-.38, .43, .94, 2.15, 2.63].map((angle, i) => <group key={angle} position={[0, y, 0]} rotation={[angle, 0, 0]}>
      <Plate at={[0, 0, radius + .027]} size={[wide - .18, i === 1 ? .24 : .08, .048]} color={i === 1 ? '#3f646b' : '#a8a9a1'} radius={.017} />
      <Fittings shape="hex" pieces={[-.44, -.3, -.16, 0, .16, .3, .44].map(x => ({ at: [x * wide, .02, radius + .055], size: [.042, .015, .042], turn: [Math.PI / 2, 0, 0] }))} />
    </group>)}
    <Plate at={[0, y + radius + .04, .14]} size={[wide - .35, .105, .26]} color={blue} />
    <Tube at={[0, y - .48, radius * .97]} radius={.043} length={wide - .35} turn={[0, 0, Math.PI / 2]} color="#58657b" />
  </>
}

export function Habitat({ powered }: { powered: boolean }) {
  return <>
    <Platform width={5.6} depth={3.5} />
    <Capsule wide={4.2} radius={1.15} powered={powered} />
    <Tube at={[0, 1.25, 1.21]} radius={.68} length={.48} turn={[Math.PI / 2, 0, 0]} color={metal} />
    <Tube at={[0, 1.25, 1.49]} radius={.51} length={.12} turn={[Math.PI / 2, 0, 0]} color={dark} />
    <Tube at={[0, 1.25, 1.57]} radius={.33} length={.04} turn={[Math.PI / 2, 0, 0]} color={shell} />
    <Ring at={[0, 1.25, 1.55]} radius={.47} turn={[0, 0, 0]} color="#8ca4bc" opacity={1} />
    <Tube at={[0, 1.34, 1.603]} radius={.13} length={.046} turn={[Math.PI / 2, 0, 0]} color="#395477" />
    <Plate at={[.08, 1.16, 1.614]} size={[.2, .047, .029]} color={metal} />
    <Hatch at={[-1.63, .93, 1.025]} size={[.65, .45]} color="#788b8c" />
    <Cable points={[[-1.87, .84, 1.05], [-2.36, .76, 1.02], [-2.47, .38, .86], [-2.33, .28, .68]]} color="#c69255" />
    <Fittings color="#9eaba9" shape="hex" pieces={Array.from({ length: 12 }, (_, i) => ({
      at: [.574 * Math.cos(i * Math.PI / 6), 1.25 + .574 * Math.sin(i * Math.PI / 6), 1.495],
      size: [.065, .042, .065], turn: [Math.PI / 2, 0, 0],
    }))} />
    <Plate at={[0, 1.93, 1.29]} size={[.8, .09, .23]} color="#b2a17e" />
    <Block at={[0, 1.88, 1.38]} size={[.64, .026, .05]} color={powered ? amber : dark} glow={powered ? amber : undefined} />
    <MissionBadge at={[.77,1.36,1.18]} size={.39} />
    <Decal at={[1, 1.04, .997]} size={[.54, .195]} title="HAB-01" />
    {[-.4, .4].map(x => <group key={x}>
      <Tube at={[x, .67, 2.01]} radius={.033} length={.99} color={metal} turn={[.73, 0, 0]} />
      <Tube at={[x, .56, 1.72]} radius={.03} length={.64} color={metal} />
      <Tube at={[x, .22, 2.29]} radius={.03} length={.34} color={metal} />
    </group>)}
    {[0, 1, 2, 3].map(step => <Block at={[0, .7 - step * .15, 1.68 + step * .19]} size={[.86, .105, .33]} color={step % 2 ? shell : metal} key={step} />)}
    <Tube at={[1.45, 2.9, -.22]} radius={.035} length={.59} color={metal} />
    <Ball at={[1.45, 3.2, -.22]} radius={.085} color={powered ? cyan : dark} glow={powered ? cyan : undefined} />
  </>
}

export function Oxygen({ powered, motion }: { powered: boolean; motion: Motion }) {
  const turbine = useRef<Group>(null)
  const clock = useRef(0)
  const invalidate = useThree(state => state.invalidate)
  useEffect(() => {
    clock.current = 0
    if (turbine.current) turbine.current.rotation.z = 0
    invalidate()
  }, [motion.replay, motion.run, invalidate])
  useFrame((_, delta) => {
    if (!motion.run || !turbine.current) return
    clock.current = animatedTime(clock.current, delta, motion.still, 3.4)
    turbine.current.rotation.z = clock.current * 7
    if (clock.current < 3.4) invalidate()
  })
  return <>
    <Platform width={3.7} depth={3} />
    <Plate at={[-.45, .99, -.25]} size={[1.72, 1.53, 1.55]} radius={.14} />
    <Plate at={[-.46, 1.69, -.25]} size={[1.62, .25, 1.37]} color="#a3afc2" />
    <Plate at={[-.43, 1.03, .546]} size={[1.43, 1.02, .09]} color="#c5ceda" />
    <Hatch at={[-1.322, .96, -.16]} size={[.74, 1]} turn={[0, -Math.PI / 2, 0]} color="#839393" />
    <Display at={[-.08, 1.12, .644]} size={[.36, .4]} label="MANIFOLD" value={powered ? 'O₂ FLOW' : 'STANDBY'} mode="grid" />
    <Fittings color="#6c716c" pieces={Array.from({ length: 11 }, (_, i) => ({ at: [-1.08 + i * .11, 1.729, .407], size: [.068, .033, .2] }))} />
    <Decal at={[-.62, 1.46, .603]} size={[.86, .287]} title="OXYGEN" />
    <Plate at={[-.7, 1.11, .606]} size={[.83, .37, .07]} color={dark} />
    {[0, 1, 2, 3, 4].map(bar => <Block key={bar} at={[-1.025 + bar * .102, 1.072 + bar * .014, .651]}
      size={[.057, .063 + bar * .028, .021]} color={powered ? cyan : dark} glow={powered ? cyan : undefined} />)}
    <Tube at={[-.74, .633, .609]} radius={.234} length={.063} turn={[Math.PI / 2, 0, 0]} color={dark} />
    <group position={[-.74, .633, .65]} ref={turbine}>
      {Array.from({ length: 6 }, (_, blade) => <group key={blade} rotation={[0, 0, blade * Math.PI / 3]}>
        <Plate at={[.087, 0, 0]} size={[.155, .048, .027]} turn={[0, 0, .44]} color={metal} />
      </group>)}
      <Tube at={[0, 0, .036]} radius={.049} length={.054} turn={[Math.PI / 2, 0, 0]} color={shell} />
    </group>
    {[-.04, .18].map(x => <Tube key={x} at={[x, .96, .614]} radius={.048} length={.047} turn={[Math.PI / 2, 0, 0]}
      color={powered ? cyan : dark} glow={motion.run ? cyan : undefined} />)}
    {[0, 1, 2, 3].map(vent => <Block key={vent} at={[.055, .52 + vent * .092, .601]} size={[.33, .024, .018]} color="#68758b" />)}
    {[-.58, .55].map(z => <group key={z}>
      <Tube at={[.95, .99, z]} radius={.42} length={1.29} color="#879fa4" finish="alloy" />
      <Cable points={[[.95, 1.83, z], [1.22, 1.93, z], [1.49, 1.69, z], [1.52, .78, z], [1.24, .48, z]]} color="#ad794b" />
      <Tube at={[1.25, 1.61, z + .31]} radius={.102} length={.051} turn={[Math.PI / 2, 0, 0]} color="#474e50" />
      <Display at={[1.25, 1.61, z + .338]} size={[.139, .139]} label="LINE" value="O₂" />
      <Ball at={[.95, 1.61, z]} radius={.42} scale={[1, .38, 1]} color="#b9c3d0" />
      <Tube at={[.95, .63, z]} radius={.44} length={.12} color={blue} />
      <Tube at={[.95, 1.39, z]} radius={.436} length={.082} color={shell} />
      <Decal at={[.95, 1.09, z + .428]} size={[.32, .103]} title="AIR" />
      <Plate at={[.95, .313, z]} size={[1, .14, .8]} color={dark} />
      <Tube at={[.95, 1.78, z]} radius={.075} length={.18} color={amber} />
    </group>)}
    <Tube at={[.95, 1.89, -.01]} radius={.055} length={1.24} turn={[Math.PI / 2, 0, 0]} color={metal} />
    <Tube at={[-.01, 1.91, -.6]} radius={.055} length={1.85} turn={[0, 0, Math.PI / 2]} color={metal} />
  </>
}

export function Solar({ powered, shadow, motion }: { powered: boolean; shadow: boolean; motion: Motion }) {
  const cells = useMemo(() => solarMap(), [])
  useEffect(() => () => cells.dispose(), [cells])
  const wings = useRef<(Group | null)[]>([])
  const elapsed = useRef(0)
  const invalidate = useThree(state => state.invalidate)
  useEffect(() => {
    elapsed.current = 0
    for (const wing of wings.current) if (wing) wing.rotation.set(-.22, -.32, .03)
    invalidate()
  }, [motion.replay, motion.run, invalidate])
  useFrame((_, delta) => {
    if (!motion.run) return
    elapsed.current = animatedTime(elapsed.current, delta, motion.still, 2.7)
    const move = MathUtils.smoothstep(elapsed.current, 0, 2.3)
    wings.current.forEach((wing, i) => wing?.rotation.set(-.22 - move * .24, -.32 + move * (.39 + i * .05), .03))
    if (elapsed.current < 2.7) invalidate()
  })
  return <>
    <Platform width={5.35} depth={3.45} />
    {[-1.31, 1.31].map((x, index) => <group key={x} position={[x, 0, -.7]}>
      <Tube at={[0, 1.11, 0]} radius={.103} end={.19} length={2} color={metal} />
      <Tube at={[0, .31, 0]} radius={.27} length={.23} color={dark} />
      <Tube at={[0, 1.77, 0]} radius={.156} length={.31} color={blue} />
      <group position={[0, 2.32, 0]} rotation={[-.22, -.32, .03]} ref={node => { wings.current[index] = node }}>
        <Plate at={[0, 0, 0]} size={[2.6, 1.76, .11]} color="#a4adc2" radius={.048} />
        <mesh position={[0, .005, .061]}>
          <planeGeometry args={[2.48, 1.62]} />
          <meshPhysicalMaterial color={shadow ? '#8994a8' : '#ffffff'} map={cells} metalness={.19} roughness={.38} clearcoat={.65} clearcoatRoughness={.28} />
        </mesh>
        <Fittings color="#a6abb0" pieces={[-1.25, 1.25].map(x => ({ at: [x, 0, .083], size: [.04, 1.69, .044] }))} />
        <Plate at={[0, 0, -.085]} size={[.53, .66, .135]} color="#697d82" finish="alloy" />
        <Fittings color="#7e8385" pieces={Array.from({ length: 6 }, (_, i) => ({ at: [0, (i - 2.5) * .265, -.093], size: [2.48, .034, .076] }))} />
        <Cable points={[[-1.14, .4, -.09], [-.74, .32, -.15], [-.23, -.31, -.18], [.25, -.31, -.18], [1.16, .36, -.09]]} color="#b48b4b" />
      </group>
    </group>)}
    {[-1, 0, 1].map(x => <group key={x}>
      <Plate at={[x * .91, .51, .78]} size={[.82, .66, .85]} color={metal} radius={.09} />
      <Plate at={[x * .91, .56, 1.208]} size={[.63, .28, .045]} color={dark} />
      {[-1, 0, 1].map(bar => <Block key={bar} at={[x * .91 + bar * .129, .56, 1.239]} size={[.085, .083, .018]}
        color={powered ? '#a3e897' : dark} glow={powered && (bar < 0 || motion.run) ? '#82dc97' : undefined} />)}
      <Fittings color="#38444a" pieces={Array.from({length: 7}, (_, i) => ({ at: [x * .91 + (i - 3) * .083, .849, .855], size: [.041, .023, .41] }))} />
      <Decal at={[x * .91, .39, 1.224]} size={[.56, .103]} title={`CELL BANK 0${x + 2}`} />
      <Tube at={[x * .91, .868, .72]} radius={.055} length={.085} color={amber} />
    </group>)}
  </>
}

export function Greenhouse({ powered, cropReady, motion }: { powered: boolean; cropReady: boolean; motion: Motion }) {
  const lamp = powered && motion.run ? '#e8a3fc' : powered ? '#ffe4a3' : dark
  const trays = useRef<(Group | null)[]>([])
  const elapsed = useRef(0)
  const invalidate = useThree(state => state.invalidate)
  useEffect(() => {
    elapsed.current = 0
    trays.current.forEach(tray => { if (tray) tray.scale.setY(motion.run && !motion.still ? .65 : 1) })
    invalidate()
  }, [motion.replay, motion.run, motion.still, invalidate])
  useFrame((_, delta) => {
    if (!motion.run) return
    elapsed.current = animatedTime(elapsed.current, delta, motion.still, 2.9)
    trays.current.forEach((tray, index) => {
      if (!tray) return
      tray.scale.setY(.65 + .35 * MathUtils.smoothstep(elapsed.current, .3 + index * .3, 2.35 + index * .25))
    })
    if (elapsed.current < 2.9) invalidate()
  })
  return <>
    <Platform width={4.3} depth={3.06} />
    <Plate at={[0, .33, 0]} size={[3.9, .32, 2.64]} color={metal} radius={.083} />
    <Decal at={[.63, .348, 1.331]} size={[1.04, .24]} title="GREENHOUSE" accent="#386951" />
    {[-1.23, 0, 1.23].map((x, tray) => <group key={x}>
      <Plate at={[x, .52, 0]} size={[.93, .27, 1.83]} color={dark} />
      <Tube at={[x, .69, 0]} radius={.028} length={1.75} turn={[Math.PI / 2, 0, 0]} color="#87978c" />
      <group position={[0, .65, 0]} ref={node => { trays.current[tray] = node }}>
        {Array.from({ length: 6 }, (_, index) => <group key={index}
          position={[x + (index % 2 ? .22 : -.22), cropReady ? .15 : .09, (Math.floor(index / 2) - 1) * .53]}>
          <Plant at={[0, -.1, 0]} scale={cropReady ? 1.25 : .82} seed={index + tray} />
        </group>)}
      </group>
    </group>)}
    <group position={[0, .47, 0]} rotation={[0, 0, Math.PI / 2]}>
      <mesh>
        <cylinderGeometry args={[1.26, 1.26, 3.83, 32, 1, true, Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color="#99bfd7" side={DoubleSide} transparent opacity={.24} depthWrite={false} roughness={.24} />
      </mesh>
    </group>
    {[-1.85, -1.24, -.62, 0, .62, 1.24, 1.85].map(x => <mesh key={x} position={[x, .45, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
      <torusGeometry args={[1.28, .039, 6, 24, Math.PI]} />
      <meshStandardMaterial color={shell} metalness={.25} roughness={.5} />
    </mesh>)}
    {[-1.27, 1.27].map(z => <Block key={z} at={[0, .64, z]} size={[3.8, .07, .07]} color={metal} />)}
    {[-.86, .86].map(z => <Cable key={z} points={[[-1.84, .69, z], [-1.62, 1.21, z], [0, 1.23, z], [1.68, 1.23, z], [1.9, .65, z]]} color="#719c90" />)}
    <Plate at={[0, .82, 1.267]} size={[.79, .63, .18]} color="#707f76" />
    <Display at={[0, .906, 1.362]} size={[.46, .283]} label="NUTRIENTS" value={powered ? 'FLOW OK' : 'STANDBY'} tint="#c8e98c" />
    <Decal at={[0, .632, 1.364]} size={[.46, .12]} title="IRRIGATION" accent="#386951" />
    <Block at={[0, 1.26, .62]} size={[3.38, .055, .08]} color={lamp} glow={powered ? lamp : undefined} />
    <Plate at={[0,.807,1.344]} size={[.81,1.11,.16]} radius={.095} color="#5d7b7c" />
    <Plate at={[0,.805,1.436]} size={[.61,.94,.084]} color="#a3b7b2" radius={.073} />
    <Decal at={[0,.895,1.482]} size={[.45,.155]} title="AIRLOCK" />
    <Block at={[.192,.65,1.5]} size={[.048,.13,.05]} color="#33464b" />
    <Plate at={[-1.95, .8, .08]} size={[.18, .68, .78]} color={metal} />
    <Block at={[-2.048, .87, .15]} size={[.025, .46, .054]} color={shell} />
    <Tube at={[1.8, .59, 1.24]} radius={.049} length={.89} turn={[0, 0, Math.PI / 2]} color="#699ba4" />
    {[-1, 1].map(z => <Block key={z} at={[.07, .51, 1.31 * z]} size={[3.61, .055, .091]} color="#4a6974" />)}
  </>
}

export function Shelter({ powered, reinforced, adding, motion }: {
  powered: boolean; reinforced: boolean; adding: boolean; motion: Motion
}) {
  const door = useRef<Group>(null)
  const elapsed = useRef(0)
  const invalidate = useThree(state => state.invalidate)
  useEffect(() => {
    elapsed.current = 0
    if (door.current) door.current.position.x = 0
    invalidate()
  }, [motion.replay, motion.run, invalidate])
  useFrame((_, delta) => {
    if (!motion.run || !door.current) return
    elapsed.current = animatedTime(elapsed.current, delta, motion.still, 3.75)
    const t = elapsed.current
    door.current.position.x = .67 * (MathUtils.smoothstep(t, 0, .65) - MathUtils.smoothstep(t, 3.2, 3.75))
    if (t < 3.75) invalidate()
  })
  return <>
    <Platform width={4.35} depth={3.8} />
    <Ball at={[0, .63, -.22]} radius={1.76} scale={[1.03, .58, .88]} color="#858996" />
    {[-1, 1].map(side => <group key={side}>
      <Tube at={[side * 1.38, .49, -.28]} radius={.098} length={2.82} turn={[Math.PI / 2, 0, 0]} color="#7f8898" />
      {[-1, 0, 1].map(depth => <Plate key={depth} at={[side * 1.29, .47, depth * .83 - .25]}
        size={[.44, .43, .64]} color="#93919a" turn={[.04 * depth, side * .13, side * .18]} />)}
    </group>)}
    {[-1, 1].map(side => <group key={side} position={[side * 1.02, 0, -.35]} rotation={[0, side * .4, 0]}>
      <Plate at={[0, 1, 0]} size={[.69, .19, 2.03]} color="#78716a" finish="foil" turn={[0, 0, side * -.45]} />
      <Fittings pieces={Array.from({ length: 9 }, (_, i) => ({ at: [side * .14, 1.045, (i - 4) * .22], size: [.3, .065, .035], color: i % 2 ? '#383c3a' : '#a88b56' }))} />
    </group>)}
    <Hatch at={[1.14, .77, 1.05]} size={[.41, .47]} color="#79766e" turn={[0, .42, 0]} />
    <Plate at={[0, .8, .92]} size={[1.67, 1.35, 1]} color={metal} radius={.16} />
    <Plate at={[0, .8, 1.449]} size={[.93, 1.02, .058]} color={dark} radius={.11} />
    <group position={[0, 0, 0]} ref={door}>
      <Plate at={[0, .79, 1.502]} size={[.68, .81, .079]} color={shell} radius={.09} />
      <Plate at={[0, .786, 1.548]} size={[.49, .64, .02]} color="#9baabe" radius={.044} />
      <Tube at={[-.18, .79, 1.578]} radius={.052} length={.049} turn={[Math.PI / 2, 0, 0]} color={dark} />
    </group>
    <Decal at={[0, 1.29, 1.459]} size={[.89, .22]} title="SHELTER" accent="#886348" />
    <Block at={[0, 1.446, 1.28]} size={[.5, .061, .21]} color={powered ? cyan : dark} glow={powered ? cyan : undefined} />
    {reinforced && [-1, 1].flatMap(x => [-1, 0, 1].map((z, index) => !(adding && x === 1 && z === 1) &&
      <Plate key={`${x}/${z}`} at={[x * (index === 2 ? 1.37 : 1.55), .48, z * .83]}
        size={[.77, .57, .73]} color="#aaa19a" radius={.115} turn={[0, x * .16 + z * .13, .035 * z]} />))}
  </>
}

export function Rover({ powered, wheels }: { powered: boolean; wheels?: (index: number, group: Group | null) => void }) {
  return <group scale={[1.16,1,1.36]}>
    <Plate at={[0, .627, 0]} size={[1.78, .45, 2.62]} radius={.18} color="#b1b7b8" finish="alloy" />
    <Plate at={[0, .84, .96]} size={[1.5, .23, .59]} color="#a7adad" radius={.09} finish="alloy" />
    <Fittings pieces={Array.from({length:11},(_,i)=>({at:[0,.86,-.85-i*.047],size:[1.38,.042,.024],color:i%3?'#828e91':'#515b60'}))}/>
    <Cable points={[[-.68,.86,-.88],[-.68,1.04,-.95],[-.54,1.04,-1.37],[.54,1.04,-1.37],[.68,1.04,-.95],[.68,.86,-.88]]} radius={.035} color="#929d9e" />
    <Fittings shape="hex" pieces={[-1,1].flatMap(side=>Array.from({length:6},(_,i)=>({at:[side*.867,.687,-1.11+i*.443],size:[.065,.033,.06],turn:[0,0,Math.PI/2],color:'#949c9a'})))}/>
    <Plate at={[0,.62,-1.38]} size={[1.76,.18,.32]} color="#555f60" finish="alloy" />
    {[-.76,.76].map(x => <group key={x}>
      <Cable points={[[x,.73,-1.33],[x,1.5,-1.26],[x,1.88,-.7],[x,1.86,.51],[x,1.59,.88],[x,.87,1.04]]} radius={.046} color="#9ba7a8" />
      <Fittings pieces={[-1,0,1].flatMap(z=>[0,1,2,3].map(i=>({at:[x,.47+i*.053,z*.83],size:[.20,.024,.20],color:i%2?'#aaa79a':'#5f6668'})))} />
    </group>)}
    {[-.56,.56].map(x=><group key={x} position={[x,1.78,.77]}>
      <Plate at={[0,0,0]} size={[.29,.133,.115]} color="#4a575e" />
      <Block at={[0,0,.068]} size={[.23,.079,.031]} color="#f1d8a1" glow={powered?'#ecc682':undefined} />
    </group>)}
    <Tube at={[0,1.79,.68]} radius={.043} length={1.59} turn={[0,0,Math.PI/2]} color="#8c9897" />
    <Hatch at={[.915,.64,-.62]} size={[.53,.35]} color="#8a9390" turn={[0,Math.PI/2,0]} />
    <Display at={[0,1.05,.96]} size={[.49,.28]} label="TRACTION" value="DRIVE BUS" mode="grid" />
    {[[-.45,.39],[.45,.39],[-.53,-.46],[0,-.46],[.53,-.46]].map(([x,z],i)=><group key={i} position={[x,.81,z]}>
      <Plate at={[0,.09,0]} size={[.37,.12,.32]} color="#586366" finish="fabric" />
      <Plate at={[0,.24,-.168]} size={[.37,.35,.084]} color="#4d585b" finish="fabric" />
      <Fittings pieces={[-.115,.115].map(l=>({at:[l,.25,-.121],size:[.032,.25,.022],color:'#a38a5c'}))} />
    </group>)}
    <Plate at={[0, 1.04, .75]} size={[.89, .25, .55]} color="#405e89" turn={[-.44, 0, 0]} radius={.09} />
    <Plate at={[0, .961, -.64]} size={[1.21, .29, .85]} color={metal} />
    <Plate at={[0, 1.14, -.62]} size={[.91, .142, .64]} color="#758aa2" />
    <MissionBadge at={[.51,.71,1.4]} size={.27} />
    <Decal at={[0, .75, 1.258]} size={[.63, .21]} title="ROVER-01" />
    <Plate at={[0, .68, -1.255]} size={[1.42, .19, .155]} color="#3b4140" />
    <Plate at={[0, .56, 1.29]} size={[1.51, .13, .205]} color="#444d50" />
    {[-.61, .61].map(x => <group key={x}>
      <Cable points={[[x, .7, -.94], [x, 1.34, -.84], [x, 1.43, .34], [x, 1.27, .55], [x, .88, .69]]} radius={.042} color="#9aaba9" />
      <Hatch at={[x, .99, -.62]} size={[.56, .33]} color="#887e68" turn={[0, Math.sign(x) * Math.PI / 2, 0]} />

    </group>)}
    {[-.89, .89].flatMap((x, side) => [-.83, 0, .83].map((z, axle) => <group key={`${x}/${z}`} position={[x, .357, z]}>
      <Tube at={[-x * .21, .097, 0]} radius={.074} length={.43} color={metal} turn={[0, 0, Math.PI / 2]} />
      <group ref={node => { wheels?.(side * 3 + axle, node) }}>
        <Tube at={[0, 0, 0]} radius={.342} length={.317} color={black} turn={[0, 0, Math.PI / 2]} finish="rubber" />
        <Fittings shadows pieces={Array.from({ length: 24 }, (_, tooth) => {
          const angle = tooth * Math.PI / 12
          return { at: [tooth % 2 ? -.063 : .063, .348 * Math.cos(angle), .348 * Math.sin(angle)],
            size: [.212, .048, .067], turn: [angle, tooth % 2 ? -.42 : .42, 0], color: '#575955' }
        })} />
        <Fittings shape="hex" pieces={Array.from({ length: 6 }, (_, i) => ({
          at: [Math.sign(x) * .236, .162 * Math.cos(i * Math.PI / 3), .162 * Math.sin(i * Math.PI / 3)], size: [.052, .028, .052], turn: [0, 0, Math.PI / 2],
        }))} />
        <Tube at={[x * .2, 0, 0]} radius={.228} length={.043} color={metal} turn={[0, 0, Math.PI / 2]} />
        <Tube at={[x * .235, 0, 0]} radius={.127} length={.073} color="#455370" turn={[0, 0, Math.PI / 2]} />
        <Block at={[x * .28, .102, 0]} size={[.025, .106, .031]} color={amber} />
      </group>
    </group>))}
    <Tube at={[-.43, 1.41, -.52]} radius={.057} length={.96} color={metal} />
    <Plate at={[-.43, 1.91, -.49]} size={[.37, .21, .28]} color={dark} />
    <Tube at={[-.38, 1.924, -.324]} radius={.07} length={.057} turn={[Math.PI / 2, 0, 0]} color="#8ca7cc" />
    {[-.58, .58].map(x => <group key={x}>
      <Plate at={[x, .694, 1.247]} size={[.29, .15, .13]} color={dark} />
      <Block at={[x, .694, 1.322]} size={[.21, .075, .035]} color={powered ? amber : dark} glow={powered ? amber : undefined} />
      <Tube at={[x, .96, -.9]} radius={.06} length={.21} color={blue} />
    </group>)}
  </group>
}

export function Lab({ powered, scanning, samples }: { powered: boolean; scanning: boolean; samples: number }) {
  return <>
    <Platform width={3.69} depth={2.95} />
    <Capsule wide={2.68} radius={.82} powered={powered} />
    <Plate at={[0, .82, 1.06]} size={[1.88, .14, .91]} color={metal} />
    <Hatch at={[-1.122, .975, .831]} size={[.35, .49]} color="#6f8180" />
    <Display at={[.82, 1.08, .93]} size={[.31, .287]} label="SPECTRUM" value={scanning ? 'SCANNING' : 'STANDBY'} mode="grid" />
    <Plate at={[0, .923, 1.327]} size={[1.52, .077, .32]} color="#514c3f" />
    <Fittings pieces={[-.59, -.3, 0, .3, .59].map(x => ({ at: [x, .972, 1.455], size: [.1, .035, .037], color: '#c4a86b' }))} />
    <Decal at={[0, .825, 1.524]} size={[.57, .12]} title="ROCK LAB" />
    <Block at={[-.56, .53, 1.06]} size={[.12, .52, .68]} color={dark} />
    <Block at={[.56, .53, 1.06]} size={[.12, .52, .68]} color={dark} />
    <Plate at={[0, 1.12, .94]} size={[.98, .37, .41]} color={dark} radius={.08} />
    <Tube at={[-.36, .97, 1.25]} radius={.039} length={.24} color="#829baf" />
    <Tube at={[.36, .97, 1.25]} radius={.039} length={.24} color="#829baf" />
    <Block at={[0, 1.12, 1.155]} size={[.77, .16, .04]} color={scanning ? cyan : blue} glow={scanning ? cyan : undefined} />
    {Array.from({ length: Math.min(samples, 5) }, (_, index) =>
      <mesh key={index} castShadow position={[(index - 2) * .28, .98, 1.29]} rotation={[.35, index, .25]}>
        <dodecahedronGeometry args={[.12 + index * .007, 0]} />
        <meshStandardMaterial color={index % 2 ? '#ad9b8b' : '#636e88'} roughness={1} />
      </mesh>)}
  </>
}

export function RadioMast({ powered, motion }: { powered: boolean; motion: Motion }) {
  const dish = useRef<Group>(null)
  const clock = useRef(0)
  const invalidate = useThree(state => state.invalidate)
  useEffect(() => {
    clock.current = 0
    dish.current?.rotation.set(.66, 0, .62)
    invalidate()
  }, [motion.replay, motion.run, invalidate])
  useFrame((_, delta) => {
    if (!motion.run || !dish.current) return
    clock.current = animatedTime(clock.current, delta, motion.still, 2)
    const sweep = MathUtils.smoothstep(clock.current, 0, 1.6)
    dish.current.rotation.set(.66 - .24 * sweep, .32 * sweep, .62 + .11 * sweep)
    if (clock.current < 2) invalidate()
  })
  return <>
    <Platform width={3.28} depth={3.1} />
    <Plate at={[0, .445, 0]} size={[1.71, .59, 1.52]} color={metal} radius={.103} />
    <Cable points={[[.41, .49, .63], [.68, .69, .68], [.29, 1.26, .24], [.14, 2.57, .2]]} color="#bf9454" />
    <Hatch at={[-.47, .478, .777]} size={[.43, .39]} color="#726e5a" />
    <Display at={[.46, .458, .782]} size={[.36, .35]} label="EARTH LINK" value={powered ? 'SIGNAL OK' : 'STANDBY'} mode="scope" />
    <Decal at={[0, .45, .766]} size={[.66, .2]} title="EARTH LINK" />
    <Tube at={[0, 1.61, 0]} radius={.14} end={.34} length={2.17} color={dark} />
    <Tube at={[0, .847, 0]} radius={.37} length={.27} color="#6e819b" />
    <Tube at={[0, 2.42, 0]} radius={.205} length={.24} color={blue} />
    <Ball at={[0, 2.66, 0]} radius={.38} color={metal} />
    <group position={[0, 2.85, 0]} rotation={[.66, 0, .62]} ref={dish}>
      <mesh castShadow>
        <sphereGeometry args={[1.33, 40, 16, 0, Math.PI * 2, 2.25, Math.PI - 2.25]} />
        <meshStandardMaterial color={shell} side={DoubleSide} roughness={.5} metalness={.31} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => <group key={i} rotation={[0, i * Math.PI / 4, 0]}>
        <Cable points={[[0, -1.327, 0], [.34, -1.29, 0], [.67, -1.151, 0], [1.034, -.85, 0]]} radius={.017} color="#8d9a9e" />
      </group>)}
      <Ring at={[0, -.837, 0]} radius={1.035} color="#99a9ca" />
      <Ring at={[0, -1.025, 0]} radius={.848} color="#909aab" opacity={.28} />
      {Array.from({ length: 3 }, (_, i) => <group rotation={[0, i * Math.PI * 2 / 3, 0]} key={i}>
        <Tube at={[.483, -.52, 0]} radius={.024} length={1.29} turn={[0, 0, .78]} color="#8798ac" />
      </group>)}
      <Tube at={[0, -.38, 0]} radius={.047} length={1.18} color={metal} />
      <Ball at={[0, .22, 0]} radius={.13} color={powered ? cyan : dark} glow={powered ? cyan : undefined} />
    </group>
  </>
}

const suitSeam = '#8d9aa9'
const suitJoint = '#485266'

function SuitSegment({ at, radius, length, color = shell, scale = [1, 1, 1] }: {
  at: Position; radius: number; length: number; color?: string; scale?: Position
}) {
  return <mesh position={at} scale={scale} castShadow>
    <capsuleGeometry args={[radius, length, 5, 12]} />
    <meshStandardMaterial color={color} {...finishFor('fabric')} />
  </mesh>
}

export function Astronaut({ index, rig, seated = false }: { index: number; rig: (slot: number, group: Group | null) => void; seated?: boolean }) {
  const color = stripes[index]
  const name = ['COMMANDER', 'ENGINEER', 'SCIENCE', 'PILOT'][index]
  return <>
    <group position={[0, 1.19, 0]} ref={part => { rig(0, part) }}>
      <Plate at={[0, .105, -.205]} size={[.42, .51, .28]} radius={.09} color="#adae9f" />
      <Decal at={[0, .177, -.363]} size={[.258, .085]} title={`EVA 0${index + 1}`} turn={[0, Math.PI, 0]} accent={color} />
      <Fittings color="#576060" pieces={Array.from({ length: 6 }, (_, i) => ({ at: [0, -.087 + i * .032, -.374], size: [.213, .014, .018] }))} />
      <Cable points={[[.18, .21, -.32], [.254, .21, -.228], [.258, .36, -.084], [.18, .394, .015]]} radius={.022} color="#454b49" />
      <Cable points={[[-.17, -.042, -.32], [-.239, -.075, -.137], [-.211, -.063, .08], [-.104, -.03, .183]]} radius={.023} color="#b28b50" />
      <Plate at={[0, .081, -.35]} size={[.28, .32, .024]} color={suitSeam} />
      {[-1, 1].map(side => <Tube key={side} at={[side * .162, .103, -.326]} radius={.034} length={.38} color="#cbd7e6" />)}
      <SuitSegment at={[0, .102, 0]} radius={.237} length={.15} scale={[1.03, 1, .65]} />
      <SuitSegment at={[0, -.145, -.017]} radius={.204} length={.075} scale={[1.05, .83, .75]} color="#c6c7b8" />
      <Plate at={[0, -.125, .13]} size={[.396, .088, .047]} color={suitJoint} />
      <Plate at={[0, -.124, .161]} size={[.115, .051, .024]} color="#9d9d89" finish="alloy" />
      {[-1, 1].map(side => <Plate key={side} at={[side * .19, -.183, .061]} size={[.087, .147, .14]} color="#8a968d" finish="fabric" turn={[.12, side * .18, 0]} />)}
      <Plate at={[0, .064, .161]} size={[.245, .151, .071]} radius={.033} color="#60738a" />
      <Decal at={[0, .094, .2]} size={[.186, .064]} title={name} accent={color} />
      <Block at={[0, .019, .201]} size={[.14, .019, .01]} color={color} />
      <Fittings pieces={[-.126, .126].flatMap(x => [.044, .085, .126].map((y, i) => ({ at: [x, y, .181], size: [.031, .023, .03], color: i === 1 ? '#d6ad62' : '#6e8e87' })))} />
      <MissionBadge at={[-.139,.216,.146]} size={.102} />
      <Plate at={[0, -.074, .146]} size={[.118, .07, .047]} color="#a59a82" />
      <Tube at={[0, .358, .009]} radius={.149} length={.072} color={suitSeam} />
      <group position={[0, .489, .012]} ref={part => { rig(1, part) }}>
        <mesh scale={[.193, .205, .174]} castShadow>
          <sphereGeometry args={[1, 22, 16]} /><meshStandardMaterial color="#e5eaf0" roughness={.52} />
        </mesh>
        <mesh position={[0, .006, .087]} scale={[.167, .117, .128]}>
          <sphereGeometry args={[1, 22, 16]} />
          <meshPhysicalMaterial color="#513d29" metalness={.37} roughness={.22} clearcoat={1} clearcoatRoughness={.14} />
        </mesh>
        <Ball at={[-.064, .05, .194]} radius={.027} scale={[1.85, .29, .27]} color="#ffe6af" />
        <Ball at={[.062, -.035, .201]} radius={.016} scale={[1.9, .29, .24]} color="#9ab2ce" />
        {[-1, 1].map(side => <group key={side}>
          <Tube at={[side * .181, -.043, .03]} radius={.05} length={.034} turn={[0, 0, Math.PI / 2]} color="#3b4547" />
          <Tube at={[side * .201, -.043, .03]} radius={.038} length={.014} turn={[0, 0, Math.PI / 2]} color={color} />
          <Plate at={[side * .124, .093, .14]} size={[.054, .032, .046]} color="#9d9d8f" turn={[0, side * .62, 0]} />
          <Block at={[side * .128, .092, .165]} size={[.022, .012, .008]} color="#e0d7a8" glow="#f5c87f" />
        </group>)}
      </group>
      {[-1, 1].map((side, limb) => <group key={side} position={[side * .238, .234, .004]} ref={part => { rig(2 + limb, part) }}>
        <group rotation={[0, 0, side * .13]}>
          <Ball at={[0, -.045, 0]} radius={.106} color={shell} scale={[.9, 1, .95]} />
          <SuitSegment at={[0, -.17, 0]} radius={.073} length={.18} />
          <Tube at={[side * .013, -.105, .004]} radius={.082} length={.037} color={color} />
          <group position={[0, -.304, 0]} ref={part => { rig(4 + limb, part) }}>
            <Ball at={[0, 0, 0]} radius={.069} color={suitJoint} />
            <SuitSegment at={[0, -.113, .005]} radius={.061} length={.139} />
            <Plate at={[0, -.124, .064]} size={[.093, .116, .031]} color={limb === 0 ? '#4a6f94' : suitSeam} />
            <Tube at={[0, -.215, .008]} radius={.059} length={.036} color={color} />
            <Ball at={[0, -.259, .026]} radius={.067} color="#dee4ea" scale={[.8, 1, .75]} />
            <Ball at={[-side * .046, -.251, .06]} radius={.025} color="#c4cfdb" />
          </group>
        </group>
      </group>)}
    </group>
    {[-1, 1].map((side, limb) => <group key={side} position={[side * .126, .929, -.012]} rotation={seated ? [-1.27,0,0] : undefined} ref={part => { rig(6 + limb, part) }}>
      <SuitSegment at={[0, -.207, 0]} radius={.104} length={.344} scale={[1, 1, .89]} />
      <Tube at={[0, -.295, .005]} radius={.105} length={.039} color={suitSeam} />
      <Plate at={[side * .077, -.2, .036]} size={[.066, .178, .105]} color="#9aa79d" finish="fabric" turn={[.11, .1, side * .085]} radius={.045} />
      <group position={[0, -.427, .007]} rotation={seated ? [1.39,0,0] : undefined} ref={part => { rig(8 + limb, part) }}>
        <Ball at={[0, 0, .067]} radius={.106} color="#b0bacc" scale={[.91, .91, .48]} />
        <SuitSegment at={[0, -.179, .006]} radius={.087} length={.245} />
        <Plate at={[0, -.204, .081]} size={[.146, .192, .017]} radius={.027} color="#acb9c9" />
        <Tube at={[0, -.332, .005]} radius={.104} length={.08} color={suitJoint} />
        <Plate at={[0, -.412, .051]} size={[.21, .159, .302]} radius={.071} color="#bac3cf" />
        <Plate at={[0, -.48, .057]} size={[.22, .048, .31]} radius={.015} color="#292f3b" finish="rubber" />
        <Fittings pieces={Array.from({ length: 5 }, (_, i) => ({ at: [0, -.501, -.044 + i * .05], size: [.213, .018, .024], color: i % 2 ? '#484b47' : '#626058' }))} />
        <Fittings pieces={[-.054, .054].map(x => ({ at: [x, -.279, .084], size: [.025, .057, .021], color }))} />
      </group>
    </group>)}
  </>
}

export function StationModel({ station, selected, onSelect, children, markerRadius }: {
  station: Station; selected: boolean; onSelect: (id: Station) => void; children: ReactNode; markerRadius: number
}) {
  return <group position={stations[station].position} onClick={event => {
    event.stopPropagation()
    if (event.delta < 5) onSelect(station)
  }}>
    <group scale={[1, stationHeight[station], 1]}>{children}</group>
    {selected && <Ring at={[0, .21, 0]} radius={markerRadius} />}
  </group>
}

export function Connections({ powered }: Pick<WorldState, 'powered'>) {
  return <>
    <Tube at={[-3.35, .56, -.13]} radius={.18} length={2.5} turn={[0, 0, Math.PI / 2]} color={metal} />
    <Tube at={[3.48, .58, -.13]} radius={.21} length={2.58} turn={[0, 0, Math.PI / 2]} color={metal} />
    <Tube at={[.45, .56, 2.89]} radius={.18} length={1.92} turn={[Math.PI / 2, 0, 0]} color={metal} />
    <Block at={[-3.1, .025, 2.43]} size={[7.3, .02, .08]} color="#9e8d76" />
    {[-1, 1].map(side => <Cable key={side} points={[[2.39, .21, .4], [2.65, .14, .98], [3.28, .105, 1.46 + side * .09], [4.38, .105, 1.58 + side * .09], [4.62, .26, .98]]} radius={.033} color={side > 0 ? '#a88d57' : '#535e5a'} />)}
    {Array.from({ length: 12 }, (_, index) => {
      const x = (index % 6) * 2.82 - 6.6
      const z = index > 5 ? 3.15 : -2.85
      return <group key={index} position={[x, 0, z]}>
        <Tube at={[0, .036, 0]} radius={.166} length={.069} color="#596161" finish="alloy" />
        <Tube at={[0, .16, 0]} radius={.068} length={.32} color={metal} />
        <Tube at={[0, .292, 0]} radius={.073} length={.036} color="#af905b" />
        <Tube at={[0, .335, 0]} radius={.059} length={.042} color={powered ? '#93e2da' : dark} glow={powered ? '#75dee0' : undefined} />
        <Tube at={[0, .369, 0]} radius={.083} end={.067} length={.027} color="#515f5a" />
      </group>
    })}
  </>
}

export function Lander({ ready }: { ready: boolean }) {
  const beacon = ready ? '#92f6c2' : '#f1ae70'
  return <group scale={[1.2,1.045,1.22]}>
    <Tube at={[0, .76, 0]} radius={.72} end={.91} length={.6} color="#4d586d" />
    <Tube at={[0, 1.23, 0]} radius={1.01} end={.86} length={.49} color="#9f733e" finish="foil" />
    <Tube at={[0, 2.18, 0]} radius={1.39} end={1.03} length={1.65} color="#d9d4c1" finish="paint" />
    <Tube at={[0, 1.47, 0]} radius={1.05} length={.104} color="#4c5152" finish="alloy" />
    <Tube at={[0, 2.87, 0]} radius={1.385} length={.088} color="#475a5c" finish="alloy" />
    {[0, 1, 2, 3, 4, 5, 6, 7].map(i => <group key={i} rotation={[0, i * Math.PI / 4, 0]}>
      <Plate at={[0, 2.61, 1.312]} size={[.063, .51, .034]} turn={[-.21, 0, 0]} color="#8e958c" radius={.012} />
      <Fittings color="#6b6455" pieces={Array.from({ length: 5 }, (_, bolt) => ({ at: [0, 2.43 + bolt * .115, 1.29 + bolt * .025], size: [.047, .027, .024] }))} />
    </group>)}
    <Tube at={[0, 3.17, 0]} radius={.8} end={1.41} length={.39} color="#a5b3c6" />
    <Tube at={[0, 3.52, 0]} radius={.43} end={.81} length={.31} color="#e2e9f5" />
    <Tube at={[0, 3.83, 0]} radius={.038} length={.47} color={metal} />
    <Ball at={[0, 4.1, 0]} radius={.09} color={beacon} glow={beacon} />
    {[.66, 2.24, 3.8, 5.38].map(angle => <group key={angle} rotation={[0, angle, 0]}>
      <Tube at={[0, .56, 1.44]} radius={.077} length={1.64} turn={[-1.01, 0, 0]} color="#a9b2b6" finish="alloy" />
      <Tube at={[0, .73, 1.2]} radius={.11} length={.57} turn={[-1.01, 0, 0]} color="#586464" finish="alloy" />
      <Cable points={[[.26, 1.11, .91], [.37, .73, 1.33], [.28, .39, 1.71], [.07, .32, 2.04]]} radius={.046} color="#5f615e" />
      <Cable points={[[-.26, 1.11, .91], [-.37, .73, 1.33], [-.28, .39, 1.71], [-.07, .32, 2.04]]} radius={.046} color="#747d7b" />
      <Tube at={[0, .18, 2.06]} radius={.39} end={.47} length={.13} color="#7e837e" finish="alloy" />
      <Tube at={[0, .28, 2.06]} radius={.104} length={.23} color="#535b5c" />
      <Plate at={[0, 1.19, .901]} size={[.72, .53, .32]} color="#baa16a" finish="foil" />
      <Hatch at={[0, 1.2, 1.076]} size={[.43, .3]} color="#86725e" />
      <group position={[0, 2.32, 1.252]} rotation={[-.17, 0, 0]}>
        <Plate at={[0, 0, 0]} size={[.73, .47, .125]} color="#555f5c" finish="alloy" />
        <Plate at={[0, 0, .069]} size={[.6, .36, .055]} color="#202b30" />
        <mesh position={[0, 0, .099]}><planeGeometry args={[.515, .275]} />
          <meshPhysicalMaterial color="#123338" roughness={.29} metalness={.29} clearcoat={1} clearcoatRoughness={.1} />
        </mesh>
        <Block at={[-.144, .106, .103]} size={[.161, .019, .008]} color="#5c817d" />
        <Fittings shape="hex" pieces={[-.324, .324].flatMap(x => [-.186, .186].map(y => ({ at: [x, y, .069], size: [.045, .022, .045], turn: [Math.PI / 2, 0, 0] })))} />
      </group>
    </group>)}
    <group rotation={[0, Math.PI / 2, 0]}>
      {[-.48,0,.48].map((x,i)=><group key={x} position={[x,2.61,1.32]} rotation={[0,x*.44,0]}>
        <Tube at={[0,0,0]} radius={i===1?.223:.183} length={.095} turn={[Math.PI/2,0,0]} finish="alloy" color="#9caeb1" />
        <Tube at={[0,0,.057]} radius={i===1?.172:.138} length={.018} turn={[Math.PI/2,0,0]} color="#0c2530" />
      </group>)}
    </group>
    <group rotation={[0, -Math.PI / 2, 0]}>
      <MissionBadge at={[.39,2.13,1.32]} size={.24} />
      <Plate at={[0, 1.86, 1.26]} size={[.79, 1.13, .19]} color="#657992" />
      <Plate at={[0, 1.872, 1.369]} size={[.58, .91, .045]} color="#becbdd" />
      <Decal at={[0, 2.05, 1.401]} title="CREW HATCH" size={[.42, .15]} />
      <Cable points={[[-.2, 1.65, 1.4], [-.2, 1.72, 1.48], [.09, 1.72, 1.48], [.12, 1.65, 1.4]]} radius={.033} color="#5a625b" />
      <Block at={[0, 2.45, 1.379]} size={[.46, .057, .151]} color={beacon} glow={beacon} />
      {[-.34, .34].map(x => <Tube key={x} at={[x, .83, 1.65]} radius={.034} length={1.55} turn={[-.32, 0, 0]} color={metal} />)}
      {Array.from({ length: 6 }, (_, index) => <Block key={index} at={[0, .28 + index * .224, 1.89 - index * .073]}
        size={[.68, .047, .1]} color={metal} />)}
    </group>
    <group rotation={[0, 1.4, 0]}>
      <Tube at={[0, 3.378, .498]} radius={.64} end={.59} length={.143} turn={[.77, 0, .15]} color="#939a92" finish="alloy" />
      <Tube at={[0, 3.52, .831]} radius={.045} length={.53} turn={[.81, 0, 0]} color="#565e5c" />
      <Ball at={[0, 3.703, 1.03]} radius={.09} color="#ae9a6a" />
      <Decal at={[0, 1.916, 1.194]} size={[.59, .19]} title="LF–01" accent="#386366" />
    </group>
  </group>
}

export function SurfaceEquipment({ powered }: { powered: boolean }) {
  return <>
    <group position={[-8.75, 0, .8]}>
      <Platform width={2.05} depth={1.55} />
      <Plate at={[0, .96, 0]} size={[1.32, 1.5, 1.12]} radius={.12} color="#718197" />
      <Decal at={[0, 1.43, .572]} title="COOLANT" size={[.77, .27]} />
      {Array.from({ length: 7 }, (_, index) => <Block key={index} at={[0, .47 + index * .093, .578]} size={[1.05, .038, .033]} color="#29384d" />)}
      <Tube at={[.72, .83, .34]} radius={.08} length={1.23} color="#b89661" />
      <Block at={[0, 1.71, .27]} size={[.28, .044, .13]} color={powered ? '#a1dfed' : dark} glow={powered ? '#50a3c1' : undefined} />
    </group>
    <group position={[8.8, 0, -1.1]}>
      <Platform width={1.7} depth={1.62} />
      {[-.36, .36].map(x => <group key={x}>
        <Tube at={[x, .95, 0]} radius={.31} length={1.4} color="#9cabbd" />
        <Ball at={[x, 1.65, 0]} radius={.31} scale={[1, .43, 1]} color="#c0cdd7" />
        <Tube at={[x, .74, 0]} radius={.325} length={.08} color="#506786" />
      </group>)}
      <Tube at={[0, 1.81, 0]} radius={.054} length={.84} turn={[0, 0, Math.PI / 2]} color="#a07950" />
      <Plate at={[0, .5, .398]} size={[1.16, .31, .17]} color="#546783" />
      <Decal at={[0, .51, .49]} title="WATER" size={[.63, .19]} />
    </group>
    <group position={[-11.6, 0, 3.4]} rotation={[0, -.2, 0]}>
      <Platform width={1.82} depth={1.26} />
      <Plate at={[0, .53, 0]} size={[1.39, .58, .91]} color="#6c7771" />
      <Hatch at={[0, .54, .472]} size={[.93, .42]} color="#929986" />
      <Decal at={[0, .55, .519]} size={[.48, .133]} title="FIELD KIT" />
      <Plate at={[.46, .922, -.053]} size={[.39, .23, .56]} color="#87745a" radius={.045} />
      <Fittings pieces={[-.56, .56].map(x => ({ at: [x, .842, 0], size: [.055, .033, .91], color: '#c6a665' }))} />
    </group>
    <group position={[5.8, 0, -8.5]}>
      <Tube at={[0, .6, 0]} radius={.13} end={.23} length={1.2} color="#737e8e" />
      <Plate at={[0, 1.28, 0]} size={[.76, .27, .54]} color="#5a708c" />
      <Ball at={[0, 1.47, 0]} radius={.083} color={powered ? '#b2e8f6' : dark} glow={powered ? '#7adef5' : undefined} />
    </group>
  </>
}

export function MissionBadge({ at, size, turn }: { at: Position; size: number; turn?: Position }) {
  return <group position={at} rotation={turn}>
    <mesh><circleGeometry args={[size*.5,32]} /><meshStandardMaterial color="#305360" polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} /></mesh>
    <mesh position={[0,0,.007]}><ringGeometry args={[size*.406,size*.447,36]} /><meshBasicMaterial color="#ebc98e" /></mesh>
    <mesh position={[0,-size*.05,.012]} rotation={[0,0,Math.PI*.13]}><circleGeometry args={[size*.23,3]} /><meshBasicMaterial color="#d4eee8" /></mesh>
    <mesh position={[size*.111,size*.22,.013]}><circleGeometry args={[size*.046,12]} /><meshBasicMaterial color="#ebc98e" /></mesh>
  </group>
}
