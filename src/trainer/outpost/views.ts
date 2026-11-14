import { fieldSites } from '../rover/drive'
import type { ActionId, Mission, Outcome } from '../mission'

export type Position = [number, number, number]

export const stations = {
  lander: { title: 'Lunar lander', position: [-.8, 0, 10.8], description: 'Board the crew cabin to check the return vehicle’s backup power bus.' },
  habitat: { title: 'Habitat', position: [0, 0, 0], description: 'The crew eats, rests and works in this pressurized module.' },
  crew: { title: 'Crew', position: [-4.7, 0, 4.9], description: 'Four astronauts share the outpost. They head to the shelter during the storm if you order them inside.' },
  oxygen: { title: 'Oxygen maker', position: [-5.2, 0, -.3], description: 'Electricity splits water to make oxygen. The tanks store breathable air for later.' },
  solar: { title: 'Solar & battery', position: [-9, 0, -4.8], description: 'Solar wings charge the batteries in sunlight. The base draws from stored power in shadow.' },
  greenhouse: { title: 'Greenhouse', position: [5.5, 0, -.4], description: 'Grow lamps help the greens finish growing. Fresh greens can save some meal-heating power.' },
  shelter: { title: 'Storm shelter', position: [-3.6, 0, -5.7], description: 'Dense material around the crew reduces exposure to fast-moving solar particles.' },
  rover: { title: 'Rover', position: [7.1, 0, 4.4], description: 'The rover scouts nearby terrain and collects samples. Its motors draw power from its batteries.' },
  lab: { title: 'Rock lab', position: [1.1, 0, 4.7], description: 'The crew checks each rock, logs what it finds and packs the samples for the report.' },
  drill: { title: 'Drilling rig', position: [...fieldSites.drill], description: 'Use the core drill to recover a sample below the regolith.' },
  ice: { title: 'Ice mining station', position: [...fieldSites.ice], description: 'Sort icy material from rock to supply the outpost recycler.' },
  samples: { title: 'Debris and sample field', position: [...fieldSites.samples], description: 'Inspect the cargo lander debris and collect material for the lab.' },
  radio: { title: 'Earth radio', position: [3.5, 0, -5.8], description: 'The dish points toward Earth. A reply takes about 2.56 seconds even when Earth answers immediately.' },
} satisfies Record<string, { title: string; position: Position; description: string }>

export type Station = keyof typeof stations
export const stationHeight = {
  lander: 1, habitat: 1.28, crew: 1, oxygen: 1.55, solar: 1.23, greenhouse: 1.65,
  shelter: 1.85, rover: 1, lab: 1.62, radio: 1.25, drill: 1, ice: 1, samples: 1,
} satisfies Record<Station, number>

export type Activity = 'charge' | 'oxygen' | 'rover' | 'reinforce' | 'conserve' | 'grow' | 'lab' | 'shelter' | 'repair' | 'backup' | 'radio' | 'received' | 'recall'
type CueData = { station: Station; activity: Activity; caption: string }
export type Cue = CueData & { key: string }
export type Flight = { choice: ActionId; phase: 'request' | 'report' }
export type WorldState = {
  powered: boolean
  reinforced: boolean
  cropReady: boolean
  samples: number
  crewSheltered: boolean
  landerReady: boolean
}

const actions = {
  charge: { station: 'solar', activity: 'charge', caption: 'The solar wings feed extra charge into the battery bank.' },
  oxygen: { station: 'oxygen', activity: 'oxygen', caption: 'The oxygen maker sends fresh air into the storage tanks.' },
  rover: { station: 'rover', activity: 'rover', caption: 'The rover drives out to the ridge to collect rock samples.' },
  reinforce: { station: 'shelter', activity: 'reinforce', caption: 'The lift adds shielding blocks around the storm shelter.' },
  save: { station: 'solar', activity: 'conserve', caption: 'The lab and lift go quiet so the battery can last longer.' },
  fill: { station: 'oxygen', activity: 'oxygen', caption: 'The crew tops up the air tanks before the storm reaches the base.' },
  grow: { station: 'greenhouse', activity: 'grow', caption: 'The grow lamps switch on above the last trays of greens.' },
  lab: { station: 'lab', activity: 'lab', caption: 'The scanner examines the rocks and the crew bags two samples.' },
  standby: { station: 'solar', activity: 'conserve', caption: 'The greenhouse and lab pause so more daylight can recharge the battery.' },
  shelter: { station: 'shelter', activity: 'shelter', caption: 'All four astronauts move into the storm shelter.' },
  late: { station: 'shelter', activity: 'shelter', caption: 'The crew races for cover after the particle front arrives.' },
  inside: { station: 'habitat', activity: 'lab', caption: 'The crew scans a sample inside the pressurized habitat.' },
  outside: { station: 'rover', activity: 'rover', caption: 'The rover crosses the ridge while the crew has the least protection.' },
  fix: { station: 'oxygen', activity: 'repair', caption: 'A new part comes online and the oxygen maker starts filling the tanks.' },
  backup: { station: 'oxygen', activity: 'backup', caption: 'The spare tank sends oxygen to the habitat.' },
  analyze: { station: 'lab', activity: 'lab', caption: 'The lab finishes the last scans and packs two more samples.' },
  full: { station: 'radio', activity: 'received', caption: 'Earth confirms the full transmission reached Mission Control.' },
  compact: { station: 'radio', activity: 'received', caption: 'Earth confirms the smaller report reached Mission Control.' },
  essentials: { station: 'radio', activity: 'received', caption: 'Earth confirms it received the short check-in.' },
} satisfies Record<ActionId, CueData>

export function outcomeCue(outcome: Outcome): Cue {
  const key = `${outcome.shift}/${outcome.choice}`
  if (outcome.alert) return {
    key, activity: 'recall', station: outcome.resources.power === 0 ? 'solar'
      : outcome.resources.oxygen === 0 ? 'oxygen' : 'crew', caption: outcome.alert,
  }
  return { key, ...actions[outcome.choice] }
}

export function radioCue(flight: Flight): Cue {
  return {
    key: `${flight.choice}/${flight.phase}`, station: 'radio', activity: 'radio',
    caption: flight.phase === 'request' ? 'The dish sends a request to Earth.' : 'The dish sends the report to Mission Control.',
  }
}

export function worldState(mission: Mission, storm: boolean): WorldState {
  return {
    powered: mission.resources.power > 0,
    landerReady: mission.landerReady,
    reinforced: mission.shield,
    cropReady: mission.crop,
    samples: mission.samples,
    crewSheltered: storm && ['shelter', 'late'].includes(mission.log.at(-1)?.choice ?? ''),
  }
}
