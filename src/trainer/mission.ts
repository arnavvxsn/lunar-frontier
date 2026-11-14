import { resolveRadar } from './impact/defense'
import type { RadarState } from './impact/defense'

import { weatherArchive } from './weather/archive'
import type { SolarRecord, WeatherId } from './weather/archive'
import type { Difficulty } from './weather/clock'

export const TARGET_SAMPLES = 3
export const TASK_POWER_SAVINGS = 3
export const LANDER_STORM_SUPPORT = 6
export const SIGNAL_DELAY_MS = 2560

const weatherReport = 'https://kauai.ccmc.gsfc.nasa.gov/DONKI/view/Alert/30944/1'
const particleData = 'https://ccmc.gsfc.nasa.gov/publicData/workshops/2024/presentations/20240606_Thursday_AM/10_Whitman_SPHINX_SEPVAL_Thurs20240606.pdf'

export const sources = {
  weather: { title: 'NASA DONKI · Space weather report', url: weatherReport },
  storm: { title: 'NASA CCMC · May 2024 solar storms', url: 'https://ccmc.gsfc.nasa.gov/storms/may2024/' },
  particles: { title: 'NASA CCMC · GOES proton observations', url: particleData },
  sunlight: { title: 'NASA · The Lunar South Pole', url: 'https://www.nasa.gov/reference/moonbase-environment/' },
  oxygen: { title: 'NASA · Environmental Control and Life Support', url: 'https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss/' },
  crops: { title: 'NASA OSDR · Veggie plant growth hardware', url: 'https://osdr.nasa.gov/bio/repo/data/hardware/1397' },
  shielding: { title: 'NASA · Radiation protection at the Moon', url: 'https://science.nasa.gov/science-research/heliophysics/how-nasa-will-protect-astronauts-from-space-radiation-at-the-moon/' },
  radio: { title: 'NASA · Communications across deep space', url: 'https://ntrs.nasa.gov/api/citations/20240007214/downloads/NDE%20Needs%20to%20Enable%20Deep%20Space%20Exploration.pdf' },
}

export type Source = (typeof sources)[keyof typeof sources]
export type ScenarioId = 'first-light' | 'early-warning' | WeatherId
export type Resource = 'power' | 'oxygen' | 'safety'
export type ShiftId = 'sunlight' | 'prepare' | 'crops' | 'storm' | 'repair' | 'radio'
export type IconId = 'battery' | 'wind' | 'rover' | 'shield' | 'sprout' | 'lab' | 'radio' | 'clock' | 'moon'

export type ActionId =
  | 'charge' | 'oxygen' | 'rover'
  | 'reinforce' | 'save' | 'fill'
  | 'grow' | 'lab' | 'standby'
  | 'shelter' | 'inside' | 'outside' | 'late'
  | 'fix' | 'backup' | 'analyze'
  | 'full' | 'compact' | 'essentials'

type Choice = {
  id: ActionId
  icon: IconId
  title: string
  description: string
  outcome: string
  power: number
  oxygen?: number
  samples?: number
  exposure?: readonly [unshielded: number, reinforced: number]
  reinforce?: true
  grow?: true
  send?: 'full' | 'compact' | 'essentials'
}

type Shift = {
  id: ShiftId
  title: string
  category: string
  question: string
  briefing: string
  power: number
  light: 'Sunlight' | 'Ridge shadow' | 'Solar alert'
  choices: readonly Choice[]
  lesson: string
  source: Source
}

type Scenario = {
  id: ScenarioId
  title: string
  description: string
  order: readonly ShiftId[]
  power: number
  oxygen: number
  particleDate: string
  stormPower: number
  extraExposure: number
  warningSeconds?: number
  radioCost?: number
  event?: WeatherId
}

function archiveScenario(id: WeatherId): Scenario {
  const event = weatherArchive[id]
  const order: ShiftId[] = ['sunlight', 'prepare', 'crops', 'repair', 'radio']
  order.splice(event.alertShift, 0, 'storm')
  return { id, title: event.title, description: event.brief, order, power: event.power, oxygen: event.oxygen,
    particleDate: event.date, stormPower: event.stormPower, extraExposure: event.exposure, warningSeconds: event.seconds, radioCost: event.radioCost, event: id }
}

