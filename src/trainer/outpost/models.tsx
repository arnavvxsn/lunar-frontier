import { useEffect, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BufferGeometry, CanvasTexture, DoubleSide, MathUtils, Shape, ExtrudeGeometry, SRGBColorSpace } from 'three'
import type { Group } from 'three'
import { stations } from './views'
import type { Position, Station, WorldState } from './views'

const shell = '#d8dce2'
const metal = '#919bad'
const dark = '#28334a'
const blue = '#395397'
const black = '#202637'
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

function Plate({ at, size, color = shell, radius = .07, turn }: {
  at: Position; size: Position; color?: string; radius?: number; turn?: Position
}) {
  return <mesh position={at} rotation={turn} castShadow receiveShadow>
    <primitive object={beveledBox(size, radius)} attach="geometry" />
    <meshStandardMaterial color={color} metalness={.27} roughness={.57} />
  </mesh>
}

function Decal({ at, size, title, accent = '#314771', turn }: {
  at: Position; size: [number, number]; title: string; accent?: string; turn?: Position
}) {
  const map = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 92
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#e0e3e6'
      ctx.fillRect(0, 0, 256, 92)
      ctx.fillStyle = accent
      ctx.fillRect(0, 0, 14, 92)
      ctx.font = 'bold 29px sans-serif'
      ctx.fillText(title, 26, 43)
      ctx.font = 'bold 12px sans-serif'
      ctx.fillText('SHACKLETON OUTPOST', 26, 65)
      for (let i = 0; i < 8; i++) ctx.fillRect(26 + i * 15, 74, i % 2 ? 8 : 5, 4)
    }
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 4
    return texture
  }, [title, accent])

  useEffect(() => () => map.dispose(), [map])
  return <mesh position={at} rotation={turn}>
    <planeGeometry args={size} />
    <meshStandardMaterial map={map} roughness={.78} />
  </mesh>
}

function curvedVisor() {
  const shape = new Shape()
  shape.moveTo(-.2, .005)
  shape.bezierCurveTo(-.185, .08, .185, .08, .2, .005)
  shape.bezierCurveTo(.18, -.09, -.18, -.09, -.2, .005)
  return shape
}
const visor = curvedVisor()

function animatedTime(elapsed: number, delta: number, still: boolean, limit: number) {
  return still ? limit : Math.min(limit, elapsed + Math.min(delta, .065))
}

export function Block({ at, size, color = shell, glow, turn }: { at: Position; size: Position; color?: string; glow?: string; turn?: Position }) {
  return <mesh position={at} rotation={turn} castShadow={!glow} receiveShadow={!glow}>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} emissive={glow} emissiveIntensity={glow ? .75 : 0} roughness={.72} metalness={.12} />
  </mesh>
}

