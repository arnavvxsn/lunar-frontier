import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import type { MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Stars, useTexture } from '@react-three/drei'
import { Color, MathUtils, Object3D, PerspectiveCamera, PlaneGeometry, Vector3 } from 'three'
import type { BufferAttribute, Group, InstancedMesh, PointsMaterial } from 'three'
import { Astronaut, Decal, Plate, Tube } from '../outpost/models'
import { poseCrew, startWalk, walkTo } from '../outpost/crewMotion'
import { random, regolithMaps } from '../outpost/materials'
import { AntaresVehicle } from '../campaign/antares/AntaresVehicle'
import type { LunarFlightDeckState } from '../campaign/antares/LunarModuleDeck'
import { antaresDimensions } from '../campaign/antares/layout'
import { CommandModule, ServiceModule } from '../campaign/command/Spacecraft'
import { apolloGround, defaultLandingTarget, flightGround, landingPlans, stepFlight } from './flight'
import type { Descent, Inputs } from './flight'
import ApolloEva from './ApolloEva'
import { atEagle, eagleHeading, ladderPadZ, sampleSeconds, stepSeconds } from './surface'
import type { EvaBeat, SamplePatch } from './surface'
import { createEvaSite } from './story/evaSite'
import { expeditions } from './story/ExpeditionCatalog'
import { StoryLunarTerrain } from './story/StoryLunarTerrain'
import { LunarSky } from './story/LunarSky'
import { landingSun, solarDirection } from './story/lunarLighting'
import type { GraphicsQuality, LandingSite as TouchdownCoordinates } from './story/progress'
import { AstronautCharacter } from './story/AstronautCharacter'
import { landingChecks } from './landingMissions'
import type { ApolloLandingMission, ApolloLandingNumber } from './landingMissions'
import earthMap from '../campaign/command/textures/earth.jpg'

export type ApolloStage = 'separation' | 'check' | 'approach' | 'alarm' | 'manual' | 'touchdown' | 'eva' | 'surface' | 'loss'
useTexture.preload(earthMap)

function LandingSite({ mission }: { mission: ApolloLandingNumber }) {
  const rocks = useRef<InstancedMesh>(null)
  const count = 180
  const maps = useMemo(() => regolithMaps(), [])
  useEffect(() => () => { maps.diffuse.dispose(); maps.relief.dispose() }, [maps])
  const surface = useMemo(() => {
    const mesh = new PlaneGeometry(422, 405, 174, 174).rotateX(-Math.PI / 2).translate(0, 0, -106)
    const horizon = createEvaSite(defaultLandingTarget(mission), mission === 11 ? undefined : expeditions[mission])
    const points = mesh.attributes.position
    const color = new Float32Array(points.count * 3)
    const fill = new Color()
    const next = random(193)
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i), z = points.getZ(i)
      const flightHeight = flightGround(x, z, mission)
      const edge = Math.max(Math.abs(x) - 67, z - 48, -117 - z)
      const outsideFlight = MathUtils.smoothstep(edge, 0, 28)
      points.setY(i,outsideFlight ? MathUtils.lerp(flightHeight,horizon.ground(x,z),outsideFlight) : flightHeight)
      const tint = .46 + .050 * Math.sin(x * .14 + z * .08) + next() * .072
      fill.setRGB(tint * 1.03, tint * 1.01, tint).toArray(color, i * 3)
    }
    mesh.computeVertexNormals()
    return { mesh, color }
  }, [mission])
  useEffect(() => () => surface.mesh.dispose(), [surface])
  useLayoutEffect(() => {
    if (!rocks.current) return
    const object = new Object3D(), next = random(700 + mission), color = new Color()
    const hazard = landingPlans[mission].hazard
    const target = defaultLandingTarget(mission)
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4, distance = 3 + next() * (i < 86 ? 20 : 82)
      const x = hazard.x + Math.cos(angle) * distance, z = hazard.z + Math.sin(angle) * distance
      const clear = Math.hypot((x-target.x)/(target.radius+.9),(z-target.z)/(target.depth+.9)) < 1
      const size = clear ? .05 : .15 + next() ** 2 * (i < 86 ? 2.55 : .77)
      object.position.set(x, flightGround(x, z, mission) + size * .33, z)
      object.scale.set(size * 1.29, size * .85, size)
      object.rotation.set(.5, next() * 6.28, .4)
      object.updateMatrix()
      rocks.current.setMatrixAt(i, object.matrix)
      rocks.current.setColorAt(i, color.set(i % 2 ? '#8a867d' : '#a6a195'))
    }
    rocks.current.instanceMatrix.needsUpdate = true
    if (rocks.current.instanceColor) rocks.current.instanceColor.needsUpdate = true
    rocks.current.computeBoundingSphere()
  }, [mission])

  return <>
    <mesh geometry={surface.mesh} receiveShadow>
      <bufferAttribute attach="geometry-attributes-color" args={[surface.color, 3]} />
      <meshStandardMaterial map={maps.diffuse} bumpMap={maps.relief} bumpScale={.036} color={landingPlans[mission].color} vertexColors roughness={1} />
    </mesh>
    <instancedMesh ref={rocks} args={[undefined, undefined, count]} castShadow><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial roughness={1} /></instancedMesh>
  </>
}

