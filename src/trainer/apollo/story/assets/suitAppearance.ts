import { BufferGeometry, Float32BufferAttribute, MathUtils } from 'three'

type Suit = { family: 'A7L' | 'A7LB'; commander: boolean; earlyIdentification?: boolean }

const a7l: Suit = { family: 'A7L', commander: false }
const shepard: Suit = { family: 'A7L', commander: true, earlyIdentification: true }
const a7lb: Suit = { family: 'A7LB', commander: false }
const a7lbCommander: Suit = { family: 'A7LB', commander: true }
const surfaceSuits: Record<string, Suit> = {
  'Alan Shepard': shepard,
  'David Scott': a7lbCommander,
  'James Irwin': a7lb,
  'John Young': a7lbCommander,
  'Charlie Duke': a7lb,
  'Gene Cernan': a7lbCommander,
  'Jack Schmitt': a7lb,
}

export function apolloSuit(name?: string): Suit {
  return (name && surfaceSuits[name]) || a7l
}

const appearances = new WeakMap<BufferGeometry, Map<Suit, BufferGeometry>>()
const band = (distance: number, width: number, edge: number) => 1 - MathUtils.smoothstep(Math.abs(distance), width, width + edge)

/** Paint identification tapes and later waist/entry details on the existing skin.
 * Reuse the source geometry attributes so the fit and animation stay identical.
 */
export function suitCloth(source: BufferGeometry, suit: Suit) {
  if (suit === a7l) return source
  const cached = appearances.get(source) ?? new Map<Suit, BufferGeometry>()
  const existing = cached.get(suit)
  if (existing) return existing

  const geometry = new BufferGeometry()
  geometry.index = source.index
  geometry.attributes = { ...source.attributes }
  geometry.morphAttributes = source.morphAttributes
  geometry.groups = source.groups
  geometry.drawRange = source.drawRange
  const position = geometry.attributes.position
  const colors = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const side = Math.abs(x)
    const helmet = band(x, .026, .009) * MathUtils.smoothstep(y, 1.765, 1.8) * (1 - MathUtils.smoothstep(z, .165, .206))
    const upperSleeve = MathUtils.smoothstep(side, .235, .27) * band(y + side * .64 - 1.57, .052, .008)
    const knee = Number(!suit.earlyIdentification || x > 0) * MathUtils.smoothstep(side, .067, .095) * band(y - .594, .041, .009)
    const red = suit.commander ? Math.max(helmet, upperSleeve, knee) : 0
    const body = (1 - MathUtils.smoothstep(side, .185, .24)) * MathUtils.smoothstep(z, -.14, -.05)
    const folds = suit.family === 'A7LB' ? body * band(y - 1.159, .055, .025) * (.14 + .19 * Math.cos((y - 1.159) * 260) ** 4) : 0
    const cover = suit.family === 'A7LB' ? body * MathUtils.smoothstep(z, .035, .087) * band(y - (1.143 + x * .21), .010, .006) : 0
    const shade = 1 - Math.max(folds, cover * .46)
    colors[i * 3] = MathUtils.lerp(shade, .67, red)
    colors[i * 3 + 1] = MathUtils.lerp(shade, .055, red)
    colors[i * 3 + 2] = MathUtils.lerp(shade, .039, red)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  cached.set(suit, geometry)
  appearances.set(source, cached)
  return geometry
}