export function Tube({ at, radius, end = radius, length, color = shell, turn, glow }: {
  at: Position; radius: number; end?: number; length: number; color?: string; turn?: Position; glow?: string
}) {
  return <mesh position={at} rotation={turn} castShadow={!glow} receiveShadow={!glow}>
    <cylinderGeometry args={[radius, end, length, 24]} />
    <meshStandardMaterial color={color} emissive={glow} emissiveIntensity={glow ? .9 : 0} roughness={.65} metalness={.2} />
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
    <Plate at={[0, .165, 0]} size={[width - .12, .06, depth - .12]} color="#6c7482" radius={.03} />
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
    <Tube at={[0, y, 0]} radius={radius} length={wide} turn={[0, 0, Math.PI / 2]} />
    {[-1, 1].map(side => <group key={side}>
      <Ball at={[wide / 2 * side, y, 0]} radius={radius} scale={[.42, 1, 1]} color={shell} />
      <Tube at={[(wide / 2 - .18) * side, y, 0]} radius={radius + .045} length={.12} turn={[0, 0, Math.PI / 2]} color={metal} />
      <Block at={[side * (wide / 2 - .1), .3, 0]} size={[.3, .35, radius * 1.8]} color={dark} />
      <Plate at={[side * wide * .27, y + .13, radius * .98]} size={[.66, .38, .13]} color={dark} />
      <Plate at={[side * wide * .27, y + .13, radius + .04]} size={[.55, .29, .065]} color="#748094" />
      <Block at={[side * wide * .27, y + .13, radius + .082]} size={[.42, .2, .025]} color={powered ? amber : '#4d5567'} glow={powered ? amber : undefined} />
      {[-1, 1].map(fastener => <Tube key={fastener} at={[(wide / 2 - .18) * side, y + fastener * radius * .62, radius * .8]}
        radius={.046} length={.03} turn={[Math.PI / 2, 0, 0]} color="#4d596e" />)}
    </group>)}
    {[-.71, 0, .71].map(index => <Tube key={index} at={[index * wide / 2, y, 0]} radius={radius + .021}
      length={.033} turn={[0, 0, Math.PI / 2]} color="#a9b5c5" />)}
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
      <Tube at={[.95, .99, z]} radius={.42} length={1.29} color="#879fb4" />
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
        {Array.from({ length: 28 }, (_, cell) => <Block key={cell}
          at={[(cell % 7 - 3) * .348, (Math.floor(cell / 7) - 1.5) * .398, .065]}
          size={[.332, .376, .018]} color={shadow ? '#242b4a' : cell % 3 ? '#254983' : '#325995'} />)}
        {[-.91, -.31, .31, .91].map(cell => <Block key={cell} at={[cell, 0, .083]} size={[.012, 1.632, .012]} color="#9db0d3" />)}
        <Plate at={[0, 0, -.085]} size={[.53, .66, .135]} color="#697d9a" />
      </group>
    </group>)}
    {[-1, 0, 1].map(x => <group key={x}>
      <Plate at={[x * .91, .51, .78]} size={[.82, .66, .85]} color={metal} radius={.09} />
      <Plate at={[x * .91, .56, 1.208]} size={[.63, .28, .045]} color={dark} />
      {[-1, 0, 1].map(bar => <Block key={bar} at={[x * .91 + bar * .129, .56, 1.239]} size={[.085, .083, .018]}
        color={powered ? '#a3e897' : dark} glow={powered && (bar < 0 || motion.run) ? '#82dc97' : undefined} />)}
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
    <Platform width={4.2} depth={2.9} />
    <Plate at={[0, .33, 0]} size={[3.9, .32, 2.64]} color={metal} radius={.083} />
    <Decal at={[.63, .348, 1.331]} size={[1.04, .24]} title="GREENHOUSE" accent="#386951" />
    {[-1.23, 0, 1.23].map((x, tray) => <group key={x}>
      <Plate at={[x, .52, 0]} size={[.93, .27, 1.83]} color={dark} />
      <Tube at={[x, .69, 0]} radius={.028} length={1.75} turn={[Math.PI / 2, 0, 0]} color="#87978c" />
      <group position={[0, .65, 0]} ref={node => { trays.current[tray] = node }}>
        {Array.from({ length: 6 }, (_, index) => <group key={index}
          position={[x + (index % 2 ? .22 : -.22), cropReady ? .15 : .09, (Math.floor(index / 2) - 1) * .53]}>
          <Ball at={[0, 0, 0]} radius={cropReady ? .24 : .17} scale={[.82, 1, .88]} color={index % 2 ? '#397c53' : '#648b45'} />
          <Ball at={[.067, .079, -.048]} radius={cropReady ? .145 : .106} scale={[1.02, .86, .91]} color={index % 2 ? '#66a967' : '#91ab4d'} />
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
    <Block at={[0, 1.26, .62]} size={[3.38, .055, .08]} color={lamp} glow={powered ? lamp : undefined} />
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
  return <>
    <Plate at={[0, .627, 0]} size={[1.6, .45, 2.49]} radius={.18} />
    <Plate at={[0, .91, .4]} size={[1.18, .24, 1.15]} color={blue} radius={.09} />
    <Plate at={[0, 1.04, .75]} size={[.89, .25, .55]} color="#405e89" turn={[-.44, 0, 0]} radius={.09} />
    <Plate at={[0, .961, -.64]} size={[1.21, .29, .85]} color={metal} />
    <Plate at={[0, 1.14, -.62]} size={[.91, .142, .64]} color="#758aa2" />
    <Decal at={[0, .75, 1.258]} size={[.63, .21]} title="ROVER-01" />
    {[-.89, .89].flatMap((x, side) => [-.83, 0, .83].map((z, axle) => <group key={`${x}/${z}`} position={[x, .357, z]}>
      <Tube at={[-x * .21, .097, 0]} radius={.074} length={.43} color={metal} turn={[0, 0, Math.PI / 2]} />
      <group ref={node => { wheels?.(side * 3 + axle, node) }}>
        <Tube at={[0, 0, 0]} radius={.342} length={.317} color={black} turn={[0, 0, Math.PI / 2]} />
        {Array.from({ length: 9 }, (_, tooth) => <group key={tooth} rotation={[tooth * Math.PI * 2 / 9, 0, 0]}>
          <Block at={[0, .344, 0]} size={[.303, .049, .098]} color="#303644" />
        </group>)}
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
  </>
}

export function Lab({ powered, scanning, samples }: { powered: boolean; scanning: boolean; samples: number }) {
  return <>
    <Platform width={3.69} depth={2.95} />
    <Capsule wide={2.68} radius={.82} powered={powered} />
    <Plate at={[0, .82, 1.06]} size={[1.88, .14, .91]} color={metal} />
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

export function Astronaut({ index, limbs }: { index: number; limbs?: (slot: number, group: Group | null) => void }) {
  const color = stripes[index]
  return <>
    <Plate at={[0, .71, -.205]} size={[.36, .47, .29]} radius={.069} color="#a4b1c4" />
    <Tube at={[-.115, .725, -.363]} radius={.065} length={.327} color="#c4cbd5" />
    <Tube at={[.115, .725, -.363]} radius={.065} length={.327} color="#c4cbd5" />
    <Ball at={[0, .716, 0]} radius={.267} scale={[.9, 1.05, .64]} color={shell} />
    <Tube at={[0, .92, .027]} radius={.171} length={.077} color="#939eae" />
    <Ball at={[0, 1.064, .056]} radius={.231} scale={[1, 1.02, .97]} color="#e2e5eb" />
    <Ball at={[0, 1.06, .176]} radius={.203} scale={[1, .79, .63]} color="#523f32" />
    <mesh position={[0, 1.069, .308]}>
      <shapeGeometry args={[visor, 25]} />
      <meshStandardMaterial color="#b5964b" roughness={.205} metalness={.5} />
    </mesh>
    <Ball at={[-.069, 1.105, .314]} radius={.038} scale={[1.76, .21, .18]} color="#f7d698" />
    <Plate at={[0, .746, .162]} size={[.224, .15, .092]} color="#8f9bad" radius={.034} />
    <Block at={[0, .773, .212]} size={[.136, .049, .017]} color={color} />
    {[-1, 1].map((side, sideIndex) => <group key={side}>
      <group position={[side * .221, .798, .02]} ref={node => { limbs?.(sideIndex, node) }}>
        <mesh position={[side * .046, -.095, .006]} rotation={[0, 0, side * .28]} castShadow>
          <capsuleGeometry args={[.066, .16, 5, 10]} /><meshStandardMaterial color={shell} />
        </mesh>
        <Tube at={[side * .074, -.213, .016]} radius={.071} length={.054} color={color} />
        <Ball at={[side * .077, -.261, .043]} radius={.064} color="#e3e7ed" />
      </group>
      <group position={[side * .098, .491, .025]} ref={node => { limbs?.(sideIndex + 2, node) }}>
        <mesh position={[0, -.151, 0]} castShadow>
          <capsuleGeometry args={[.079, .253, 5, 10]} /><meshStandardMaterial color={shell} />
        </mesh>
        <Ball at={[0, -.182, .052]} radius={.083} scale={[.85, .88, .55]} color="#a9b5c6" />
        <Plate at={[0, -.375, .075]} size={[.163, .12, .255]} color={dark} radius={.047} />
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
    {children}
    {selected && <Ring at={[0, .21, 0]} radius={markerRadius} />}
  </group>
}

export function Connections({ powered }: Pick<WorldState, 'powered'>) {
  return <>
    <Tube at={[-3.35, .56, -.13]} radius={.18} length={2.5} turn={[0, 0, Math.PI / 2]} color={metal} />
    <Tube at={[3.48, .58, -.13]} radius={.21} length={2.58} turn={[0, 0, Math.PI / 2]} color={metal} />
    <Tube at={[.45, .56, 2.89]} radius={.18} length={1.92} turn={[Math.PI / 2, 0, 0]} color={metal} />
    <Block at={[-3.1, .025, 2.43]} size={[7.3, .02, .08]} color="#9e8d76" />
    {Array.from({ length: 12 }, (_, index) => {
      const x = (index % 6) * 2.82 - 6.6
      const z = index > 5 ? 3.15 : -2.85
      return <group key={index} position={[x, 0, z]}>
        <Tube at={[0, .16, 0]} radius={.048} length={.32} color={metal} />
        <Ball at={[0, .35, 0]} radius={.068} color={powered ? cyan : dark} glow={powered ? cyan : undefined} />
      </group>
    })}
  </>
}
