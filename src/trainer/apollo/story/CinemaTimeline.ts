export const nasaApollo11Timeline = 'https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm'
export const nasaApollo11Overview = 'https://www.nasa.gov/missions/apollo/apollo-11/apollo-11-mission-overview/'
export const nasaApollo12Overview = 'https://www.nasa.gov/mission/apollo-12/'
export const nasaRecovery = 'https://www.nasa.gov/history/50-years-ago-hornet-3-the-recovery-of-apollo-11/'

export type CinemaSequence = 'launch' | 'return' | 'handoff'
export type CinemaQuality = 'low' | 'medium' | 'high'
export type CinemaMission = 11 | 12 | 13 | 14 | 15 | 16 | 17
export type CinemaLaunchSegment = 'launch' | 'approach'
export type CinemaShot = 'pad' | 'lift' | 'transit' | 'command' | 'lunar' | 'crisis' | 'cabin' | 'ascent' | 'docking' | 'earthbound' | 'entry' | 'chutes' | 'recovery' | 'timeline' | 'next'
export type Beat = {
  shot: CinemaShot
  date: string
  time?: string
  place: string
  title: string
  detail: string
  cue?: { from: string; text: string }
  seconds?: number
  action?: string
}

export const apollo11Crew = [
  { name: 'Neil Armstrong', role: 'Commander' },
  { name: 'Buzz Aldrin', role: 'Lunar module pilot' },
  { name: 'Michael Collins', role: 'Command module pilot' },
]

export const apollo12Crew = [
  { name: 'Pete Conrad', role: 'Commander' },
  { name: 'Alan Bean', role: 'Lunar module pilot' },
  { name: 'Dick Gordon', role: 'Command module pilot' },
]

type DateTime = { date: string; time: string }
type Flight = {
  mission: CinemaMission
  crew: { name: string; role: string }[]
  launch: DateTime
  approachDate: string
  ascent?: DateTime
  docking?: string
  homeward?: string
  entry: DateTime
  recovery: DateTime
  ship: string
  command: string
  code: number
  lander: string
  site: string
  intro: string
  lift: string
  transit: string
  approach: string
  result: string
  launchSky: 'launch' | 'storm' | 'night'
  overview: string
  timeline: string
}

function flightCrew(commander: string, pilot: string, orbiter: string) {
  return [{ name: commander, role: 'Commander' }, { name: pilot, role: 'Lunar module pilot' }, { name: orbiter, role: 'Command module pilot' }]
}

const route = (mission: CinemaMission) => ({
  overview: `https://www.nasa.gov/mission/apollo-${mission}/`,
  timeline: `https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_${mission}i_Timeline.htm`,
})

