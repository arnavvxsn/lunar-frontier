import { MathUtils } from 'three'
import type { Fixture, Objective } from './playbook'

export type Input = { keys: Set<string>; look: [number, number] }
export type Pilot = { x: number; z: number; yaw: number; pitch: number }
export const startPosition = (outdoor = false): Pilot => ({ x: 0, z: 2.35, yaw: outdoor ? Math.PI : 0, pitch: -.12 })
export type PilotInput = { forward: number; strafe: number; look: [number, number] }

export function movePilot(s: Pilot, movement: PilotInput, delta: number, doorOpen: boolean) {
  const {forward, strafe, look} = movement
  const yaw = MathUtils.euclideanModulo(s.yaw-look[0]*.003+Math.PI,Math.PI*2)-Math.PI
  const pitch = MathUtils.clamp(s.pitch-look[1]*.003,-.75,.62)
  const speed = 3.05*delta/Math.max(1,Math.hypot(forward,strafe))
  const nextX = MathUtils.clamp(s.x+(strafe*Math.cos(yaw)-forward*Math.sin(yaw))*speed,-2.12,2.12)
  const nextZ = MathUtils.clamp(s.z+(-strafe*Math.sin(yaw)-forward*Math.cos(yaw))*speed,-.48,doorOpen?5.07:2.79)
  const passesWall = (x:number,z:number) => !doorOpen || z<3.04 || z>3.40 || Math.abs(x)<1.15
  const x = passesWall(nextX,s.z)?nextX:s.x
  const z = passesWall(x,nextZ)?nextZ:s.z
  return { x,z,yaw,pitch }
}
export const markWindow = (v: number) => v >= .61 && v <= .86

export type Run = { values: Record<string, number>; warning: string; lastFront?: number }
export const initialRun: Run = { values: {}, warning: '' }

export const setting = (run: Run, fixture: Fixture) => run.values[fixture.id] ?? fixture.start ?? 0
export const goal = (fixture: Fixture) => fixture.target ?? 1
export const done = (run: Run, fixture: Fixture) => setting(run, fixture) === goal(fixture)
export const solved = (run: Run, objective: Objective) => objective.controls.every(fixture => done(run, fixture))

export function operate(run: Run, objective: Objective, fixture: Fixture, onMark: boolean, front?: number): Run {
  if (objective.ordered && objective.controls.slice(0, objective.controls.indexOf(fixture)).some(item => !done(run, item))) {
    return { ...run, warning: 'Finish the earlier control first. Follow the highlighted marker.' }
  }
  const current = setting(run, fixture)
  if (fixture.action === 'press' && !onMark) {
    return { ...run, warning: 'Wait for the moving front to reach the bright mark.' }
  }
  if (fixture.action === 'press' && front !== undefined && run.lastFront === front) {
    return { ...run, warning: 'Front recorded. Wait for the next one.' }
  }
  const next = fixture.action === 'switch' ? 1 - current
    : fixture.action === 'turn' || fixture.action === 'press' ? Math.min(goal(fixture), current + 1) : goal(fixture)
  const updated = { values: { ...run.values, [fixture.id]: next }, warning: '', lastFront: fixture.action === 'press' ? front : run.lastFront }
  const forces = objective.controls.find(item => item.id === 'arena')
  if (forces) {
    const load = objective.controls.reduce((sum, control, i) => sum + setting(updated, control) * [4, 3, 5][i], 0)
    if (load > 7) {
      return { values: { clinic: 0, radio: 0, arena: 0 }, warning: 'Backup bus tripped. Switch on just the clinic and radio.' }
    }
  }
  return updated
}

export const signalPeriod = 2.5
export const signalPosition = (time: number) => (time % signalPeriod) / signalPeriod

export function activeFixture(objective: Objective, run: Run, id: string) {
  const index = objective.controls.findIndex(item => item.id === id)
  return index >= 0 && (!objective.ordered || objective.controls.slice(0,index).every(item => done(run,item)))
}
