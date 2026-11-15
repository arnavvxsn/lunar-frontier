import type { Chapter, Crew, Fixture, Stage } from '../types'
import { LifeboatWorld, LightningWorld, OrionWorld } from './Worlds'
import { consoles as p } from './layout'

const SIZE = { label:'NASA Apollo spacecraft dimensions and configuration',url:'https://www.nasa.gov/wp-content/uploads/static/history/Apollo204/spacecraft.html' }
const KIT13 = { label:'Apollo 13 press kit and vehicle drawings',url:'https://science.nasa.gov/wp-content/uploads/2023/09/Apollo_13.pdf' }
const KIT16 = { label:'Apollo 16 press kit and vehicle drawings',url:'https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A16_PressKit.pdf' }
const BLUE = { label:'NASA Blue Marble globe texture',url:'https://svs.gsfc.nasa.gov/2915/' }
const LROC = { label:'NASA LRO lunar color map',url:'https://svs.gsfc.nasa.gov/4720/' }
const LAUNCH = { label:'NASA technical analysis of the Apollo 12 lightning incident',url:'https://sma.nasa.gov/SignificantIncidents/assets/analysis-of-apollo-12-lightning-incident.pdf' }
const GORDON = { label:'Richard Gordon’s NASA oral history',url:'https://www.nasa.gov/wp-content/uploads/2025/08/gordonrf-10-17-97.pdf' }
const FLIGHT13 = { label:'NASA account of the Apollo 13 accident and return',url:'https://www.nasa.gov/history/houston-weve-had-a-problem/' }
const EARTH13 = { label:'NASA account of Odyssey’s reentry and recovery',url:'https://www.nasa.gov/history/apollo-13-crew-returns-safely-to-earth/' }
const REPORT16 = { label:'Apollo 16 mission report',url:'https://www.nasa.gov/wp-content/uploads/static/history/alsj/a16/A16_MissionReport.pdf' }
const LAND16 = { label:'NASA account of the Apollo 16 delay and Descartes landing',url:'https://www.nasa.gov/history/apollo-16-on-the-moon-at-descartes/' }

const fixed = {fixed:true,venue:'command',hideCrewInFilm:true} as const
const lm = {fixed:true,venue:'lunar',hideCrewInFilm:true} as const
const bean:Stage['spawn']={at:[.59,1.293,.644],yaw:.02}
const lovell:Stage['spawn']={at:[-.224,1.254,.562],yaw:0}
const aquarius:Stage['spawn']={at:[-.19,1.325,.478],yaw:0}
const swigert:Stage['spawn']={at:[.13,1.252,.618],yaw:0}
const mattingly:Stage['spawn']={at:[.235,1.29,.605],yaw:0}
const young:Stage['spawn']={at:[-.445,1.345,.39],yaw:0}

const conrad: Crew = { id:'conrad',name:'Pete Conrad',role:'Commander',at:[-.673,-.209,.59],yaw:Math.PI,seated:true,
  line:'Yankee Clipper. All three strapped in. Let’s confirm the backup batteries before launch.' }
const gordon: Crew = { id:'gordon',name:'Richard Gordon',role:'Command module pilot',at:[-.024,-.208,.655],yaw:Math.PI-.11,seated:true,
  line:'The booster has its own guidance. If our instruments go strange, check what the rocket is still doing.' }
const jack: Crew = { id:'swigert',name:'Jack Swigert',role:'Command module pilot',at:[.65,-.21,.639],yaw:Math.PI+.13,seated:true,
  line:'I’ll watch the command module’s buses. We need to save its batteries for entry.' }
const fred: Crew = { id:'haise',name:'Fred Haise',role:'Lunar module pilot',at:[-.695,-.213,.563],yaw:Math.PI-.09,seated:true,
  line:'Aquarius has its own power and oxygen. If Odyssey can’t keep us alive, we can move across.' }
const jim: Crew = { id:'lovell',name:'Jim Lovell',role:'Commander',at:[-.64,-.21,.596],yaw:Math.PI,seated:true,
  line:'Everybody made it through the tunnel. Let’s get Odyssey ready for Earth.' }
const duke: Crew = { id:'duke',name:'Charlie Duke',role:'Lunar module pilot',at:[.524,.005,.385],yaw:Math.PI*.91,
  line:'I’ll call your range and descent rate. Watch for the crater and then the landing shadow.' }
