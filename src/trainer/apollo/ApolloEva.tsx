import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, Vector3 } from 'three'
import type { RefObject } from 'react'
import type { Group } from 'three'
import { Astronaut, Block, Plate, Tube } from '../outpost/models'
import { Fittings } from '../outpost/hardware'
import { poseCrew, startWalk } from '../outpost/crewMotion'
import { apolloGround } from './flight'
import { eagleHeading, ladderPadZ, localSurface, slabPatch, soilPatch, stepSeconds } from './surface'
import type { EvaBeat, SamplePatch } from './surface'

const shaft = new Vector3(0,0,-1)
const talus = [
  [-.27,.02,.20],[-.20,.13,.11],[.06,-.13,.16],[.15,.20,.20],[.21,-.17,.12],
  [-.05,.17,.09],[.31,.05,.08],[-.32,-.18,.12],[-.19,-.16,.07],[.03,.28,.075],
] as const

function PatchMarker({ color, reduced }: { color: string; reduced: boolean }) {
  const pulse = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (pulse.current && !reduced) pulse.current.scale.setScalar(1 + .032 * Math.sin(clock.elapsedTime * 3.4))
  })
  return <group ref={pulse} position={[0,.047,0]} rotation={[-Math.PI / 2,0,0]}>
    <mesh>
      <ringGeometry args={[.47,.495,48]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
    {[0,Math.PI / 2,Math.PI,Math.PI * 1.5].map(angle => <mesh key={angle} rotation={[0,0,angle]}>
      <ringGeometry args={[.508,.529,7,1,-.14,.28]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>)}
  </group>
}

function SamplePatches({ x, z, active, reduced, onChoose }: {
  x: number; z: number; active: boolean; reduced: boolean; onChoose: (patch: SamplePatch) => void
}) {
  const slabY = localSurface(x,z,slabPatch.x,slabPatch.z)
  const soilY = localSurface(x,z,soilPatch.x,soilPatch.z)
  return <>
    <group position={[slabPatch.x,slabY,slabPatch.z]} onClick={active ? event => { event.stopPropagation(); onChoose('slab') } : undefined}>
      <mesh position={[0,.087,0]} rotation={[.15,.49,.12]} scale={[.32,.134,.28]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1,0]} /><meshStandardMaterial color="#918d83" roughness={.98}/>
      </mesh>
      {active && <PatchMarker color="#aaafba" reduced={reduced}/>}
      <mesh position={[0,.11,0]}><cylinderGeometry args={[.53,.53,.29,24]}/><meshBasicMaterial depthWrite={false} transparent opacity={0}/></mesh>
    </group>
    <group position={[soilPatch.x,soilY,soilPatch.z]} onClick={active ? event => { event.stopPropagation(); onChoose('soil') } : undefined}>
      {talus.map(([a,b,r],index) => <mesh key={index} position={[a,r*.21,b]} rotation={[index*.61,index*1.9,.18]} scale={[r*.69,r*.4,r*.54]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1,0]} /><meshStandardMaterial color={index%2 ? '#898477' : '#aa9f89'} roughness={.99} />
      </mesh>)}
      {active && <PatchMarker color="#f1cf8c" reduced={reduced}/>}
      <mesh position={[0,.10,0]}><cylinderGeometry args={[.53,.53,.26,24]}/><meshBasicMaterial depthWrite={false} transparent opacity={0}/></mesh>
    </group>
  </>
}

