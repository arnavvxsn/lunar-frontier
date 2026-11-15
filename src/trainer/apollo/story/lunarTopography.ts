import apollo11 from './assets/lunar-topography/apollo11.json'
import apollo12 from './assets/lunar-topography/apollo12.json'
import apollo14 from './assets/lunar-topography/apollo14.json'
import apollo15 from './assets/lunar-topography/apollo15.json'
import apollo16 from './assets/lunar-topography/apollo16.json'
import apollo17 from './assets/lunar-topography/apollo17.json'

type ElevationGrid = { size: number; metersPerSample: number; decimeters: number[] }
export const lunarTopography = { 11: apollo11, 12: apollo12, 14: apollo14, 15: apollo15, 16: apollo16, 17: apollo17 }

/** The raster is north-up. World x is east and world z is south. */
export function lunarRelief(grid: ElevationGrid | null, east: number, south: number) {
  if (!grid) return 0
  const { size, metersPerSample, decimeters } = grid
  const center = (size - 1) * .5
  const gx = east / metersPerSample + center
  const gz = south / metersPerSample + center
  const col = Math.floor(gx), row = Math.floor(gz)
  if (col < 0 || row < 0 || col >= size - 1 || row >= size - 1) return 0
  const x = gx - col, z = gz - row, start = row * size + col
  const north = decimeters[start] * (1 - x) + decimeters[start + 1] * x
  const southEdge = decimeters[start + size] * (1 - x) + decimeters[start + size + 1] * x
  const edge = Math.min(gx, gz, size - 1 - gx, size - 1 - gz)
  const fade = Math.min(1, edge / 4)
  return (north * (1 - z) + southEdge * z) * .1 * fade * fade * (3 - 2 * fade)
}
