import { MathUtils } from 'three'
import type { Position } from '../../outpost/views'

const radians = Math.PI / 180
export const antaresTilt = 7 * radians
export const saddle = { x: 8, z: -28 }
const cone = { x: 29, z: -49, radius: 20.8, depth: 7.1 }
const elbow = { x: -11.8, z: -32.8, radius: 9.7, depth: 3.2 }

type Basin = { x: number; z: number; radius: number; depth: number }
export type Site = 'cone' | 'slope' | 'rover'

function impact(x: number, z: number, basin: Basin) {
  const fromRim = Math.hypot(x - basin.x, z - basin.z) / basin.radius
  if (fromRim > 1.65) return 0
  const bowl = fromRim < 1 ? -basin.depth * (1 - fromRim * fromRim) ** 1.28 : 0
  return bowl + basin.depth * .14 * Math.exp(-((fromRim - 1.035) ** 2) / .027)
}

export function swell(x: number, z: number, cx: number, cz: number, rx: number, rz: number, height: number) {
  return height * Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2))
}

const fraMauroBasins: Basin[] = [
  cone,
  { x: 9.4, z: -7.2, radius: 4.1, depth: 1.1 },
  { x: -8.3, z: -13.7, radius: 6.1, depth: 1.65 },
  { x: -11.4, z: 3.6, radius: 7.1, depth: 1.6 },
  { x: 20.5, z: .36, radius: 5.7, depth: 1.35 },
  { x: 2.1, z: -23.2, radius: 3.2, depth: .8 },
  { x: 18.1, z: -21.2, radius: 3.5, depth: .9 },
  { x: -21.7, z: -26.5, radius: 11.3, depth: 2.7 },
  { x: 39.1, z: -18.7, radius: 11, depth: 1.8 },
]

const hadleyBasins: Basin[] = [
  elbow,
  { x: 1.6, z: -12.7, radius: 4.3, depth: 1.45 },
  { x: 11, z: -23.3, radius: 5.1, depth: 1.8 },
  { x: -10.4, z: -9, radius: 3, depth: .95 },
  { x: 16.5, z: 1, radius: 6.8, depth: 2.1 },
  { x: 20.5, z: -38, radius: 7.2, depth: 2.1 },
  { x: -29, z: -56, radius: 9, depth: 2.75 },
]

function fraMauro(x: number, z: number) {
  const tilt = -x * Math.tan(antaresTilt) * Math.exp(-((Math.hypot(x, z) / 11) ** 2))
  const climb = swell(x,z,26,-49,35,30,8.8) + swell(x,z,18,-42,37,32,3.8)
  const highlands = swell(x,z,-46,-58,35,24,7.4) + swell(x,z,28,35,27,18,5.5)
  const regolith = .12 * Math.sin(x * .5 + z * .34) + .16 * Math.sin(z * .32 - x * .16)
  const footprint = MathUtils.smoothstep(Math.hypot(x, z),4.4,8.9)
  return tilt + footprint * (climb + highlands + regolith + fraMauroBasins.reduce((sum, basin) => sum + impact(x,z,basin),0))
}

const rilleX = (z: number) => -26 + 5.5 * Math.sin((z + 34) * .05) + .12 * (z + 30)

function hadley(x: number, z: number) {
  const valley = .23 * Math.sin(z * .20 + x * .113) + .16 * Math.sin(x * .34 - z * .14)
  const wall = 1 - MathUtils.smoothstep(Math.abs(x - rilleX(z)),4.6,10.1)
  const rille = -5.6 * wall
  const delta = swell(x,z,31,-50,23,30,13.5)
  const slope = swell(x,z,41,-38,25,61,5.8)
  const footprint = MathUtils.smoothstep(Math.hypot(x, z),4.0,8.5)
  return (valley + rille + delta + slope + hadleyBasins.reduce((sum, basin) => sum + impact(x,z,basin),0)) * footprint
}

export const coneGround = fraMauro
export const roverGround = hadley

export function coneBounds(x: number, z: number) {
  return x >= -16 && x <= 23 && z >= -41 && z <= 14
    && Math.hypot(x - saddle.x, z - saddle.z) > .86
    && !(Math.abs(x) < 2.45 && Math.abs(z) < 2.48)
}

export const roverObstacles = [[2.45,-14.8,1.1],[-4.4,-14.2,.51],[-9.25,-21.35,1.25],[2.9,-26.4,.81],[9.2,-7.9,1.4]]
export function roverBounds(x: number, z: number) {
  return x > -15.5 && x < 15.5 && z > -33.8 && z < 10.2
    && !(Math.abs(x) < 2.45 && Math.abs(z) < 2.48)
    && Math.hypot(x-elbow.x,z-elbow.z) > 7.25
    && roverObstacles.every(([sx,sz,r]) => Math.hypot(x-sx,z-sz) > r)
}

export const coreSite = { x: 1.05, z: -13.3 }
export const elbowStop = { x: -2.98, z: -26.7 }
export const elbowSample = { x: -3.48, z: -28.8 }
export const metPark = { x: -2.14, z: 4.55 }
export const airlock = { x: .12, z: 4.92 }

export const groundAt = (height:(x:number,z:number)=>number,x:number,z:number,lift=0): Position => [x,height(x,z)+lift,z]
export const onFraMauro = (x:number,z:number,lift=0) => groundAt(coneGround,x,z,lift)
export const onHadley = (x:number,z:number,lift=0) => groundAt(roverGround,x,z,lift)

export const roverPark: Position = [4.65,0,5]
