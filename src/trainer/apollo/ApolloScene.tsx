import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import type { MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Stars } from '@react-three/drei'
import { Color, MathUtils, Object3D, PerspectiveCamera, PlaneGeometry, Vector3 } from 'three'
import type { BufferAttribute, Group, InstancedMesh, PointsMaterial } from 'three'
import { Astronaut, Block, Decal, Plate, Tube } from '../outpost/models'
import { Cable, Fittings } from '../outpost/hardware'
import { poseCrew, startWalk, walkTo } from '../outpost/crewMotion'
import { random, regolithMaps } from '../outpost/materials'
import { AntaresVehicle } from '../campaign/antares/AntaresVehicle'
import { AttitudeDirector, ConsoleFrame, DskyConsole, HandController, LandingTapes, PanelMark } from '../campaign/antares/FlightInstruments'
import { antaresDimensions } from '../campaign/antares/layout'
import { apolloGround, landingZone, stepFlight, westCrater } from './flight'
import type { Descent, Inputs } from './flight'
import ApolloEva from './ApolloEva'
import { atEagle, eagleHeading, ladderPadZ, sampleSeconds, stepSeconds } from './surface'
import type { EvaBeat, SamplePatch } from './surface'
import { createEvaSite } from './story/evaSite'
import { StoryLunarTerrain } from './story/StoryLunarTerrain'
import type { GraphicsQuality, LandingSite as TouchdownCoordinates } from './story/progress'

export type ApolloStage = 'separation' | 'check' | 'approach' | 'alarm' | 'manual' | 'touchdown' | 'eva' | 'surface' | 'loss'

function LandingSite() {
  const rocks = useRef<InstancedMesh>(null)
  const count = 180
  const maps = useMemo(() => regolithMaps(), [])
  useEffect(() => () => { maps.diffuse.dispose(); maps.relief.dispose() }, [maps])
  const surface = useMemo(() => {
    const mesh = new PlaneGeometry(344, 322, 152, 158).rotateX(-Math.PI / 2).translate(0, 0, -99)
    const points = mesh.attributes.position
    const color = new Float32Array(points.count * 3)
    const fill = new Color()
    const next = random(193)
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i), z = points.getZ(i)
      points.setY(i, apolloGround(x, z))
      const tint = .31 + .035 * Math.sin(x * .14 + z * .08) + next() * .073
      fill.setRGB(tint * 1.03, tint * 1.01, tint).toArray(color, i * 3)
    }
    mesh.computeVertexNormals()
    return { mesh, color }
  }, [])
  useEffect(() => () => surface.mesh.dispose(), [surface])
  useLayoutEffect(() => {
    if (!rocks.current) return
    const object = new Object3D(), next = random(711), color = new Color()
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4, distance = 3 + next() * (i < 86 ? 20 : 82)
      const x = Math.cos(angle) * distance, z = westCrater.z + Math.sin(angle) * distance
      const clear = Math.hypot(x - landingZone.x, z - landingZone.z) < landingZone.radius + .9
      const size = clear ? .05 : .15 + next() ** 2 * (i < 86 ? 2.55 : .77)
      object.position.set(x, apolloGround(x, z) + size * .33, z)
      object.scale.set(size * 1.29, size * .85, size)
      object.rotation.set(.5, next() * 6.28, .4)
      object.updateMatrix()
      rocks.current.setMatrixAt(i, object.matrix)
      rocks.current.setColorAt(i, color.set(i % 2 ? '#8a867d' : '#a6a195'))
    }
    rocks.current.instanceMatrix.needsUpdate = true
    if (rocks.current.instanceColor) rocks.current.instanceColor.needsUpdate = true
    rocks.current.computeBoundingSphere()
  }, [])

  return <>
    <mesh geometry={surface.mesh} receiveShadow>
      <bufferAttribute attach="geometry-attributes-color" args={[surface.color, 3]} />
      <meshStandardMaterial map={maps.diffuse} bumpMap={maps.relief} bumpScale={.036} vertexColors roughness={1} />
    </mesh>
    <instancedMesh ref={rocks} args={[undefined, undefined, count]} castShadow><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial roughness={1} /></instancedMesh>
  </>
}