export const cinemaFlights: Record<CinemaMission, Flight> = {
  11: {
    mission: 11, crew: apollo11Crew, command: 'Columbia', code: 107, lander: 'Eagle', site: 'Tranquility Base',
    launch: { date: 'July 16, 1969', time: '13:32 UTC' }, approachDate: 'July 19, 1969',
    ascent: { date: 'July 21, 1969', time: '17:54 UTC' }, docking: 'July 21, 1969', homeward: 'July 22, 1969',
    entry: { date: 'July 24, 1969', time: '16:35 UTC' }, recovery: { date: 'July 24, 1969', time: '16:50 UTC' },
    ship: 'USS Hornet', launchSky: 'launch', ...route(11), overview: nasaApollo11Overview,
    intro: 'Take Eagle down to the Sea of Tranquility. Explore the surface, then bring the crew home.',
    lift: 'Five F-1 engines lift the 111-metre Saturn V.',
    transit: 'Columbia turns to pull Eagle out of the Saturn V adapter.',
    approach: 'Leave Columbia in orbit while you fly Eagle down to Tranquility Base.',
    result: 'Armstrong and Aldrin made the first moonwalk and returned safely with Collins.',
  },
  12: {
    mission: 12, crew: apollo12Crew, command: 'Yankee Clipper', code: 108, lander: 'Intrepid', site: 'Ocean of Storms',
    launch: { date: 'November 14, 1969', time: '16:22 UTC' }, approachDate: 'November 19, 1969',
    ascent: { date: 'November 20, 1969', time: '14:25 UTC' }, docking: 'November 20, 1969', homeward: 'November 21, 1969',
    entry: { date: 'November 24, 1969', time: '20:44 UTC' }, recovery: { date: 'November 24, 1969', time: '20:58 UTC' },
    ship: 'USS Hornet', launchSky: 'storm', ...route(12),
    intro: 'Land Intrepid within a short walk of Surveyor 3, a robot that reached the Moon in 1967.',
    lift: 'As Saturn V climbs through a storm, two lightning strikes knock the crew’s electrical readings offline.',
    transit: 'With its instruments restored, Yankee Clipper docks with Intrepid and pulls the lander free.',
    approach: 'A familiar set of craters should lead you to Surveyor 3. Keep the steep rim out of your landing path.',
    result: 'Intrepid landed close enough for Conrad and Bean to visit Surveyor 3 on foot and bring back its camera.',
  },
  13: {
    mission: 13, crew: flightCrew('Jim Lovell', 'Fred Haise', 'Jack Swigert'), command: 'Odyssey', code: 109, lander: 'Aquarius', site: 'Fra Mauro',
    launch: { date: 'April 11, 1970', time: '19:13 UTC' }, approachDate: 'April 14, 1970',
    entry: { date: 'April 17, 1970', time: '17:53 UTC' }, recovery: { date: 'April 17, 1970', time: '18:07 UTC' },
    ship: 'USS Iwo Jima', launchSky: 'launch', ...route(13),
    timeline: 'https://www.nasa.gov/history/detailed-chronology-of-events-surrounding-the-apollo-13-accident/',
    intro: 'Apollo 13 set out for Fra Mauro. A problem on the way to the Moon will give the crew a very different mission.',
    lift: 'One engine on Saturn V’s second stage shuts down early. The remaining engines burn longer to reach orbit.',
    transit: 'Odyssey and Aquarius dock and begin the trip toward Fra Mauro.',
    approach: 'An oxygen tank fails. The crew abandons the landing and turns Aquarius into a lifeboat for the trip home.',
    result: 'Lovell, Swigert and Haise all returned safely. Aquarius kept them alive until Odyssey was ready for entry.',
  },
  14: {
    mission: 14, crew: flightCrew('Alan Shepard', 'Edgar Mitchell', 'Stuart Roosa'), command: 'Kitty Hawk', code: 110, lander: 'Antares', site: 'Fra Mauro',
    launch: { date: 'January 31, 1971', time: '21:03 UTC' }, approachDate: 'February 5, 1971',
    ascent: { date: 'February 6, 1971', time: '18:48 UTC' }, docking: 'February 6, 1971', homeward: 'February 7, 1971',
    entry: { date: 'February 9, 1971', time: '20:50 UTC' }, recovery: { date: 'February 9, 1971', time: '21:05 UTC' },
    ship: 'USS New Orleans', launchSky: 'launch', ...route(14),
    intro: 'Antares will try for Fra Mauro, the highland site Apollo 13 had to leave unexplored.',
    lift: 'Shepard, Mitchell and Roosa leave Florida with redesigned oxygen storage and an added backup battery.',
    transit: 'The docking probe fails to capture Antares on the first attempts. The crew closes in again and finally locks the two spacecraft together.',
    approach: 'A faulty switch sends an abort signal before powered descent. Houston works with Mitchell to keep the landing on track.',
    result: 'Shepard and Mitchell carried their tools up toward Cone Crater and brought Fra Mauro samples home.',
  },
  15: {
    mission: 15, crew: flightCrew('Dave Scott', 'Jim Irwin', 'Al Worden'), command: 'Endeavour', code: 112, lander: 'Falcon', site: 'Hadley–Apennine',
    launch: { date: 'July 26, 1971', time: '13:34 UTC' }, approachDate: 'July 30, 1971',
    ascent: { date: 'August 2, 1971', time: '17:11 UTC' }, docking: 'August 2, 1971', homeward: 'August 4, 1971',
    entry: { date: 'August 7, 1971', time: '20:32 UTC' }, recovery: { date: 'August 7, 1971', time: '20:45 UTC' },
    ship: 'USS Okinawa', launchSky: 'launch', ...route(15),
    intro: 'Fly Falcon into the Apennine mountains and take the first lunar rover out to explore an ancient Moon landscape.',
    lift: 'Falcon carries a folded electric rover. For the first time, astronauts will be able to drive on the Moon.',
    transit: 'Endeavour pulls Falcon free. Its service module also carries cameras and instruments for mapping the Moon from orbit.',
    approach: 'A loose connection delays separation. Once Worden reconnects it, Scott can guide Falcon toward Hadley Rille.',
    result: 'Scott and Irwin drove almost 28 kilometers and returned a pale rock that preserved evidence of the Moon’s early crust.',
  },
  16: {
    mission: 16, crew: flightCrew('John Young', 'Charlie Duke', 'Ken Mattingly'), command: 'Casper', code: 113, lander: 'Orion', site: 'Descartes Highlands',
    launch: { date: 'April 16, 1972', time: '17:54 UTC' }, approachDate: 'April 20–21, 1972',
    ascent: { date: 'April 24, 1972', time: '01:25 UTC' }, docking: 'April 24, 1972', homeward: 'April 25, 1972',
    entry: { date: 'April 27, 1972', time: '19:31 UTC' }, recovery: { date: 'April 27, 1972', time: '19:45 UTC' },
    ship: 'USS Ticonderoga', launchSky: 'launch', ...route(16),
    intro: 'Descartes is a bright highland. Bring back rock evidence that can test how the area formed.',
    lift: 'Young, Duke and Mattingly start the first expedition to the lunar central highlands.',
    transit: 'Casper extracts Orion. Mattingly will use cameras and instruments to study highland geology from lunar orbit.',
    approach: 'Mattingly spots a backup engine-control problem. Orion holds in orbit about six hours before Houston clears the landing.',
    result: 'Young and Duke brought back impact-fragment rocks that challenged the idea that the landing site formed from lava flows.',
  },
  17: {
    mission: 17, crew: flightCrew('Gene Cernan', 'Jack Schmitt', 'Ron Evans'), command: 'America', code: 114, lander: 'Challenger', site: 'Taurus–Littrow',
    launch: { date: 'December 7, 1972', time: '05:33 UTC' }, approachDate: 'December 11, 1972',
    ascent: { date: 'December 14, 1972', time: '22:54 UTC' }, docking: 'December 15, 1972', homeward: 'December 16, 1972',
    entry: { date: 'December 19, 1972', time: '19:11 UTC' }, recovery: { date: 'December 19, 1972', time: '19:24 UTC' },
    ship: 'USS Ticonderoga', launchSky: 'night', ...route(17),
    intro: 'Take Challenger into a valley between two mountain blocks. This is the final Apollo landing.',
    lift: 'After a countdown delay, Apollo’s only night launch lights up the Florida coast.',
    transit: 'America turns to extract Challenger. Geologist Jack Schmitt will explore the valley with Gene Cernan.',
    approach: 'Evans stays with America as Challenger lines up on the floor of Taurus–Littrow.',
    result: 'The final Apollo crew brought home about 110.5 kilograms of lunar samples, including orange volcanic glass from Shorty Crater.',
  },
}

