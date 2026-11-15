import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { AdditiveBlending, BackSide, BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, MathUtils, PerspectiveCamera, SRGBColorSpace, Vector2, Vector3 } from 'three'
import type { Group, LineBasicMaterial, PointLight, PointsMaterial, ShaderMaterial, Sprite } from 'three'
import { AntaresVehicle } from '../../campaign/antares/AntaresVehicle'
import { antaresDimensions } from '../../campaign/antares/layout'
import { Exhaust, FlightLight, SpaceBackdrop } from '../../campaign/command/Environments'
import { SaturnExterior } from '../../campaign/command/FlightAssets'
import { CommandModule, ServiceModule, serviceNozzleY } from '../../campaign/command/Spacecraft'
import earthMap from '../../campaign/command/textures/earth.jpg'
import { lunarReflection, random } from '../../outpost/materials'
import { Plate, Tube } from '../../outpost/models'
import { landingZone } from '../flight'
import { eagleHeading } from '../surface'
import { EagleStage, LaunchSite, MainParachutes, Ocean, RecoveryCarrier, RecoveryHelicopter, SplashSpray, WakeLines, cinemaLmDockY } from './CinemaModels'
import { cinemaFlights } from './CinemaTimeline'
import type { CinemaMission, CinemaQuality, CinemaShot } from './CinemaTimeline'
import { AstronautCharacter } from './AstronautCharacter'
import { LaserReflector } from './EvaEquipment'
import { createEvaSite } from './evaSite'
import { StoryLunarTerrain } from './StoryLunarTerrain'
import { expeditions } from './ExpeditionCatalog'
import { ExpeditionArtifacts } from './ExpeditionWorld'

type Landing = { x: number; z: number }
type WorldOptions = {
  shot: CinemaShot
  mission: CinemaMission
  reduced: boolean
  quality: CinemaQuality
  landing?: Landing
  paused: boolean
  onReady: () => void
  ascentArmSet?: boolean
}

const halfPi = Math.PI / 2
const cabinUp = new Vector3(0, 1, 0)
const ascentSun: Partial<Record<CinemaMission, { azimuth: number; elevation: number }>> = {
  11: { azimuth: 88.9, elevation: 21.7 }, 12: { azimuth: 90.4, elevation: 21.1 },
  14: { azimuth: 88.3, elevation: 27.3 }, 15: { azimuth: 115.3, elevation: 41.4 },
  16: { azimuth: 76.6, elevation: 50 }, 17: { azimuth: 115.1, elevation: 47.8 },
}

function SkyDome({ shade }: { shade: 'launch' | 'predawn' | 'storm' | 'night' }) {
  const palette = useMemo(() => {
    const colors = {
      launch: ['#8fa9bb', '#1b4b7d', '#efd9af', '#beced2'],
      predawn: ['#516f8c', '#1c334f', '#edbb88', '#9aaab9'],
      storm: ['#6f7d8a', '#2b3849', '#c1a9a0', '#949ca4'],
      night: ['#0d1d31', '#020610', '#344468', '#303c53'],
    }[shade].map(color => new Color(color))
    return { lower: { value: colors[0] }, upper: { value: colors[1] }, halo: { value: colors[2] }, cloud: { value: colors[3] } }
  }, [shade])
  return <mesh renderOrder={-1}>
    <sphereGeometry args={[1350, 40, 26]} />
    <shaderMaterial uniforms={palette} side={BackSide} depthWrite={false}
      vertexShader={`
        varying vec3 view;
        void main(){
          view=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`}
      fragmentShader={`
        uniform vec3 lower, upper, halo, cloud;
        varying vec3 view;
        float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float cloudNoise(vec2 p){
          vec2 i=floor(p), f=fract(p);
          vec2 u=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),
            mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);
        }
        void main() {
          vec3 v=normalize(view);
          vec2 p=v.xz/(max(.035,v.y)+.14);
          float height=smoothstep(-.075,.76,v.y);
          float sunlight=pow(max(0.,dot(v,normalize(vec3(-.82,.17,-.4)))),10.);
          float haze=cloudNoise(p*2.1)*.52+cloudNoise(p*4.3)*.24+cloudNoise(p*8.7)*.11;
          float cover=smoothstep(.49,.75,haze)*smoothstep(-.03,.27,v.y)*.33;
          vec3 sky=mix(lower,upper,height);
          sky=mix(sky,halo,sunlight*.52);
          sky=mix(sky,cloud,cover);
          gl_FragColor=vec4(sky,1.);
          #include <colorspace_fragment>
        }`}
    />
  </mesh>
}

function PadFloodlights() {
  return <>
    <pointLight position={[-34, 17, 17]} color="#759cdb" distance={200} intensity={4800} />
    <pointLight position={[23, 9.5, 15]} color="#e1e8e7" distance={155} intensity={6100} />
    <directionalLight position={[40, -13, 61]} intensity={1.42} color="#e8eee8" />
  </>
}

