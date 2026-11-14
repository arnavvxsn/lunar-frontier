import type { WeatherId } from '../weather/archive'

type ButtonChoice = { label: string; detail?: string }
type TaskBase = { title: string; instruction: string; clue: string; success: string }
type Choice = { kind: 'choice'; options: ButtonChoice[]; correct: number }
type Order = { kind: 'order'; labels: string[]; correct: number[] }
type Match = { kind: 'match'; rows: string[]; labels: string[]; correct: number[] }
type Aim = { kind: 'aim'; labels: string[]; correct: number }
type Circuit = { kind: 'circuit'; switches: string[]; watts: number[]; budget: number; required: number[]; initial?: number[] }
type Recall = { kind: 'recall'; crew: { name: string; site: string; route: string }[] }
type Plot = { kind: 'plot'; labels: string[]; before: number[]; after: number[]; correct: number }
export type HistoryTask = TaskBase & (Choice | Order | Match | Aim | Circuit | Plot | Recall)

export type SceneBeat = { location: string; title: string; caption: string }
export type HistoryChapterData = {
  color: string
  source: { title: string; url: string }
  secondary?: { title: string; url: string }
  shots: [SceneBeat, SceneBeat, SceneBeat]
  tasks: [HistoryTask, HistoryTask]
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
    tasks: [
      { kind: 'plot', title: 'Mark the new bright patch', instruction: 'Compare the two practice sketches. Pick the area that changed the most.', clue: 'Look for a big jump between the faint mark and the bright one.', success: 'You spotted a sudden brightening, like the one Carrington drew.', labels: ['West edge','Sunspot group','East edge','South edge'], before: [14,7,12,10], after: [15,45,13,12], correct: 1 },
      { kind: 'choice', title: 'Isolate the practice telegraph', instruction: 'The battery is off, but the line indicator still shows current. What separates the operator from the incoming line?', clue: 'The unwanted current is coming down the wire. Break that connection.', success: 'You isolated the line on the trainer. The 1859 storm really did drive currents through telegraph circuits.', options: [{ label:'Turn up the battery', detail:'The line is already carrying current.' }, { label:'Disconnect the incoming wire', detail:'Open the circuit at the station.' }, { label:'Keep tapping the key', detail:'Continue sending messages.' }], correct: 1 },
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
    tasks: [
      { kind:'recall', title:'Recall the crew', instruction:'Fast-moving particles are heading for the landing site. Radio all four astronauts and guide them to the shielded shelter.', clue:'Wait until all four astronauts are inside before sealing the hatch.', success:'Everyone reached the most shielded space. You sealed the hatch behind them.',
        crew:[{name:'Pilot',site:'Rover',route:'Follow the tracks back.'},{name:'Engineer',site:'Lander',route:'Take the path from the landing pad.'},
          {name:'Geologist',site:'Sample ridge',route:'Follow the route down the ridge.'},{name:'Medic',site:'Cabin',route:'Cross the pad to the shielded room.'}] },
      { kind:'choice', title:'Decide when to go back outside', instruction:'The radiation monitor is still above its safe range. You hear that the flare has dimmed.', clue:'Use the particle monitor to decide when it is safe to leave.', success:'You kept the crew under cover while the readings were high.', options:[{label:'Stay sheltered and recheck',detail:'Wait for the particle monitor to fall.'},{label:'Send one astronaut to finish the job',detail:'A shorter trip still means exposure.'},{label:'Send everyone out',detail:'The flare has faded.'}],correct:0 },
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
    tasks: [
      { kind:'circuit', title:'Power the essentials', instruction:'You have 7 units of backup power. Supply the clinic and emergency radio. The signs and arena can wait.', clue:'The clinic uses 4 and the radio uses 3. Leave both optional loads off.', success:'The clinic and emergency radio are running on backup.', switches:['Clinic','Emergency radio','City signs','Arena lighting'], watts:[4,3,2,5], budget:7, required:[0,1] },
      { kind:'order', title:'Restore the practice grid', instruction:'First isolate the tripped line. Then verify the backup bus. Then reconnect the remaining loads.', clue:'Repair and check the supply before reconnecting the load.', success:'You restored power in steps and avoided overloading your practice grid.', labels:['Reconnect loads','Isolate tripped line','Verify backup bus'], correct:[1,2,0] },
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
    tasks:[
      {kind:'plot',title:'Find the largest particle jump',instruction:'Compare the practice readings before and after the shock. Which orbit zone changed most?',clue:'Read each pair from before to after. Look for the biggest difference.',success:'You found the zone with a sudden injection of particles.', labels:['Outer edge','Middle track','Inner region','Far pass'],before:[16,20,11,9],after:[19,16,51,12],correct:2},
      {kind:'choice',title:'Report where the particles were measured',instruction:'Mission Control needs the location measured by CRRES.',clue:'CRRES was orbiting Earth when its instrument registered the jump.',success:'Your report correctly places the observation in orbit near Earth.',options:[{label:'On the lunar surface'},{label:'On the solar surface'},{label:'Inside Earth’s radiation belts'}],correct:2},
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
    tasks:[
      {kind:'match',title:'Plan three satellite windows',instruction:'Put the satellite in safe mode during each warning. Collect data in the clear window.',clue:'There are two warnings and only one clear window.',success:'You collected data between warnings and protected the equipment twice.',rows:['Window 1 · warning','Window 2 · all clear','Window 3 · second warning'],labels:['Collect data','Safe mode'],correct:[1,0,1]},
      {kind:'choice',title:'Keep the satellite safe',instruction:'The second disturbance is still underway. The satellite can stay in safe mode or turn the science instruments back on.',clue:'Wait for the second all-clear before resuming observations.',success:'You kept the instruments protected through the second warning.',options:[{label:'Resume full science now'},{label:'Stay in safe mode and monitor'}],correct:1},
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
    tasks:[
      {kind:'aim',title:'Aim the coronagraph',instruction:'Move the sensor until it points down the highlighted eruption path. Send the sighting to Mission Control.',clue:'Aim at the diagonal track on the upper right.',success:'Sensor aligned. You followed the eruption away from Earth.',labels:['Top left','Straight up','Upper right','Right','Lower right'],correct:2},
      {kind:'choice',title:'Name the direct observer',instruction:'Who was in the path of this eruption?',clue:'Earth was elsewhere along its orbit. Look for the spacecraft on the highlighted path.',success:'STEREO-A was in the path and measured the disturbance.',options:[{label:'Earth'},{label:'STEREO-A'},{label:'The Moon'}],correct:1},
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
    tasks:[
      {kind:'order',title:'Rebuild September 10’s log',instruction:'Place the earlier observation first. Both times are in UTC.',clue:'16:06 comes before 16:45.',success:'You kept the flare observation and proton reading in the right order.',labels:['GOES proton event · 16:45','X8.2 flare peak · 16:06'],correct:[1,0]},
      {kind:'choice',title:'Label the GOES proton record',instruction:'Which place is this GOES-13 measurement from?',clue:'GOES looks at the space environment from Earth orbit.',success:'You correctly labeled this record near Earth. MAVEN is a separate Mars observer.',options:[{label:'Near Earth'},{label:'On the Moon'},{label:'At Mars'}],correct:0},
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
    tasks:[
      {kind:'match',title:'Route the three reports',instruction:'Earth has GOES, NASA’s Lunar Reconnaissance Orbiter circles the Moon, and ESA’s Trace Gas Orbiter circles Mars.',clue:'Lunar means Moon. The Trace Gas Orbiter works at Mars.',success:'All three reports reached the right column.',rows:['Earth','Moon','Mars'],labels:['Lunar Reconnaissance Orbiter','Trace Gas Orbiter','GOES'],correct:[2,0,1]},
      {kind:'choice',title:'Explain what the reports have in common',instruction:'The three instruments measured particles in different places. What does that tell you?',clue:'They were all observing effects from the October 28 eruption.',success:'One eruption can send particles to widely separated locations.',options:[{label:'The three spacecraft were in the same place'},{label:'Particles from one event reached all three worlds'},{label:'Each world produced its own solar eruption'}],correct:1},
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
    tasks:[
      {kind:'plot',title:'Find the buildup',instruction:'Each pair is a practice reading before and after an arrival. Find the biggest jump in activity.',clue:'Compare the change in each window. One pair jumps far more than the others.',success:'You identified the period when the practice storm intensified.',labels:['Early watch','First arrival','Arrivals pile up','Recovery'],before:[5,8,12,34],after:[7,14,47,18],correct:2},
      {kind:'match',title:'Sort the observations',instruction:'Match the sky report and the receiver report to what each one measures.',clue:'Auroras are visible light. A position error appears on the navigation receiver.',success:'Your report separates two different effects of the same geomagnetic storm.',rows:['Colorful bands in the sky','Receiver position shifted'],labels:['Navigation error','Aurora'],correct:[1,0]},
    ],
  },
}
