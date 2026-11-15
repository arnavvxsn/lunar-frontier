import type { ComponentType } from 'react'
import type { Position } from '../outpost/views'

export type ChapterId = 'lightning' | 'lifeboat' | 'abort' | 'cone' | 'rover' | 'slope' | 'orion'
export type Venue = 'command' | 'lunar' | 'surface' | 'drive'
export type Spot = { at: Position; yaw: number }
export type Shot = { eye: Position; target: Position; to?: Position; look?: Position; title: string; caption: string; seconds?: number }
export type Crew = { id: string; name: string; role: string; at: Position; yaw?: number; seated?: boolean; path?: Position[]; line: string; actorScale?: number }
export type Fixture = {
  id: string; label: string; at: Position; yaw?: number; range?: number
  kind?: 'switch' | 'dial' | 'key' | 'tool' | 'sample' | 'zone' | 'hold' | 'toggle'
  goal?: number; requires?: string[]; reply?: string; hint?: string; arrival?: boolean; completes?: string[]
  wrong?: string; cost?: number; exclusive?: string; start?: number
}
export type Stage = {
  title: string; goal: string; venue: Venue; spawn: Spot; shot: Shot; fixtures: Fixture[]; player?: string
  crew: Crew[]; talk?: { name: string; line: string }; budget?: { label: string; amount: number; drain: number }
  complete?: (values: Record<string,number>) => boolean
  terrain?: (x:number,z:number) => number
  boundary?: (x:number,z:number) => boolean
  crewKit?: 'eva' | 'flight' | 'shirtsleeves'
  hideCrewInFilm?: boolean
  returnCrew?: boolean
  fixed?: boolean
}
export type Chapter = {
  id: ChapterId; title: string; mission: string; date: string; place: string; preview: string
  player: string; roster: { name:string; role:string }[]; color: string
  source: { label:string; url:string }[]; stages: Stage[]; ending: Shot; account: string; scale: string
  World: ComponentType<WorldProps>
}
export type Rig = { x:number; z:number; yaw:number; speed:number; pitch:number; roll:number }
export type WorldProps = {
  phase: 'film' | 'play' | 'ending' | 'report' | 'fail'
  stage: number; values: Record<string,number>; reduced: boolean
  rig: React.MutableRefObject<Rig>; elapsed: React.MutableRefObject<number>
}