function ContingencySampler({ tool, visible }: { tool: RefObject<Group|null>; visible: boolean }) {
  return <group ref={tool} visible={visible}>
    <Tube at={[0,0,-.32]} radius={.012} length={.77} turn={[Math.PI / 2,0,0]} color="#a6a99e" finish="alloy"/>
    <Tube at={[0,0,.074]} radius={.024} length={.16} turn={[Math.PI / 2,0,0]} color="#62583f" finish="rubber"/>
    <Tube at={[0,0,-.63]} radius={.017} length={.07} turn={[Math.PI / 2,0,0]} color="#a79469" finish="alloy"/>
    <mesh position={[0,-.01,-.76]} rotation={[Math.PI/2+.08,0,0]} scale={[1,.71,1]} castShadow>
      <torusGeometry args={[.095,.009,8,33]} /><meshStandardMaterial color="#a19c86" roughness={.36} metalness={.53}/>
    </mesh>
    <Plate at={[0,-.021,-.799]} size={[.15,.063,.113]} color="#e0ddd1" finish="fabric" radius={.029}/>
    <Fittings pieces={[{at:[0,.023,-.773],size:[.058,.018,.032],color:'#b19d6e'}]} />
  </group>
}

export default function ApolloEva({ x, z, beat, reduced, onStep, onChoose }: {
  x: number; z: number; beat: EvaBeat; reduced: boolean; onStep: () => void; onChoose: (patch: SamplePatch) => void
}) {
  const surface = useRef<Group>(null)
  const actor = useRef<Group>(null)
  const tool = useRef<Group>(null)
  const impressions = useRef<Group>(null)
  const dust = useRef<Group>(null)
  const joints = useRef<(Group|null)[]>([])
  const elapsed = useRef(0)
  const stride = useRef(startWalk(0,0,0))
  const grip = useMemo(() => new Vector3(), [])
  const toolEnd = useMemo(() => new Vector3(), [])
  const groundTarget = useMemo(() => new Vector3(), [])
  useLayoutEffect(() => { elapsed.current = 0 }, [beat])

  useFrame((_, delta) => {
    const figure = actor.current
    if (!figure || !surface.current) return
    elapsed.current += Math.min(delta,.1)
    const raw = elapsed.current
    const step = reduced ? 1 : MathUtils.smootherstep(raw,0,stepSeconds)
    const advance = reduced ? 1 : MathUtils.smootherstep(raw,0,1.26)
    const scoop = !reduced && beat==='sample' ? MathUtils.smoothstep(raw,1.20,1.76) * (1-MathUtils.smoothstep(raw,2.04,2.63)) : 0
    let ax=.09, az=ladderPadZ+.23, yaw=Math.PI+.12, base=.192
    if (beat === 'step') {
      ax = MathUtils.lerp(.09,.18,step)
      az = MathUtils.lerp(az,ladderPadZ+1.02,step)
      yaw = MathUtils.lerp(yaw,2*Math.PI-.24,step)
      base *= 1-step
    } else if (beat === 'survey' || beat === 'sample') {
      ax = -.08; az = ladderPadZ+1.12; yaw = .49
      base = 0
      if (beat === 'sample') {
        ax = MathUtils.lerp(ax,.77,advance)
        az = MathUtils.lerp(az,soilPatch.z-.57,advance)
        yaw = MathUtils.lerp(yaw,.12,advance)
      }
    }
    figure.position.set(ax,base+localSurface(x,z,ax,az)-scoop*.105,az)
    figure.rotation.y = yaw

    const walk = stride.current
    walk.speed = beat === 'step' ? Math.sin(step*Math.PI)*1.06 : beat === 'sample' ? Math.sin(advance*Math.PI)*.85 : 0
    walk.phase = beat === 'step' ? step*8.1+1.1 : advance*6.5
    poseCrew(joints.current,walk,raw,0,reduced)
    const [torso,head,leftArm,rightArm,leftElbow,rightElbow,leftLeg] = joints.current
    if (beat === 'footpad' && rightArm && rightElbow) {
      rightArm.rotation.x = -.66
      rightElbow.rotation.x = -.71
    }
    if (beat === 'step' && leftLeg && !reduced) leftLeg.rotation.x = -Math.sin(step*Math.PI)*.59
    if (beat === 'survey' && rightArm && rightElbow) {
      rightArm.rotation.x = -.32
      rightElbow.rotation.x = -.87
    }
    if (beat === 'sample' && rightArm && rightElbow && leftArm && leftElbow && torso && head) {
      torso.rotation.x += scoop*.31
      head.rotation.x += scoop*.17
      rightArm.rotation.x = -.38-scoop*.12
      rightElbow.rotation.x = -.98+scoop*.93
      leftArm.rotation.x = -.17-scoop*.15
      leftElbow.rotation.x = -.35-scoop*.12
    }
    if (tool.current && rightElbow && (beat === 'survey' || beat === 'sample')) {
      rightElbow.localToWorld(grip.set(0,-.258,.034))
      surface.current.worldToLocal(grip)
      tool.current.position.copy(grip)
      toolEnd.set(Math.sin(yaw-.13)*.63,.35,Math.cos(yaw-.13)*.63)
      if (scoop) {
        toolEnd.lerp(groundTarget.set(
          soilPatch.x - grip.x,
          localSurface(x,z,soilPatch.x,soilPatch.z) + .041 - grip.y,
          soilPatch.z - grip.z,
        ),scoop)
      }
      tool.current.quaternion.setFromUnitVectors(shaft,toolEnd.normalize())
    }
    if (impressions.current) impressions.current.visible = beat === 'survey' || beat === 'sample' || beat === 'step' && step > .79
    if (dust.current) {
      const age = raw - (beat === 'step' ? .99 : 1.74)
      dust.current.visible = !reduced && (beat === 'step' || beat === 'sample') && age > 0 && age < .48
      if (dust.current.visible) {
        const center = beat === 'step' ? { x: .17, z: ladderPadZ+1.03 } : soilPatch
        dust.current.position.set(center.x, localSurface(x,z,center.x,center.z), center.z)
        dust.current.children.forEach((speck,index) => {
          const a=index*2.39, distance=age*(.42+(index%4)*.20)
          speck.position.set(Math.cos(a)*distance, Math.max(0,age*(.36+(index%3)*.08)-.82*age*age), Math.sin(a)*distance)
        })
      }
    }
  })

  return <group ref={surface} position={[x,apolloGround(x,z),z]} rotation={[0,eagleHeading,0]}>
    <pointLight position={[-2.5,1.7,ladderPadZ+3.2]} color="#f1dbba" intensity={2.4} distance={5.4} />
    <group ref={actor} position={[.09,.192,ladderPadZ+.23]} rotation={[0,Math.PI+.12,0]}>
      <Astronaut index={0} surname="Armstrong" fictionalMarks={false} rig={(slot,joint)=>{joints.current[slot]=joint}} />
    </group>
    {beat === 'footpad' && <group position={[0,.18,ladderPadZ+.28]} onClick={event => { event.stopPropagation(); onStep() }}>
      <PatchMarker color="#f1cf8c" reduced={reduced}/>
      <mesh position={[0,.1,0]}><cylinderGeometry args={[.56,.56,.48,26]}/><meshBasicMaterial depthWrite={false} transparent opacity={0}/></mesh>
    </group>}
    <SamplePatches x={x} z={z} active={beat === 'survey'} reduced={reduced} onChoose={onChoose}/>
    <ContingencySampler tool={tool} visible={beat === 'survey' || beat === 'sample'}/>
    <group ref={impressions} visible={false}>
      {[{x:-.16,z:ladderPadZ+.92},{x:.19,z:ladderPadZ+1.21}].map((mark,index)=><group key={mark.x} position={[mark.x,localSurface(x,z,mark.x,mark.z)+.012,mark.z]} rotation={[0,index===0?-.27:.21,0]}>
        <Block at={[0,0,0]} size={[.12,.008,.31]} color="#51504b"/>
        <Fittings pieces={Array.from({length:8},(_,i)=>({at:[0,.006,(i-3.5)*.037],size:[.12,.006,.016],color:'#635f55'}))}/>
      </group>)}
    </group>
    <group ref={dust} visible={false}>
      {Array.from({length:11},(_,index)=><mesh key={index} scale={.010+(index%3)*.006}><tetrahedronGeometry args={[1,0]} /><meshStandardMaterial color="#a9a08e" roughness={1}/></mesh>)}
    </group>
  </group>
}
