import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { AdditiveBlending, BackSide, CanvasTexture, Color, DoubleSide, MathUtils, PerspectiveCamera, SRGBColorSpace, Vector2, Vector3 } from 'three'
import type { Group, Sprite } from 'three'
import { AntaresVehicle } from '../../campaign/antares/AntaresVehicle'
import { antaresDimensions } from '../../campaign/antares/layout'
import { Exhaust, FlightLight, SpaceBackdrop } from '../../campaign/command/Environments'
import { SaturnExterior } from '../../campaign/command/FlightAssets'
import { CommandModule, ServiceModule } from '../../campaign/command/Spacecraft'
import { random } from '../../outpost/materials'
import type { Position } from '../../outpost/views'
import { landingZone } from '../flight'
import { eagleHeading } from '../surface'
import { CinemaGround, EagleStage, LaunchSite, MainParachutes, Ocean, RecoveryCarrier, RecoveryHelicopter, SplashSpray, WakeLines, cinemaLmDockY } from './CinemaModels'
import type { CinemaQuality, CinemaShot } from './CinemaTimeline'

type Landing = { x: number; z: number }
type WorldOptions = {
  shot: CinemaShot
  reduced: boolean
  quality: CinemaQuality
  landing?: Landing
  paused: boolean
  onReady: () => void
}

const halfPi = Math.PI / 2
const saturate = (value: number) => MathUtils.clamp(value, 0, 1)