export function nextCinemaMission(mission: CinemaMission): Exclude<CinemaMission, 11> | undefined {
  switch (mission) {
    case 11: return 12
    case 12: return 13
    case 13: return 14
    case 14: return 15
    case 15: return 16
    case 16: return 17
    case 17: return undefined
  }
}

const commandDetail = {
  11: ['Inside Columbia', 'Collins works from the Block II flight deck. From lunar orbit he will track Eagle and bring both moonwalkers home.'],
  14: ['A separate oxygen reserve', 'Kitty Hawk carries a third oxygen tank in a separate bay. It can supply the crew if the two main tanks fail.'],
  15: ['A laboratory in orbit', 'Worden works the mapping and panoramic cameras from Endeavour. The exposed instrument bay photographs the Moon from orbit.'],
  16: ['Casper’s two steering channels', 'Mattingly monitors the main engine’s controls. If the backup steering oscillates, the crew must wait for Mission Control’s review.'],
  17: ['Looking beneath the surface', 'Evans operates America’s Lunar Sounder. Radar echoes return from below ground, and an optical recorder saves the measurements.'],
} satisfies Partial<Record<CinemaMission, [string, string]>>

function commandBeat(mission: keyof typeof commandDetail): Beat {
  const flight = cinemaFlights[mission]
  const [title, detail] = commandDetail[mission]
  return { shot: 'command', title, detail, date: flight.approachDate, place: `${flight.command} · Command module`, seconds: 6.7 }
}

