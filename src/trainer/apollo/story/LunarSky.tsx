import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { MathUtils, Vector3 } from 'three'
import type { Group } from 'three'
import earthMap from '../../campaign/command/textures/earth.jpg'
import type { ApolloLandingNumber } from '../landingMissions'
import { lunarTopography } from './lunarTopography'
import { landingSun, solarDirection } from './lunarLighting'

const skyDistance = 250
// Physical diameter and mean distance set angular size. Camera translation cannot change it.
const sunRadius = skyDistance * 695_700 / 149_600_000
const earthRadius = skyDistance * 6371 / (384_400 - 1737.4)

const earthVertex = /* glsl */ `
  varying vec2 mapUv;
  varying vec3 surfaceNormal;
  void main() {
    mapUv = uv;
    surfaceNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const earthFragment = /* glsl */ `
  uniform sampler2D albedo;
  uniform vec3 sunlight;
  varying vec2 mapUv;
  varying vec3 surfaceNormal;
  void main() {
    vec3 day = texture2D(albedo, mapUv).rgb;
    float illumination = dot(normalize(surfaceNormal), sunlight);
    float terminator = smoothstep(-.018, .21, illumination);
    gl_FragColor = vec4(day * (0.014 + terminator * (.62 + .36 * max(0., illumination))), 1.0);
    #include <colorspace_fragment>
  }
`

export function LunarSky({ mission, sun = landingSun[mission] }: {
  mission: ApolloLandingNumber; sun?: { elevation: number; azimuth: number }
}) {
  const sky = useRef<Group>(null)
  const earth = useTexture(earthMap)
  const { latitude, longitude } = lunarTopography[mission]
  const lat = MathUtils.degToRad(latitude), lon = MathUtils.degToRad(longitude)
  const solar = useMemo(() => solarDirection(sun), [sun])
  const earthPosition = useMemo(() => new Vector3(-Math.sin(lon), Math.cos(lat) * Math.cos(lon), Math.sin(lat) * Math.cos(lon))
    .multiplyScalar(skyDistance), [lat, lon])
  const uniforms = useMemo(() => ({ albedo: { value: earth }, sunlight: { value: solar } }), [earth, solar])
  const center = useMemo(() => new Vector3(), [])
  useFrame(({ camera }) => {
    const group = sky.current
    if (!group?.parent) return
    group.position.copy(group.parent.worldToLocal(center.copy(camera.position)))
  }, -.02)
  return <group ref={sky}>
    <mesh position={solar.clone().multiplyScalar(skyDistance)} renderOrder={-20} name="Distant lunar Sun">
      <sphereGeometry args={[sunRadius, 32, 18]}/>
      <meshBasicMaterial color="#fff8eb" toneMapped={false} depthWrite={false}/>
    </mesh>
    <mesh position={earthPosition} rotation={[.18, .86, -.23]} renderOrder={-20} name="Earth as seen from the lunar surface">
      <sphereGeometry args={[earthRadius, 40, 24]}/>
      <shaderMaterial vertexShader={earthVertex} fragmentShader={earthFragment} uniforms={uniforms} depthWrite={false} toneMapped={false}/>
    </mesh>
  </group>
}