function landingDeck({ stage, mission, guidanceIndex, onAlarmRead, onEngineStop, crewReady, reduced, flight, controls }: {
  stage: ApolloStage; mission: ApolloLandingMission; guidanceIndex: number; onAlarmRead?: () => void; onEngineStop?: () => void
  crewReady: boolean; reduced: boolean; flight: MutableRefObject<Descent>; controls: MutableRefObject<Inputs>
}): LunarFlightDeckState {
  const alarm = stage === 'alarm'
  const manual = stage === 'manual'
  const guidance = landingChecks[mission.number][guidanceIndex]
  const inspecting = alarm || stage === 'check' && crewReady && guidance?.beforeIgnition
  const warning = alarm && mission.number === 11
  const horizontal = () => Math.hypot(flight.current.vx,flight.current.vz)*3.281
  const altitude = () => {
    const run = flight.current
    return Math.max(0,Math.round((run.height-flightGround(run.x,run.z,mission.number))*3.281))
  }
  const rate = () => Math.round(flight.current.vertical*3.281*10)/10
  const signed = (value: number) => `${value<0?'-':'+'}${String(Math.abs(Math.round(value))).padStart(5,'0')}`
  return {
    mode: 'descent', reduced, warning,
    guidance: inspecting ? guidance?.code : undefined, onGuidance: inspecting ? onAlarmRead : undefined,
    onEngineStop: manual ? onEngineStop : undefined,
    landingContact: () => flight.current.contact && !flight.current.engineOff,
    attitude: () => ({ pitch:flight.current.vz*.022,roll:flight.current.vx*.025 }),
    tapes: () => ({ altitude:altitude(),rate:rate() }),
    stick: () => ({
      pitch:.28*(Number(controls.current.back)-Number(controls.current.forward)),
      roll:.34*(Number(controls.current.left)-Number(controls.current.right)),
    }),
    dsky: () => ({
      program:manual?'66':alarm?'63':'00',verb:manual?'06':warning?'05':'00',noun:manual?'60':warning?'09':'00',
      rows:warning?['+01202','','']:manual?[signed(horizontal()),signed(rate()),signed(altitude())]:alarm?[signed(altitude()),signed(rate()),'']:['','',''],
      warning:warning?'program':undefined,
    }),
  }
}

function LandingCrew({ stage, mission, onCrewCheck, crewReady, reduced }: {
  stage: ApolloStage; mission: ApolloLandingMission; onCrewCheck: () => void; crewReady: boolean; reduced: boolean
}) {
  const crew = useRef<Group>(null)
  const warning = stage === 'alarm' && mission.number === 11
  const crewFacing = stage === 'check' && !crewReady ? -1.14 : -Math.PI + .05
  useFrame((_,dt) => {
    if (crew.current) crew.current.rotation.y = reduced ? crewFacing : MathUtils.damp(crew.current.rotation.y, crewFacing, 4.2, dt)
  })
  return <>
    <pointLight position={[-.61,2.23,.22]} color="#fff0ca" intensity={2.05} distance={3.04}/>
    <pointLight position={[.65,1.84,.36]} color={warning?'#edac84':'#d2dff0'} intensity={2.1} distance={2.81}/>
    <pointLight position={[.04,2.27,.64]} color="#f0ebd0" intensity={1.18} distance={2.65}/>
    <group ref={crew} position={[antaresDimensions.flightStationSpacing/2,.046,-.09]}
      rotation-y={crewFacing} onClick={stage==='check'&&!crewReady?onCrewCheck:undefined}>
      <Suspense fallback={null}>
        <AstronautCharacter variant="aldrin" name={mission.pilot} motion={stage==='alarm'?'reach':'idle'} lunar={false}/>
      </Suspense>
    </group>
  </>
}