// Dates and spacecraft times use UTC. Radio captions are dramatized unless marked as archival.
export const cinemaBeats: Record<CinemaSequence, Beat[]> = {
  launch: [
    {
      shot: 'pad', title: 'Apollo 11', date: 'July 16, 1969', time: '13:32 UTC', place: 'Kennedy Space Center · Pad 39A',
      detail: 'Take Eagle down to the Sea of Tranquility. Explore the surface, then bring the crew home.',
      action: 'Begin launch',
    },
    {
      shot: 'lift', title: 'Liftoff', date: 'July 16, 1969', place: 'Florida · Saturn V', seconds: 7,
      detail: 'Five F-1 engines lift the 111-metre Saturn V.',
      cue: { from: 'Launch Control', text: 'All five engines have thrust. Apollo 11 is off the pad.' },
    },
    {
      shot: 'transit', title: 'Bound for the Moon', date: 'July 16, 1969', place: 'Leaving Earth orbit', seconds: 8.5,
      detail: 'After the final rocket stage sends them toward the Moon, Columbia turns around to dock with and pull out Eagle.',
    },
    commandBeat(11),
    {
      shot: 'lunar', title: 'Lunar orbit', date: 'July 19, 1969', time: '17:21 UTC', place: 'The Moon', seconds: 6.2,
      detail: 'Apollo 11 has reached the Moon. Next you’ll leave Columbia and fly Eagle down to Tranquility Base.',
      cue: { from: 'Mission Control', text: 'Collins, you’ll stay in orbit while Armstrong and Aldrin take Eagle down.' },
    },
  ],
  return: [
    {
      shot: 'cabin', title: 'Ready to leave', date: 'July 21, 1969', place: 'Eagle · Tranquility Base',
      detail: 'The samples are stowed and the hatch is sealed. Confirm departure to launch Eagle’s upper stage.',
      cue: { from: 'Buzz Aldrin', text: 'Samples secured. The lower stage stays here. The upper stage takes us back to Collins.' },
      action: 'Confirm departure',
    },
    {
      shot: 'ascent', title: 'Leaving Tranquility Base', date: 'July 21, 1969', time: '17:54 UTC', place: 'Sea of Tranquility', seconds: 7,
      detail: 'The descent stage serves as a launch platform. Its legs, engine and gold foil stay on the Moon.',
    },
    {
      shot: 'docking', title: 'Back together', date: 'July 21, 1969', time: '21:35 UTC', place: 'Lunar orbit', seconds: 8.5,
      detail: 'Eagle’s overhead hatch lines up with Columbia’s nose. The crew brings the Moon samples through the docking tunnel.',
      cue: { from: 'Michael Collins', text: 'Columbia has you in sight. Hold that line and bring Eagle in slowly.' },
    },
    {
      shot: 'earthbound', title: 'Homeward burn', date: 'July 22, 1969', time: '04:55 UTC', place: 'Far side of the Moon', seconds: 7.5,
      detail: 'With all three astronauts aboard, Columbia leaves Eagle’s upper stage in lunar orbit. Its service engine sends them home.',
    },
    {
      shot: 'entry', title: 'Heat shield forward', date: 'July 24, 1969', time: '16:35 UTC', place: 'Earth · Atmospheric entry', seconds: 7.5,
      detail: 'The crew has released the service module. Only the small command capsule returns through the atmosphere.',
      cue: { from: 'Mission Control', text: 'Columbia, expect a short radio blackout during entry.' },
    },
    {
      shot: 'chutes', title: 'Parachutes open', date: 'July 24, 1969', place: 'North Pacific · Before dawn', seconds: 7.5,
      detail: 'Three orange-and-white parachutes, each 25 metres across, slow Columbia for splashdown.',
    },
    {
      shot: 'recovery', title: 'Apollo 11 complete', date: 'July 24, 1969', time: '16:50 UTC splashdown', place: 'North Pacific · USS Hornet',
      detail: 'After eight days in space, all three astronauts returned safely. The crew brought back about 22 kilograms of Moon rock and soil.',
      cue: { from: 'Recovery team', text: 'Columbia is in the water. Recovery crews are on their way.' },
      action: 'Continue to Apollo 12',
    },
  ],
  handoff: [
    {
      shot: 'timeline', title: 'The next landing', date: 'July 24 → November 14, 1969', place: 'The Apollo campaign', seconds: 4.2,
      detail: 'Apollo 11 proved a crew could land and return. Apollo 12 set out to touch down within walking distance of an earlier robotic lander.',
    },
    {
      shot: 'next', title: 'Apollo 12', date: 'November 14, 1969', time: '16:22 UTC', place: 'Kennedy Space Center · Pad 39A',
      detail: 'Help the new crew through launch. A storm over Florida is about to give them a problem.',
      action: 'Enter Apollo 12',
    },
  ],
}