export const scenarios: Record<ScenarioId, Scenario> = {
  apollo: archiveScenario('apollo'),
  quebec: archiveScenario('quebec'),
  march91: archiveScenario('march91'),
  halloween: archiveScenario('halloween'),
  stereo: archiveScenario('stereo'),
  september: archiveScenario('september'),
  crossworld: archiveScenario('crossworld'),
  gannon: archiveScenario('gannon'),
  carrington: archiveScenario('carrington'),
  'first-light': {
    id: 'first-light', title: 'First light', description: 'Get the outpost running before a solar storm.',
    order: ['sunlight', 'prepare', 'crops', 'storm', 'repair', 'radio'],
    power: 62, oxygen: 64, particleDate: 'May 10, 2024 · 14:05 UTC', stormPower: -11, extraExposure: 0,
  },
  'early-warning': {
    id: 'early-warning', title: 'Early warning', description: 'The storm hits one shift sooner, with less battery power at launch.',
    order: ['sunlight', 'prepare', 'storm', 'crops', 'repair', 'radio'],
    power: 54, oxygen: 68, particleDate: 'May 13, 2024 · 14:00 UTC', stormPower: -15, extraExposure: 10,
  },
}

export const shifts: Record<ShiftId, Shift> = {
  sunlight: {
    id: 'sunlight', title: 'First sunlight', category: 'Power budget',
    question: 'Where should the power go?',
    briefing: 'Sunlight is reaching the solar panels. Use this window to charge the battery, make oxygen or send the rover to collect rock samples.',
    power: 12, light: 'Sunlight', source: sources.sunlight,
    lesson: 'At the Moon’s south pole, the Sun sits low. Nearby ridges can block the light your solar panels need.',
    choices: [
      { id: 'charge', icon: 'battery', title: 'Bank the sunlight', description: 'Send extra solar power to the battery. The rover stays docked.',
        outcome: 'You saved extra power for the upcoming shadow. The crew used its stored air.', power: 14 },
      { id: 'oxygen', icon: 'wind', title: 'Make more oxygen', description: 'Run the machine that uses electricity to split water and refill the air tanks.',
        outcome: 'The recharge was smaller, but the fresh oxygen gave the crew more breathing room for later.', power: -11, oxygen: 24 },
      { id: 'rover', icon: 'rover', title: 'Explore the ridge', description: 'Drive the rover and run the sample lab. Save two rocks for Earth.',
        outcome: 'You collected two samples. The rover and lab used most of the extra solar power.', power: -9, samples: 2 },
    ],
  },
  prepare: {
    id: 'prepare', title: 'Storm prep', category: 'Radiation shielding',
    question: 'How will you get ready?',
    briefing: 'A solar storm may be coming. Your panels have slipped into shadow, so every job pulls from the same battery.',
    power: -13, light: 'Ridge shadow', source: sources.shielding,
    lesson: 'Extra material between astronauts and fast-moving solar particles can reduce how much radiation reaches the crew.',
    choices: [
      { id: 'reinforce', icon: 'shield', title: 'Reinforce the shelter', description: 'Use the powered lift to stack supplies around the shelter before the storm.',
        outcome: 'The shelter is reinforced. The added shielding will help anyone who stays inside during the storm.', power: -10, reinforce: true },
      { id: 'save', icon: 'battery', title: 'Cut nonessential power', description: 'Switch off the lab and the lift. Keep basic shelter protection.',
        outcome: 'You stretched the battery through the shadow. The shelter still has its basic shielding.', power: 7 },
      { id: 'fill', icon: 'wind', title: 'Fill the air tanks', description: 'Spend battery power on oxygen now. Keep the shelter as it is.',
        outcome: 'You topped up the air tanks before the storm. The shelter still has its basic shielding.', power: -9, oxygen: 25 },
    ],
  },
  crops: {
    id: 'crops', title: 'Greenhouse', category: 'Food production',
    question: 'Which system gets the sunlight?',
    briefing: 'The solar panels have light again. The greenhouse greens are almost ready, but the lamps need another shift to finish the crop.',
    power: 10, light: 'Sunlight', source: sources.crops,
    lesson: 'NASA’s Veggie system uses LED lights, water and nutrients to grow fresh greens for astronauts.',
    choices: [
      { id: 'grow', icon: 'sprout', title: 'Finish the crop', description: 'Keep the grow lights on. Fresh greens will save 18 power on meal prep during the repair shift.',
        outcome: 'The crop will be ready by the repair shift. The crew can eat some of the greens fresh and save power on the food heater.', power: -12, grow: true },
      { id: 'lab', icon: 'lab', title: 'Run the rock lab', description: 'Use the power to prepare two more research samples. Stick with packed meals.',
        outcome: 'Two more samples are ready for Earth. The crew will still need the food heater during the repair shift.', power: -10, samples: 2 },
      { id: 'standby', icon: 'battery', title: 'Save the charge', description: 'Pause the lab and the grow lights to put more power into the battery.',
        outcome: 'The battery kept the extra charge. You’ll use packed meals during the repair shift.', power: 4 },
    ],
  },
  storm: {
    id: 'storm', title: 'Solar storm', category: 'Crew protection',
    question: 'The solar alert just came in.',
    briefing: 'Fast-moving particles from the Sun can harm the crew. The shelter offers more protection than the regular habitat.',
    power: 0, light: 'Solar alert', source: sources.particles,
    lesson: 'NASA uses space weather observations to guide shelter decisions. A measurement near Earth illustrates the hazard, while the crew-safety changes here are training values.',
    choices: [
      { id: 'shelter', icon: 'shield', title: 'Shelter the whole crew', description: 'Run the shelter’s separate air system. Pause research until the alert clears.',
        outcome: 'Everyone stayed in the shelter, which offered the best protection in this shift. Running its air system took extra power.', power: -11, oxygen: -3, exposure: [5, 0] },
      { id: 'inside', icon: 'lab', title: 'Work inside the habitat', description: 'Process one sample inside. The habitat has less shielding than the shelter.',
        outcome: 'You prepared one more sample and kept some battery power, at the cost of greater crew exposure.', power: -6, samples: 1, exposure: [27, 17] },
      { id: 'outside', icon: 'rover', title: 'Finish the field survey', description: 'Collect two samples outside. A spacesuit gives the least protection during the alert.',
        outcome: 'The crew brought in two samples. The time spent outside caused a large drop in crew safety.', power: -2, oxygen: -6, samples: 2, exposure: [68, 68] },
    ],
  },
  repair: {
    id: 'repair', title: 'Air system repair', category: 'Life support',
    question: 'The air system needs a repair.',
    briefing: 'The oxygen maker has a worn part. The outpost is back in shadow. Pick how to use the battery before the final call to Earth.',
    power: -11, light: 'Ridge shadow', source: sources.oxygen,
    lesson: 'The space station’s oxygen generator uses electricity to split water into oxygen and hydrogen.',
    choices: [
      { id: 'fix', icon: 'wind', title: 'Repair and refill', description: 'Install the spare and run the machine. This gives the air tanks the biggest refill.',
        outcome: 'The repaired system made extra oxygen. You traded battery charge for more air before the final transmission.', power: -13, oxygen: 32 },
      { id: 'backup', icon: 'battery', title: 'Use the backup tank', description: 'Patch the air system and open the reserve tank. Gain a little air with a smaller power cost.',
        outcome: 'The backup tank helped the crew get through the shift and left more battery for the radio.', power: -4, oxygen: 16 },
      { id: 'analyze', icon: 'lab', title: 'Finish the last samples', description: 'Run the lab and breathe from the main air tank. Prepare two more samples.',
        outcome: 'Two more samples are ready. The crew used up more of the stored air while they worked.', power: -8, oxygen: -4, samples: 2 },
    ],
  },
  radio: {
    id: 'radio', title: 'Earth contact', category: 'Communication',
    question: 'How will you send the report?',
    briefing: 'The ground team is listening. Send your research samples before the radio window closes, and leave enough power and oxygen for the crew.',
    power: 0, light: 'Sunlight', source: sources.radio,
    lesson: 'A radio signal takes about 1.28 seconds between Earth and the Moon. You need about 2.56 seconds for a reply even if Earth answers instantly.',
    choices: [
      { id: 'full', icon: 'radio', title: 'Send the full report', description: 'Send every sample now. The larger upload takes the most power.',
        outcome: 'The high-power radio sent every sample to Earth in one transmission.', power: -15, send: 'full' },
      { id: 'compact', icon: 'clock', title: 'Ask Earth to compress it', description: 'Wait an extra round trip for instructions. Send a smaller file using less power and more stored air.',
        outcome: 'Earth replied after the round-trip delay. Packing the data saved power and all the samples made it through.', power: -7, oxygen: -6, send: 'compact' },
      { id: 'essentials', icon: 'moon', title: 'Send a short check-in', description: 'Use the least power and send up to two samples with your crew’s status.',
        outcome: 'Earth got your check-in. The short message had room for only two samples.', power: -3, send: 'essentials' },
    ],
  },
}

