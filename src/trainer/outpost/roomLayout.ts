import type { Room } from './helmet'
import type { Position } from './views'

// Interior fixtures use a six-unit authoring space. Scale it to the pressure shell.
export const cabinScale: Record<Room, Position> = {
  habitat: [.79, .94, .54],
  greenhouse: [.64, .86, .48],
  lander: [.5, .76, .45],
}

export const exitHeading: Record<Room, number> = { habitat: Math.PI, greenhouse: Math.PI, lander: Math.PI / 2 }