const youngRadio: Crew = { id:'young',name:'John Young',role:'Commander',at:[-.648,-.212,.598],yaw:Math.PI,seated:true,
  line:'I’ll take Orion. Test the command ship carefully. We need both ships healthy to bring everyone home.' }
const dukeRadio: Crew = { id:'duke',name:'Charlie Duke',role:'Lunar module pilot',at:[.716,-.205,.59],yaw:Math.PI,seated:true,
  line:'Meet me in Orion once we’ve checked the spacecraft. I’ll handle the landing callouts.' }

const cell = (number: 1|2|3, at: Fixture['at']): Fixture => ({
  id:`fuel${number}`,label:`Reconnect fuel cell ${number}`,at,kind:'switch',requires:['sce'],
  hint:'Restore the telemetry link first. Houston needs readings before we reconnect power.',
})

export const lightning: Chapter = {
  id:'lightning', title:'Lightning at Launch', mission:'Apollo 12', date:'14 November 1969', place:'Kennedy Space Center · Pad 39A',
  player:'Alan Bean', color:'#b6c4ff', World:LightningWorld,
  roster:[{name:'Pete Conrad',role:'Commander'},{name:'Richard Gordon',role:'Command module pilot'},{name:'Alan Bean',role:'Lunar module pilot'}],
  preview:'Ride Saturn V through two lightning strikes. Recover the lost instrument feed and get Yankee Clipper’s three fuel cells back online.',
  source:[LAUNCH,{label:'NASA account and photograph of the strike',url:'https://science.nasa.gov/resource/lightning-strikes-twice/'},GORDON,SIZE,BLUE],
  scale:'Yankee Clipper’s cone is modeled at 3.91 m across and 3.23 m high. The 10 m-wide Saturn V stack follows the 111 m launch vehicle proportions. Five window openings and the three couches share the capsule shell. The panel banks and mission time are compressed.',
  stages:[
    {...fixed,title:'Check the crew',goal:'Check in with Conrad and Gordon. Then verify the backup batteries on the right panel.',spawn:{...bean,yaw:1.10},
      shot:{eye:[44,-24,108],target:[1,-48,0],to:[24,-12,70],look:[.1,-32,0],title:'Pad 39A in the rain',caption:'November 14, 1969. Apollo 12 waits at Kennedy Space Center with three astronauts inside Yankee Clipper.',seconds:5.8},
      crew:[conrad,gordon],
      fixtures:[{id:'batteries',label:'Verify launch batteries',at:p.preflight,kind:'hold',reply:'Alan Bean · Backup batteries on the buses.'}]},
    {...fixed,title:'Two lightning strikes',goal:'Set SCE to AUX first. Reconnect the three fuel cells and report back to Houston.',spawn:bean,
      shot:{eye:[36,5.5,88],target:[.03,-27,-.2],to:[21,14,49],look:[1.58,-1.7,-2],title:'36.5 seconds. Then 52.',caption:'Lightning interrupts the capsule’s electrical systems. The Saturn V’s own guidance equipment keeps steering the climb.',seconds:5.6},
      crew:[{...conrad,line:'The rocket is still steering. Most of my warning lights are on.'},{...gordon,line:'Houston wants SCE to AUX. It’s low on your side of the main panel.'}],
      talk:{name:'Houston · Gerry Carr, relaying John Aaron',line:'Set the signal conditioner to AUX. That should let us see your readings on backup power.'},
      budget:{label:'Backup battery reserve',amount:100,drain:1.05},
      fixtures:[
        {id:'sce',label:'Set SCE to AUX',at:p.sce,kind:'switch',reply:'Houston · We can read your telemetry. Bring the cells back onto the buses one at a time.'},
        cell(1,p.fuelA), cell(2,p.fuelB), cell(3,p.fuelC),
        {id:'powerreport',label:'Report electrical status',at:p.report,requires:['fuel1','fuel2','fuel3'],kind:'hold',reply:'Pete Conrad · All three fuel cells are back on line.'},
      ]},
    {...fixed,title:'Earth orbit checkout',goal:'Realign the inertial reference and send the flight check before continuing to the Moon.',spawn:bean,
      shot:{eye:[9,3.2,13],target:[0,-2,-1.94],to:[3.78,2.2,8.61],look:[.1,.59,0],title:'Sunlight from orbit',caption:'With power and telemetry restored, the crew can check its instruments after reaching orbit.',seconds:4.7},
      crew:[{...conrad,line:'Earth orbit gives us time to check. We can continue once guidance is reliable again.'},
        {...gordon,line:'Set the reference a step at a time. A steady platform tells us our direction.'}],
      fixtures:[
        {id:'orbit',label:'Align the inertial reference',at:p.orbit,kind:'dial',goal:4,reply:'Richard Gordon · Reference steady.'},
        {id:'guidance',label:'Transmit orbit checkout',at:p.guidance,kind:'hold',requires:['orbit'],reply:'Houston · Checkout received. Apollo 12 continues.'},
      ]},
  ],
  ending:{eye:[6.7,2.2,12],target:[0,-4.3,0],to:[13.1,3.5,23],look:[2.4,-5.1,-3.1],title:'Yankee Clipper continues',caption:'The batteries kept the spacecraft going, AUX restored telemetry, and the crew restored power. Conrad and Bean later landed at the Ocean of Storms.',seconds:5.7},
  account:'The two electrical disturbances happened at T+36.5 and T+52 seconds. Houston’s electrical controller John Aaron recognized the lost signal and CAPCOM Gerry Carr passed the AUX instruction to the crew. Alan Bean handled the switch and brought the fuel cells back online during boost. Richard Gordon recalled that realigning the inertial platform was completed in orbit. The three visible switch operations and orbital check are training representations.',
}

