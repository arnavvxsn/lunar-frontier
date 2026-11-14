import { useEffect, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BufferGeometry, CanvasTexture, DoubleSide, MathUtils, Shape, ExtrudeGeometry, SRGBColorSpace } from 'three'
import type { Group } from 'three'
import { Cable, Display, Fittings, Hatch } from './hardware'
import { finishFor, solarMap } from './materials'
import type { Finish } from './materials'
import { cabins } from './roomLayout'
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
  // Use the dominant face normal so thin trim and large panels retain the same texture density.
  const { position, normal, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const x = Math.abs(normal.getX(i)), y = Math.abs(normal.getY(i)), z = Math.abs(normal.getZ(i))
    const u = x > y && x > z ? position.getZ(i) : position.getX(i)
    const v = y >= x && y >= z ? position.getZ(i) : position.getY(i)
    uv.setXY(i, u * .94 + .5, v * .94 + .5)
  }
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

export function Decal({ at, size, title, accent = '#314771', turn, subtitle = 'SHACKLETON OUTPOST', branded = true }: {
  at: Position; size: [number, number]; title: string; accent?: string; turn?: Position; subtitle?: string; branded?: boolean
}) {
  const map = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 184
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.scale(2, 2)
      ctx.fillStyle = '#e0e6df'
      ctx.fillRect(0, 0, 256, 92)
      ctx.lineWidth = 3
      ctx.strokeStyle = '#f7f7e8'
      ctx.strokeRect(1.5, 1.5, 253, 89)
      ctx.fillStyle = accent
      ctx.fillRect(5, 5, 45, 82)
      if (branded) paintMissionMark(ctx, 27.5, 40, 32)
      ctx.font = 'bold 26px sans-serif'
      ctx.fillText(title, 58, 37, 190)
      ctx.font = 'bold 11px monospace'
      ctx.fillText(subtitle, 58, 57, 189)
      ctx.fillRect(58, 65, 187, 1)
      for (let i = 0; i < 12; i++) ctx.fillRect(58 + i * 8, 72, i % 3 ? 4 : 2, 5)
      if (branded) ctx.fillText('LUNAR FRONTIER', 156, 79, 91)
    }
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 12
    return texture
  }, [title, accent, subtitle, branded])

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
    <Plate at={[-.45,.328,-.25]} size={[1.81,.23,1.61]} color="#4a5d62" finish="alloy"/>
    <Plate at={[-.46,1.88,-.29]} size={[1.13,.123,.65]} color="#5a7176" finish="alloy"/>
    <Fittings shape="hex" pieces={[-1.21,.30].flatMap(x => [.39,.81,1.28,1.58].map(y => ({
      at:[x,y,.608], size:[.059,.049,.059], turn:[Math.PI/2,0,0], color:'#70828b',
    })))}/>
    <Cable points={[[.23,.58,.58],[.23,.47,.72],[.39,.39,.79],[.64,.4,.72],[.82,.62,.62]]} radius={.047} color="#b79456"/>
    <MissionBadge at={[-1.031,.94,.658]} size={.159}/>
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
    <Plate at={[0,.28,.765]} size={[3.3,.16,1.13]} color="#4d626b" finish="alloy"/>
    <Fittings pieces={[-1.64,1.64].flatMap(x => [.32,.71,1.1].map(z => ({
      at:[x,.371,z], size:[.094,.152,.054], color:'#c9ac6c',
    })))}/>
    <Cable points={[[-1.41,.34,-.67],[-1.44,.27,.14],[-.91,.26,.3],[0,.28,.29],[.91,.26,.3],[1.38,.32,-.65]]} radius={.046} color="#9f8259"/>
    <MissionBadge at={[.296,.675,1.217]} size={.127}/>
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

export function Shelter({ reinforced, adding }: { reinforced: boolean; adding: boolean }) {
  const { halfWidth, halfDepth } = cabins.shelter
  const shellMeshWidth = halfWidth + .15
  return <>
    {[-1, 1].map(side => <group key={side} position={[side * shellMeshWidth,0,-.07]}>
      <Plate at={[0,.324,0]} size={[.29,.34,2.71]} color="#606949" finish="alloy"/>
      <Tube at={[side*.103,.74,-.047]} radius={.054} length={2.51} turn={[Math.PI/2,0,0]} color="#a69571" finish="alloy"/>
      {[-.89,0,.89].map((z, i)=> <group key={z} position={[side*.12,.44,z]} rotation={[0,side*.11,side*.13]}>
        <Plate at={[0,.31,0]} size={[.273,1.114,.771]} color={i === 1 ? '#7b817c' : '#8e9083'} finish="alloy"/>
        <Fittings pieces={Array.from({length:8},(_,index)=>({
          at:[side*.146,.527-(index % 4)*.17,index < 4 ? -.274 : .274],size:[.033,.062,.043],color:'#b3a88c',
        }))}/>
        {reinforced && !(adding && side > 0 && i === 2) && <Plate at={[side*.318,-.107,0]} size={[.399,.61,.739]} color="#aaa18f" radius={.085}/>}
      </group>)}
    </group>)}
    <Plate at={[0,1.882,halfDepth+.063]} size={[1.32,.124,.104]} color="#6f6349" finish="alloy"/>
    <Fittings pieces={Array.from({length:9},(_,i)=>({
      at:[(i-4)*.134,1.884,halfDepth+.125],size:[.073,.062,.018],turn:[0,0,-.42],color:i%2?'#4b4f45':'#d0ae68',
    }))}/>
  </>
}

