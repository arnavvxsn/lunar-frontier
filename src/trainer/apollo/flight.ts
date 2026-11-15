import type { ApolloLandingNumber } from './landingMissions'

export const apolloSource = 'https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.landing.html'
export const apolloReport = 'https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf'
export const landingZone = { x: 18, z: -56, radius: 10 }
export const westCrater = { x: 0, z: -29, radius: 13 }

export type Inputs = { left: boolean; right: boolean; forward: boolean; back: boolean; brake: boolean; descend: boolean; cutoff: boolean }
export type FlightResult = 'landed' | 'crashed' | 'aborted'
export type Descent = {
  x: number; z: number; height: number; vertical: number; vx: number; vz: number; fuel: number; time: number
  rod: number; rodInput: number; rodRepeat: number; contactElapsed: number
  contact: boolean; engineOff: boolean; result: FlightResult | null; reason: string
}

export const safeDrift = 1.8
export const safeDescent = 2.1
export const feetToMeters = .3048
const probeHeight = 1.35
const lunarGravity = 1.62
// The first five landings include a crew cutoff cue. Apollo 17 puts the switch in the player's hands.
const cutoffDelay: Record<ApolloLandingNumber, number> = { 11: 1.7, 12: .64, 14: .67, 15: .62, 16: .70, 17: Infinity }

export const emptyInputs: Inputs = { left: false, right: false, forward: false, back: false, brake: false, descend: false, cutoff: false }
type LandingTarget = typeof landingZone & { depth: number; name: string }
type LandingPlan = {
  start: [x: number, z: number, height: number, fuel: number]
  hazard: typeof westCrater & { label: string; depth: number }
  drift: number
  color: string
  target: LandingTarget
  driftLimit: number
  descentLimit: number
  callout: string
}

export const landingPlans: Record<ApolloLandingNumber, LandingPlan> = {
  11: { start: [0, 0, 32, 65], hazard: { ...westCrater, label: 'ROCKS', depth: 3.3 }, drift: 0, color: '#bcb6ac',
    target: { ...landingZone, depth: landingZone.radius, name: 'Clear ground' }, driftLimit: safeDrift, descentLimit: safeDescent,
    callout: 'The boulder field is ahead. Use the open ground to its right.' },
  12: { start: [29, -9, 29, 72], hazard: { x: 32, z: -47, radius: 14, depth: 3.05, label: 'SURVEYOR' }, drift: -.35, color: '#aaa6a0',
    target: { x: 15, z: -55, radius: 6, depth: 10, name: 'Surveyor rim' }, driftLimit: 1.1, descentLimit: 2,
    callout: 'Aim along the rim, outside Surveyor’s crater. Bring both drift readings close to zero.' },
  14: { start: [38, -5, 34, 68], hazard: { x: 29, z: -46, radius: 11, depth: 2.4, label: 'DOUBLET' }, drift: -.15, color: '#c4bcb2',
    target: { x: 13, z: -51, radius: 7, depth: 8, name: 'Fra Mauro saddle' }, driftLimit: 1.5, descentLimit: 1.9,
    callout: 'Look for the saddle between Doublet and Triplet. Use the recovered radar to watch your height.' },
  15: { start: [3, -12, 34, 64], hazard: { x: -6, z: -44, radius: 20, depth: 5.3, label: 'RILLE' }, drift: .4, color: '#bdb9b1',
    target: { x: 25, z: -64, radius: 11, depth: 9, name: 'Hadley shelf' }, driftLimit: 1.6, descentLimit: 1.8,
    callout: 'Get beyond the ridge before using Shift. The safe shelf is to the right of the rille.' },
  16: { start: [30, -10, 30, 66], hazard: { x: 30, z: -45, radius: 10, depth: 2.7, label: 'CRATER' }, drift: -.4, color: '#d3ccbc',
    target: { x: 17, z: -56, radius: 8, depth: 7, name: 'Descartes bench' }, driftLimit: 1.5, descentLimit: 1.7,
    callout: 'Pick up the narrow bench in the highlands. Extra slow final descent protects the gear on a slope.' },
  17: { start: [7, -3, 38, 67], hazard: { x: 34, z: -63, radius: 14, depth: 3.3, label: 'CAMELOT' }, drift: .25, color: '#b8b0a8',
    target: { x: 15, z: -58, radius: 7, depth: 14, name: 'Valley floor' }, driftLimit: 1.5, descentLimit: 2.3,
    callout: 'Keep to the center of the valley. When CONTACT lights up, press X to stop the engine.' },
}

export function defaultLandingTarget(mission: ApolloLandingNumber = 11) {
  return landingPlans[mission].target
}

export function overLandingTarget(x: number, z: number, mission: ApolloLandingNumber = 11) {
  const target = defaultLandingTarget(mission)
  return Math.hypot((x - target.x) / target.radius, (z - target.z) / target.depth) <= 1
}

export const tripletCrater = { x: -3, z: -60, radius: 11 }
export const hadleyRidge = { x: 10, z: -29, altitude: 28 }

function craterGround(x: number, z: number, center: typeof westCrater, depth: number) {
  const r = Math.hypot(x - center.x, z - center.z) / center.radius
  return .82 * Math.exp(-((r - 1.06) ** 2) / .025) - (r < 1 ? depth * (1 - r * r) ** 2 : 0)
}

export function initialDescent(mission: ApolloLandingNumber = 11): Descent {
  const { start: [x, z, height, fuel], drift } = landingPlans[mission]
  return { x, z, height, fuel, vertical: -1.4, vx: drift, vz: 0, time: 0,
    rod: -4, rodInput: 0, rodRepeat: 0, contactElapsed: 0, contact: false, engineOff: false, result: null, reason: '' }
}