export const lifeboat: Chapter = {
  id:'lifeboat',title:'Three Seats Home',mission:'Apollo 13',date:'13–17 April 1970',place:'Odyssey and Aquarius · Trans-lunar flight',
  player:'Jim Lovell',color:'#a2d0f2',World:LifeboatWorld,
  roster:[{name:'Jim Lovell',role:'Commander'},{name:'Jack Swigert',role:'Command module pilot'},{name:'Fred Haise',role:'Lunar module pilot'}],
  preview:'An oxygen tank fails far from Earth. Get the crew into Aquarius, build a CO₂ filter adapter from the supplies on board, and bring all three home.',
  source:[FLIGHT13,EARTH13,KIT13,{label:'Apollo 13 accident chronology',url:'https://www.nasa.gov/history/detailed-chronology-of-events-surrounding-the-apollo-13-accident/'},BLUE,LROC],
  scale:'Odyssey’s pressure shell is a 3.91 m cone. Aquarius uses a 2.35 m cabin envelope with real-size triangular window frames and a represented 0.81 m docking opening. The spacecraft share a modeled docking connection. Days of flight and long checklists are compressed to playable actions.',
  stages:[
    {...fixed,crewKit:'shirtsleeves',title:'Odyssey loses oxygen',goal:'Check both crewmates. Confirm the pressure loss, call Aquarius, and move through the docking hatch.',spawn:{...lovell,yaw:-1.13},
      shot:{eye:[9.4,1.6,-18.7],target:[.33,1.5,-.71],to:[5.1,-1.1,-10.7],look:[-.31,-2.1,-.97],title:'An oxygen tank fails',caption:'About 56 hours after launch, oxygen tank 2 fails. Odyssey begins to lose its ability to make electricity and water.',seconds:5.8},
      crew:[jack,fred],talk:{name:'Jim Lovell',line:'I can see gas venting outside. Check the oxygen quantity, then get Aquarius ready.'},
      budget:{label:'Odyssey power reserve',amount:100,drain:.85},
      fixtures:[
        {id:'pressure',label:'Read tank pressure gauge',at:p.pressure,kind:'hold',reply:'Jack Swigert · Tank two is depleted. We’re losing tank one too.'},
        {id:'lifeline',label:'Call for lifeboat power',at:p.lifeline,kind:'hold',requires:['pressure'],reply:'Fred Haise · I’ll bring up Aquarius. Get everyone into the tunnel.'},
        {id:'save',label:'Power down Odyssey',at:p.save,kind:'switch',requires:['lifeline'],reply:'Jim Lovell · Keep those entry batteries in reserve.'},
        {id:'transfer',label:'Climb into Aquarius',at:p.transfer,kind:'hold',requires:['save'],reply:'Fred Haise · I’ve got you. Pull yourself through.'},
      ]},
    {...lm,crewKit:'shirtsleeves',title:'Make the lifeboat last',goal:'Connect the descent batteries, shed the nonessential load, and keep cabin air circulating.',spawn:aquarius,
      shot:{eye:[3.85,3.58,6.3],target:[0,1.76,.194],to:[2.57,2.30,5.62],look:[.03,1.58,-1.07],title:'Designed for two. Holding three.',caption:'Aquarius has power, oxygen, and an engine. It was designed to support two people for a Moon landing. It must now shelter three all the way to Earth.',seconds:5.5},
      crew:[{...fred,at:[.50,-.02,.45],yaw:Math.PI-.32,seated:false,line:'Keep the air moving. Save power by turning off the nonessential load.'},
        {...jack,at:[.47,-.01,.94],yaw:Math.PI-.63,seated:false,line:'I’ll keep the Odyssey entry checklist ready. We only need that ship at the end.'}],
      budget:{label:'Aquarius battery reserve',amount:100,drain:.66},
      fixtures:[
        {id:'lmpower',label:'Connect descent batteries',at:p.lmpower,kind:'switch',reply:'Fred Haise · Aquarius batteries are on the bus.'},
        {id:'cabinHeat',label:'Shed nonessential load',at:p.cabinHeat,kind:'switch',start:1,goal:0,requires:['lmpower'],cost:-10,reply:'Jack Swigert · Lower load. That buys us more time.'},
        {id:'voyage',label:'Confirm cabin air loop',at:p.voyage,kind:'hold',requires:['lmpower'],reply:'Fred Haise · Air is circulating. That scrubber still has to last.'},
      ]},
    {...lm,crewKit:'shirtsleeves',hideCrewInFilm:false,title:'Square filter, round inlet',goal:'Build the adapter at the starboard shelf. Seat the canister, seal the bag with tape, attach the hose, and test airflow.',spawn:{at:[-.31,1.27,.31],yaw:-1.39},
      shot:{eye:[-.55,1.53,.91],target:[.89,.99,.23],to:[-.12,1.23,.47],look:[1,.89,.14],title:'The two filters don’t fit',caption:'Odyssey’s lithium hydroxide filters are square. Aquarius takes round ones. Houston engineers find a way to move air through the square filter anyway.',seconds:5.8},
      crew:[{...fred,at:[-.69,0,-.393],yaw:1.26,seated:false,line:'Bypass the opening with the hose. Tape the bag so air has to pass through the filter.'}],
      budget:{label:'Safe cabin-air margin',amount:100,drain:1.02},
      fixtures:[
        {id:'filter',label:'Seat Odyssey’s square canister',at:p.filter,kind:'tool',reply:'Fred Haise · The spare square filter is seated.'},
        {id:'bag',label:'Seal the bag and tape around it',at:p.bag,kind:'tool',requires:['filter'],reply:'Fred Haise · Good seal. Bring the hose across.'},
        {id:'hose',label:'Join the suit hose',at:p.hose,kind:'tool',requires:['bag'],reply:'Houston · Secure the hose and check for airflow.'},
        {id:'mount',label:'Test adapter airflow',at:p.mount,kind:'hold',requires:['hose'],reply:'Fred Haise · Flow confirmed. Carbon dioxide is coming back down.'},
      ]},
    {...lm,crewKit:'shirtsleeves',hideCrewInFilm:false,title:'Find Earth through the glass',goal:'Use Earth’s rim as a sighting reference, then hold the descent-engine control for the correction.',spawn:aquarius,
      shot:{eye:[-.48,1.365,.81],target:[-.57,1.49,-1.18],to:[-.47,1.318,.44],look:[-.55,1.37,-1.18],title:'An engine built to land becomes a lifeline',caption:'Aquarius’s engine can make course corrections. For one burn, the crew saved power and cooling water by using Earth and the Sun as visual references.',seconds:5.8},
      crew:[{...fred,at:[.52,.005,.39],yaw:Math.PI-.12,seated:false,line:'Bring Earth’s rim to the crosshair. I’ll count the burn and check the time.'}],
      talk:{name:'Houston · Jack Lousma',line:'Bring Earth onto the mark. Then start the short correction on my call.'},
      fixtures:[
        {id:'horizon',label:'Line up Earth’s horizon',at:p.horizon,kind:'dial',goal:4,reply:'Fred Haise · Earth is on the mark.'},
        {id:'burn',label:'Fire the correction burn',at:p.burn,kind:'hold',requires:['horizon'],reply:'Houston · Correction complete. Your path is back within the corridor.'},
      ]},
    {...fixed,player:'Jack Swigert',title:'Wake Odyssey for entry',goal:'Check the crew again inside Odyssey. Bring the entry batteries up, arm the landing sequence, and confirm go.',spawn:{...swigert,yaw:.97},returnCrew:true,
      shot:{eye:[8.8,2.9,10.4],target:[.08,3.7,-.2],to:[4.63,1.9,8.13],look:[0,1.19,-.39],title:'One ship left for Earth',caption:'Aquarius carried the crew home but cannot survive reentry. The three astronauts return to Odyssey, which has been mostly switched off for days.',seconds:5.6},
      crew:[jim,{...fred,at:[.683,-.218,.594],seated:true,yaw:Math.PI+.15,line:'Aquarius got us here. Odyssey has the heat shield and parachutes. It’s time to let our lifeboat go.'}],
      budget:{label:'Entry battery reserve',amount:100,drain:.72},
      fixtures:[
        {id:'reentryBus',label:'Bring entry buses online',at:p.reentryBus,kind:'switch',reply:'Jack Swigert · Both bus readings are good.'},
        {id:'chutes',label:'Arm Earth landing sequence',at:p.chutes,kind:'switch',requires:['reentryBus'],reply:'Fred Haise · Landing sequence ready.'},
        {id:'entryGo',label:'Send entry Go',at:p.entryGo,kind:'hold',requires:['chutes'],reply:'Jim Lovell · Three crew accounted for. Odyssey is ready.'},
      ]},
  ],
  ending:{eye:[7.64,4.39,14.9],target:[0,2.9,0],to:[9.2,4.32,17],look:[-.14,3.58,.2],title:'All three home',caption:'Odyssey splashed down in the Pacific on April 17, 1970. Lovell, Swigert, and Haise survived. Aquarius had served as their lifeboat.',seconds:7.1},
  account:'After an oxygen-tank failure, Apollo 13’s crew abandoned the Moon landing and used Aquarius for life support and propulsion. Ground teams devised a filter adapter from a plastic bag, card, tape, and hose. Later, the astronauts sighted Earth and the Sun for a short correction burn. Odyssey was brought back online for reentry. The assembly, countdowns, and panel sequence compress the real procedures.',
}

