import type { MutableRefObject } from 'react'
import { MathUtils } from 'three'
import type { Position } from '../outpost/views'
import type { Crew, Fixture, Rig, Spot, Stage } from './types'
import { exerciseFor } from './equipment/exercises'

export type Values = Record<string, number>
export type Radio = { name: string; line: string }
export type ChapterRun = {
  values: Values
  checked: string[]
  budget: number
  line?: Radio
  failure?: string
}
export type Contact = Crew | Fixture
export type Input = { buttons: Set<string>; lookX: number; lookY: number }
export type FieldRefs = {
  input: MutableRefObject<Input>
  rig: MutableRefObject<Rig>
  elapsed: MutableRefObject<number>
  people: MutableRefObject<Record<string,Position>>
}

export const crewKey = (crew: Crew) => `crew-${crew.id}`
export const contactKey = (contact: Contact) => 'name' in contact ? crewKey(contact) : contact.id
export const currentValue = (fixture: Fixture, values: Values) => values[fixture.id] ?? fixture.start ?? 0
export const fixtureDone = (fixture: Fixture, values: Values) => currentValue(fixture, values) === (fixture.goal ?? 1)

export function beginStage(stage: Stage, previous: Values): ChapterRun {
  const values = { ...previous }
  for (const fixture of stage.fixtures) {
    if (fixture.start !== undefined && values[fixture.id] === undefined) values[fixture.id] = fixture.start
  }
  return { values, checked: [], budget: stage.budget?.amount ?? 0, line: stage.talk }
}

export const needsCheck = (stage: Stage, index: number, run: ChapterRun) =>
  (index === 0 || stage.returnCrew === true) && stage.crew.some(person => !run.checked.includes(person.id))

export function objectReady(stage: Stage, fixture: Fixture, values: Values) {
  return fixture.requires?.every(id => {
    const dependency = stage.fixtures.find(item => item.id === id)
    return dependency ? fixtureDone(dependency, values) : (values[id] ?? 0) > 0
  }) ?? true
}

export function finishedStage(stage: Stage, index: number, run: ChapterRun) {
  if (needsCheck(stage, index, run) || run.failure) return false
  if (stage.complete) return stage.complete(run.values)
  return stage.fixtures.filter(fixture => !fixture.wrong).every(fixture => fixtureDone(fixture, run.values))
}

export function consumeBudget(run: ChapterRun, stage: Stage, cost: number): ChapterRun {
  if (!stage.budget || cost === 0 || run.failure) return run
  const remaining = Math.min(stage.budget.amount, Math.max(0, run.budget - cost))
  return remaining > 0
    ? { ...run, budget: remaining }
    : { ...run, budget: 0, failure: `${stage.budget.label} depleted. Reset this part of the reenactment and try a more direct route.` }
}

export function operateContact(stage: Stage, index: number, run: ChapterRun, actor: string, contact: Contact, solved = false): ChapterRun {
  if ('name' in contact) {
    return {
      ...run,
      checked: run.checked.includes(contact.id) ? run.checked : [...run.checked, contact.id],
      line: { name: contact.name, line: contact.line },
    }
  }
  if (needsCheck(stage, index, run)) {
    return { ...run, line: { name: 'Crew check', line: 'Talk to the crew beside you before operating the equipment.' } }
  }
  if (!objectReady(stage, contact, run.values)) {
    return { ...run, line: { name: contact.label, line: contact.hint ?? 'Follow the highlighted control first.' } }
  }
  if (fixtureDone(contact, run.values) && contact.kind !== 'toggle' && !contact.wrong) return run
  if (exerciseFor(contact.id) && !solved) return run
  const charged = consumeBudget(run, stage, contact.cost ?? 0)
  if (charged.failure) return charged
  if (contact.wrong) return { ...charged, line: { name: contact.label, line: contact.wrong } }
  const current = currentValue(contact, run.values)
  const goal = contact.goal ?? 1
  const next = contact.kind === 'toggle' ? Number(!current) : goal
  const values = { ...run.values, [contact.id]: next }
  for (const completed of contact.completes ?? []) values[completed] = 1
  if (contact.exclusive && next > 0) {
    for (const item of stage.fixtures) if (item.id !== contact.id && item.exclusive === contact.exclusive) values[item.id] = 0
  }
  const divider = contact.reply?.indexOf(' · ') ?? -1
  const line = contact.reply ? divider > 0
    ? { name:contact.reply.slice(0,divider),line:contact.reply.slice(divider+3) }
    : { name:actor,line:contact.reply }
    : undefined
  return { ...charged, values, line: next === goal ? line ?? charged.line : charged.line }
}