export function buildCinemaBeats(sequence: CinemaSequence, mission: CinemaMission, next?: CinemaMission, segment?: CinemaLaunchSegment): Beat[] {
  const flight = cinemaFlights[mission]
  if (sequence === 'handoff') {
    if (!next) return [{
      shot: 'timeline', title: 'The Apollo campaign', date: flight.recovery.date, place: 'Earth',
      detail: 'Six crews landed on the Moon between 1969 and 1972.',
      action: 'Finish campaign',
    }]
    const following = cinemaFlights[next]
    return [
      {
        shot: 'timeline', title: next === 13 ? 'The next flight' : 'The next landing', date: `${flight.recovery.date} → ${following.launch.date}`,
        place: 'The Apollo campaign', detail: following.intro, seconds: 4.2,
      },
      {
        shot: 'next', title: `Apollo ${next}`, ...following.launch, place: 'Kennedy Space Center · Pad 39A',
        detail: following.intro, action: `Enter Apollo ${next}`,
      },
    ]
  }
  if (mission === 11) {
    if (sequence === 'launch' && segment) {
      return segment === 'launch' ? cinemaBeats.launch.slice(0, 2) : cinemaBeats.launch.slice(2)
    }
    if (sequence === 'return' && next !== 12) {
      return cinemaBeats.return.map(beat => beat.shot === 'recovery'
        ? { ...beat, action: next ? `Continue to Apollo ${next}` : 'Finish campaign' } : beat)
    }
    return cinemaBeats[sequence]
  }
  if (sequence === 'launch') {
    const departure: Beat[] = [
      { shot: 'pad', title: `Apollo ${mission}`, ...flight.launch, place: 'Kennedy Space Center · Pad 39A', detail: flight.intro, action: 'Begin launch' },
      {
        shot: 'lift', title: mission === 12 ? 'Lightning on ascent' : mission === 17 ? 'Night launch' : 'Liftoff',
        date: flight.launch.date, place: 'Florida · Saturn V', detail: flight.lift, seconds: 7,
        cue: { from: 'Launch Control', text: `Apollo ${mission}, you’re clear of the tower.` },
      },
    ]
    if (segment === 'launch') return departure
    const outbound: Beat[] = [
      { shot: 'transit', title: mission === 14 ? 'The docking probe' : 'Bound for the Moon', date: flight.launch.date, place: 'Leaving Earth orbit', detail: flight.transit, seconds: mission === 14 ? 10 : 8.5 },
      ...(mission === 14 || mission === 15 || mission === 16 || mission === 17 ? [commandBeat(mission)] : []),
      mission === 13
        ? {
          shot: 'crisis', title: 'Odyssey loses oxygen', date: flight.approachDate, time: '03:07 UTC',
          place: 'Outbound to the Moon', detail: flight.approach,
          cue: { from: 'Mission Control', text: 'Odyssey, check your power and oxygen readings. We’re standing by.' },
          action: 'Handle the emergency',
        }
        : {
          shot: 'lunar', title: mission === 16 ? 'Hold in lunar orbit' : mission === 15 ? 'Above Hadley' : mission === 14 ? 'Trouble before descent' : mission === 17 ? 'Above Taurus–Littrow' : 'Find the landing site',
          date: flight.approachDate, place: mission === 15 || mission === 17 ? 'Landing area' : 'Lunar orbit', detail: flight.approach, seconds: 6.2,
          cue: { from: flight.crew[2].name, text: `${flight.command} to ${flight.lander}. I’ll keep the command ship in orbit.` },
        },
    ]
    return segment === 'approach' ? outbound : [...departure, ...outbound]
  }
  const moon: Beat[] = flight.ascent && flight.docking && flight.homeward ? [
    {
      shot: 'cabin', title: 'Ready to leave', date: flight.ascent.date, place: `${flight.lander} · ${flight.site}`,
      detail: 'With samples secured and the hatch sealed, confirm departure to light the ascent engine.',
      cue: { from: flight.crew[1].name, text: `We’re packed. ${flight.command} is waiting for us in orbit.` },
      action: 'Confirm departure',
    },
    {
      shot: 'ascent', title: mission === 17 ? 'Apollo’s last lunar liftoff' : `Leaving ${flight.site}`, ...flight.ascent,
      place: flight.site, seconds: 7,
      detail: mission === 17 ? 'The rover’s television camera followed Challenger’s liftoff. Its lower stage still stands in the valley.' : `${flight.lander}’s cabin lifts away. The landing gear and descent engine stay on the Moon.`,
    },
    {
      shot: 'docking', title: 'Back together', date: flight.docking, place: 'Lunar orbit', seconds: 8.5,
      detail: `${flight.lander} docks nose to hatch with ${flight.command}. The crew passes the sample containers through the tunnel.`,
      cue: { from: flight.crew[2].name, text: `${flight.lander}, I have you in sight. Bring it in slowly.` },
    },
    {
      shot: 'earthbound', title: 'Homeward burn', date: flight.homeward, place: 'Leaving lunar orbit', seconds: 7.5,
      detail: `All three crew are aboard ${flight.command}. A burn behind the Moon sends them toward Earth.`,
    },
  ] : []
  return [...moon,
    {
      shot: 'entry', title: 'Heat shield forward', ...flight.entry, place: 'Earth · Atmospheric entry', seconds: 7.5,
      detail: `The service module is away. ${flight.command} turns its heat shield toward the air.`,
      cue: { from: 'Mission Control', text: `${flight.command}, stand by for the entry blackout.` },
    },
    {
      shot: 'chutes', title: mission === 15 ? 'Down on two chutes' : 'Parachutes open', date: flight.recovery.date, place: 'Pacific Ocean', seconds: 7.5,
      detail: mission === 15 ? 'One main parachute collapses. The other two slow Endeavour enough for a safe splashdown.' : `Three main parachutes open above ${flight.command}. The crew braces for the water.`,
    },
    {
      shot: 'recovery', title: mission === 17 ? 'Apollo’s last crew is home' : `Apollo ${mission} complete`,
      date: flight.recovery.date, time: `${flight.recovery.time} splashdown`, place: `Pacific Ocean · ${flight.ship}`,
      detail: flight.result,
      cue: { from: 'Recovery team', text: `${flight.command} is in the water. The recovery helicopter is inbound.` },
      action: next ? `Continue to Apollo ${next}` : 'Finish campaign',
    },
  ]
}