export const orion: Chapter = {
  id:'orion',title:'The Delayed Landing',mission:'Apollo 16',date:'20–21 April 1972',place:'Lunar orbit · Descartes Highlands',
  player:'Ken Mattingly',color:'#e6bd9f',World:OrionWorld,
  roster:[{name:'John Young',role:'Commander'},{name:'Ken Mattingly',role:'Command module pilot'},{name:'Charlie Duke',role:'Lunar module pilot'}],
  preview:'Hold Orion’s landing when Casper’s backup steering oscillates. Test both channels, wait for Houston’s clearance, then fly Orion over the crater at Descartes.',
  source:[REPORT16,LAND16,KIT16,SIZE,LROC],
  scale:'Casper’s 3.91 m cone shares the console area and shell. Orion’s 2.35 m crew compartment sits inside a 7 m-tall lunar module with 9.5 m landing-gear span. Descartes terrain and touchdown distance are modeled approximations. Orbit passes and powered descent are compressed.',
  stages:[
    {...fixed,title:'Casper’s steering shakes',goal:'Check in with Young and Duke. Test the secondary steering channel in Casper, then hold the scheduled burn.',spawn:{...mattingly,yaw:1.05},
      shot:{eye:[14.5,4.58,18.7],target:[2.85,-1.88,-5.5],to:[8.7,2.4,12.2],look:[3.1,-1.34,-4.3],title:'Two ships over the Moon',caption:'Young and Duke prepare Orion for descent. Mattingly stays in orbit aboard Casper, which must be ready to bring the crew back to Earth.',seconds:5.5},
      crew:[youngRadio,dukeRadio],
      talk:{name:'Ken Mattingly',line:'I need to check the backup yaw channel before firing the main engine.'},
      fixtures:[
        {id:'secondary',label:'Sweep backup yaw test',at:p.secondary,kind:'dial',goal:3,reply:'Ken Mattingly · The backup actuator is oscillating. Hold the burn.'},
        {id:'hold',label:'Hold circularization burn',at:p.hold,kind:'switch',requires:['secondary'],reply:'John Young · Orion will stay nearby. We’ll wait for Houston.'},
      ]},
    {...fixed,title:'Keep both ships together',goal:'Compare Casper’s primary control with the faulty backup. Wait for Houston’s clearance before committing Orion.',spawn:mattingly,
      shot:{eye:[9.7,-5.7,8.78],target:[0,-5.85,0],to:[4.38,-4.27,5.94],look:[0,-5.28,-.14],title:'The landing waits',caption:'Houston analyzes the backup steering oscillation while the two spacecraft stay near one another. The crew has a limited window to reach Descartes.',seconds:5.9},
      crew:[],talk:{name:'Houston',line:'Orion, stay in orbit. Casper, verify the primary channel while we finish the review.'},
      fixtures:[
        {id:'primary',label:'Verify primary yaw channel',at:p.primary,kind:'dial',goal:2,reply:'Ken Mattingly · Primary yaw is steady.'},
        {id:'go',label:'Receive Houston’s clearance',at:p.go,kind:'hold',requires:['primary'],reply:'Houston · Analysis complete. Casper is go for circularization. Orion is go for landing next pass.'},
      ]},
    {...lm,player:'John Young',title:'Switch to Orion',goal:'Take John Young’s station. Check Charlie Duke’s suit and call the descent ready.',spawn:{...young,yaw:-.68},returnCrew:true,
      shot:{eye:[10.25,2.62,9.72],target:[.05,-2.35,-.88],to:[6.5,3.52,7.3],look:[.15,.24,-.16],title:'Six hours later',caption:'After the delayed orbital maneuver, Young and Duke are cleared to fire Orion’s descent engine. Mattingly stays with Casper.',seconds:5.7},
      crew:[duke],talk:{name:'Charlie Duke',line:'Houston has us cleared. Descartes on the next pass. Call when you’re ready.'},
      fixtures:[{id:'ready',label:'Call Orion descent ready',at:p.ready,kind:'hold',reply:'John Young · Orion is ready for powered descent.'}]},
    {...lm,player:'John Young',title:'Find clear ground',goal:'Trim away from the shallow crater. Hold the descent throttle until the rate settles, then commit to touchdown.',spawn:young,
      shot:{eye:[-.43,1.48,.62],target:[-.62,1.17,-1.5],to:[-.44,1.35,.50],look:[-.54,.95,-1.47],title:'Descartes comes into view',caption:'At about 300 feet, John Young took manual control to avoid the shallow crater in the computer’s path. Duke called the descent from the other window.',seconds:5.4},
      crew:[duke],budget:{label:'Descent fuel reserve',amount:100,drain:1.1},
      fixtures:[
        {id:'path',label:'Trim flight path away from crater',at:p.path,kind:'dial',goal:3,reply:'Charlie Duke · Clear spot ahead. Hold that line.'},
        {id:'descent',label:'Settle the descent',at:p.descent,kind:'hold',requires:['path'],reply:'Charlie Duke · Descent rate steady. Watch for contact.'},
        {id:'land',label:'Cut engine at contact',at:p.land,kind:'switch',requires:['descent'],reply:'Charlie Duke · Contact. Orion is down.'},
      ]},
  ],
  ending:{eye:[7.65,2.1,9.97],target:[.13,-1.56,-.17],to:[11.34,3.42,13.43],look:[.06,-1.89,-.55],title:'Orion at Descartes',caption:'The landing happened about five hours and 43 minutes later than planned. Young and Duke explored the highlands while Mattingly worked from orbit.',seconds:5.8},
  account:'Orion’s first scheduled descent was held before engine ignition. A ground review found that the backup service-engine steering was usable if needed. After Mattingly completed Casper’s delayed orbit maneuver, Young and Duke descended and landed safely. The player compares the channels and uses compressed controls for Young’s final crater avoidance.',
}
