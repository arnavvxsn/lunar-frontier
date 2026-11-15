import { Component, Suspense, useLayoutEffect, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Euler, MathUtils, Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three'
import type { Group } from 'three'
import { Astronaut } from '../outpost/models'
import { AstronautCharacter } from '../apollo/story/AstronautCharacter'
import type { GraphicsQuality } from '../apollo/story/progress'
import { poseCrew, startWalk, walkTo } from '../outpost/crewMotion'
import { available, contactAt, crewKey, moveRig, needsCheck, resetField, resetLook, setElapsed, trackPerson, usableAt } from './run'
import type { ChapterRun, Contact, FieldRefs } from './run'
import type { Chapter, Crew, Fixture, Shot, Stage, WorldProps } from './types'
import { exerciseFor } from './equipment/exercises'

export type FieldFix = { x: number; z: number; speed: number; yaw: number; contact?: Contact }

type SceneProps = {
  chapter: Chapter
  stage: Stage
  index: number
  phase: WorldProps['phase']
  run: ChapterRun
  reduced: boolean
  synced: boolean
  quality?: GraphicsQuality
  field: FieldRefs
  fixture: Fixture|null
  onReady: () => void
  onFailed: () => void
  onTime: (seconds: number, velocity: number) => void
  onFix: (fix: FieldFix) => void
  onUse: (contact: Contact) => void
}

class WebGLBoundary extends Component<{ onFailed: () => void; children: ReactNode },{ failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFailed() }
  render() { return this.state.failed ? null : this.props.children }
}

function shotTime(shot: Shot) {
  return shot.seconds ?? 5.2
}

function Camera({ chapter, stage, index, phase, reduced, field, onFix, onTime, synced, run, fixture }: SceneProps) {
  const eye = useMemo(() => new Vector3(), [])
  const target = useMemo(() => new Vector3(), [])
  const endEye = useMemo(() => new Vector3(), [])
  const endTarget = useMemo(() => new Vector3(), [])
  const lastEye = useMemo(() => new Vector3(), [])
  const lastLook = useMemo(() => new Vector3(), [])
  const rotation = useMemo(() => new Euler(0,0,0,'YXZ'), [])
  const stationAngle = useMemo(() => new Quaternion(), [])
  const normalAngle = useMemo(() => new Quaternion(), [])
  const lookAt = useMemo(() => new Matrix4(), [])
  const equipmentPoint = useMemo(() => new Vector3(), [])
  const focus = useRef(0)
  const state = useRef({ pitch: 0, glance: 0, published: 0, age: 0, stride: 0, phase: '' })
  const checking=needsCheck(stage,index,run)
  const contacts: Contact[] = checking ? stage.crew.filter(member=>!run.checked.includes(member.id)) : [...stage.fixtures,...stage.crew]
  const film = phase === 'ending' || phase === 'report' ? chapter.ending : stage.shot

  useLayoutEffect(() => {
    resetField(field,stage.spawn)
    state.current = { pitch: 0, glance: 0, published: 0, age: 0, stride: 0, phase: '' }
  }, [field,index,stage.spawn])

  useFrame(({ camera,size },delta) => {
    const dt = Math.min(delta,.055)
    const local = state.current
    if (local.phase !== phase) {
      if (phase==='film' && local.phase==='fail') resetField(field,stage.spawn)
      local.phase = phase
      local.age = 0
      local.published = 0
      setElapsed(field,0)
      lastEye.copy(camera.position)
      camera.getWorldDirection(lastLook).multiplyScalar(4).add(lastEye)
    }
    if (phase !== 'fail' && synced) {
      local.age += dt
      setElapsed(field,local.age)
    }
    if (phase !== 'play') {
      focus.current=0
      if(camera instanceof PerspectiveCamera && camera.view?.enabled)camera.clearViewOffset()
      const t = phase === 'report' ? 1 : reduced ? .36 : MathUtils.smootherstep(local.age,0,Math.max(1,shotTime(film)-.45))
      eye.fromArray(film.eye)
      target.fromArray(film.target)
      if (film.to) eye.lerp(endEye.fromArray(film.to),t)
      if (film.look) target.lerp(endTarget.fromArray(film.look),t)
      if (phase !== 'report' && phase !== 'fail' && !reduced && index > 0 && local.age < .72) {
        const blend = MathUtils.smoothstep(local.age,0,.72)
        eye.lerpVectors(lastEye,eye,blend)
        target.lerpVectors(lastLook,target,blend)
      }
      camera.position.copy(eye)
      camera.lookAt(target)
      return
    }

    if(!synced)return
    const rig = field.rig.current
    const input = field.input.current
    const drive = stage.venue === 'drive'
    if(!fixture)moveRig(rig,input,stage,dt,Object.values(field.people.current))
    if(drive)local.glance=MathUtils.clamp(MathUtils.damp(local.glance,0,.75,dt)-input.lookX*.003,-1.28,1.28)
    const keyboardPitch = stage.fixed ? Number(input.buttons.has('ArrowUp') || input.buttons.has('KeyW')) - Number(input.buttons.has('ArrowDown') || input.buttons.has('KeyS')) : 0
    local.pitch=MathUtils.clamp(local.pitch-input.lookY*.0033+keyboardPitch*dt*1.45,-1.22,1.08)
    resetLook(input)
    const ground=stage.terrain?.(rig.x,rig.z)??stage.spawn.at[1]
    local.stride += (Math.abs(rig.speed)+.1)*dt
    const bob = reduced || stage.fixed ? 0 : Math.sin(local.stride*3.9)*Math.min(.031,Math.abs(rig.speed)*.008)
    const height = stage.fixed ? stage.spawn.at[1] : ground + (drive ? 1.55 : 1.64) + bob
    const sin=Math.sin(rig.yaw),cos=Math.cos(rig.yaw)
    const driverX=drive ? -.39*cos+.31*sin : 0
    const driverZ=drive ? .39*sin+.31*cos : 0
    camera.position.set(rig.x+driverX,height,rig.z+driverZ)
    rotation.set(local.pitch+(drive&&!reduced?rig.pitch*.48:0),rig.yaw+local.glance,drive&&!reduced?rig.roll*.45:0)
    normalAngle.setFromEuler(rotation)
    if(fixture)equipmentPoint.fromArray(fixture.at)
    focus.current=reduced?Number(!!fixture):MathUtils.damp(focus.current,Number(!!fixture),15,dt)
    if(focus.current>.003&&equipmentPoint.distanceToSquared(camera.position)>.02){
      stationAngle.setFromRotationMatrix(lookAt.lookAt(camera.position,equipmentPoint,camera.up))
      camera.quaternion.copy(normalAngle).slerp(stationAngle,focus.current*.96)
    }else camera.quaternion.copy(normalAngle)
    if(camera instanceof PerspectiveCamera){
      if(focus.current>.003){
        const wide=size.width>670 || size.height<500 && size.width>size.height
        camera.setViewOffset(size.width,size.height,wide?size.width*.13*focus.current:0,wide?0:size.height*.22*focus.current,size.width,size.height)
      }else if(camera.view?.enabled)camera.clearViewOffset()
    }

    local.published += dt
    if(local.published >= .1) {
      onTime(local.published,Math.abs(rig.speed))
      local.published = 0
      if(fixture)return
      let best: Contact | undefined
      let priority = -Infinity
      for (const contact of contacts) {
        if(!('name' in contact)&&contact.arrival || !usableAt(stage,contact,field) || !available(contact,index,stage,run)) continue
        const [cx,cy,cz] = contactAt(contact,field)
        const dx=cx-rig.x,dz=cz-rig.z
        const dist=Math.max(.05,Math.hypot(dx,dz))
        const dot = (-dx*Math.sin(rig.yaw+local.glance)-dz*Math.cos(rig.yaw+local.glance))/dist
        const score=dot*2.3-dist*.39-Math.abs(cy-height)*.08-(!checking&&'name' in contact?1.75:0)
        if(score>priority) { best=contact;priority=score }
      }
      onFix({ x:rig.x,z:rig.z,yaw:rig.yaw+local.glance,speed:rig.speed,contact:best })
    }
  })
  return null
}

