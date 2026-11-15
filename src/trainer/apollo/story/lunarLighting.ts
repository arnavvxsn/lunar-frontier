import { MathUtils, Vector3 } from 'three'
import type { ApolloLandingNumber } from '../landingMissions'

export const landingSun: Record<ApolloLandingNumber, { elevation: number; azimuth: number }> = {
  11: { elevation: 10.7, azimuth: 88.8 }, 12: { elevation: 5.1, azimuth: 91.2 },
  14: { elevation: 10.3, azimuth: 89.6 }, 15: { elevation: 12, azimuth: 95.7 },
  16: { elevation: 14.8, azimuth: 86 }, 17: { elevation: 13.3, azimuth: 95.9 },
}

export function solarDirection({ azimuth, elevation }: { elevation: number; azimuth: number }) {
  const bearing = MathUtils.degToRad(azimuth), altitude = MathUtils.degToRad(elevation)
  return new Vector3(Math.sin(bearing) * Math.cos(altitude), Math.sin(altitude), -Math.cos(bearing) * Math.cos(altitude))
}
