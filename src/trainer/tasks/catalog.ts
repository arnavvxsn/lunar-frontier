import type { ShiftId, Source } from '../mission'
import type { Station } from '../outpost/views'

export const fieldData = {
  illumination: {
    name: 'South pole illumination map',
    value: '1,700 LRO images',
    method: 'Images combined over six months to show how often sunlight reached each spot',
    note: 'Brighter patches received sunlight more often. The dark center is the floor of Shackleton crater. Solar planners look for bright spots with smaller gaps in sunlight.',
    source: { title: 'NASA LRO · South Pole Illumination Map', url: 'https://science.nasa.gov/photojournal/south-pole-illumination-map/' },
  },
  terrain: {
    name: 'Shackleton crater',
    value: '21 km across',
    method: 'Lunar Reconnaissance Orbiter images',
    note: 'Most of the crater interior lies in permanent shadow. Bright ridges can keep solar arrays producing power much longer.',
    source: { title: 'NASA LRO · Faces of Shackleton', url: 'https://science.nasa.gov/image-detail/faces-of-shackleton/' },
  },
  sun: {
    name: 'Low polar Sun',
    value: '25–50× longer shadows',
    method: 'NASA’s lunar south pole lighting analysis',
    note: 'Long shadows can reach a nearby panel even when its own patch of ground is high up. Practical siting needs a map, not just a compass.',
    source: { title: 'NASA · Phenomena at the Moon’s South Pole', url: 'https://science.nasa.gov/solar-system/moon/phenomena-nasa-astronauts-will-encounter-at-moons-south-pole/' },
  },
  cold: {
    name: 'Polar crater floors',
    value: 'Down to about −248 °C',
    method: 'Diviner thermal measurements from lunar orbit',
    note: 'Diviner sees heat emitted by the surface. Permanently dark spots can be cold enough to trap water ice.',
    source: { title: 'NASA LRO · Diviner observations', url: 'https://science.nasa.gov/solar-system/moon/10-cool-things-nasas-lunar-reconnaissance-orbiter-is-teaching-us-about-the-moon/' },
  },
  water: {
    name: 'Recycled station water',
    value: '98% recovered',
    method: '2023 demonstration on the U.S. segment of the ISS',
    note: 'The brine processor helped recover water that would otherwise be lost. Purified water can feed an oxygen generator.',
    source: { title: 'NASA ISS · Water recovery milestone', url: 'https://www.nasa.gov/missions/station/nasa-achieves-water-recovery-milestone-on-international-space-station/' },
  },
  plants: {
    name: 'Veggie grow lights',
    value: '630, 455 and 530 nm',
    method: 'Red, blue and green LEDs listed in the ISS hardware record',
    note: 'A nanometer describes the wavelength of light. This training recipe uses red and blue to practice selecting wavelengths. The real unit also has green LEDs.',
    source: { title: 'NASA OSDR · Veggie hardware', url: 'https://osdr.nasa.gov/bio/repo/data/hardware/1397' },
  },
  sensors: {
    name: 'Advanced Plant Habitat',
    value: '180 sensors',
    method: 'NASA Advanced Plant Habitat hardware description',
    note: 'Sensors track conditions such as light, temperature and humidity. The lamps are only one part of a working greenhouse.',
    source: { title: 'NASA Science · Plant biology hardware', url: 'https://science.nasa.gov/biological-physical/focus-areas/plant-biology/hardware/' },
  },
  radiation: {
    name: 'Solar particle alert',
    value: '>10 MeV protons',
    method: 'GOES observations of the May 2024 solar storms',
    note: 'MeV measures particle energy. The archived readings are from near Earth. The crew-safety meter uses fictional training points.',
    source: { title: 'NASA CCMC · GOES proton observations', url: 'https://ccmc.gsfc.nasa.gov/publicData/workshops/2024/presentations/20240606_Thursday_AM/10_Whitman_SPHINX_SEPVAL_Thurs20240606.pdf' },
  },
  distance: {
    name: 'Earth–Moon distance',
    value: '384,400 km',
    method: 'NASA/JPL’s reference mean lunar distance',
    note: 'Radio waves travel at light speed. At the reference distance, a signal needs about 1.28 seconds each way. The actual distance varies.',
    source: { title: 'NASA JPL · Lunar distance', url: 'https://cneos.jpl.nasa.gov/glossary/LD.html' },
  },
  rocks: {
    name: 'Apollo 11 samples',
    value: '21.5 kg collected',
    method: 'Apollo 11 surface mission record',
    note: 'Apollo astronauts returned physical lunar samples. Your outpost radios the measurements it made on its rocks back to Earth.',
    source: { title: 'NASA · Apollo 11 landing site', url: 'https://science.nasa.gov/resource/apollo-11-landing-site-from-dawn-to-dusk/' },
  },
} satisfies Record<string, { name: string; value: string; method: string; note: string; source: Source }>