export type Mission = {
  scenario: ScenarioId
  difficulty: Difficulty
  resources: Record<Resource, number>
  samples: number
  sent: number
  shield: boolean
  crop: boolean
  record?: SolarRecord
  recordFromApi?: boolean
  radar?: RadarState
  landerReady: boolean
  tasks: readonly ShiftId[]
  log: Outcome[]
}

export type Outcome = {
  shift: ShiftId
  choice: ActionId
  title: string
  message: string
  resources: Mission['resources']
  delta: Mission['resources']
  samples: number
  sent: number
  shield: boolean
  crop: boolean
  taskSavings: number
  landerSupport: number
  impactNotes?: string[]
  status: 'active' | 'success' | 'partial' | 'aborted' | 'lost'
  lostCrew: number
  alert?: string
}

export function startMission(scenario: ScenarioId, observation?: { record: SolarRecord; fromApi: boolean }, difficulty: Difficulty = 'training'): Mission {
  const { power, oxygen } = scenarios[scenario]
  const hard = difficulty === 'commander'
  return { scenario, difficulty, record: observation?.record, recordFromApi: observation?.fromApi, resources: { power: power - (hard ? 6 : 0), oxygen: oxygen - (hard ? 4 : 0), safety: hard ? 74 : 78 }, samples: 0, sent: 0, shield: false, crop: false, landerReady: false, tasks: [], log: [] }
}

