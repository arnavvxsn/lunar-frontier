import type { Position } from '../../outpost/views'

const inch = .0254

export const antaresDimensions = {
  height: 6.985, span: 9.449, ascentWidth: 4.293, cabinWidth: 92 * inch,
  flightStationDepth: 42 * inch, flightStationSpacing: 44 * inch, hatch: 32 * inch, dockingTunnel: 32 * inch,
  floor: 3.18, face: 1.26,
}

export const lunarModuleFootpadZ = antaresDimensions.span / 2 - .46
export const lunarModuleLadder = { count: 9, rungSize: [.553, .037, .079] as Position, standOff: .315, topZ: 2.31 }

export function lunarModuleRung(rank: number): Position {
  const step = rank / (lunarModuleLadder.count - 1)
  const baseZ = lunarModuleFootpadZ - .147
  return [0, .756 + step * 2.34, baseZ - step * (baseZ - lunarModuleLadder.topZ)]
}

export const antaresControlPositions = {
  circuit: [.72, 1.12, -.77] as Position,
  backup: [.485, 1.25, -.78] as Position,
  verb: [-.051, 1.270, -.663] as Position,
  noun: [-.051, 1.220, -.663] as Position,
  preload: [.117, 1.120, -.663] as Position,
  throttle: [-.79, 1.030, -.39] as Position,
  postload: [.117, 1.120, -.663] as Position,
  radar: [.81, 1.407, -.19] as Position,
  data: [.66, 1.31, -.733] as Position,
  approach: [-.48, 1.37, -.81] as Position,
  cutoff: [-.65, 1.132, -.76] as Position,
}