function EagleCockpit({ stage, onCrewCheck, onAlarmRead, crewReady, reduced, flight, controls }: {
  stage:ApolloStage; onCrewCheck:()=>void; crewReady:boolean; reduced:boolean
  onAlarmRead?:()=>void
  flight:MutableRefObject<Descent>; controls:MutableRefObject<Inputs>
}) {
  const alarm=stage==='alarm'
  const manual=stage==='manual'
  const joints=useRef<(Group|null)[]>([])
  const pose=useRef(startWalk(0,0,0))
  useFrame(({clock})=>poseCrew(joints.current,pose.current,clock.elapsedTime,1,reduced,crewReady))
  const horizontal=()=>Math.hypot(flight.current.vx,flight.current.vz)*3.281
  const altitude=()=>{
    const run=flight.current
    return Math.max(0,Math.round((run.height-apolloGround(run.x,run.z))*3.281))
  }
  const rate=()=>Math.round(flight.current.vertical*3.281*10)/10
  const attitude=()=>({pitch:flight.current.vz*.045,roll:flight.current.vx*.055})
  const signed=(v:number)=>`${v<0?'-':'+'}${String(Math.abs(Math.round(v))).padStart(5,'0')}`
  return <>
    <pointLight position={[-.61,2.23,.22]} color="#fff0ca" intensity={2.05} distance={3.04}/>
    <pointLight position={[.65,1.84,.36]} color={alarm?'#edac84':'#d2dff0'} intensity={2.1} distance={2.81}/>
    <ConsoleFrame at={[-.623,1.190,-.883]} size={[.657,.550,.08]} edges={[.312,.252]}/>
    <ConsoleFrame at={[ .634,1.188,-.882]} size={[.670,.551,.08]} edges={[.317,.252]}/>
    <Plate at={[0,1.075,-.836]} size={[.463,.433,.119]} color="#4a524f" finish="alloy" radius={.021}/>
    <PanelMark at={[-.65,1.512,-.820]} size={[.492,.028]} text="PANEL 1  ·  COMMANDER"/>
    <PanelMark at={[.65,1.512,-.820]} size={[.492,.028]} text="PANEL 2  ·  LUNAR MODULE PILOT"/>
    <AttitudeDirector at={[-.705,1.294,-.829]} read={attitude} reduced={reduced}/>
    <AttitudeDirector at={[.665,1.254,-.838]} read={attitude} reduced={reduced}/>
    <LandingTapes at={[-.413,1.293,-.819]} read={()=>({altitude:altitude(),rate:rate()})}/>
    <DskyConsole at={[.031,1.147,-.746]} read={()=>({
      program:manual?'66':alarm?'63':'00',verb:manual?'06':alarm?'05':'00',noun:manual?'60':alarm?'09':'00',
      rows:alarm?['+01202','','']:manual?[signed(horizontal()),signed(rate()),signed(altitude())]:['','',''],
      warning:alarm?'program':undefined,
    })} reduced={reduced} onInspect={alarm?onAlarmRead:undefined}/>
    <group onClick={alarm&&onAlarmRead ? event=>{event.stopPropagation();onAlarmRead()} : undefined}>
      <Plate at={[.788,1.487,-.788]} size={[.294,.075,.066]} color="#555951" finish="alloy" radius={.012}/>
      <Block at={[.788,1.488,-.751]} size={[.264,.055,.009]} color={alarm?'#945936':'#373d34'} glow={alarm?'#c87336':undefined}/>
      <PanelMark at={[.788,1.487,-.744]} size={[.224,.039]} text="PROGRAM ALARM" ink={alarm?'#ffe1a2':'#aaa995'}/>
    </group>
    <Fittings shape="hex" pieces={[-.833,-.753,-.666,-.573,-.484].map(x=>({at:[x,1.045,-.82],size:[.030,.023,.03],turn:[Math.PI/2,0,0],color:'#a4a08d'}))}/>
    <Fittings pieces={Array.from({length:16},(_,i)=>({at:[.381+(i%8)*.071,1.069-Math.floor(i/8)*.067,-.831],
      size:[.031,.035,.026],color:i%5?'#a3a697':'#ccc8a5'}))}/>
    <PanelMark at={[-.656,.997,-.818]} size={[.452,.027]} text="ENGINE THRUST CONTROL"/>
    <PanelMark at={[.681,.939,-.824]} size={[.464,.025]} text="LANDING RADAR  ·  HEATERS"/>
    <HandController at={[-.708,1.015,-.343]} read={()=>({
      pitch:.28*(Number(controls.current.back)-Number(controls.current.forward)),
      roll:.34*(Number(controls.current.left)-Number(controls.current.right)),
    })}/>
    <HandController at={[.663,1.015,-.346]}/>
    <PanelMark at={[-.708,.974,-.271]} size={[.139,.026]} text="ATT CONTROL" back/>
    {[-1,1].map(side=><group key={side} position={[side*.968,1.544,-.34]} rotation={[0,-side*1.15,0]}>
      <ConsoleFrame at={[0,0,0]} size={[.44,.313,.052]} edges={[.20,.138]}/>
      <PanelMark at={[0,.112,.029]} size={[.383,.045]} text={side===1?'CB PANEL 16  ·  ECS / COMMS':'CB PANEL 11  ·  POWER / RADAR'}/>
      <Fittings shape="hex" pieces={Array.from({length:21},(_,i)=>({at:[(i%7-3)*.053,.052-Math.floor(i/7)*.060,.033],
        size:[.032,.016,.032],turn:[Math.PI/2,0,0],color:'#a8a99b'}))}/>
      <Fittings pieces={Array.from({length:21},(_,i)=>({at:[(i%7-3)*.053,.052-Math.floor(i/7)*.060,.045],
        size:[.022,.023,.029],color:i%4?'#353b35':'#b6ab95'}))}/>
      <Cable points={[[.078,-.125,.027],[.118,-.205,.013],[.089,-.273,-.026],[.036,-.37,-.062]]} color="#746f5d" radius={.013}/>
    </group>)}
    <group position={[.57,.007,-.12]} rotation={[0,-.92,0]} scale={.9} onClick={stage==='check'&&!crewReady?onCrewCheck:undefined}>
      <Astronaut index={1} fictionalMarks={false} surname="Aldrin" equipment="flight" rig={(i,part)=>{joints.current[i]=part}}/>
    </group>
  </>
}