function StormDischarge({ time, reduced }: { time: { current: number }; reduced: boolean }) {
  const materials = useRef<(LineBasicMaterial | null)[]>([])
  const light = useRef<PointLight>(null)
  const bolts = useMemo(() => {
    const generate = (start: Vector3, end: Vector3, seed: number) => {
      const rng = random(seed)
      const nodes = Array.from({ length: 14 }, (_, index) => {
        const u = index / 13
        const point = new Vector3().lerpVectors(start, end, u)
        const amplitude = 17 * Math.sin(u * Math.PI)
        return point.add(new Vector3((rng() - .5) * amplitude, 0, (rng() - .5) * amplitude * .58))
      })
      const vertices: number[] = []
      for (let index = 1; index < nodes.length; index++) {
        vertices.push(...nodes[index - 1].toArray(), ...nodes[index].toArray())
        if (index % 3 !== 1 || index === nodes.length - 1) continue
        const fork = nodes[index].clone().add(new Vector3(17 - 34 * rng(), -12 - rng() * 9, 14 * rng() - 7))
        const tip = fork.clone().add(new Vector3(8 - 16 * rng(), -8, rng() * 5))
        vertices.push(...nodes[index].toArray(), ...fork.toArray(), ...fork.toArray(), ...tip.toArray())
      }
      return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(vertices, 3))
    }
    return [
      generate(new Vector3(-63, 172, -19), new Vector3(.16, 92, .2), 718),
      generate(new Vector3(67, 205, -17), new Vector3(-1.4, 131.3, .12), 1211),
    ]
  }, [])
  useEffect(() => () => bolts.forEach(bolt => bolt.dispose()), [bolts])
  useFrame(() => {
    const timeAt = time.current
    let amount = 0
    materials.current.forEach((material, index) => {
      if (!material) return
      const at = 2.55 + index * 1.83
      const flash = reduced ? (index === 0 ? .58 : 0) : Math.exp(-(((timeAt - at) / .14) ** 2))
      material.opacity = flash * .91
      amount += flash
    })
    if (light.current) light.current.intensity = amount * 6800
  })
  return <>
    <pointLight ref={light} position={[-5, 87, 7]} color="#b2c3ff" intensity={0} distance={94} />
    {bolts.map((bolt, index) => <lineSegments key={index} geometry={bolt}>
      <lineBasicMaterial ref={material => { materials.current[index] = material }}
        color="#dcf4ff" transparent opacity={0} depthWrite={false} blending={AdditiveBlending} />
    </lineSegments>)}
  </>
}