export function warningSeconds(mission: Mission) {
  if (mission.difficulty === 'training') return 0
  const base = scenarios[mission.scenario].warningSeconds ?? 70
  return mission.difficulty === 'commander' ? Math.round(base * .63) : base
}

export function currentShift(mission: Mission): Shift {
  const { order } = scenarios[mission.scenario]
  return shifts[order[Math.min(mission.log.length, order.length - 1)]]
}

export function completeTask(mission: Mission, shift: ShiftId): Mission {
  const latest = mission.log.at(-1)
  if (latest && latest.status !== 'active') return mission
  if (currentShift(mission).id !== shift || mission.tasks.includes(shift)) return mission
  return { ...mission, tasks: [...mission.tasks, shift] }
}

export function baseBudget(mission: Mission, shift: Shift) {
  const cropSavings = shift.id === 'repair' && mission.crop ? 18 : 0
  const scenario = scenarios[mission.scenario]
  const power = shift.id === 'storm' ? scenario.stormPower : shift.id === 'radio' ? shift.power - (scenario.radioCost ?? 0) : shift.power
  const taskSavings = mission.tasks.includes(shift.id) ? TASK_POWER_SAVINGS : 0
  const landerSupport = shift.id === 'storm' && mission.landerReady ? LANDER_STORM_SUPPORT : 0
  return { power: power + cropSavings + taskSavings + landerSupport, oxygen: mission.difficulty === 'commander' && shift.id === 'storm' ? -14 : -12, cropSavings, taskSavings, landerSupport }
}

function clamp(value: number) {
  return Math.min(100, Math.max(0, value))
}