function Columbia() {
  return <group rotation={[.1,0,-Math.PI/2]}>
    <Tube at={[0,0,0]} radius={.64} length={2.2} color="#b9c1c4" finish="alloy"/>
    <Tube at={[0,1.47,0]} radius={.22} end={.65} length={.78} color="#c2c5b9" finish="alloy"/>
    <Tube at={[0,-1.22,0]} radius={.41} end={.47} length={.35} color="#4b5050" finish="alloy"/>
    <Tube at={[0,1.94,0]} radius={.14} length={.19} color="#6d7472" finish="alloy"/>
    {[-1,1].map(side => <Block key={side} at={[side*.64,.407,0]} size={[.053,.93,.113]} color="#7d8490"/>)}
  </group>
}

const surfaceStarts = [[-.2,.6,.6], [-1.62,-.8,-.1]] as const
function SurfaceCrew({ y, x, z, reduced }: { y: number; x: number; z: number; reduced: boolean }) {
  const rigger = useRef<(Group | null)[][]>([[], []])
  const people = useRef<(Group | null)[]>([])
  const routes = useRef(surfaceStarts.map(([x,z,yaw])=>startWalk(x,z,yaw)))
  const elapsed = useRef(0)
  useFrame((_,delta) => {
    if (reduced) return
    const dt = Math.min(delta,.065)
    elapsed.current += dt
    const [lead, partner] = routes.current
    const ready = walkTo(lead,.59,.34,1.47,dt,.69)
    walkTo(partner,-.99,-.49,1.23,dt,.57)
    routes.current.forEach((walk,i)=>{
      const actor = people.current[i]
      if (!actor) return
      actor.position.set(walk.x,Math.abs(Math.sin(walk.phase))*walk.speed*.026,walk.z)
      actor.rotation.y = walk.yaw
      poseCrew(rigger.current[i],walk,elapsed.current,i,false,i===0&&ready)
    })
  })
  return <group position={[x,y,z]} rotation={[0,-.15,0]} scale={.96}>
    {surfaceStarts.map(([px,pz,yaw],index)=><group key={yaw} ref={node=>{people.current[index]=node}} position={[px,0,pz]} rotation={[0,yaw,0]}>
      <Astronaut index={index} surname={index===0?'Armstrong':'Aldrin'} rig={(joint,node)=>{rigger.current[index][joint]=node}} fictionalMarks={false}/>
    </group>)}
    <Tube at={[.97,.105,.62]} radius={.17} length={.21} color="#777b6f" finish="alloy"/>
    <Tube at={[.97,.431,.62]} radius={.025} length={.72} color="#a8a38e"/>
    <Plate at={[.97,.814,.62]} size={[.55,.29,.24]} color="#8d8562" finish="foil"/>
    <Decal at={[.98,.833,.747]} size={[.28,.086]} title="EXPERIMENT" subtitle="APOLLO 11" branded={false}/>
  </group>
}

