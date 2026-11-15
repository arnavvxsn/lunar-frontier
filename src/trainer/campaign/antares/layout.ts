import type { Position } from '../../outpost/views'

export const antaresDimensions = { height: 6.985, span: 9.449, ascentWidth: 4.293, cabinWidth: 2.337, floor: 3.18, face: 1.26 }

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