function CrewMember({ crew, index, phase, stage, reduced, checked, speaking, synced, field, late, storyCrew }: {
  crew: Crew; index: number; phase: SceneProps['phase']; stage: Stage; reduced: boolean; checked: boolean; speaking: boolean; synced: boolean; field: FieldRefs; late: boolean
  storyCrew: boolean
}) {
  const actor = useRef<Group>(null)
  const joints=useRef<(Group|null)[]>([])
  const walk=useRef(startWalk(crew.at[0],crew.at[2],crew.yaw ?? 0))
  const next=useRef(0)
  useFrame(({clock},delta)=>{
    if (!actor.current) return
    const route = crew.path
    const s=walk.current
    if (route?.length && checked && phase==='play' && synced && !reduced) {
      const point=route[next.current]
      if(walkTo(s,point[0],point[2],crew.yaw??0,Math.min(delta,.05),1.45) && next.current<route.length-1)next.current++
    }
    const y = stage.terrain?.(s.x,s.z) ?? crew.at[1]
    actor.current.position.set(s.x,y,s.z)
    actor.current.rotation.y=s.yaw
    trackPerson(field,crew.id,[s.x,y,s.z])
    if(storyCrew) return
    if(!crew.seated)poseCrew(joints.current,s,clock.elapsedTime,index,reduced,speaking&&synced&&s.speed<.25)
    else if(!reduced){
      const nod = speaking && synced ? Math.sin(clock.elapsedTime*3.2)*.075 : 0
      joints.current[1]?.rotation.set(nod,Math.sin(clock.elapsedTime*1.2+index)*.10,0)
      if(joints.current[4]) joints.current[4].rotation.x=-.12+nod*2
    }
  })
  return <group ref={actor} position={crew.at} scale={crew.actorScale ?? 1} rotation={[0,crew.yaw??0,0]}>
    {storyCrew ? <Suspense fallback={null}><group position-z={crew.seated ? .12 : 0}>
      <AstronautCharacter motion={crew.seated ? 'seated' : 'idle'} name={crew.name} lunar={false}
        variant={index % 2 ? 'aldrin' : 'armstrong'} pace={reduced ? .05 : speaking ? 1.18 : .77}/>
    </group></Suspense> : <Astronaut index={index} seated={crew.seated} fictionalMarks={false} surname={crew.name.split(' ').at(-1)} late={late}
      equipment={stage.crewKit??(stage.venue==='surface'||stage.venue==='drive'?'eva':'flight')}
      rig={(slot,group)=>{joints.current[slot]=group}}/>}
  </group>
}