function FlightView({ stage, flight, controls, view, paused, reduced, onSnapshot, onCrewCheck, onAlarmRead, crewReady, eva, onSurfaceStep, onSampleChoice }: {
  stage: ApolloStage; flight: MutableRefObject<Descent>; controls: MutableRefObject<Inputs>; view: MutableRefObject<{yaw:number;pitch:number}>; paused: boolean; reduced: boolean; onSnapshot: (flight: Descent) => void
  onCrewCheck:()=>void; onAlarmRead?:()=>void; crewReady:boolean
  eva: EvaBeat; onSurfaceStep: () => void; onSampleChoice: (patch: SamplePatch) => void
}) {
  const eagle = useRef<Group>(null)
  const command = useRef<Group>(null)
  const elapsed = useRef(0)
  const evaClock = useRef(0)
  const sent = useRef(0)
  const eye = useMemo(() => new Vector3(), [])
  const target = useMemo(() => new Vector3(), [])
  const offset = useMemo(() => new Vector3(), [])
  useLayoutEffect(() => { evaClock.current = 0 }, [eva])
  useFrame(({ camera, invalidate, size }, delta) => {
    const run = flight.current
    const dt = Math.min(.085, delta)
    if (stage === 'manual' && !paused) {
      for (let rest = dt; rest > .0001; rest -= .016) stepFlight(run, controls.current, Math.min(.016, rest))
      sent.current += dt
      if (sent.current > .11 || run.result) { sent.current = 0; onSnapshot({ ...run }) }
    }
    const interior = stage === 'manual' || stage === 'alarm' || stage==='check'
    const clock = reduced ? 2 : elapsed.current
    if (eagle.current) {
      if (interior) {
        eagle.current.position.set(run.x,run.height,run.z)
        eagle.current.rotation.set(0,Math.PI,0)
      }else if (stage === 'separation') {
        const split = MathUtils.smootherstep(clock, 0, 5.3)
        eagle.current.position.set(-3.5 - split * 3.2, 30 - split * 1.25, -13 - split * 2.4)
        eagle.current.rotation.set(-split*.12, -.61+split*.36, .13+split*.2)
        command.current?.position.set(2.2 + split*2.5, 33 + split*.58, -13)
      } else if (stage === 'approach') {
        const descent = MathUtils.smootherstep(clock,0,6)
        eagle.current.position.set(-3 + descent*.74,19 - 6*descent,-9 - clock*.61)
        eagle.current.rotation.set(.08, -.49 + .26*descent, -.09*descent)
      } else {
        eagle.current.position.set(run.x,apolloGround(run.x,run.z),run.z)
        eagle.current.rotation.set(0,eagleHeading,stage === 'loss' && run.result === 'crashed' ? .34 : 0)
      }
    }
    if (interior) {
      const pilotX = stage==='alarm' ? .018 : stage==='manual' ? -.785 : -.48
      const eyeHeight = stage==='manual' ? 1.845 : 1.72
      camera.position.set(run.x+pilotX, run.height+antaresDimensions.floor+eyeHeight, run.z+(stage==='check'?.87:stage==='alarm'?.65:.18))
      camera.rotation.set((stage==='check'?-.07:stage==='alarm'?-.14:-.183) + MathUtils.clamp(run.vertical*.018,-.08,.034)+(stage==='manual'?view.current.pitch:0),
        stage==='check'?-1.02:MathUtils.clamp(-run.vx*.018,-.09,.09)+(stage==='manual'?view.current.yaw:0),reduced?0:MathUtils.clamp(run.vx*-.018,-.09,.09),'YXZ')
    } else if (stage === 'eva') {
      evaClock.current += dt
      const height = apolloGround(run.x, run.z)
      const portrait = size.height > size.width
      const progress = reduced ? 1 : MathUtils.smootherstep(evaClock.current,0,eva==='step'?stepSeconds:sampleSeconds)
      if (eva === 'footpad') {
        eye.set(2.55 - progress*.24,.95 + progress*.13,ladderPadZ + (portrait ? 3.35 : 2.88))
        target.set(.02,.85,ladderPadZ-.16)
      } else if (eva === 'step') {
        eye.set(2.31 - progress*.22,1.08 + progress*.26,ladderPadZ + (portrait ? 3.35 : 2.88) + progress*.38)
        target.set(.02 + progress*.1,.85 - progress*.19,ladderPadZ-.16 + progress*.75)
      } else if (eva === 'survey') {
        eye.set(-.22,2.55,ladderPadZ + (portrait ? 8.56 : 6.20) - progress*.16)
        target.set(-.22,.48,ladderPadZ+1.91)
      } else {
        eye.set(2.45 - progress*.33,1.54 - progress*.36,ladderPadZ + (portrait ? 5.20 : 4.92))
        target.set(.63,.76 - progress*.11,ladderPadZ+1.98)
      }
      const [eyeX,eyeZ]=atEagle(run.x,run.z,eye.x,eye.z)
      const [viewX,viewZ]=atEagle(run.x,run.z,target.x,target.z)
      camera.position.set(eyeX,height+eye.y,eyeZ)
      camera.lookAt(viewX,height+target.y,viewZ)
    } else {
      const progress = MathUtils.smootherstep(clock,0,6.2)
      const angle = (stage === 'surface' ? 1.1 : .61) + progress*(stage === 'separation' ? .66 : 1.1)
      if (stage === 'separation') target.set(-2*progress,31,-13.4)
      else if (stage === 'approach' && eagle.current) target.copy(eagle.current.position).add(offset.set(0,1.6,0))
      else target.set(run.x+(stage === 'surface' ? 2.68 : 0), apolloGround(run.x, run.z) + 2.14, run.z+.37)
      const range = stage === 'surface' ? 11-progress : 19 - progress * (stage === 'separation' ? 3 : 5)
      eye.copy(target).add(offset.set(Math.sin(angle) * range, stage === 'separation' ? 1.7+progress*2.4 : stage === 'approach' ? 5.8-2*progress : 2.1+progress, Math.cos(angle) * range))
      camera.position.copy(eye)
      camera.lookAt(target)
    }
    if(camera instanceof PerspectiveCamera){
      const fov=stage==='check'?68:stage==='manual'?63:stage==='eva'?size.height>size.width?63:52:57
      if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
    }
    elapsed.current += dt
    if (stage === 'manual' ? !paused : stage === 'eva'
      ? evaClock.current < (reduced ? .12 : Math.max(stepSeconds, sampleSeconds) + .15)
      : elapsed.current < (reduced ? .8 : 7.1)) invalidate()
  })
  const interior=stage==='manual'||stage==='alarm'||stage==='check'
  return <>
    <group ref={eagle}><AntaresVehicle name="EAGLE" interior={interior} cabinProps={<group rotation-y={Math.PI}>
      <EagleCockpit stage={stage} onCrewCheck={onCrewCheck} onAlarmRead={onAlarmRead} crewReady={crewReady} reduced={reduced} flight={flight} controls={controls}/>
    </group>}/></group>
    {stage === 'separation' && <group ref={command}><Columbia/></group>}
    {stage === 'eva' && <ApolloEva x={flight.current.x} z={flight.current.z} beat={eva} reduced={reduced} onStep={onSurfaceStep} onChoose={onSampleChoice}/>}
    {stage === 'surface' && <SurfaceCrew x={flight.current.x + 3.55} y={apolloGround(flight.current.x + 3.55,flight.current.z + .95)} z={flight.current.z + .95} reduced={reduced}/>}
  </>
}