function OxygenVent({ time, reduced }: { time: { current: number }; reduced: boolean }) {
  const material = useRef<PointsMaterial>(null)
  const [geometry, particles] = useMemo(() => {
    const rng = random(1304)
    const sparks = Array.from({ length: 120 }, () => [rng(), 1.12 + rng() * 2.7, rng() - .5, rng() - .5])
    return [
      new BufferGeometry().setAttribute('position', new Float32BufferAttribute(new Float32Array(sparks.length * 3), 3)), sparks,
    ] as const
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  useFrame(() => {
    const t = reduced ? 2.85 : time.current
    const coordinates = geometry.getAttribute('position')
    particles.forEach(([delay, speed, spreadX, spreadY], index) => {
      const age = (t * .38 + delay) % 1
      coordinates.setXYZ(index, spreadX * (age * 3 + .19), -3.45 - age * .51 + spreadY * age * 2.4, -1.65 - age * speed)
    })
    coordinates.needsUpdate = true
    if (material.current) material.current.opacity = .51 + .17 * Math.sin(t * 3)
  })
  return <points geometry={geometry} frustumCulled={false}>
    <pointsMaterial ref={material} color="#c9d1d7" size={.04} transparent opacity={.44} depthWrite={false} />
  </points>
}

// Centers of the five F-1 bell openings after the Saturn glTF's scene transform.
const motorPositions = [[-.02, .035], [-3.76, -2.685], [2.674, -3.667], [3.697, 2.728], [-2.712, 3.719]]
function LaunchPlumes({ time, reduced }: { time: { current: number }; reduced: boolean }) {
  const materials = useRef<(ShaderMaterial | null)[]>([])
  const material = <shaderMaterial side={DoubleSide} transparent blending={AdditiveBlending} depthWrite={false}
    vertexShader={`
      uniform float time;
      varying vec2 vUv;
      void main(){
        vUv=uv;
        vec3 p=position;
        float j=(1.-uv.y)*(1.-uv.y);
        p.x+=sin(uv.y*27.+time*18.+p.z)*j*.59;
        p.z+=cos(uv.y*16.+time*21.+p.x)*j*.67;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`}
    fragmentShader={`
      uniform float time;
      varying vec2 vUv;
      void main(){
        float core=pow(vUv.y,.9);
        float streak=.84 + .16*cos(vUv.x*55.+time*31.+vUv.y*12.);
        float swirls=.72 + .28*sin(vUv.y*39.+time*35.-vUv.x*22.);
        float ignition=smoothstep(.7,1.38,time);
        vec3 warm=mix(vec3(.83,.09,.006),vec3(1.82,.58,.074),smoothstep(.16,.82,core));
        vec3 base=mix(warm,vec3(2.9,2.25,1.32),smoothstep(.73,1.,core));
        gl_FragColor=vec4(base,smoothstep(.08,.53,vUv.y)*swirls*streak*ignition*.91);
        #include <colorspace_fragment>
      }`}
  />
  useFrame(() => {
    const elapsed = reduced ? 2.8 : time.current
    for (const flame of materials.current) {
      if (flame) flame.uniforms.time.value = elapsed
    }
  })
  return <group>
    <pointLight position={[0, -5, 0]} color="#ffaf66" intensity={11300} distance={96} />
    {motorPositions.map(([x, z], i) => {
      const length = 23 + i % 2 * 2.7
      return <mesh key={x} position={[x, .01 - length / 2, z]} renderOrder={4}>
        <cylinderGeometry args={[1.74, 3.1, length, 24, 16, true]} />
        <shaderMaterial {...material.props} ref={flame => { materials.current[i] = flame }}
          uniforms={{ time: { value: 0 } }} />
      </mesh>
    })}
  </group>
}

function makeVapor() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const context = canvas.getContext('2d')
  if (context) {
    const rng = random(449)
    for (let i = 0; i < 76; i++) {
      const a = rng() * Math.PI * 2, r = rng() ** .69 * 43
      const x = 64 + Math.sin(a) * r, y = 64 + Math.cos(a) * r
      const glow = context.createRadialGradient(x, y, 1, x, y, 8 + rng() * 24)
      glow.addColorStop(0, 'rgba(255,255,255,.28)')
      glow.addColorStop(.44, 'rgba(255,255,255,.20)')
      glow.addColorStop(1, 'rgba(255,255,255,0)')
      context.fillStyle = glow
      context.fillRect(0, 0, 128, 128)
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

function VaporBank({ time, style, quality, reduced }: {
  time: { current: number }
  style: 'launch' | 'lunar'
  quality: CinemaQuality
  reduced: boolean
}) {
  const collection = useRef<(Sprite | null)[]>([])
  const lunar = style === 'lunar'
  const texture = useMemo(() => makeVapor(), [])
  const seeds = useMemo(() => {
    const rng = random(44923)
    const count = quality === 'high' ? 66 : quality === 'medium' ? 41 : 23
    return Array.from({ length: lunar ? Math.round(count * .45) : count }, () => ({
      angle: rng() * Math.PI * 2, speed: .28 + rng() * .85, interval: rng() ** 1.4, size: .47 + rng() * 1.1,
      turning: 2 * rng() - 1,
    }))
  }, [lunar, quality])
  useEffect(() => () => texture.dispose(), [texture])
  useFrame(() => {
    const t = reduced ? 3.85 : time.current
    seeds.forEach(({ angle, speed, interval, size, turning }, i) => {
      const puff = collection.current[i]
      if (!puff) return
      const elapsed = Math.max(0, t - (lunar ? 1.05 + interval : interval * 4.84))
      const spread = lunar ? .25 + elapsed * 3.6 * speed : 1.8 + elapsed * 6.9 * speed
      const y = lunar ? .17 + .3 * Math.sin(elapsed * .71) : -.9 + elapsed * elapsed * speed * .56
      puff.position.set(spread * Math.cos(angle), y, spread * Math.sin(angle))
      const scale = size * (lunar ? 1.3 + elapsed * 1.28 : 5.9 + elapsed * 4.1)
      puff.scale.set(scale, scale * (lunar ? .34 : .76), 1)
      puff.material.rotation = turning * elapsed * .31
      puff.material.opacity = .63 * Math.min(1, elapsed * 2.2) * Math.exp(-elapsed * (lunar ? .68 : .29)) * (.8 + speed * .11)
    })
  })
  return <group>
    {seeds.map((_, i) => <sprite key={i} ref={sprite => { collection.current[i] = sprite }}>
      <spriteMaterial map={texture} color={lunar ? '#ab9a83' : i % 7 ? '#e4ded0' : '#f8b972'} transparent opacity={0} depthWrite={false} />
    </sprite>)}
  </group>
}

function DepartureSite({ landing, quality, mission, flyover = false }: { landing?: Landing; quality: CinemaQuality; mission: CinemaMission; flyover?: boolean }) {
  const x = landing?.x ?? landingZone.x, z = landing?.z ?? landingZone.z
  const expedition = mission === 11 || mission === 13 ? undefined : expeditions[mission]
  const site = useMemo(() => createEvaSite({ x, z }, expedition), [x, z, expedition])
  return <group position={[-x, -site.elevation, -z]}>
    <StoryLunarTerrain site={site} quality={quality} sun={flyover ? undefined : ascentSun[mission]} castShadows={!flyover} />
    {!flyover && mission === 11 && <group position={site.reflector}><LaserReflector level={0} aim={0} locked /></group>}
    {!flyover && expedition && <ExpeditionArtifacts site={site} expedition={expedition} />}
  </group>
}

function SpentStage() {
  return <>
    <Tube at={[0, -7.66, 0]} radius={3.30} length={10.7} color="#e2ded0" finish="alloy" />
    <Tube at={[0, -2.1, 0]} radius={3.32} end={3.18} length={.42} color="#c5c6b9" finish="alloy" />
    <Tube at={[0, -13.42, 0]} radius={.83} end={1.12} length={1.65} color="#66635e" finish="alloy" />
    <Tube at={[0, -14.26, 0]} radius={1.13} length={.085} color="#383d3d" />
    {[0, 1, 2, 3, 4, 5, 6, 7].map(index => <group key={index} rotation-y={index * Math.PI / 4}>
      <Plate at={[0, -11.5, 3.3]} size={[.13, 2.92, .097]} color="#747e80" finish="alloy" />
      <Plate at={[0, -3.7, 3.304]} size={[.45, .83, .055]} color={index % 2 ? '#e5e2d8' : '#32332c'} finish="paint" />
    </group>)}
  </>
}

function EntryEarth() {
  const map = useTexture(earthMap)
  return <group position={[-9.1, -25.1, -23.2]}>
    <mesh rotation={[.49, 2.7, -.26]}>
      <sphereGeometry args={[28, 96, 68]} />
      <meshStandardMaterial map={map} emissiveMap={map} emissive="#abc9ee" emissiveIntensity={.15} roughness={.9} />
    </mesh>
    <mesh>
      <sphereGeometry args={[28.50, 72, 42]} />
      <shaderMaterial transparent depthWrite={false} blending={AdditiveBlending}
        vertexShader={`
          varying vec3 normalV, eye;
          void main(){
            vec4 p=modelViewMatrix*vec4(position,1.);
            normalV=normalize(normalMatrix*normal);
            eye=normalize(-p.xyz);
            gl_Position=projectionMatrix*p;
          }`}
        fragmentShader={`
          varying vec3 normalV, eye;
          void main(){
            float edge=pow(1.-max(0.,dot(normalize(normalV),normalize(eye))),3.0);
            gl_FragColor=vec4(.24,.44,.83,edge*.40);
          }`}
      />
    </mesh>
  </group>
}

function EntrySheath({ time, reduced }: { time: { current: number }; reduced: boolean }) {
  const plasma = useRef<ShaderMaterial>(null)
  useFrame(() => { if (plasma.current) plasma.current.uniforms.time.value = reduced ? 1.75 : time.current })
  return <mesh position={[0, 1.88, 0]} scale={[1, 1.77, 1]}>
    <sphereGeometry args={[2.01, 48, 28, 0, Math.PI * 2, Math.PI * .19, Math.PI * .70]} />
    <shaderMaterial ref={plasma} uniforms={{ time: { value: 0 } }} side={DoubleSide}
      transparent depthWrite={false} blending={AdditiveBlending}
      vertexShader={`
        varying vec2 flow;
        varying vec3 n, eye;
        void main(){
          flow=uv;
          vec4 p=modelViewMatrix*vec4(position,1.);
          n=normalize(normalMatrix*normal);
          eye=normalize(-p.xyz);
          gl_Position=projectionMatrix*p;
        }`}
      fragmentShader={`
        uniform float time;
        varying vec2 flow;
        varying vec3 n, eye;
        void main(){
          float limb=pow(1.-abs(dot(normalize(eye),normalize(n))),2.55);
          float phase=flow.y*37.-time*15.+sin(flow.x*51.+time*2.);
          float grain=.56+.23*sin(phase)+.21*sin(phase*.59+flow.x*83.);
          float visible=smoothstep(0.,.16,flow.y)*(1.-smoothstep(.60,1.,flow.y));
          vec3 heat=mix(vec3(.58,.05,.008),vec3(1.30,.45,.09),grain);
          gl_FragColor=vec4(heat,limb*grain*visible*.76);
          #include <colorspace_fragment>
        }`}
    />
  </mesh>
}

function Placements({ shot, mission, quality, reduced, landing, paused, onReady, ascentArmSet }: WorldOptions) {
  const time = useRef(0)
  const lead = useRef<Group>(null)
  const second = useRef<Group>(null)
  const third = useRef<Group>(null)
  const eye = useMemo(() => new Vector3(), [])
  const focus = useMemo(() => new Vector3(), [])
  const dimensions = useMemo(() => new Vector2(), [])
  const padScene = shot === 'pad' || shot === 'lift' || shot === 'next'
  const flyover = shot === 'lunar' && (mission === 15 || mission === 17)
  const invertedSplashdown = mission === 11 || mission === 12 || mission === 16
  const flight = cinemaFlights[mission]
  const orbiting = shot === 'lunar' || shot === 'docking' || shot === 'earthbound'
  const ship = (service = false, stowedProbe = false, damaged = false) => <>
    <CommandModule name={flight.command} code={`CSM–${flight.code} · APOLLO ${mission}`} mission={mission} />
    {service && <ServiceModule mission={mission} damaged={damaged} bayOpen={orbiting} sounder={shot === 'docking' || shot === 'lunar'} />}
    {!stowedProbe && <mesh position-y={3.205}>
      <cylinderGeometry args={[.123, .203, .25, 14]} />
      <meshStandardMaterial color="#d4ccb3" roughness={.34} metalness={.72} />
    </mesh>}
  </>

  useLayoutEffect(onReady, [onReady])
  useFrame(({ camera, invalidate, gl }, delta) => {
    if (!paused) time.current += Math.min(delta, .20)
    const capped = reduced ? ({ pad: 1, lift: 3.61, transit: 4.8, command: 3.4, lunar: 3.0, crisis: 3.4, cabin: 1, ascent: 3.2, docking: 5.4, earthbound: 3.8, entry: 3.6, chutes: 4.1, recovery: 4, timeline: 1.7, next: 1 }[shot]) : time.current
    const t = Math.min(capped, 16)
    const portrait = gl.getSize(dimensions).x < dimensions.y
    let fov = 48
    if (padScene) {
      const liftoff = shot === 'lift'
      const powered = liftoff ? Math.max(0, t - 1.1) : 0
      const rise = 2.48 * powered ** 2
      if (lead.current) {
        lead.current.position.x = -(powered ** 2) * .084
        lead.current.position.y = 100.34 + rise
        lead.current.rotation.z = powered ** 1.5 * .0015
      }
      if (liftoff) {
        const widen = MathUtils.smootherstep(t, .95, 4.4)
        eye.set(45 + widen * 58 - t * .64, 14 + widen * 18 + rise * .3, 76 + widen * 77 - t * 1.5)
        focus.set(-6 - widen * 6 - rise * .04, 21.5 + widen * 28.5 + rise * .92, 0)
      } else {
        const easing = MathUtils.smootherstep(t, 0, 11)
        if (shot === 'next') {
          eye.set(36 + easing * 5, 47.1 + easing * 7, 107.6 - easing * 3.8)
          focus.set(-8.5, 77, .5)
        } else {
          eye.set(118 - easing * 23, 27 + easing * 4, 161 - easing * 13)
          focus.set(-14, 58.8 + easing * 2, 1.4)
        }
      }
      fov = portrait ? 59 : 44
      if (portrait) focus.setX(focus.x - 3)
    } else if (shot === 'command') {
      const drift = MathUtils.smootherstep(t, 0, 6.7)
      const science = mission >= 14
      eye.set(.56 - drift * .51, 1.28 + drift * .16, .89 - drift * .26)
      focus.set(science ? .06 + drift * .61 : -.24 + drift * .17, 1.03 + drift * .04, -.76 - drift * .16)
      fov = portrait ? 75 : 72
    } else if (shot === 'cabin') {
      const drift = MathUtils.smootherstep(t, 0, 5)
      eye.set(-.63 + drift * .09, antaresDimensions.floor + 1.89, .59 + drift * .11)
      focus.set(portrait ? -.48 : -.29, antaresDimensions.floor + 1.64, -3.70)
      eye.applyAxisAngle(cabinUp, eagleHeading - Math.PI)
      focus.applyAxisAngle(cabinUp, eagleHeading - Math.PI)
      fov = 69
    } else if (shot === 'ascent') {
      const climb = Math.max(0, t - .9)
      const altitude = .77 * climb ** 2
      if (lead.current) {
        lead.current.position.set(.28 * climb, altitude, -.09 * climb ** 1.8)
        lead.current.rotation.z = -.021 * MathUtils.smoothstep(climb, 1.2, 4.2)
      }
      const sweep = -.28 + .102 * t
      const distance = 18.8 - .54 * t + 1.31 * altitude
      eye.set(Math.sin(sweep) * distance - 2.2, 3.2 + .043 * altitude + 1.2 * Math.sin(t * .65), Math.cos(sweep) * distance + 5)
      focus.set(.4, 3.05 + altitude * .61, -.1)
      fov = portrait ? 61 : 49
      if (mission === 17) {
        eye.set(21, 1.76, 32)
        focus.set(.4, 3.5 + altitude * .82, -.1)
        fov = portrait ? 58 : 41
      }
    } else if (shot === 'transit') {
      const align = MathUtils.smootherstep(t, 0, 2.32)
      const dock = mission === 14
        ? .98 * (MathUtils.smootherstep(t, 1.1, 3.28) - MathUtils.smootherstep(t, 3.31, 4.8)) + MathUtils.smootherstep(t, 5.05, 8.2)
        : MathUtils.smootherstep(t, 2.2, 6.05)
      const withdrawal = (mission === 14 ? MathUtils.smootherstep(t, 8.46, 10) : MathUtils.smootherstep(t, 6.2, 8.5)) * 5.8
      if (lead.current && second.current && third.current) {
        lead.current.position.set(cinemaLmDockY - withdrawal, 0, 0)
        second.current.position.set(-13 + dock * 9.76 - withdrawal, 1.87 * (1 - align), -.6 * (1 - align))
        second.current.rotation.set(-.3 * (1 - align), .22 * (1 - align), -.86 - .71 * align)
        third.current.position.set(13.05, 0, 0)
      }
      const angle = .06 + t * .056
      const range = portrait ? 47 : 36
      eye.set(Math.sin(angle) * range, 10.8 - .88 * t, Math.cos(angle) * range)
      focus.set(1.1 + dock * .48 - withdrawal * .71, -.42, -.22)
      fov = portrait ? 71 : 53
    } else if (flyover) {
      const reveal = MathUtils.smootherstep(t, 0, 6.2)
      eye.set(-88 + reveal * 64, 53 - reveal * 22, 91 - reveal * 43)
      focus.set(32 - reveal * 23, 6, mission === 17 ? -29 : 19)
      fov = portrait ? 69 : 56
    } else if (shot === 'lunar') {
      const insertion = MathUtils.smootherstep(t, .2, 5.7)
      if (lead.current) {
        lead.current.position.set(-3.3 + insertion * (mission === 16 ? 2.6 : 7.4), 1.02 + insertion * .38, -2.1 * insertion)
        lead.current.rotation.set(.15, -.14 + insertion * .26, -.48 - insertion * (mission === 16 ? .15 : .73))
      }
      eye.set(17.8 - t * 1.91, 7.1 - t * .51, 21.3 - t * .71)
      focus.set(.6 + insertion * (mission === 16 ? 1.3 : 3.5), 1.25 + insertion * 1.12, -.88)
      fov = portrait ? 66 : 49
      if (mission === 16) {
        eye.set(16 - t * 1.8, 10.1 - t * .51, 30.1 - t * .64)
        focus.set(2.75, 1.3, -.15)
        fov = portrait ? 73 : 51
      }
    } else if (shot === 'crisis') {
      const reveal = MathUtils.smootherstep(t, 0, 7)
      eye.set(19.8 - reveal * 8.1, 3.2 + reveal * 3.2, -18.7 + reveal * 7.9)
      focus.set(portrait ? .22 : 1.38, 1.38, portrait ? -.7 : 1.55)
      fov = portrait ? 68 : 55
    } else if (shot === 'docking') {
      const dock = MathUtils.smootherstep(t, .4, 7.1)
      if (lead.current) {
        const align = MathUtils.smootherstep(t, .5, 4.85)
        lead.current.position.set(cinemaLmDockY + 13.5 * (1 - dock), (1 - align) * 1.18, (1 - align) * -.82)
        lead.current.rotation.z = halfPi - (1 - align) * .17
        lead.current.rotation.x = (1 - align) * -.21
      }
      const range = portrait ? 32 : 23
      const angle = .29 - t * .082
      eye.set(Math.sin(angle) * range, 8.8 - .71 * t, Math.cos(angle) * range)
      focus.set(3.1 - dock * 3.5, -.39 + dock * .36, -.22)
      fov = portrait ? 71 : 50
    } else if (shot === 'earthbound') {
      const send = MathUtils.smootherstep(t, .4, 7.1)
      if (lead.current) {
        lead.current.position.set(-6.3 + send * 18, .15 + send * 3.22, send * -3.4)
        lead.current.rotation.set(.12, -.18 + send * .19, -1.15 - send * .23)
      }
      eye.set(4 - t * 1.02, 9.1 - t * .54, 28 - t * 1.25)
      focus.set(-.7 + send * 9.1, 1 + send * 1.4, -2.0)
      fov = portrait ? 62 : 48
    } else if (shot === 'entry') {
      const entry = MathUtils.smootherstep(t, .3, 6.9)
      if (lead.current) {
        lead.current.position.set(-2.8 + entry * 5.8, .42 - entry * .94, 0)
        lead.current.rotation.set(.23 - entry * .19, .18 + entry * .25, 1.93 - entry * .13)
      }
      eye.set(7.9 - t * .48, 4.8 + .61 * Math.sin(t * .72), 10.7 - t * .58)
      focus.set(-2 + entry * 5.4, 1.26 - entry * .92, -.3)
      fov = portrait ? 63 : 49
    } else if (shot === 'chutes') {
      const lowering = MathUtils.smoothstep(t, 0, 5.86)
      const altitude = 41.1 * (1 - lowering) - MathUtils.smootherstep(t, 5.8, 6.53) * .31
      if (lead.current) {
        lead.current.position.set(0, altitude, 0)
        lead.current.rotation.set(0, .24, 0)
      }
      if (second.current) {
        const roll = invertedSplashdown ? MathUtils.smootherstep(t, 5.88, 7.3) : 0
        second.current.rotation.x = .067 * Math.sin(t * 1.7) + roll * Math.PI
        second.current.position.y = roll * .62
      }
      if (third.current) {
        const release = MathUtils.smootherstep(t, 5.87, 7.38)
        third.current.position.set(-release * 9.6, -release * 17, 3 * release)
        third.current.rotation.z = release * 1.12
        third.current.scale.setScalar(1 - release * .18)
        third.current.visible = release < .94
      }
      const near = MathUtils.smootherstep(t, 3, 7)
      eye.set(56 - near * 42, 43 - near * 38, 69 - near * 48)
      focus.set(-5.8 + near * 4, altitude + (1 - near) * 20.5 + near * 2.4, -.4)
      fov = portrait ? 66 : 53
    } else if (shot === 'recovery') {
      const drift = MathUtils.smootherstep(t, 0, 10)
      if (lead.current) {
        lead.current.position.y = -.1 + .18 * Math.sin(t * 1.1)
        lead.current.rotation.set(.066 * Math.sin(t * 1.02), -.92 + .08 * Math.sin(t * .27), -.081 * Math.cos(t * 1.18))
      }
      eye.set(13.3 - drift * 2.65, 6.1 + drift * .7, 14.1 - drift * 4.42)
      focus.set(-1.88, 1.73 + drift * .72, -3.56)
      fov = portrait ? 57 : 48
    } else {
      eye.set(2.5 + .72 * t, 1.32 + .22 * t, 26.2 - .39 * t)
      focus.set(1.78, -.6, -14)
      fov = portrait ? 61 : 48
    }

    if (camera instanceof PerspectiveCamera && fov !== camera.fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    camera.position.copy(eye)
    camera.lookAt(focus)
    if (!reduced && !paused && time.current < 16) invalidate()
  }, -1)

  if (padScene) {
    const storm = flight.launchSky === 'storm'
    const night = flight.launchSky === 'night'
    return <>
      <SkyDome shade={flight.launchSky} />
      <hemisphereLight color={night ? '#88a6da' : '#daecf6'} groundColor={night ? '#45434f' : '#787466'} intensity={night ? .44 : storm ? 1.6 : 1.43} />
      <directionalLight position={[-90, 145, 72]} color={storm ? '#cfdfeb' : '#fff2d2'} intensity={night ? .8 : storm ? 1.58 : 3.0} castShadow={quality === 'high'}
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-55} shadow-camera-right={55} shadow-camera-top={70} shadow-camera-bottom={-70} />
      {night && <PadFloodlights />}
      <LaunchSite time={time} lift={shot === 'lift'} reduced={reduced} night={night} />
      <group ref={lead} position-y={100.34}>
        <SaturnExterior />
        {shot === 'lift' && <group position-y={-100.34}><LaunchPlumes time={time} reduced={reduced} /></group>}
      </group>
      {shot === 'lift' && <VaporBank time={time} style="launch" quality={quality} reduced={reduced} />}
      {shot === 'lift' && storm && <StormDischarge time={time} reduced={reduced} />}
    </>
  }
  if (shot === 'command') {
    return <>
      <SpaceBackdrop cabin stars={false} moon={{ at: [8, -43, -42], radius: 46 }} earth={{ at: [15, 7, -62], size: 1.05 }} />
      <FlightLight at={[.35,1.69,.42]} />
      <CommandModule name={flight.command} code={`CM–${flight.code} · APOLLO ${mission}`} mission={mission} interior>
        <group position={[-.674,-.204,.696]} rotation-y={Math.PI-.10}>
          <AstronautCharacter name={flight.crew[2].name} motion="seated" lunar={false} pace={reduced ? .05 : .8} />
        </group>
      </CommandModule>
    </>
  }
  if (shot === 'cabin') {
    return <>
      <color attach="background" args={['#080b10']} />
      <DepartureSite mission={mission} landing={landing} quality={quality} />
      <ambientLight intensity={.46} color="#e3d7ba" />
      <FlightLight at={[-.66, antaresDimensions.floor + 1.9, .26]} />
      <group rotation-y={eagleHeading}>
        <AntaresVehicle name={flight.lander.toUpperCase()} mission={mission===13?undefined:mission}
          interior egress={false} payload="unloaded" flightDeck={{ mode: 'ascent', reduced, postEva: true, ascentArmSet }} cabinProps={<>
          <group position={[-.68, .063, .42]} rotation-y={2.4}>
            <AstronautCharacter motion="idle" variant="aldrin" name={flight.crew[1].name} />
          </group>
        </>} />
      </group>
    </>
  }
  if (shot === 'ascent') {
    return <>
      <color attach="background" args={['#010102']} />
      <primitive attach="environment" object={lunarReflection(false)} />
      <DepartureSite mission={mission} landing={landing} quality={quality} />
      <group rotation-y={eagleHeading}><AntaresVehicle name={flight.lander.toUpperCase()} mission={mission===13?undefined:mission}
        segment="descent" payload="unloaded" /></group>
      <group ref={lead} rotation-y={eagleHeading}>
        <AntaresVehicle name={flight.lander.toUpperCase()} mission={mission===13?undefined:mission} segment="ascent" egress={false} />
        <group position={[0, 2.38, 0]} scale={.69}><Exhaust at={[0, 0, 0]} length={1} reduced={reduced} /></group>
      </group>
      <VaporBank time={time} style="lunar" quality={quality} reduced={reduced} />
    </>
  }
  if (shot === 'transit') {
    return <>
      <SpaceBackdrop earth={{ at: [8, -21, -36], size: 22 }} stars={false} />
      <group ref={second} position={[-13, 1.87, -.6]} rotation-z={-.86}>{ship(true)}</group>
      <group ref={lead} position-x={cinemaLmDockY} rotation-z={halfPi}><EagleStage ascent /><EagleStage ascent={false} stowed /></group>
      <group ref={third} position-x={13.05} rotation-z={halfPi}><SpentStage /></group>
    </>
  }
  if (flyover) return <>
    <color attach="background" args={['#010102']} />
    <DepartureSite mission={mission} quality={quality} flyover />
  </>
  if (shot === 'lunar') {
    return <>
      <SpaceBackdrop moon={{ at: [1.8, -35, -27], radius: 26.2 }} stars={false} />
      <group ref={lead}>
        {ship(true)}
        {mission !== 16 && <>
          <group position={[0, 9.58, 0]} rotation-z={Math.PI}><EagleStage ascent /><EagleStage ascent={false} stowed /></group>
          <Exhaust at={[0, serviceNozzleY+.21, 0]} reduced={reduced} length={1.35} />
        </>}
      </group>
      {mission === 16 && <group position={[10.2, -1.05, -4.1]} rotation={[.18, -.7, .37]}><EagleStage ascent /><EagleStage ascent={false} /></group>}
    </>
  }
  if (shot === 'crisis') {
    return <>
      <SpaceBackdrop earth={{ at: [22.4, 7.7, 52], size: 9.8 }} stars />
      <directionalLight position={[10, 5, -12]} color="#d1deed" intensity={2.2} />
      <group rotation-z={.36}>
        {ship(true, true, true)}
        <group position={[0, 9.58, 0]} rotation-z={Math.PI}><EagleStage ascent /><EagleStage ascent={false} stowed /></group>
        <OxygenVent time={time} reduced={reduced} />
      </group>
    </>
  }
  if (shot === 'docking') {
    return <>
      <SpaceBackdrop moon={{ at: [0, -31, -25], radius: 25.8 }} stars={false} />
      <group position={[-3.24, 0, 0]} rotation-z={-halfPi}>{ship(true)}</group>
      <group ref={lead} rotation-z={halfPi}><EagleStage ascent /></group>
    </>
  }
  if (shot === 'earthbound') {
    return <>
      <SpaceBackdrop moon={{ at: [-22, -20, -36], radius: 26 }} earth={{ at: [31, 16, -75], size: 3.26 }} stars />
      <group ref={lead}>{ship(true, true)}
        <Exhaust at={[0, serviceNozzleY+.21, 0]} reduced={reduced} length={3.8} />
      </group>
      <group position={[-15.3, -.3, -9.23]} rotation={[.32, .42, .96]}><EagleStage ascent /></group>
    </>
  }
  if (shot === 'entry') {
    return <>
      <SpaceBackdrop atmosphere stars={false} />
      <EntryEarth />
      <group ref={lead}>{ship(false, true)}
        <WakeLines time={time} />
        {quality !== 'low' && <EntrySheath time={time} reduced={reduced} />}
        <pointLight position={[0, -.41, .64]} color="#ff8a43" intensity={34} distance={8} />
        <mesh position-y={-.16} rotation-x={halfPi}>
          <torusGeometry args={[1.864, .133, 12, 82]} />
          <meshBasicMaterial color="#ff9c58" transparent opacity={.57} blending={AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>
    </>
  }
  if (shot === 'chutes' || shot === 'recovery') {
    const recovery = shot === 'recovery'
    return <>
      <SkyDome shade={mission === 11 ? 'predawn' : 'launch'} />
      {recovery && <fog attach="fog" args={['#658293', 110, 865]} />}
      <hemisphereLight color="#b9dff1" groundColor="#5f6c77" intensity={1.45} />
      <directionalLight position={[-40, 12, -18]} color="#ffd5ae" intensity={2.6} />
      <directionalLight position={[15, 12, 14]} color="#d9edf7" intensity={1.18} />
      <Ocean time={time} reduced={reduced} recovery={recovery} />
      {recovery ? <>
        <group ref={lead}>
          {ship(false, true)}
          <mesh rotation-x={halfPi} position-y={.147}>
            <torusGeometry args={[1.84, .265, 18, 44]} />
            <meshStandardMaterial color="#d77c42" roughness={.68} metalness={.08} />
          </mesh>
        </group>
        <RecoveryCarrier amphibious={mission >= 13 && mission <= 15} />
        <RecoveryHelicopter time={time} reduced={reduced} />
      </> : <>
        <group ref={lead} position-y={38}>
          <group ref={second}>{ship(false, true)}</group>
          <group ref={third}><MainParachutes time={time} reduced={reduced} collapsed={mission === 15} /></group>
        </group>
        <SplashSpray time={time} reduced={reduced} />
      </>}
    </>
  }
  return <SpaceBackdrop earth={{ at: [-13.2, -3.15, -25], size: 11.8 }}
    moon={{ at: [13.7, 4, -14], radius: 4.8 }} stars />
}

export default function CinemaWorld(options: WorldOptions) {
  const { quality, shot, onReady } = options
  return <Canvas dpr={quality === 'high' ? [1, 1.65] : quality === 'medium' ? [1, 1.23] : 1} frameloop="demand" shadows={quality === 'low' ? false : 'percentage'}
    camera={{ position: [18, 9, 23], fov: 49, near: .07, far: 1810 }}
    gl={{ alpha: false, antialias: quality !== 'low', powerPreference: 'high-performance' }}
    fallback={<ReadyFallback onReady={onReady} />}>
    <Suspense fallback={null}><Placements key={shot} {...options} /></Suspense>
  </Canvas>
}

export function ReadyFallback({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady])
  return <div className="story-cinema-fallback" aria-hidden="true" />
}
