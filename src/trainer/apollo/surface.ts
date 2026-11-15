import { antaresDimensions } from '../campaign/antares/layout'
import { apolloGround } from './flight'

export type EvaBeat = 'footpad' | 'step' | 'survey' | 'sample'
export type SamplePatch = 'slab' | 'soil'

export const eagleHeading = -.47
export const ladderPadZ = antaresDimensions.span / 2 - .46
export const soilPatch = { x: .91, z: ladderPadZ + 2.54 }
export const slabPatch = { x: -1.37, z: ladderPadZ + 2.76 }
export const stepSeconds = 1.45
export const sampleSeconds = 3.25
export const firstStepsSource = 'https://www.nasa.gov/history/55-years-ago-apollo-11s-one-small-step-one-giant-leap/'

const c = Math.cos(eagleHeading)
const s = Math.sin(eagleHeading)

export function atEagle(x: number, z: number, across: number, forward: number) {
  return [x + across * c + forward * s, z + forward * c - across * s] as const
}

export function localSurface(x: number, z: number, across: number, forward: number) {
  return apolloGround(...atEagle(x, z, across, forward)) - apolloGround(x, z)
}
