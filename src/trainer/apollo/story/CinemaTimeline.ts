export const nasaApollo11Timeline = 'https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm'
export const nasaApollo11Overview = 'https://www.nasa.gov/missions/apollo/apollo-11/apollo-11-mission-overview/'
export const nasaApollo12Overview = 'https://www.nasa.gov/mission/apollo-12/'
export const nasaRecovery = 'https://www.nasa.gov/history/50-years-ago-hornet-3-the-recovery-of-apollo-11/'

export type CinemaSequence = 'launch' | 'return' | 'handoff'
export type CinemaQuality = 'low' | 'medium' | 'high'
export type CinemaShot = 'pad' | 'lift' | 'transit' | 'cabin' | 'ascent' | 'docking' | 'earthbound' | 'entry' | 'chutes' | 'recovery' | 'timeline' | 'next'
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
      shot: 'transit', title: 'Bound for the Moon', date: 'July 16–20, 1969', place: 'Earth orbit → lunar orbit', seconds: 8.5,
      detail: 'After the final rocket stage sends them toward the Moon, Columbia turns around to dock with and pull out Eagle.',
      cue: { from: 'Mission Control', text: 'Collins, you’ll stay in lunar orbit while Armstrong and Aldrin take Eagle down.' },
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
      detail: 'The crew lets the service module go. Only the small command capsule returns through the atmosphere.',
      cue: { from: 'Mission Control', text: 'Columbia, expect a short radio blackout during entry.' },
    },
    {
      shot: 'chutes', title: 'Three mains are open', date: 'July 24, 1969', place: 'North Pacific · Before dawn', seconds: 7.5,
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
