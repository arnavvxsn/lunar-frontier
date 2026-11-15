export const order = [11, 12, 13, 14, 15, 16, 17] as const
export type MissionNumber = typeof order[number]
export type LunarMissionNumber = Exclude<MissionNumber, 13>

type Chapter = {
  title: string
  lunarModule: string
  commandModule: string
  commander: string
  pilot: string
  commandPilot: string
  site: string
  dates: string
  landingLabel: string
  coordinates?: string
  description: string
  guidanceTitle: string
  guidanceBrief: string
  source: string
}

export const chapters: Record<MissionNumber, Chapter> = {
  11: {
    title: 'First Steps', lunarModule: 'Eagle', commandModule: 'Columbia', commander: 'Neil Armstrong', pilot: 'Buzz Aldrin',
    commandPilot: 'Michael Collins', site: 'Sea of Tranquility', dates: '16–24 July 1969', landingLabel: '20 JUL 1969',
    coordinates: '0.67416° N, 23.47314° E',
    description: 'Fly Eagle past the boulders, take humanity’s first steps on the Moon, and set up a laser reflector scientists can use from Earth.',
    guidanceTitle: 'Program alarm 1202', guidanceBrief: 'Houston confirms the guidance computer is doing the work required for landing.',
    source: 'https://www.nasa.gov/missions/apollo/apollo-11/apollo-11-mission-overview/',
  },
  12: {
    title: 'The Pinpoint Landing', lunarModule: 'Intrepid', commandModule: 'Yankee Clipper', commander: 'Pete Conrad', pilot: 'Alan Bean',
    commandPilot: 'Richard Gordon', site: 'Ocean of Storms', dates: '14–24 November 1969', landingLabel: '19 NOV 1969',
    coordinates: '3.0128° S, 23.4219° W',
    description: 'Recover from lightning at liftoff, land near Surveyor 3, and bring its camera home after two and a half years on the Moon.',
    guidanceTitle: 'Find Surveyor Crater', guidanceBrief: 'Pick out the crater in the window. Land on clear ground near its rim so you can reach the robotic spacecraft on foot.',
    source: 'https://www.nasa.gov/missions/apollo/apollo-12-the-pinpoint-mission/',
  },
  13: {
    title: 'Three Seats Home', lunarModule: 'Aquarius', commandModule: 'Odyssey', commander: 'Jim Lovell', pilot: 'Fred Haise',
    commandPilot: 'Jack Swigert', site: 'Translunar flight', dates: '11–17 April 1970', landingLabel: '',
    description: 'An oxygen tank ruptures on the way to the Moon. Use Aquarius as a lifeboat, build a filter adapter, and bring all three astronauts home.',
    guidanceTitle: '', guidanceBrief: '',
    source: 'https://www.nasa.gov/missions/apollo/apollo-13-mission-details/',
  },
  14: {
    title: 'Finding Cone Crater', lunarModule: 'Antares', commandModule: 'Kitty Hawk', commander: 'Alan Shepard', pilot: 'Edgar Mitchell',
    commandPilot: 'Stuart Roosa', site: 'Fra Mauro Highlands', dates: '31 January – 9 February 1971', landingLabel: '5 FEB 1971',
    coordinates: '3.64589° S, 17.47194° W',
    description: 'Recover from a faulty abort signal, then haul your tools into the hills of Fra Mauro to examine Saddle Rock.',
    guidanceTitle: 'Land in the Fra Mauro highlands', guidanceBrief: 'Houston helped Mitchell bypass a faulty switch. With the radar back, Shepard steered Antares between Doublet and Triplet craters.',
    source: 'https://www.nasa.gov/history/50-years-ago-apollo-14-lands-at-fra-mauro/',
  },
  15: {
    title: 'The Genesis Rock', lunarModule: 'Falcon', commandModule: 'Endeavour', commander: 'David Scott', pilot: 'James Irwin',
    commandPilot: 'Alfred Worden', site: 'Hadley–Apennine', dates: '26 July – 7 August 1971', landingLabel: '30 JUL 1971',
    coordinates: '26.13239° N, 3.63330° E',
    description: 'Land between a mountain front and a winding rille. Take Apollo’s first lunar rover to Spur Crater and investigate a piece of the Moon’s ancient crust.',
    guidanceTitle: 'The Hadley approach', guidanceBrief: 'The mountains help you find Hadley. Watch the rille and let Irwin call the distance as you guide Falcon onto the plain.',
    source: 'https://www.nasa.gov/history/50-years-ago-apollo-15-on-the-moon-at-hadley-apennine/',
  },
  16: {
    title: 'Clues in the Highlands', lunarModule: 'Orion', commandModule: 'Casper', commander: 'John Young', pilot: 'Charlie Duke',
    commandPilot: 'Ken Mattingly', site: 'Descartes Highlands', dates: '16–27 April 1972', landingLabel: '21 APR 1972 UTC',
    coordinates: '8.9734° S, 15.5011° E',
    description: 'Wait for Houston’s go after an engine-steering problem, then investigate rocks shaped by impacts in the Descartes Highlands.',
    guidanceTitle: 'The Descartes approach', guidanceBrief: 'Orion waited in orbit while Houston checked Casper’s backup steering. After the go, Young brought the lander into the Descartes highlands.',
    source: 'https://www.nasa.gov/history/apollo-16-on-the-moon-at-descartes/',
  },
  17: {
    title: 'The Last Footprints', lunarModule: 'Challenger', commandModule: 'America', commander: 'Gene Cernan', pilot: 'Jack Schmitt',
    commandPilot: 'Ron Evans', site: 'Taurus–Littrow', dates: '7–19 December 1972', landingLabel: '11 DEC 1972',
    coordinates: '20.1911° N, 30.7723° E',
    description: 'Descend into a valley between mountains, investigate the orange soil at Shorty Crater, and close out Apollo’s final moonwalk.',
    guidanceTitle: 'Descend into Taurus–Littrow', guidanceBrief: 'Identify the valley floor between the massifs. Schmitt will help you steer toward a smooth patch near the target.',
    source: 'https://www.nasa.gov/history/50-years-ago-apollo-17-lands-at-taurus-littrow/',
  },
}

export function nextMission(number: MissionNumber): MissionNumber | undefined {
  return order[order.indexOf(number) + 1]
}