function TouchdownDust({ site }: { site: ReturnType<typeof createEvaSite> }) {
  const position = useRef<BufferAttribute>(null)
  const material = useRef<PointsMaterial>(null)
  const time = useRef(0)
  const particles = useMemo(() => {
    const sample = random(1012)
    return Array.from({ length: 82 }, () => ({ angle: sample() * Math.PI * 2, speed: 1.5 + sample() * 4.2, lift: .2 + sample() * .6 }))
  }, [])
  const buffer = useMemo(() => new Float32Array(particles.length * 3), [particles])
  useFrame((_, dt) => {
    if (!position.current || !material.current || time.current >= 1.7) return
    const elapsed = time.current = Math.min(1.7, time.current + dt)
    for (const [index, particle] of particles.entries()) {
      const radius = .5 + particle.speed * elapsed
      const x = site.landing.x + Math.sin(particle.angle) * radius
      const z = site.landing.z + Math.cos(particle.angle) * radius
      position.current.setXYZ(index, x, site.ground(x, z) + .06 + Math.max(0, particle.lift * elapsed - .8 * elapsed ** 2), z)
    }
    position.current.needsUpdate = true
    material.current.opacity = .6 * (1 - elapsed / 1.7) ** 2
  })
  return <points frustumCulled={false}>
    <bufferGeometry><bufferAttribute ref={position} attach="attributes-position" args={[buffer, 3]}/></bufferGeometry>
    <pointsMaterial ref={material} color="#b5a68e" size={.11} transparent opacity={0} depthWrite={false}/>
  </points>
}