type DataKey = keyof typeof fieldData

export type Task = {
  station: Station
  title: string
  instruction: string
  data: DataKey
  result: string
} & (
  | { kind: 'aim'; target: number; start: number; max: number; controls: [string, string]; unit: string; signal: string }
  | { kind: 'switches'; switches: readonly { label: string; readout: string; target: boolean }[] }
  | { kind: 'sequence'; steps: readonly string[]; order: readonly number[] }
  | { kind: 'signal'; cadence: readonly number[]; channels: readonly { name: string; pulses: readonly number[] }[] }
  | { kind: 'sort'; batches: readonly { label: string; keep: boolean }[] }
  | { kind: 'samples'; rocks: readonly { label: string; reading: string; clean: boolean }[] }
  | { kind: 'route'; cells: readonly string[]; goal: number; blocked: readonly number[] }
)

export const tasks: Record<ShiftId, Task> = {
  sunlight: {
    station: 'solar', title: 'Aim the solar array', kind: 'aim', target: 35, start: 15, max: 60, unit: '°', controls: ['Tilt back', 'Tilt forward'], signal: 'Light captured',
    instruction: 'The Sun skims the horizon. Tilt the practice panel until the light meter reaches 100%.',
    result: 'The panel face caught more light when it pointed toward the Sun. The practice angle belongs to the rig.',
    data: 'illumination',
  },
  prepare: {
    station: 'shelter', title: 'Close the shelter gaps', kind: 'switches',
    instruction: 'Latch the three uncovered shielding panels. The air intake must stay clear.',
    switches: [
      { label: 'Roof latch', readout: 'Shielding panel', target: true },
      { label: 'Left latch', readout: 'Shielding panel', target: true },
      { label: 'Air intake', readout: 'Vent · keep clear', target: false },
      { label: 'Right latch', readout: 'Shielding panel', target: true },
    ],
    result: 'Shielding helps where it covers the crew. A real shelter still needs a way to move breathable air.',
    data: 'radiation',
  },
  crops: {
    station: 'greenhouse', title: 'Set the grow lamps', kind: 'switches',
    instruction: 'Tune the grow recipe to 630 nm red and 455 nm blue. Leave the other wavelengths off.',
    switches: [
      { label: 'Red lamp', readout: '630 nm', target: true },
      { label: 'Green lamp', readout: '530 nm', target: false },
      { label: 'Blue lamp', readout: '455 nm', target: true },
      { label: 'White lamp', readout: 'Broad spectrum · practice panel', target: false },
    ],
    result: 'You matched the grow recipe. Space gardeners also check water, temperature and airflow before leaving the chamber.',
    data: 'plants',
  },
  storm: {
    station: 'shelter', title: 'Plot a covered crew route', kind: 'route',
    instruction: 'Move one tile at a time from the airlock to the shelter. Use the covered corridor and avoid exposed ground.',
    cells: [
      'Airlock', 'Covered', 'Exposed', 'Exposed',
      'Exposed', 'Covered', 'Covered', 'Exposed',
      'Exposed', 'Exposed', 'Covered', 'Shelter',
    ],
    goal: 11, blocked: [2, 3, 4, 7, 8, 9],
    result: 'The route kept the crew behind shielding. In this simulation, the route plan saves power on checks. Your shift choice still determines exposure.',
    data: 'radiation',
  },
  repair: {
    station: 'oxygen', title: 'Reconnect the oxygen maker', kind: 'sequence',
    instruction: 'Trace the flow. Feed recycled water into the splitter, then route the oxygen to its storage tank.',
    steps: ['Oxygen tank', 'Recycled water', 'Water splitter'],
    order: [1, 2, 0],
    result: 'Electricity splits the purified water. Oxygen can be stored for the crew, and hydrogen is handled separately.',
    data: 'water',
  },
  radio: {
    station: 'radio', title: 'Match Earth’s reply', kind: 'signal', cadence: [2, 1, 3, 2],
    channels: [{name:'Channel A',pulses:[2,3,1,2]},{name:'Channel B',pulses:[2,1,3,2]},{name:'Channel C',pulses:[1,2,3,1]}],
    instruction: 'Earth echoes the same pulse pattern after a round trip. Compare the returned channels and pick the one that matches.',
    result: 'You isolated the reply. Radio takes about 1.28 seconds each way at the mean Earth–Moon distance.', data: 'distance',
  },
}