function SkyDome({ shade }: { shade: 'launch' | 'predawn' | 'storm' }) {
  const palette = useMemo(() => {
    const colors = {
      launch: ['#8fa9bb', '#1b4b7d', '#efd9af', '#beced2'],
      predawn: ['#516f8c', '#1c334f', '#edbb88', '#9aaab9'],
      storm: ['#6f7d8a', '#2b3849', '#c1a9a0', '#949ca4'],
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

const motorPositions = [[0, 0], [-2.93, 1.69], [1.94, 2.78], [2.87, -1.94], [-1.89, -2.82]]
function LaunchPlumes({ time, reduced }: { time: { current: number }; reduced: boolean }) {
  const parameters = useMemo(() => ({ time: { value: 0 } }), [])
  const material = <shaderMaterial side={DoubleSide} transparent blending={AdditiveBlending} depthWrite={false} uniforms={parameters}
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
        float core=pow(vUv.y,.8);
        float streak=.8 + .2*cos(vUv.x*55.+time*31.+vUv.y*12.);
        float swirls=.73 + .27*sin(vUv.y*39.+time*35.-vUv.x*22.);
        vec3 base=mix(vec3(.78,.19,.028),vec3(1.,.88,.53),core);
        gl_FragColor=vec4(base,core*swirls*streak*.68);
        #include <colorspace_fragment>
      }`}
  />
  useFrame(() => {
    // React Three Fiber owns separate materials, all reading these same uniforms.
    parameters.time.value = reduced ? 2.8 : time.current
  })
  return <group>
    <pointLight position={[0, -6, 0]} color="#ffb56a" intensity={9500} distance={95} />
    {motorPositions.map(([x, z], i) => <mesh key={x} position={[x, -7.1, z]}>
      <cylinderGeometry args={[.98, 2.32, 14.6 + i % 2 * 2.7, 20, 11, true]} />
      {material}
    </mesh>)}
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
  const texture = useMemo(makeVapor, [])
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

function Placements({ shot, quality, reduced, landing, paused, onReady }: WorldOptions) {
  const time = useRef(0)
  const lead = useRef<Group>(null)
  const second = useRef<Group>(null)
  const third = useRef<Group>(null)
  const eye = useMemo(() => new Vector3(), [])
  const focus = useMemo(() => new Vector3(), [])
  const dimensions = useMemo(() => new Vector2(), [])
  const site = useMemo<Position>(() => [landing?.x ?? landingZone.x, 0, landing?.z ?? landingZone.z], [landing?.x, landing?.z])
  const daylight = shot === 'pad' || shot === 'lift' || shot === 'next'
  const ship = (service = false, stowedProbe = false) => <>
    <CommandModule name="Columbia" code="CSM–107 · APOLLO 11" />
    {service && <ServiceModule />}
    {!stowedProbe && <mesh position-y={3.205}>
      <cylinderGeometry args={[.123, .203, .25, 14]} />
      <meshStandardMaterial color="#d4ccb3" roughness={.34} metalness={.72} />
    </mesh>}
  </>

  useLayoutEffect(onReady, [onReady])
  useFrame(({ camera, invalidate, gl }, delta) => {
    if (!paused) time.current += Math.min(delta, .082)
    const capped = reduced ? ({ pad: 1, lift: 3.75, transit: 4, cabin: 1, ascent: 3.2, docking: 5.4, earthbound: 3.8, entry: 3.6, chutes: 4.1, recovery: 4, timeline: 1.7, next: 1 }[shot]) : time.current
    const t = Math.min(capped, 16)
    const portrait = gl.getSize(dimensions).x < dimensions.y
    let fov = 48
    if (daylight) {
      const liftoff = shot === 'lift'
      const powered = liftoff ? Math.max(0, t - 1.1) : 0
      const rise = 2.48 * powered ** 2
      if (lead.current) {
        lead.current.position.x = -(powered ** 2) * .084
        lead.current.position.y = 100.34 + rise
        lead.current.rotation.z = powered ** 1.5 * .0015
      }
      if (liftoff) {
        eye.set(91 - t * 2.3, 17 + rise * .3 + t * 1.62, 124 - t * 3.5)
        focus.set(-11 - rise * .06, 46 + rise * .93, 0)
      } else {
        const easing = MathUtils.smootherstep(t, 0, 11)
        eye.set(118 - easing * 23, 27 + easing * 4, 161 - easing * 13)
        focus.set(-14, 58.8 + easing * 2, 1.4)
      }
      fov = portrait ? 59 : 44
      if (portrait) focus.x -= 3
    } else if (shot === 'cabin') {
      const drift = MathUtils.smootherstep(t, 0, 5)
      eye.set(-.46 + drift * .1, antaresDimensions.floor + 1.69, .78 + drift * .16)
      const aim = portrait ? -.31 : -.57
      focus.set(.21 + drift * .28, antaresDimensions.floor + 1.18, 3.6 * -1 + aim)
      fov = 67
    } else if (shot === 'ascent') {
      const climb = Math.max(0, t - .9)
      const altitude = .77 * climb ** 2
      if (lead.current) {
        lead.current.position.set(.28 * climb, altitude, -.09 * climb ** 1.8)
        lead.current.rotation.z = -.021 * MathUtils.smoothstep(climb, 1.2, 4.2)
      }
      const sweep = .57 + .126 * t
      const distance = 18.8 - .54 * t + 1.31 * altitude
      eye.set(Math.sin(sweep) * distance - 2.2, 3.2 + .043 * altitude + 1.2 * Math.sin(t * .65), Math.cos(sweep) * distance + 5)
      focus.set(.4, 3.05 + altitude * .61, -.1)
      fov = portrait ? 61 : 49
    } else if (shot === 'docking' || shot === 'transit') {
      const dock = MathUtils.smootherstep(t, .4, 7.1)
      const transit = shot === 'transit'
      if (lead.current) {
        const approach = transit ? 12 * (1 - dock) : 13.5 * (1 - dock)
        const align = MathUtils.smootherstep(t, .5, 4.85)
        lead.current.position.set(cinemaLmDockY + approach, transit ? -2.02 + align * 2.02 : (1 - align) * 1.18, (1 - align) * -.82)
        lead.current.rotation.z = halfPi + (1 - align) * (transit ? .28 : -.17)
        lead.current.rotation.x = (1 - align) * -.21
      }
      const wide = transit ? 34 : 23
      const angle = .29 - t * (transit ? .059 : .082)
      eye.set(Math.sin(angle) * wide, 8.8 - .71 * t, Math.cos(angle) * wide)
      focus.set(3.1 - dock * 3.5, -.39 + dock * .36, -.22)
      fov = portrait ? 67 : transit ? 51 : 50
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
        second.current.rotation.x = .067 * Math.sin(t * 1.7) + MathUtils.smootherstep(t, 5.88, 7.3) * Math.PI
        second.current.position.y = MathUtils.smootherstep(t, 6.01, 7.3) * .62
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

  if (daylight) {
    const storm = shot === 'next'
    return <>
      <SkyDome shade={storm ? 'storm' : 'launch'} />
      <hemisphereLight color="#daecf6" groundColor="#787466" intensity={storm ? 1.6 : 1.43} />
      <directionalLight position={[-90, 145, 72]} color={storm ? '#cfdfeb' : '#fff2d2'} intensity={storm ? 1.58 : 3.0} castShadow={quality === 'high'}
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-55} shadow-camera-right={55} shadow-camera-top={70} shadow-camera-bottom={-70} />
      <LaunchSite />
      <group ref={lead} position-y={100.34}>
        <SaturnExterior />
        {shot === 'lift' && <group position-y={-100.34}><LaunchPlumes time={time} reduced={reduced} /></group>}
      </group>
      {shot === 'lift' && <VaporBank time={time} style="launch" quality={quality} reduced={reduced} />}
    </>
  }
  if (shot === 'cabin') {
    return <>
      <color attach="background" args={['#080b10']} />
      <ambientLight intensity={1.02} color="#ded9bc" />
      <directionalLight position={[-12, 20, -23]} intensity={1.7} color="#b3cdea" />
      <FlightLight at={[-.66, antaresDimensions.floor + 1.9, .26]} />
      <group rotation-y={Math.PI}>
        <AntaresVehicle name="EAGLE" interior />
      </group>
    </>
  }
  if (shot === 'ascent') {
    return <>
      <color attach="background" args={['#030306']} />
      <ambientLight color="#cbcac4" intensity={.41} />
      <directionalLight position={[36, 7.14, 11]} color="#fff2dc" intensity={4.0} castShadow={quality !== 'low'}
        shadow-mapSize={quality === 'high' ? [2048, 2048] : [1024, 1024]} shadow-camera-top={27} shadow-camera-bottom={-27}
        shadow-camera-left={-34} shadow-camera-right={34} shadow-camera-far={82} shadow-normalBias={.04} />
      <CinemaGround origin={site} precision={quality === 'low' ? 58 : quality === 'medium' ? 90 : 130} />
      <group rotation-y={eagleHeading}><EagleStage ascent={false} /></group>
      <group ref={lead} rotation-y={eagleHeading}>
        <EagleStage ascent />
        <group position={[0, 2.38, 0]} scale={.69}><Exhaust at={[0, 0, 0]} length={1} reduced={reduced} /></group>
      </group>
      <VaporBank time={time} style="lunar" quality={quality} reduced={reduced} />
    </>
  }
  if (shot === 'docking' || shot === 'transit') {
    const transit = shot === 'transit'
    return <>
      <SpaceBackdrop moon={transit ? undefined : { at: [0, -31, -25], radius: 25.8 }}
        earth={transit ? { at: [8, -21, -36], size: 22 } : undefined} stars={false} />
      <group position={[-3.24, 0, 0]} rotation-z={-halfPi}>{ship(true)}</group>
      <group ref={lead} rotation-z={halfPi}>
        <EagleStage ascent />
        {transit && <EagleStage ascent={false} />}
      </group>
    </>
  }
  if (shot === 'earthbound') {
    return <>
      <SpaceBackdrop moon={{ at: [-22, -20, -36], radius: 26 }} earth={{ at: [31, 16, -75], size: 3.26 }} stars />
      <group ref={lead}>{ship(true, true)}
        <Exhaust at={[0, -8.18, 0]} reduced={reduced} length={3.8} />
      </group>
      <group position={[-15.3, -.3, -9.23]} rotation={[.32, .42, .96]}><EagleStage ascent /></group>
    </>
  }
  if (shot === 'entry') {
    return <>
      <SpaceBackdrop earth={{ at: [-9.1, -25.1, -23.2], size: 28 }} atmosphere stars={false} />
      <group ref={lead}>{ship(false, true)}
        <WakeLines time={time} phase="entry" />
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
      <SkyDome shade="predawn" />
      <hemisphereLight color="#b9dff1" groundColor="#5f6c77" intensity={1.45} />
      <directionalLight position={[-40, 12, -18]} color="#ffd5ae" intensity={2.6} />
      <Ocean time={time} reduced={reduced} recovery={recovery} />
      {recovery ? <>
        <group ref={lead}>
          {ship(false, true)}
          <mesh rotation-x={halfPi} position-y={.147}>
            <torusGeometry args={[1.84, .265, 18, 44]} />
            <meshStandardMaterial color="#d77c42" roughness={.68} metalness={.08} />
          </mesh>
        </group>
        <RecoveryCarrier />
        <RecoveryHelicopter time={time} reduced={reduced} />
      </> : <>
        <group ref={lead} position-y={38}>
          <group ref={second}>{ship(false, true)}</group>
          <group ref={third}><MainParachutes time={time} reduced={reduced} /></group>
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
  return <Canvas dpr={quality === 'high' ? [1, 1.65] : quality === 'medium' ? [1, 1.23] : 1} frameloop="demand" shadows={quality !== 'low'}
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