function OrbitalCommandModule({ mission }: { mission: ApolloLandingMission }) {
  return <group rotation={[.08,-.03,-Math.PI/2]}>
    <CommandModule name={mission.commandModule} code={`APOLLO ${mission.number}`} mission={mission.number}/>
    <ServiceModule mission={mission.number} bayOpen sounder={mission.number === 17}/>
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

function FlightView({ stage, mission, guidanceIndex, flight, controls, view, paused, reduced, onSnapshot, onCrewCheck, onAlarmRead, onEngineStop, crewReady, eva, onSurfaceStep, onSampleChoice }: {
  stage: ApolloStage; flight: MutableRefObject<Descent>; controls: MutableRefObject<Inputs>; view: MutableRefObject<{yaw:number;pitch:number}>; paused: boolean; reduced: boolean; onSnapshot: (flight: Descent) => void
  onCrewCheck:()=>void; onAlarmRead?:()=>void; onEngineStop?:()=>void; crewReady:boolean
  mission: ApolloLandingMission; guidanceIndex: number
  eva: EvaBeat; onSurfaceStep: () => void; onSampleChoice: (patch: SamplePatch) => void
}) {
  const eagle = useRef<Group>(null)
  const command = useRef<Group>(null)
  const elapsed = useRef(0)
  const evaClock = useRef(0)
  const sent = useRef(0)
  const consoleBlend = useRef(0)
  const eye = useMemo(() => new Vector3(), [])
  const target = useMemo(() => new Vector3(), [])
  const offset = useMemo(() => new Vector3(), [])
  const pilotEye = useMemo(() => new Vector3(), [])
  useLayoutEffect(() => { evaClock.current = 0 }, [eva])
  useFrame(({ camera, invalidate, size }, delta) => {
    const run = flight.current
    const dt = Math.min(.085, delta)
    if (stage === 'manual' && !paused) {
      for (let rest = dt; rest > .0001; rest -= .016) stepFlight(run, controls.current, Math.min(.016, rest), mission.number)
      sent.current += dt
      if (sent.current > .11 || run.result) { sent.current = 0; onSnapshot({ ...run }) }
    }
    const interior = stage === 'manual' || stage === 'alarm' || stage==='check'
    const clock = reduced ? 2 : elapsed.current
    if (eagle.current) {
      if (interior) {
        eagle.current.position.set(run.x,run.height,run.z)
        const pitch = stage === 'manual' ? MathUtils.clamp(run.vz * -.022, -.12, .12) : 0
        const roll = stage === 'manual' ? MathUtils.clamp(run.vx * .025, -.10, .10) : 0
        eagle.current.rotation.set(pitch,Math.PI,roll,'YXZ')
      }else if (stage === 'separation') {
        const split = MathUtils.smootherstep(clock, 0, 5.3)
        eagle.current.position.set(-3.5 - split * 3.2, 30 - split * 1.25, -13 - split * 2.4)
        eagle.current.rotation.set(-split*.12, -.61+split*.36, .13+split*.2)
        command.current?.position.set(4.8 + split*3.9, 34.1 + split*.64, -13.5)
      } else if (stage === 'approach') {
        const descent = MathUtils.smootherstep(clock,0,6)
        const [startX, startZ] = landingPlans[mission.number].start
        eagle.current.position.set(startX - 3 + descent*.74,19 - 6*descent,startZ - 9 - clock*.61)
        eagle.current.rotation.set(.08, -.49 + .26*descent, -.09*descent)
      } else {
        eagle.current.position.set(run.x,apolloGround(run.x,run.z),run.z)
        eagle.current.rotation.set(0,eagleHeading,stage === 'loss' && run.result === 'crashed' ? .34 : 0)
      }
    }
    if (interior) {
      const preIgnition = stage==='check' && crewReady && landingChecks[mission.number][guidanceIndex]?.beforeIgnition
      const consoleTarget = preIgnition ? 1 : 0
      consoleBlend.current = reduced ? consoleTarget : MathUtils.damp(consoleBlend.current, consoleTarget, 5.6, dt)
      if (Math.abs(consoleBlend.current-consoleTarget)>.002) invalidate()
      const consoleTurn = consoleBlend.current
      const pilotX = stage==='alarm' ? .018 : stage==='manual' ? -.743 : MathUtils.lerp(-.47,.018,consoleTurn)
      const eyeHeight = stage==='manual' ? 1.973 : 1.67
      if (stage === 'manual' && eagle.current) {
        pilotEye.set(-pilotX, antaresDimensions.floor + eyeHeight, .28)
        camera.position.copy(eagle.current.localToWorld(pilotEye))
        camera.rotation.set(-.145 + view.current.pitch, Math.PI + .045 + view.current.yaw, 0, 'YXZ')
        camera.quaternion.premultiply(eagle.current.quaternion)
      } else {
        camera.position.set(run.x+pilotX, run.height+antaresDimensions.floor+eyeHeight, run.z+(stage==='check'?MathUtils.lerp(.91,.65,consoleTurn):.65))
        camera.rotation.set(stage==='check'?MathUtils.lerp(-.105,-.19,consoleTurn):-.19,
          stage==='check'?MathUtils.lerp(-1.01,0,consoleTurn):0,0,'YXZ')
      }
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
      if (stage === 'separation') target.set(1.5-2.5*progress,31.8,-13.4)
      else if (stage === 'approach' && eagle.current) target.copy(eagle.current.position).add(offset.set(0,1.6,0))
      else target.set(run.x+(stage === 'surface' ? 2.68 : 0), apolloGround(run.x, run.z) + 2.14, run.z+.37)
      const range = stage === 'surface' ? 11-progress : stage === 'separation' ? 24 - progress * 4 : 19 - progress * 5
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
  }, -1)
  const interior=stage==='manual'||stage==='alarm'||stage==='check'
  const flightDeck=landingDeck({ stage, mission, guidanceIndex, onAlarmRead, onEngineStop, crewReady, reduced, flight, controls })
  return <>
    <group ref={eagle}><AntaresVehicle name={mission.lunarModule.toUpperCase()} mission={mission.number} interior={interior} egress={false} flightDeck={flightDeck}
      cabinProps={<group rotation-y={Math.PI}>
      <LandingCrew stage={stage} mission={mission} onCrewCheck={onCrewCheck} crewReady={crewReady} reduced={reduced}/>
    </group>}/></group>
    {stage === 'separation' && <group ref={command}><OrbitalCommandModule mission={mission}/></group>}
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
  const mission = props.mission.number
  const site = useMemo(() => storyTouchdown && createEvaSite(storyTouchdown, mission === 11 ? undefined : expeditions[mission]), [storyTouchdown,mission])
  const sun = useMemo(() => solarDirection(landingSun[mission]).multiplyScalar(120), [mission])
  const dpr = storyQuality === 'low' ? 1 : storyQuality === 'medium' ? 1.35 : 1.6
  return <Canvas dpr={[1, dpr]} shadows={storyQuality !== 'low'} frameloop="demand" camera={{ fov: 57, near: .07, far: site ? 700 : 450 }} gl={{ powerPreference: 'high-performance' }}>
    {site && storyQuality ? <>
      <Suspense fallback={<LandingSite mission={mission}/>}>
        <StoryLunarTerrain site={site} quality={storyQuality}/>
      </Suspense>
      {!props.reduced && storyQuality !== 'low' && <TouchdownDust site={site}/>}
    </> : <>
      <color attach="background" args={['#010102']} />
      <hemisphereLight args={['#d4d5ce', '#73675a', 1.02]} />
      <directionalLight position={sun} intensity={3.15} color="#fff6e5" castShadow shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-28} shadow-camera-right={28} shadow-camera-top={31} shadow-camera-bottom={-31} shadow-normalBias={.045} />
      {props.stage === 'separation' ? <Stars radius={365} depth={15} count={620} factor={1.25} fade speed={0}/> :
        <Suspense fallback={null}><LunarSky mission={mission}/></Suspense>}
      <LandingSite mission={props.mission.number}/>
    </>}
    <FlightView key={props.stage} {...props} />
  </Canvas>
}