function StationMarker({ contact, stage, field, run, index, onUse, storyCrew }: Pick<SceneProps,'field'|'run'|'index'|'stage'|'onUse'> & {
  contact: Contact; storyCrew?: boolean
}) {
  const marker=useRef<Group>(null)
  const button=useRef<HTMLButtonElement>(null)
  const pressed=useRef(false)
  const name='name' in contact
  const checked=name && run.checked.includes(contact.id)
  const ready=available(contact,index,stage,run)
  const label=name?contact.name:contact.label
  const passive=!name&&contact.arrival
  const puzzle=!name&&!!exerciseFor(contact.id)
  const activeCheck=needsCheck(stage,index,run)
  useFrame(() => {
    if(!marker.current) return
    const [x,y,z]=contactAt(contact,field)
    const at = name ? (storyCrew && contact.seated ? 1.54 : 1.87) * (contact.actorScale??1) : .21
    marker.current.position.set(x,y+at,z)
    if(button.current&&name)button.current.hidden=!activeCheck&&!usableAt(stage,contact,field)
  })
  return <group ref={marker} position={contact.at}><Html center zIndexRange={[4,1]} style={{pointerEvents:'none'}}>
    {passive?<span className="campaign-marker"><i aria-hidden="true">◆</i>{label}</span>:
    <button ref={button} type="button" className="campaign-marker" data-crew={name} data-checked={checked} data-ready={ready} data-checking={activeCheck}
      style={{pointerEvents:'auto'}} aria-label={name?`Talk to ${label}`:label}
      onPointerDown={event=>{
        event.stopPropagation()
        if(event.button===0)pressed.current=true
      }}
      onClick={event=>{if(event.detail===0||pressed.current)onUse(contact);pressed.current=false}}>
      <i aria-hidden="true">{name?(checked?'✓':'◉'):puzzle?'⊞':'◆'}</i>{label}
    </button>}
  </Html></group>
}

function SceneContent(props: SceneProps) {
  const { chapter, stage, index, phase, run, reduced, field, onUse, fixture, synced, quality }=props
  const World=chapter.World
  const check = needsCheck(stage,index,run)
  const fixtures = stage.fixtures.filter(fixture=>available(fixture,index,stage,run))
  return <>
    <Camera {...props}/>
    <World phase={phase} stage={index} values={run.values} reduced={reduced} rig={field.rig} elapsed={field.elapsed}/>
    {(phase==='play'||phase!=='fail'&&!stage.hideCrewInFilm) && stage.crew.map((crew,i)=><CrewMember key={`${index}-${crew.id}`} crew={crew}
      index={i} phase={phase} stage={stage} reduced={reduced} checked={run.checked.includes(crew.id)}
      speaking={!!run.line?.name.includes(crew.name)} synced={synced} field={field}
      late={chapter.id==='rover'||chapter.id==='orion'} storyCrew={quality !== undefined}/>)}
    {phase==='play' && !fixture && <>
      {stage.crew.filter(crew=>!check || !run.checked.includes(crew.id))
        .map(crew=><StationMarker key={crewKey(crew)} contact={crew} stage={stage} index={index} field={field} run={run} onUse={onUse} storyCrew={quality !== undefined}/>)}
      {fixtures.map(fixture=><StationMarker key={fixture.id} contact={fixture} stage={stage} index={index} field={field} run={run} onUse={onUse}/>)}
    </>}
  </>
}

export default function CampaignScene(props: SceneProps) {
  const dpr = props.quality === 'low' ? 1 : props.quality === 'medium' ? 1.3 : props.quality === 'high' ? 1.65 : 1.5
  return <WebGLBoundary onFailed={props.onFailed}><Canvas dpr={[1,dpr]} shadows={props.quality !== 'low'}
    camera={{ position:props.stage.shot.eye,fov:62,near:.035,far:4800 }}
    gl={{ antialias:props.quality !== 'low',powerPreference:'high-performance' }} onCreated={props.onReady}>
    <SceneContent {...props}/>
  </Canvas></WebGLBoundary>
}
