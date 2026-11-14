import type { Impact } from '../impact/physics'
import { random } from '../outpost/materials'

export type RoverState = { x: number; z: number; y: number; yaw: number; speed: number; health: number; dust: number; load: number; direction: number; warm: number; shake: number; crash: number; airborne: boolean; vertical: number; pitch: number; roll: number }
export type Ground = (x: number, z: number) => number
export const parked = { x: 7.1, z: 4.4, yaw: Math.PI / 2 }
export const newRover = (): RoverState => ({ ...parked, y: 0, speed: 0, health: 100, dust: 0, load: 0, direction: 0, warm: 0, shake: 0, crash: 0, airborne: false, vertical: 0, pitch: 0, roll: 0 })
export const engineDelay = (direction: number) => direction < 0 ? 4 : 2
export const exitSpeed = 1.05
export const treadLife = 20
export const treadOpacity = (age: number) => .77 * Math.max(0, Math.min(1, (treadLife - age) / 6))
export const fieldDeliveryRadius = 9
export const fieldSites = { drill: [23, 0, 10], ice: [25, 0, -13], samples: [-21, 0, 18] } as const

const palette = ['#6a6862', '#555856', '#85817a', '#9c8f7e', '#494b4a']
const rng = random(214)
function scatter(count: number, near: number, far: number, small: boolean) {
  return Array.from({ length: count }, (_, i) => {
    const angle = i * 2.39996 + rng() * .62
    const radius = near + rng() ** .77 * (far - near)
    const x = Math.cos(angle) * radius * 1.16, z = Math.sin(angle) * radius
    const size = small ? .019 + rng() ** 2 * .11 : .16 + rng() ** 2.75 * 1.19
    return { x, z, size, turn: rng() * 6.28, stretch: .64 + rng() * .58, tint: palette[Math.floor(rng() * palette.length)] }
  })
}
export const boulders = [...scatter(220, 10, 55, false).filter(({x,z}) => Math.hypot(x + .8, z - 10.8) > 3.1 && Math.abs(x + 11.6) + Math.abs(z - 3.4) > 2 && Math.abs(z - 4.4) > 2.2 && Object.values(fieldSites).every(([a,,b]) => Math.hypot(x-a,z-b)>2.5)), { x: 16.5, z: 8, size: .98, turn: .9, stretch: .9, tint: '#82766a' }]
export const pebbles = scatter(660, 2.8, 35, true)
const solidRocks = boulders.filter(rock => rock.size >= .29)
const approach = (value: number, target: number, step: number) => value + Math.sign(target - value) * Math.min(Math.abs(target - value), step)
export const bumpDamage = (speed: number) => Math.max(1, Math.min(68, Math.round(speed ** 2 * .83)))

export function damageRover(rover: RoverState, amount: number) {
  if (amount <= 0) return
  rover.health = Math.max(0, rover.health - amount)
  rover.shake = Math.min(1, .14 + amount / 32)
  rover.crash++
}

export function damageFromImpact(rover: RoverState, strike: Impact) {
  const range = Math.min(13, strike.damageRadius)
  const distance = Math.hypot(rover.x - strike.x, rover.z - strike.z)
  if (distance < range) damageRover(rover, Math.min(100, Math.round(8 + (1 - distance / range) * 71)))
}

export function stepRover(rover: RoverState, throttle: number, steer: number, dt: number, ground: Ground, blocked: (x: number, z: number) => boolean) {
  const direction = rover.health > 0 ? Math.sign(throttle) : 0
  if (direction !== rover.direction) { rover.warm = 0; rover.direction = direction }
  const ready = rover.warm >= engineDelay(direction) - 1e-6
  if (direction) rover.warm = Math.min(engineDelay(direction), rover.warm + dt)
  const condition = rover.health < 22 ? .32 : .52 + .48 * rover.health / 100
  const stall = rover.health > 0 && rover.health < 17 && Math.sin(rover.load * 3.1) > .75
  rover.load = direction ? rover.load + dt : 0
  const drive = direction && ready && !stall ? direction * (direction > 0 ? 8.2 : 4.3) * condition * Math.min(1, Math.abs(throttle)) : 0
  rover.speed = approach(rover.speed, drive, dt * (drive ? 2.55 * condition : 1.56))
  rover.yaw -= steer * Math.sign(rover.speed) * Math.min(1, Math.abs(rover.speed) * .48) * (.58 + .5 * condition) * dt
  const distance = rover.speed * dt
  const x = rover.x + Math.sin(rover.yaw) * distance, z = rover.z + Math.cos(rover.yaw) * distance
  const before = ground(rover.x, rover.z), after = ground(x, z)
  const touchingRock = solidRocks.some(rock => Math.hypot(x - rock.x, z - rock.z) < rock.size + .8)
  const sharpRim = Math.abs(distance) > .002 && after - before > Math.abs(distance) * .82
  if (distance && (Math.abs(x) > 33 || Math.abs(z) > 33 || blocked(x, z) || touchingRock || sharpRim)) {
    const speed = Math.abs(rover.speed)
    damageRover(rover, bumpDamage(speed))
    rover.yaw += Math.min(.28, speed * .028) * (steer < 0 ? -1 : 1)
    rover.speed = 0
    rover.warm = 0
  } else {
    rover.x = x; rover.z = z
    if (!rover.airborne && before - after > Math.abs(distance) * .48 && Math.abs(rover.speed) > 3) { rover.airborne = true; rover.vertical = 0 }
    if (rover.airborne) {
      rover.vertical -= 1.62 * dt
      rover.y += rover.vertical * dt
      if (rover.y <= after) {
        rover.airborne = false
        if (rover.vertical < -1.35) damageRover(rover, Math.round(rover.vertical ** 2 * 2))
      }
    }
    if (!rover.airborne) rover.y = after
    rover.dust = Math.min(1, rover.dust + Math.abs(distance) * .006)
  }
  const front = ground(rover.x + Math.sin(rover.yaw), rover.z + Math.cos(rover.yaw))
  const side = ground(rover.x + Math.cos(rover.yaw), rover.z - Math.sin(rover.yaw))
  rover.pitch = approach(rover.pitch, Math.max(-.34, Math.min(.34, -(front - after))), dt * 1.8)
  rover.roll = approach(rover.roll, Math.max(-.32, Math.min(.32, side - after)), dt * 1.8)
  rover.shake = Math.max(0, rover.shake - dt * 1.86)
}

export const repairJobs = [
  { id: 'wires', title: 'Reconnect the drive wires', amount: 28, threshold: 99 },
  { id: 'fuse', title: 'Replace the motor fuse', amount: 24, threshold: 72 },
  { id: 'coolant', title: 'Top up the coolant', amount: 25, threshold: 48 },
  { id: 'tire', title: 'Patch the wheel', amount: 24, threshold: 24 },
] as const
export type RepairJob = (typeof repairJobs)[number]['id']
export const roverSeats = ['Driver', 'Front right', 'Rear left', 'Rear middle', 'Rear right'] as const