export function available(contact: Contact, index: number, stage: Stage, run: ChapterRun) {
  if ('name' in contact) return true
  if (needsCheck(stage,index,run) || !objectReady(stage,contact,run.values)) return false
  return !fixtureDone(contact,run.values) || contact.kind === 'toggle' || !!contact.wrong
}

export function contactAt(contact: Contact, field: FieldRefs): Position {
  return 'name' in contact ? field.people.current[contact.id] ?? contact.at : contact.at
}

export function usableAt(stage: Stage, contact: Contact, field: FieldRefs) {
  const point = contactAt(contact,field)
  const { x,z } = field.rig.current
  const range = 'name' in contact ? (stage.fixed ? 2.9 : 2.1)
    : contact.range ?? (stage.fixed || stage.venue === 'drive' ? 2.45 : 1.62)
  return Math.hypot(x-point[0],z-point[2]) <= range
}

export function resetField(field: FieldRefs, spawn: Spot) {
  const [x,,z]=spawn.at
  field.rig.current={x,z,yaw:spawn.yaw,speed:0,pitch:0,roll:0}
  field.people.current={}
  field.input.current.lookX=0
  field.input.current.lookY=0
  field.elapsed.current=0
}

export function trackPerson(field:FieldRefs,id:string,position:Position) {
  field.people.current[id]=position
}

export function setElapsed(field:FieldRefs,seconds:number) {
  field.elapsed.current=seconds
}

export function resetLook(input: Input) {
  input.lookX=0
  input.lookY=0
}

export function moveRig(rig: Rig, input: Input, stage: Stage, seconds: number, crew: Position[] = []) {
  const held = (key: string, alternate: string) => Number(input.buttons.has(key) || input.buttons.has(alternate))
  const forward = held('KeyW','ArrowUp')-held('KeyS','ArrowDown')
  const strafe = held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
  let { x,z }=rig
  if(stage.venue==='drive'){
    const goal = forward > 0 ? 3.65 : forward < 0 ? -1.65 : 0
    rig.speed = MathUtils.damp(rig.speed,goal,goal ? 1.9 : 4.5,seconds)
    rig.yaw -= strafe * MathUtils.clamp(rig.speed*.36,-.72,1.18) * seconds
    x -= Math.sin(rig.yaw) * rig.speed * seconds
    z -= Math.cos(rig.yaw) * rig.speed * seconds
  }else{
    rig.yaw -= input.lookX*.0034+Number(!!stage.fixed)*strafe*seconds*1.55
    const pace = stage.venue==='surface' ? input.buttons.has('ShiftLeft') ? 4.5 : 3.1 : 1.76
    const movement = Math.hypot(forward,strafe)
    rig.speed = stage.fixed ? 0 : MathUtils.damp(rig.speed,movement ? pace : 0,10,seconds)
    if(!stage.fixed){
      const factor=rig.speed*seconds/Math.max(1,movement)
      x+=(strafe*Math.cos(rig.yaw)-forward*Math.sin(rig.yaw))*factor
      z+=(-strafe*Math.sin(rig.yaw)-forward*Math.cos(rig.yaw))*factor
    }
  }
  const withinSite=stage.boundary??((px:number,pz:number)=>Math.abs(px-stage.spawn.at[0])<.92 && Math.abs(pz-stage.spawn.at[2])<1.22)
  const bounds=(px:number,pz:number)=>withinSite(px,pz) && (stage.fixed||stage.venue==='drive'||crew.every(([cx,,cz])=>{
    const distance=Math.hypot(px-cx,pz-cz)
    return distance>=.43||distance>Math.hypot(rig.x-cx,rig.z-cz)
  }))
  if(bounds(x,z)){
    rig.x=x
    rig.z=z
  }else if(stage.venue==='drive'){
    rig.speed*=.45
  }else{
    if(bounds(x,rig.z))rig.x=x
    if(bounds(rig.x,z))rig.z=z
  }
  if(stage.venue==='drive'&&stage.terrain){
    const terrain=stage.terrain
    const sample=(dx:number,dz:number)=>terrain(rig.x+dx,rig.z+dz)
    const sin=Math.sin(rig.yaw),cos=Math.cos(rig.yaw)
    const pitch=Math.atan2(sample(sin,cos)-sample(-sin,-cos),2)
    const roll=Math.atan2(sample(cos,-sin)-sample(-cos,sin),2)
    rig.pitch=MathUtils.damp(rig.pitch,pitch,6,seconds)
    rig.roll=MathUtils.damp(rig.roll,roll,6,seconds)
  }
}
