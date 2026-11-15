import { Suspense, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { Euler, MathUtils, Matrix4, Quaternion, TextureLoader, Vector3 } from 'three'
import type { Mesh } from 'three'
import { ArrowRight } from 'lucide-react'
import { groundAt } from './marsConfig'
import { scienceGoals } from './scienceLog'
import type { ScienceFilmId } from './scienceLog'
import earthArt from '../campaign/command/textures/earth.jpg'

type CameraShot = { subject: [number, number, number]; from: [number, number, number]; to: [number, number, number]; title: string; detail: string }

const shots: Record<ScienceFilmId, CameraShot> = {
  survey: { subject: [-25, groundAt(-25,-26.4) + .57,-26.4], from: [-23.6,1.6,-23.4], to: [-24.6,1.19,-24.15],
    title: scienceGoals.survey.banner, detail: scienceGoals.survey.caption },
  context: { subject: [22, groundAt(22,-27.65) + .74,-27.65], from: [18.6,2.65,-20.7], to: [19.9,2.08,-23.8],
    title: scienceGoals.context.banner, detail: scienceGoals.context.caption },
  core: { subject: [36, groundAt(36,-37) + .68,-37], from: [37.9,1.94,-33.25], to: [35.9,1.37,-34.6],
    title: scienceGoals.core.banner, detail: scienceGoals.core.caption },
  review: { subject: [0,1.62,-13.78], from: [1.2,1.88,-9.3], to: [.55,1.64,-10.9],
    title: 'Earth received your findings', detail: 'The team filed a potential biosignature for further study. The evidence is worth following up.' },
  revise: { subject: [0,1.62,-13.78], from: [-1.06,1.89,-9.5], to: [-.52,1.61,-10.8],
    title: 'A question from Earth', detail: 'Could water-rock chemistry leave similar marks? Keep that possibility open and try your report again.' },
}

function ReviewGlobe({ revised, reduced }: { revised: boolean; reduced: boolean }) {
  const mesh = useRef<Mesh>(null)
  const art = useLoader(TextureLoader, earthArt)
  useFrame((_, dt) => {
    if (mesh.current && !reduced) mesh.current.rotation.y += Math.min(dt, .06) * .44
  })
  const tint = revised ? '#eeaf82' : '#98e2cd'
  return <group position={[0,1.64,-13.82]}>
    <mesh ref={mesh} rotation={new Euler(.13, .9, -.18)}>
      <sphereGeometry args={[.44, 48, 32]} />
      <meshBasicMaterial map={art} color={revised ? '#ffdbbc' : '#d5fff0'} toneMapped={false} />
    </mesh>
    {[.54,.69,.89].map((r, i) => <mesh key={r} rotation={[Math.PI/2-.19*i, .1*i, 0]} position-y={-.10*i}>
      <torusGeometry args={[r, .0045, 5, 56]} />
      <meshBasicMaterial color={tint} transparent opacity={.52-.12*i} depthWrite={false}/>
    </mesh>)}
    <mesh position-y={-.57} rotation-x={Math.PI/2}>
      <ringGeometry args={[.18,.24,40]} /><meshBasicMaterial color={tint} toneMapped={false} transparent opacity={.63} depthWrite={false}/>
    </mesh>
    <pointLight intensity={1.4} color={tint} distance={3} />
  </group>
}

export function ScienceCamera({ id, reduced, leaving, onEnd }: { id: ScienceFilmId; reduced: boolean; leaving: boolean; onEnd: () => void }) {
  const timer = useRef(0)
  const exit = useRef<number | null>(null)
  const sent = useRef(false)
  const data = shots[id]
  const shot = useRef({ p: new Vector3(), start: new Vector3(), end: new Vector3(), subject: new Vector3(),
    up: new Vector3(0,1,0), q: new Quaternion(), matrix: new Matrix4() })
  const response = id === 'review' || id === 'revise'
  useFrame(({ camera, size }, dt) => {
    if (sent.current) return
    timer.current += Math.min(dt, .12)
    const duration = reduced ? 4.5 : id === 'survey' || response ? 6.45 : 5.45
    const flight = timer.current
    if (exit.current === null && (leaving || flight >= duration - .56)) exit.current = flight
    const climb = reduced ? 1 : MathUtils.smoothstep(flight, .1, .63)
    const fade = exit.current === null ? 1 : 1 - MathUtils.smoothstep(flight - exit.current,0,reduced?.12:.56)
    const weight = climb * fade
    const { p, start, end, subject, up, q, matrix } = shot.current
    start.fromArray(data.from)
    end.fromArray(data.to)
    subject.fromArray(data.subject)
    if (!response) {
      start.y += groundAt(start.x, start.z)
      end.y += groundAt(end.x, end.z)
    }
    p.lerpVectors(start,end,reduced?.65:MathUtils.smootherstep(flight,.3,duration))
    if (size.width < size.height) p.setZ(p.z + (response ? .55 : .75))
    q.setFromRotationMatrix(matrix.lookAt(p,subject,up))
    camera.position.lerp(p,weight)
    camera.quaternion.slerp(q,weight)
    if (exit.current !== null && fade <= 0) {
      sent.current = true
      onEnd()
    }
  })
  return response ? <Suspense fallback={null}><ReviewGlobe revised={id === 'revise'} reduced={reduced} /></Suspense> : null
}

export function ScienceFilmCaption({ id, onSkip }: { id: ScienceFilmId; onSkip: () => void }) {
  const entry = shots[id]
  return <section className="science-film" aria-label="Expedition cutscene">
    <div className="science-film-top" aria-hidden="true" />
    <div className="science-film-card">
      <div>
        <span>{id === 'review' || id === 'revise' ? 'Simulated Earth relay' : 'Jezero expedition · Simulated'}</span>
        <h2>{entry.title}</h2><p>{entry.detail}</p>
      </div>
      <button type="button" className="mars-primary" onClick={onSkip}>Continue <ArrowRight size={17} /></button>
    </div>
  </section>
}