export function Rover({ powered, wheels }: { powered: boolean; wheels?: (index: number, group: Group | null) => void }) {
  return <group scale={[1.16,1,1.36]}>
    {[-1,1].map(side => <group key={side}>
      <Plate at={[side*.84,.496,.05]} size={[.153,.196,2.32]} color="#46545a" finish="alloy"/>
      <Block at={[side*.921,.485,.16]} size={[.023,.031,1.87]} color="#ccac72"/>
      <Plate at={[side*.793,.809,.77]} size={[.17,.12,.657]} color="#6c7c7c" finish="alloy"/>
      <Plate at={[side*.825,.825,-.617]} size={[.221,.135,.527]} color="#6d7772" finish="alloy"/>
      <Plate at={[side*.63,.758,-1.364]} size={[.26,.12,.067]} color="#5b6a70"/>
      <Block at={[side*.63,.761,-1.403]} size={[.18,.035,.024]} color={powered ? '#e58b67' : '#584644'} glow={powered ? '#e17e59' : undefined}/>
      <Decal at={[side*.931,.668,.398]} turn={[0,side*Math.PI/2,0]} size={[.398,.137]} title="LF ROVER"/>
    </group>)}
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
    <Cable points={[[.48,1.093,.64],[.433,1.242,.588],[.401,1.24,.466],[.462,1.108,.402]]} radius={.034} color="#aebaba"/>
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
  return <group position={[1.46, .0, .11]} rotation={[0,Math.PI/2,0]}>
    <Plate at={[0,.242,.143]} size={[1.71,.358,.7]} color="#45575d" finish="alloy"/>
    <Plate at={[0,.676,.143]} size={[1.68,.531,.537]} color="#718d8c" finish="alloy" radius={.082}/>
    <Hatch at={[-.52,.554,.427]} size={[.47,.317]} color="#84998f"/>
    <Display at={[.461,.717,.42]} size={[.55,.367]} label="SPECTRUM" value={scanning ? 'SCANNING' : 'STANDBY'} mode="grid"/>
    <Decal at={[-.366,.843,.417]} size={[.75,.158]} title="SAMPLE INTAKE" accent="#446d6d"/>
    <MissionBadge at={[.0,.537,.426]} size={.154}/>
    <Cable points={[[.77,.803,.12],[.93,.549,.321],[.86,.249,.36],[.69,.165,.22]]} radius={.031} color="#c0a268"/>
    <Block at={[0,.975,.159]} size={[1.329,.031,.054]} color={powered ? cyan : dark} glow={scanning ? cyan : undefined}/>
    {Array.from({ length: Math.min(samples, 5) }, (_, index) =>
      <mesh key={index} castShadow position={[(index - 2) * .251, .997, .193]} rotation={[.35,index,.25]}>
        <dodecahedronGeometry args={[.1 + index * .006,0]}/>
        <meshStandardMaterial color={index%2 ? '#ad9b8b' : '#636e88'} roughness={1}/>
      </mesh>)}
  </group>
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
    <Plate at={[0,.268,0]} size={[1.94,.184,1.78]} color="#465a64" finish="alloy"/>
    <MissionBadge at={[.727,.63,.791]} size={.174}/>
    <Fittings pieces={[-1,1].flatMap(side=>Array.from({length:5},(_,i)=>({
      at:[side*.865,.443,-.48+i*.228],size:[.036,.131,.062],color:'#354950',
    })))}/>
    <Block at={[.112,2.49,.215]} size={[.078,.126,.09]} color={powered ? '#b8e4cf' : dark} glow={powered ? '#8cdcc1' : undefined}/>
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

export function Astronaut({ index, rig, seated = false, fictionalMarks = true }: { index: number; rig: (slot: number, group: Group | null) => void; seated?: boolean; fictionalMarks?: boolean }) {
  const color = stripes[index]
  const name = ['COMMANDER', 'ENGINEER', 'SCIENCE', 'PILOT'][index]
  return <>
    <group position={[0, 1.19, 0]} ref={part => { rig(0, part) }}>
      <Plate at={[0, .105, -.205]} size={[.42, .51, .28]} radius={.09} color="#adae9f" />
      {fictionalMarks && <Decal at={[0, .177, -.363]} size={[.258, .085]} title={`EVA 0${index + 1}`} turn={[0, Math.PI, 0]} accent={color} />}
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
      <Fittings pieces={[-1,1].flatMap(side=>[.087,.179,.247].map(y=>({
        at:[side*.143,y,.182], size:[.038,.042,.033],color:'#6d7b7d',
      })))}/>
      {fictionalMarks && <Decal at={[0, .094, .2]} size={[.186, .064]} title={name} accent={color} />}
      <Block at={[0, .019, .201]} size={[.14, .019, .01]} color={color} />
      <Fittings pieces={[-.126, .126].flatMap(x => [.044, .085, .126].map((y, i) => ({ at: [x, y, .181], size: [.031, .023, .03], color: i === 1 ? '#d6ad62' : '#6e8e87' })))} />
      {fictionalMarks && <MissionBadge at={[-.139,.216,.146]} size={.102} />}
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

export function StationModel({ station, selected, onSelect, children, markerRadius, scaleHeight = true }: {
  station: Station; selected: boolean; onSelect: (id: Station) => void; children: ReactNode; markerRadius: number; scaleHeight?: boolean
}) {
  return <group position={stations[station].position} onClick={event => {
    event.stopPropagation()
    if (event.delta < 5) onSelect(station)
  }}>
    <group scale={[1, scaleHeight ? stationHeight[station] : 1, 1]}>{children}</group>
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

export function LanderChassis({ ready }: { ready: boolean }) {
  const beacon = ready ? '#92f6c2' : '#f1ae70'
  return <group scale={[1.2,1.045,1.22]}>
    <Tube at={[0, .76, 0]} radius={.72} end={.91} length={.6} color="#4d586d" />
    <Tube at={[0, 1.23, 0]} radius={1.01} end={.86} length={.49} color="#9f733e" finish="foil" />
    <Tube at={[0, 1.35, 0]} radius={1.17} length={.19} color="#45535a" finish="alloy" />
    <Plate at={[0, 3.52, 0]} size={[1.53,.206,1.52]} color="#859b9f" finish="alloy"/>
    <Plate at={[0, 3.65, 0]} size={[.82,.199,.94]} color="#d1d7d3" finish="alloy"/>
    <Plate at={[.23,3.72,-.1]} size={[.55,.31,.45]} color="#4b686e" finish="alloy"/>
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
    </group>)}
    <group rotation={[0, -Math.PI / 2, 0]}>
      {[-.34, .34].map(x => <Tube key={x} at={[x, .83, 1.65]} radius={.034} length={1.55} turn={[-.32, 0, 0]} color={metal} />)}
      {Array.from({ length: 6 }, (_, index) => <Block key={index} at={[0, .28 + index * .224, 1.89 - index * .073]}
        size={[.68, .047, .1]} color={metal} />)}
    </group>
    <group position={[0,.58,0]} rotation={[0, 1.4, 0]}>
      <Tube at={[0, 3.378, .498]} radius={.64} end={.59} length={.143} turn={[.77, 0, .15]} color="#939a92" finish="alloy" />
      <Tube at={[0, 3.52, .831]} radius={.045} length={.53} turn={[.81, 0, 0]} color="#565e5c" />
      <Ball at={[0, 3.703, 1.03]} radius={.09} color="#ae9a6a" />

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

function paintMissionMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 64, size / 64)
  ctx.lineWidth = 2.4
  ctx.strokeStyle = '#e8c58b'
  ctx.fillStyle = '#203a44'
  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3 - Math.PI / 2
    const px = Math.cos(angle) * 29, py = Math.sin(angle) * 30
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.strokeStyle = '#cce9e5'
  ctx.beginPath()
  ctx.moveTo(-20, 7)
  ctx.lineTo(-11, -3)
  ctx.lineTo(-4, 1)
  ctx.lineTo(5, -12)
  ctx.lineTo(20, 7)
  ctx.stroke()
  ctx.fillStyle = '#e8c58b'
  ctx.fillRect(12,-17,3,3)
  ctx.fillStyle = '#cce9e5'
  ctx.font = 'bold 8px monospace'
  ctx.textAlign = 'center'
  ctx.fillText('LF', 0, 17)
  ctx.restore()
}

const missionMarks = new Map<string, CanvasTexture>()

function missionMarkTexture() {
  const mark = missionMarks.get('outpost')
  if (mark) return mark
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const context = canvas.getContext('2d')
  if (context) paintMissionMark(context, 128, 128, 245)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  missionMarks.set('outpost', texture)
  return texture
}

export function MissionBadge({ at, size, turn }: { at: Position; size: number; turn?: Position }) {
  const map = missionMarkTexture()
  return <mesh position={at} rotation={turn}>
    <planeGeometry args={[size, size]}/>
    <meshStandardMaterial map={map} alphaTest={.45} roughness={.73} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2}/>
  </mesh>
}
