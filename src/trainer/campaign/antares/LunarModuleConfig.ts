export type LunarModuleMission = 11 | 12 | 14 | 15 | 16 | 17

type LunarModuleProfile = {
  serial: string
  endurance: 'short' | 'extended'
  quadOne: 'antenna' | 'rover'
  mesa: 'monochrome' | 'color' | 'met' | 'extended'
  aft: 'standard' | 'recharge'
  cargo: 'reflector' | 'alsep' | 'seismic' | 'tools' | 'ultraviolet' | 'gravimeter'
}

// Apollo press kits and NASA SP-4029. The later spacecraft retain the Grumman flight deck layout.
export const lunarModuleProfiles: Record<LunarModuleMission, LunarModuleProfile> = {
  11: { serial: 'LM–5', endurance: 'short', quadOne: 'antenna', mesa: 'monochrome', aft: 'standard', cargo: 'reflector' },
  12: { serial: 'LM–6', endurance: 'short', quadOne: 'antenna', mesa: 'color', aft: 'standard', cargo: 'alsep' },
  14: { serial: 'LM–8', endurance: 'short', quadOne: 'antenna', mesa: 'met', aft: 'standard', cargo: 'seismic' },
  15: { serial: 'LM–10', endurance: 'extended', quadOne: 'rover', mesa: 'extended', aft: 'recharge', cargo: 'tools' },
  16: { serial: 'LM–11', endurance: 'extended', quadOne: 'rover', mesa: 'extended', aft: 'recharge', cargo: 'ultraviolet' },
  17: { serial: 'LM–12', endurance: 'extended', quadOne: 'rover', mesa: 'extended', aft: 'recharge', cargo: 'gravimeter' },
}

export type LunarPayloadState = 'stowed' | 'accessible' | 'unloaded'
