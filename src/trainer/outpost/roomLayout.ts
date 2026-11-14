import type { Room } from './helmet'
import { stations } from './views'
import type { Position } from './views'

type Cabin = {
  halfWidth: number; halfDepth: number; shoulder: number; roof: number; upperWidth: number
  floor: number; yaw: number; aisle: number; rackEnd: number; hatchWidth: number; hatchHeight: number; color: string; code: string
}

export const cabins: Record<Room, Cabin> = {
  habitat: { halfWidth: 2.12, halfDepth: 1.64, floor: .32, yaw: 0, shoulder: 1.94, roof: 2.55,
    upperWidth: 1.52, aisle: 1.05, rackEnd: .94, hatchWidth: 1.13, hatchHeight: 1.98, color: '#597d92', code: 'HAB–01' },
  greenhouse: { halfWidth: 1.83, halfDepth: 1.95, floor: .29, yaw: 0, shoulder: 1.49, roof: 2.39,
    upperWidth: .81, aisle: .72, rackEnd: 1.26, hatchWidth: 1.08, hatchHeight: 1.95, color: '#668675', code: 'BIO–02' },
  shelter: { halfWidth: 1.57, halfDepth: 1.39, floor: .24, yaw: 0, shoulder: 1.84, roof: 2.29,
    upperWidth: 1.11, aisle: .66, rackEnd: 1.16, hatchWidth: 1.02, hatchHeight: 1.98, color: '#8a795f', code: 'RAD–03' },
  lab: { halfWidth: 1.46, halfDepth: 1.28, floor: .27, yaw: 0, shoulder: 1.75, roof: 2.34,
    upperWidth: 1.06, aisle: .59, rackEnd: .70, hatchWidth: .98, hatchHeight: 1.99, color: '#517e81', code: 'LAB–04' },
  lander: { halfWidth: 1.44, halfDepth: 1.42, floor: 1.36, yaw: -Math.PI / 2, shoulder: 1.64, roof: 2.2,
    upperWidth: 1.03, aisle: .74, rackEnd: 1.07, hatchWidth: .91, hatchHeight: 1.78, color: '#a58153', code: 'LDR–01' },
}

export function cabinPoint(room: Room, x: number, y: number, z: number): Position {
  const [ox, , oz] = stations[room].position
  const { floor, yaw } = cabins[room]
  return [ox + x * Math.cos(yaw) + z * Math.sin(yaw), floor + y, oz - x * Math.sin(yaw) + z * Math.cos(yaw)]
}

export function cabinApproach(room: Room, distance: number) {
  const [x, , z] = cabinPoint(room, 0, 0, cabins[room].halfDepth + distance)
  return { x, z, yaw: cabins[room].yaw + Math.PI }
}

export const nearCabinExit = (room: Room, z: number) => z > cabins[room].halfDepth - .76

export const cabinEntry = (room: Room) => ({ x: 0, z: cabins[room].halfDepth - .42, yaw: 0 })
export const consolePosition = [0, 1.35, -.993] satisfies Position

export const cabinRooms = Object.keys(cabins) as Room[]

export const doors = Object.fromEntries(cabinRooms.map(room => {
  const { x, z } = cabinApproach(room, room === 'lander' ? 1.17 : .48)
  return [room, [x, z]]
})) as Record<Room, [number, number]>