export function pulseDescentRate(flight: Descent, pulse: number) {
  if (flight.engineOff || flight.result) return
  flight.rodRepeat = flight.rodInput === pulse ? .15 : .23
  flight.rodInput = pulse
  flight.rod = Math.min(3, Math.max(-10, flight.rod + pulse))
}

export function apolloGround(x: number, z: number) {
  const r = Math.hypot(x - westCrater.x, z - westCrater.z) / westCrater.radius
  const dip = r < 1 ? 3.3 * (1 - r * r) ** 2 : 0
  const rim = 1.3 * Math.exp(-((r - 1.05) ** 2) / .025)
  const ripple = .34 * Math.sin(.143 * x + .1 * z) * Math.cos(.19 * z)
  return ripple + rim - dip
}

export function flightGround(x: number, z: number, mission: ApolloLandingNumber = 11) {
  if (mission === 11) return apolloGround(x, z)
  const { hazard, target } = landingPlans[mission]
  const otherCrater = mission === 14 ? craterGround(x, z, tripletCrater, 2.9) : 0
  const ridge = mission === 15 ? hadleyRidge.altitude * Math.exp(-(((z - hadleyRidge.z) / 4.5) ** 2) - (((x - hadleyRidge.x) / 22) ** 2)) : 0
  const crater = craterGround(x, z, hazard, hazard.depth) + otherCrater + ridge
  const ripple = .29 * Math.sin(.14 * x + .10 * z + mission) * Math.cos(.19 * z)
  const distance = Math.hypot((x - target.x) / target.radius, (z - target.z) / target.depth)
  const blend = Math.min(1, Math.max(0, (distance - 1) / .55))
  const weight = blend * blend * (3 - 2 * blend)
  return apolloGround(x, z) * (1 - weight) + (crater + ripple) * weight
}

export function stepFlight(flight: Descent, inputs: Inputs, dt: number, mission: ApolloLandingNumber = 11) {
  if (flight.result) return
  const { left, right, forward, back, brake, descend, cutoff } = inputs
  const plan = landingPlans[mission]
  const heightAboveSurface = flight.height - flightGround(flight.x, flight.z, mission)
  const inContactBand = heightAboveSurface <= probeHeight && flight.vertical <= .01
  const atTarget = overLandingTarget(flight.x, flight.z, mission)
  flight.contact = inContactBand && flight.fuel > 0 && !flight.engineOff
  flight.contactElapsed = flight.contact ? flight.contactElapsed + dt : 0
  if (flight.contact && (cutoff || atTarget && flight.contactElapsed >= cutoffDelay[mission])) flight.engineOff = true

  // The computer follows the selected vertical rate while the astronaut commands attitude and translation.
  const pulse = Number(brake) - Number(descend)
  if (pulse === 0 || flight.engineOff) {
    flight.rodInput = 0
  } else if (flight.rodInput !== pulse || flight.rodRepeat <= 0) {
    pulseDescentRate(flight, pulse)
  } else flight.rodRepeat -= dt
  const steer = flight.engineOff ? 0 : Number(right) - Number(left)
  const pitch = flight.engineOff ? 0 : Number(back) - Number(forward)
  const commandedRate = flight.rod * feetToMeters
  const target = mission === 17 && inContactBand && atTarget ? Math.max(-.47, commandedRate) : commandedRate
  const drag = Math.exp(-dt * (flight.engineOff ? 0 : brake ? 2.18 : .94))
  flight.vx = flight.vx * drag + steer * 5.4 * dt
  flight.vz = flight.vz * drag + pitch * 6.1 * dt
  flight.x += flight.vx * dt
  flight.z += flight.vz * dt
  flight.vertical += flight.engineOff || flight.fuel <= 0 ? -lunarGravity * dt : (target - flight.vertical) * (1 - Math.exp(-dt * 2.7))
  flight.height += flight.vertical * dt
  if (!flight.engineOff) flight.fuel = Math.max(0, flight.fuel - dt * (.88 + (brake ? .72 : 0) + (Math.abs(steer) + Math.abs(pitch)) * .15))
  flight.time += dt

  const landingGround = flightGround(flight.x, flight.z, mission)
  if (Math.abs(flight.x) > 67 || flight.z > 48 || flight.z < -117) {
    flight.result = 'aborted'
    flight.reason = 'The lunar module left the landing corridor. The crew aborted the descent.'
  } else if (flight.height <= landingGround + .18) {
    flight.height = landingGround + .18
    const clear = overLandingTarget(flight.x, flight.z, mission)
    const gearLimit = flight.engineOff ? Math.max(2.55, plan.descentLimit) : plan.descentLimit
    const slow = Math.hypot(flight.vx, flight.vz) <= plan.driftLimit && flight.vertical >= -gearLimit
    const shutDown = mission !== 17 || flight.engineOff
    const hitRidge = mission === 15 && !clear && Math.abs(flight.z - hadleyRidge.z) < 5
    flight.result = clear && slow && shutDown ? 'landed' : 'crashed'
    if (hitRidge) flight.reason = 'Falcon came down on the ridge. Keep your altitude until you pass the ridge line.'
    else if (!clear) flight.reason = 'The lunar module touched down outside the surveyed landing zone.'
    else if (!slow) flight.reason = 'The lunar module touched down too fast for the landing gear.'
    else if (!shutDown) flight.reason = 'The descent engine was still running at contact. Wait for CONTACT before you cut the engine.'
    else {
      flight.engineOff = true
      flight.reason = 'Touchdown on clear ground.'
    }
  }
}