export function dialStep(task: Extract<Task, { kind: 'aim' }>) {
  return task.unit === ' s' ? 2 : 5
}

export function dialValue(task: Extract<Task, { kind: 'aim' }>, value: number) {
  return task.unit === ' s' ? (value / 100).toFixed(2) + task.unit : value + task.unit
}

export const fieldTasks: Record<'drill' | 'ice' | 'samples', Task> = {
  drill: {station:'drill', title:'Recover a core sample', kind:'sequence', steps:['Lift core tube','Set anchor feet','Lower drill head','Lock core sleeve'], order:[1,2,3,0],
    instruction:'Anchor → lower the drill → lock the sleeve → lift the core. The anchors keep the rig steady in low gravity.', data:'terrain',result:'The sleeve kept the layers in their original order.'},
  ice: {station:'ice', title:'Sort the cold-trap material', kind:'sort', batches:[{label:'Clear ice grains',keep:true},{label:'Dry basalt',keep:false},{label:'Ice-bearing regolith',keep:true},{label:'Metal scrap',keep:false}],
    instruction:'Choose the two batches that can supply water, then send them to the collector.',data:'cold',result:'Water recovered from icy regolith can feed the recycler.'},
  samples: {station:'samples', title:'Collect a clean rock sample', kind:'samples', rocks:[
    {label:'Rock A',reading:'Loose dust on a broken surface',clean:false},{label:'Rock B',reading:'Touch marks on the sample face',clean:false},
    {label:'Rock C',reading:'Intact face with no handling marks',clean:true},{label:'Rock D',reading:'Metal flakes from rover traffic',clean:false}],
    instruction:'Inspect the four site samples. Seal the rock with an intact, untouched face.',data:'rocks',result:'The sample is sealed for the lab.'},
}

export const habitatTask: Task = {
  station: 'habitat', title: 'Pressurize the crew cabin', kind: 'sequence',
  steps: ['Confirm pressure holds', 'Close outer hatch', 'Open cabin air valve'], order: [1, 2, 0],
  instruction: 'Close the outer hatch, open the cabin air valve, and verify that pressure holds.',
  data: 'water', result: 'The hatch is sealed and the cabin pressure holds.',
}

export const recorderTask: Task = {
  station: 'samples', title: 'Recover the missing recorder', kind: 'samples', data: 'rocks',
  instruction: 'Inspect each piece of debris. Recover the flight recorder with its data port intact.',
  rocks: [
    { label: 'Fragment A', reading: 'Heat shield tile with no electronics', clean: false },
    { label: 'Fragment B', reading: 'Flight recorder with an intact data port', clean: true },
    { label: 'Fragment C', reading: 'Cracked housing with its circuit board missing', clean: false },
    { label: 'Fragment D', reading: 'Broken antenna mast', clean: false },
  ],
  result: 'The recorder is sealed for the lab. Its data can help the crew find out what happened to the cargo lander.',
}