export default function ApolloScene({ storyQuality, storyTouchdown, ...props }: Parameters<typeof FlightView>[0] & {
  storyQuality?: GraphicsQuality; storyTouchdown?: TouchdownCoordinates
}) {
  const site = useMemo(() => storyTouchdown && createEvaSite(storyTouchdown), [storyTouchdown])
  const dpr = storyQuality === 'low' ? 1 : storyQuality === 'medium' ? 1.35 : 1.6
  return <Canvas dpr={[1, dpr]} shadows={storyQuality !== 'low'} frameloop="demand" camera={{ fov: 57, near: .07, far: 340 }} gl={{ powerPreference: 'high-performance' }}>
    {site && storyQuality ? <>
      <StoryLunarTerrain site={site} quality={storyQuality}/>
      {!props.reduced && storyQuality !== 'low' && <TouchdownDust site={site}/>}
    </> : <>
      <color attach="background" args={['#02050b']} />
      <hemisphereLight args={['#bbcadf', '#73675a', 1.12]} />
      <directionalLight position={[38, 28, -52]} intensity={2.7} color="#ffe7bf" castShadow shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-28} shadow-camera-right={28} shadow-camera-top={31} shadow-camera-bottom={-31} shadow-normalBias={.045} />
      <Stars radius={165} depth={15} count={750} factor={2.2} fade speed={0} />
      <LandingSite />
    </>}
    <FlightView key={props.stage} {...props} />
  </Canvas>
}
