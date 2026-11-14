export const apolloSource = 'https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.landing.html'
export const apolloReport = 'https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf'
export const landingZone = { x: 18, z: -56, radius: 10 }
export const westCrater = { x: 0, z: -29, radius: 13 }

export type Inputs = { left: boolean; right: boolean; forward: boolean; back: boolean; brake: boolean; descend: boolean }
export type FlightResult = 'landed' | 'crashed' | 'aborted'
export type Descent = { x: number; z: number; height: number; vertical: number; vx: number; vz: number; fuel: number; time: number; result: FlightResult | null; reason: string }

export const safeDrift = 1.8
export const safeDescent = 2.1

export const emptyInputs: Inputs = { left: false, right: false, forward: false, back: false, brake: false, descend: false }
export const initialDescent = (): Descent => ({ x: 0, z: 0, height: 32, vertical: -1.4, vx: 0, vz: 0, fuel: 65, time: 0, result: null, reason: '' })

export function apolloGround(x: number, z: number) {
  const r = Math.hypot(x - westCrater.x, z - westCrater.z) / westCrater.radius
  const dip = r < 1 ? 3.3 * (1 - r * r) ** 2 : 0
  const rim = 1.3 * Math.exp(-((r - 1.05) ** 2) / .025)
  const ripple = .34 * Math.sin(.143 * x + .1 * z) * Math.cos(.19 * z)
  return ripple + rim - dip
}

export function stepFlight(flight: Descent, inputs: Inputs, dt: number) {
  if (flight.result) return
  const { left, right, forward, back, brake, descend } = inputs
  const steer = Number(right) - Number(left), pitch = Number(back) - Number(forward)
  const ground = apolloGround(flight.x, flight.z)
  const target = flight.fuel <= 0 ? -10 : brake ? 1.05 : descend ? -3.1 : -1.24
  const drag = Math.exp(-dt * (brake ? 2.18 : .94))
  flight.vx = flight.vx * drag + steer * 5.4 * dt
  flight.vz = flight.vz * drag + pitch * 6.1 * dt
  flight.x += flight.vx * dt
  flight.z += flight.vz * dt
  flight.vertical += (target - flight.vertical) * (1 - Math.exp(-dt * 2.7))
  flight.height += flight.vertical * dt
  flight.fuel = Math.max(0, flight.fuel - dt * (.88 + (brake ? .72 : 0) + (Math.abs(steer) + Math.abs(pitch)) * .15))
  flight.time += dt

  if (Math.abs(flight.x) > 67 || flight.z > 48 || flight.z < -117) {
    flight.result = 'aborted'
    flight.reason = 'Eagle left the landing corridor. The crew aborted the descent.'
  } else if (flight.height <= ground + .18) {
    flight.height = ground + .18
    const clear = Math.hypot(flight.x - landingZone.x, flight.z - landingZone.z) <= landingZone.radius
    const slow = Math.hypot(flight.vx, flight.vz) <= safeDrift && flight.vertical >= -safeDescent
    flight.result = clear && slow ? 'landed' : 'crashed'
    flight.reason = clear && slow ? 'Eagle is down on clear ground.' : !clear ? 'Eagle touched down outside the surveyed landing zone.' : 'Eagle touched down too fast for the landing gear.'
  }
}