export function forecast(mission: Mission, shift: Shift, choice: Choice): Outcome {
  const base = baseBudget(mission, shift)
  const exposure = choice.exposure?.[mission.shield ? 1 : 0] ?? 0
  const difficultyPenalty = shift.id === 'storm' && choice.id !== 'shelter' ? mission.difficulty === 'commander' ? 10 : mission.difficulty === 'mission' ? 5 : 0 : 0
  const stormPenalty = exposure > 0 && choice.id !== 'shelter' ? scenarios[mission.scenario].extraExposure : 0
  const effect = mission.radar ? resolveRadar(mission.radar, mission.log.length) : null
  const cropLost = effect?.damage.includes('greenhouse') ?? false
  const resources = {
    power: clamp(mission.resources.power + base.power + choice.power - (effect?.power ?? 0) - (cropLost ? base.cropSavings : 0)),
    oxygen: clamp(mission.resources.oxygen + base.oxygen + (choice.oxygen ?? 0) - (effect?.oxygen ?? 0)),
    safety: clamp(mission.resources.safety - exposure - stormPenalty - difficultyPenalty - (effect?.safety ?? 0)),
  }
  const delta = {
    power: resources.power - mission.resources.power,
    oxygen: resources.oxygen - mission.resources.oxygen,
    safety: resources.safety - mission.resources.safety,
  }
  const roverRun = choice.id === 'rover' || choice.id === 'outside'
  const samples = Math.max(0, (choice.samples ?? 0) - (roverRun ? effect?.samplesLost ?? 0 : 0))
  const training = mission.difficulty === 'training'
  const lostCrew = training ? 0 : resources.oxygen === 0 ? 4 : resources.safety === 0 ? (choice.id === 'late' || choice.id === 'outside' ? 2 : 1) : 0
  const alert = lostCrew > 0 ? resources.oxygen === 0 ? 'The air reserves ran out before the crew could recover. All four astronauts were lost.'
    : `The crew’s simulated exposure limit was exceeded. ${lostCrew === 1 ? 'One astronaut was' : 'Two astronauts were'} lost. Mission ended.`
    : resources.power === 0 ? 'The battery ran out. The crew switched to emergency backup and ended the mission.'
      : resources.oxygen === 0 ? 'The air tanks ran out. The crew switched to emergency air.'
        : resources.safety === 0 ? 'Crew exposure hit the training limit. Mission Control recalled the crew.' : undefined
  const sent = alert || !choice.send ? 0 : choice.send === 'essentials' ? Math.min(2, mission.samples) : mission.samples
  const status: Outcome['status'] = lostCrew ? 'lost' : alert ? 'aborted' : !choice.send ? 'active' : sent >= TARGET_SAMPLES ? 'success' : 'partial'

  return {
    shift: shift.id, choice: choice.id, title: choice.title,
    message: alert ?? (choice.send && sent === 0 ? 'Earth received the crew’s status. There were no research samples on board to send.' : choice.outcome),
    resources, delta, samples: alert ? 0 : samples, sent,
    shield: choice.reinforce ?? false, crop: !!choice.grow && !cropLost,
    taskSavings: base.taskSavings, landerSupport: base.landerSupport, impactNotes: effect?.notes, status, lostCrew, alert,
  }
}

const lateShelter: Choice = { id: 'late', icon: 'shield', title: 'Emergency evacuation', description: '',
  outcome: 'The storm arrived before the crew had sealed the shelter. They reached cover, but the delay cost crew safety and supplies.',
  power: -15, oxygen: -5, exposure: [38, 24] }

export function commitChoice(mission: Mission, choiceId: string): Mission {
  const latest = mission.log.at(-1)
  if (latest && latest.status !== 'active') return mission

  const shift = currentShift(mission)
  const choice = choiceId === 'late' && shift.id === 'storm' && warningSeconds(mission) > 0 ? lateShelter : shift.choices.find(option => option.id === choiceId)
  if (!choice) return mission

  const outcome = forecast(mission, shift, choice)
  const radar = mission.radar ? resolveRadar(mission.radar, mission.log.length).next : undefined
  return {
    ...mission,
    resources: outcome.resources,
    radar,
    samples: mission.samples + outcome.samples,
    sent: mission.sent + outcome.sent,
    shield: mission.shield || outcome.shield,
    crop: (!!mission.crop || outcome.crop) && !radar?.damage.includes('greenhouse'),
    log: [...mission.log, outcome],
  }
}
