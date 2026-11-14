import type { WeatherId } from '../weather/archive'

export type SceneBeat = { location: string; title: string; caption: string }
export type HistoryChapterData = {
  color: string
  source: { title: string; url: string }
  secondary?: { title: string; url: string }
  shots: [SceneBeat, SceneBeat, SceneBeat]
}

export const historyChapters: Record<WeatherId, HistoryChapterData> = {
  carrington: {
    color: '#f2bd7c',
    source: { title: 'NASA solar science timeline', url: 'https://www.nasa.gov/history/spots-waves-and-wind-a-solar-science-timeline-full-text/' },
    shots: [
      { location: 'England · September 1, 1859', title: 'A flash on the Sun', caption: 'Richard Carrington was sketching projected sunspots when he saw patches of white light suddenly appear.' },
      { location: 'Telegraph office · September 1859', title: 'The line has a current of its own', caption: 'Earth’s changing magnetic field pushed electric current through long wires. Telegraph operators reported interruptions, sparks, and shocks.' },
      { location: 'Earth · after dark', title: 'Auroras far from the poles', caption: 'Witnesses saw auroras at unusually low latitudes. An event on the Sun had changed both the night sky and the technology people used.' },
    ],
  },
  apollo: {
    color: '#f0a46f',
    source: { title: 'NASA’s August 1972 account', url: 'https://svs.gsfc.nasa.gov/13275' },
    shots: [
      { location: 'The Moon · August 1972', title: 'Between two Moon landings', caption: 'Apollo 16 had returned and Apollo 17 was still on Earth. The crew in this exercise is imagined.' },
      { location: 'Lunar shelter · training simulation', title: 'The first alert was only the start', caption: 'Powerful flares and particle events occurred over several days. A shielded space gives astronauts a safer place to wait.' },
      { location: 'Mission archive · August 1972', title: 'A near miss for lunar crews', caption: 'No Apollo crew was in the storm’s path. The event shows why explorers need a plan for radiation before leaving Earth.' },
    ],
  },
  quebec: {
    color: '#78d9ed',
    source: { title:'Hydro-Québec’s account', url:'https://pannes.hydroquebec.com/learning/notions-de-base/tempete-mars-1989.html' },
    secondary: { title:'NERC disturbance report', url:'https://www.nerc.com/globalassets/programs/rapa/gmd/reference-documents/nerc_1989-quebec-disturbance_report.pdf' },
    shots: [
      { location:'Québec · March 13, 1989', title:'The grid goes dark', caption:'Earth’s changing magnetic field pushed extra electrical current through long power lines. Safety switches tripped and much of the Hydro-Québec grid shut down.' },
      { location:'Control room · simulated recovery', title:'Bring power back in steps', caption:'The real outage affected about six million people. In this practice grid, bring essential services online first.' },
      { location:'Québec · 1989 aftermath', title:'Why space weather matters on Earth', caption:'Power was out in parts of Québec for about nine hours. Grid operators studied the disruption and improved defenses.' },
    ],
  },
  march91: {
    color:'#d2a7ff',
    source:{title:'CRRES instrument team paper',url:'https://doi.org/10.1029/92GL00624'},
    secondary:{title:'NASA’s radiation-belt explainer',url:'https://cdaweb.gsfc.nasa.gov/pub/documents/archived_websites/pwg.gsfc.nasa.gov/Education/wbirthrb.html'},
    shots:[
      {location:'Earth orbit · March 24, 1991',title:'A surprise on the particle counter',caption:'Instruments aboard CRRES saw a sudden injection of energetic electrons and protons near Earth.'},
      {location:'Radiation belts · schematic reconstruction',title:'Particles get trapped',caption:'Earth’s magnetic field can trap particles. The extra particles formed a new region of intense radiation inside the belts.'},
      {location:'CRRES data archive',title:'A new belt on the map',caption:'Measurements along the spacecraft’s orbit let scientists see how radiation around Earth could change very quickly.'},
    ],
  },
  halloween: {
    color:'#f1a96e',
    source:{title:'NOAA Halloween storms archive',url:'https://www.ncei.noaa.gov/news/great-halloween-solar-storm-2003'},
    shots:[
      {location:'Orbit · late October 2003',title:'The first warning',caption:'Intense eruptions battered Earth’s space environment. Operators had to protect satellites and account for disruptions to radio and navigation.'},
      {location:'Operations desk · simulated schedule',title:'A second front',caption:'The Halloween storms were a series of disturbances. One gap in activity was no guarantee that the situation was over.'},
      {location:'Earth orbit · November 2003',title:'Keep watching after the first storm',caption:'The event gave scientists and operators a way to study how repeated storms can strain systems on Earth and in space.'},
    ],
  },
  stereo: {
    color:'#73ddd2',
    source:{title:'NASA’s STEREO event account',url:'https://science.nasa.gov/science-research/planetary-science/23jul_superstorm/'},
    secondary:{title:'NASA visualization of the eruption',url:'https://svs.gsfc.nasa.gov/4167'},
    shots:[
      {location:'Solar orbit · July 23, 2012',title:'An eruption takes another route',caption:'A fast cloud of solar material headed through Earth’s orbital path. Earth was somewhere else along that orbit.'},
      {location:'STEREO-A flight path · schematic',title:'A spacecraft is in the way',caption:'NASA’s STEREO-A spacecraft was in the eruption’s path and measured the disturbance.'},
      {location:'Sun–Earth system · July 2012',title:'The storm that missed Earth',caption:'Direction and timing matter. Observations from another spot in space help us understand an eruption Earth missed.'},
    ],
  },
  september: {
    color:'#f0a378',
    source:{title:'NASA’s September 2017 observations',url:'https://www.nasa.gov/missions/goes/september-2017s-intense-solar-activity-viewed-from-space/'},
    secondary:{title:'NASA CCMC event measurements',url:'https://ccmc.gsfc.nasa.gov/challenges/sep/events/'},
    shots:[
      {location:'Solar limb · September 10, 2017',title:'A bright flash at the edge',caption:'A powerful X8.2 flare peaked at 16:06 UTC. NASA and partner instruments saw the flash near the edge of the Sun.'},
      {location:'Near Earth · 16:45 UTC',title:'A different instrument reports in',caption:'The NASA archive lists a GOES-13 energetic proton event at 16:45 UTC. These two timestamps describe different observations.'},
      {location:'Mars · September 2017',title:'The effects reached Mars too',caption:'NASA’s MAVEN spacecraft saw widespread auroras at Mars during the September activity. The same Sun can affect more than one world.'},
    ],
  },
  crossworld: {
    color:'#87c8f2',
    source:{title:'ESA’s Earth–Moon–Mars report',url:'https://www.esa.int/articles/giant-solar-eruption-felt-on-earth-moon-and-mars'},
    secondary:{title:'NASA GOES proton record',url:'https://ccmc.gsfc.nasa.gov/DONKI/view/SEP/18101/-1'},
    shots:[
      {location:'Interplanetary space · October 28, 2021',title:'One eruption, three destinations',caption:'Energetic particles from one solar eruption were detected at Earth, the Moon, and Mars.'},
      {location:'Earth, Moon, and Mars · schematic',title:'Three reports come in',caption:'Observers at different places saw the event. Comparing the records showed how far the particles had spread.'},
      {location:'Multi-mission data archive',title:'The value of a second vantage point',caption:'One instrument reports what happens near it. A network of instruments can reveal the reach of an event across space.'},
    ],
  },
  gannon: {
    color:'#9fe5a4',
    source:{title:'NASA’s Gannon Storm research',url:'https://science.nasa.gov/science-research/heliophysics/what-nasa-is-learning-from-the-biggest-geomagnetic-storm-in-20-years/'},
    secondary:{title:'NASA CCMC storm timeline',url:'https://ccmc.gsfc.nasa.gov/storms/may2024/'},
    shots:[
      {location:'The Sun · May 2024',title:'Several clouds head toward Earth',caption:'Multiple eruptions sent clouds of solar material toward Earth. Their arrivals built into a major geomagnetic storm.'},
      {location:'Earth · May 10–11, 2024',title:'Auroras and navigation errors',caption:'Auroras became visible well outside their usual range. The storm also interfered with some precise satellite navigation.'},
      {location:'NASA research archive · May 2024',title:'A storm watched by many instruments',caption:'Scientists are comparing solar images, space measurements, and observations from Earth to understand the storm and its effects.'},
    ],
  },
}
