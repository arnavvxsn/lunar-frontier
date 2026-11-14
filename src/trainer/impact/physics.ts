export const MOON_GRAVITY = 1.62
const TNT_JOULES_PER_TON = 4.184e9

export const materials = {
  ice: { name: 'Icy', density: 920 },
  stone: { name: 'Stone', density: 3000 },
  iron: { name: 'Iron', density: 7800 },
} as const

export const sizes = [
  { label: 'Dust · 1 mm', diameter: .001 },
  { label: 'Pebble · 5 cm', diameter: .05 },
  { label: 'Rock · 1 m', diameter: 1 },
  { label: 'Boulder · 10 m', diameter: 10 },
  { label: 'Asteroid · 100 m', diameter: 100 },
  { label: 'Asteroid · 200 m', diameter: 200 },
]

export type Meteoroid = {
  diameter: number
  material: keyof typeof materials
  speed: number
  angle: number
  direction: number
  x: number
  z: number
}

export type Impact = Meteoroid & ReturnType<typeof calculateImpact> & { id: number }
export const defaultMeteoroid: Meteoroid = { diameter: 1, material: 'stone', speed: 20, angle: 45, direction: 0, x: 8, z: -7 }

export function calculateImpact(rock: Meteoroid) {
  const density = materials[rock.material].density
  const mass = density * Math.PI * rock.diameter ** 3 / 6
  const energy = .5 * mass * (rock.speed * 1000) ** 2
  const tnt = energy / TNT_JOULES_PER_TON
  const verticalShare = Math.sin(rock.angle * Math.PI / 180)
  // Classroom scale anchored to NASA's ~9 m example for a 5 kg rock at 20 km/s.
  const diameter = 9 * (energy / 1e9) ** .25 * verticalShare ** .35
  const depth = diameter * .19
  const ejecta = diameter * 1.5
  const damageRadius = diameter * .81
  const seismicEnergy = energy * .0001
  const seismic = (Math.log10(seismicEnergy) - 4.8) / 1.5
  return { mass, density, energy, tnt, craterDiameter: diameter, depth, ejecta, damageRadius, seismic }
}

export function impactAt(rock: Meteoroid, id: number): Impact {
  return { ...rock, ...calculateImpact(rock), id }
}

export const impactSources = {
  nasa: 'https://www.nasa.gov/meteoroid-environment-office/about-lunar-impact-monitoring/',
  regolith: 'https://science.nasa.gov/moon/facts/',
  flashes: 'https://ntrs.nasa.gov/citations/20150021386',
}

export const comparisons = [
  { name: 'Chelyabinsk', kind: 'Earth airburst · 2013', tnt: 440000, source: 'https://cneos.jpl.nasa.gov/news/fireball_130301.html' },
  { name: 'Tunguska', kind: 'Earth airburst · 1908 · lower estimate', tnt: 10000000, source: 'https://ntrs.nasa.gov/citations/20190002302' },
  { name: 'Chicxulub scale', kind: 'Illustrative 10 km stony body at 20 km/s', tnt: .5 * (3000 * Math.PI * 10000 ** 3 / 6) * 20000 ** 2 / TNT_JOULES_PER_TON, source: 'https://doi.org/10.1038/s41467-020-15269-x' },
]

const historyKey = 'lunar-frontier.impact-range'

export function readSandboxHistory(): Impact[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(historyKey) ?? '[]')
    if (!Array.isArray(stored)) return []
    return stored.filter((entry): entry is Impact => !!entry && typeof entry === 'object'
      && ['x', 'z', 'speed', 'direction', 'angle', 'diameter', 'id'].every(key => Number.isFinite(entry[key]))
      && Object.hasOwn(materials, entry.material) && entry.diameter > 0 && entry.speed > 0)
      .slice(-60).map(entry => impactAt(entry, entry.id))
  } catch {
    return []
  }
}

export function saveSandboxHistory(impacts: readonly Impact[]) {
  try {
    localStorage.setItem(historyKey, JSON.stringify(impacts))
  } catch {
    // The current run remains usable when local storage is unavailable.
  }
}
