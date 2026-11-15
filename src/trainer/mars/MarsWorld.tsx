import { memo } from 'react'
import type { MutableRefObject } from 'react'
import { HabitatWorld } from './WorldHabitat'
import { DeltaBench, ExpeditionRover, LandingPlatform, OxygenYard, PowerYard, UtilityYard, YardMarkers } from './WorldHardware'
import { MartianSky, Terrain, WindDust } from './WorldTerrain'
import { landingPad } from './marsConfig'
import type { MarsPose, MarsRover } from './marsConfig'

function MarsWorld({dust, light, power, oxygen, solarReady, pose, rover, reduced}: {
  dust:number; light:number; power:number; oxygen:number; solarReady:boolean; pose:MutableRefObject<MarsPose>; rover:MutableRefObject<MarsRover>; reduced:boolean
}) {
  return <>
    <MartianSky dust={dust} light={light}/>
    <Terrain/>
    <HabitatWorld pose={pose} oxygen={oxygen} power={power} reduced={reduced}/>
    <PowerYard dust={dust} power={power} solarReady={solarReady}/>
    <OxygenYard oxygen={oxygen} reduced={reduced}/>
    <UtilityYard/>
    <DeltaBench power={power} reduced={reduced}/>
    <YardMarkers/>
    <LandingPlatform x={landingPad[0]} z={landingPad[1]}/>
    <ExpeditionRover rover={rover} reduced={reduced} light={light}/>
    <WindDust dust={dust} reduced={reduced}/>
  </>
}

export default memo(MarsWorld)
