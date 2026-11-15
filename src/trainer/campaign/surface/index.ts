import type { Chapter, Crew } from '../types'
import { ConeWorld, HadleyWorld, SlopeWorld } from './LunarSites'
import {
  airlock, antaresTilt, coneBounds, coneGround, coreSite, elbowSample, elbowStop, metPark, onFraMauro, onHadley,
  roverBounds, roverGround, roverPark, saddle,
} from './sites'

const antaresCrew = [
  { name:'Alan Shepard', role:'Commander · Antares' },
  { name:'Edgar Mitchell', role:'Lunar Module Pilot · Antares' },
  { name:'Stuart Roosa', role:'Command Module Pilot · Kitty Hawk' },
]
const lmReferences = {
  label:'NASA Apollo 14 press kit and Lunar Module diagrams',
  url:'https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A14_PressKit.pdf',
}
const coneArticle = {
  label:'NASA LRO trail and sample stations',
  url:'https://science.nasa.gov/photojournal/trail-of-discovery-at-fra-mauro/',
}

const mitchell = (at:Crew['at'], line:string, extra:Partial<Crew>={}): Crew => ({
  id:'mitchell',name:'Edgar Mitchell',role:'Lunar Module Pilot',at,yaw:0,line,...extra,
})

export const cone: Chapter = {
  id:'cone',title:'Cone Crater Traverse',mission:'Apollo 14',date:'6 FEB 1971',place:'Fra Mauro Highlands',
  player:'Alan Shepard',roster:antaresCrew,color:'#f7d3a3',
  preview:'Take a handcart across Fra Mauro, collect a core, and make the call to turn back near Cone Crater.',
  source:[
    {label:'NASA elevation and route visualization',url:'https://svs.gsfc.nasa.gov/4883'},
    coneArticle,
    {label:'NASA Apollo 14 Preliminary Science Report',url:'https://www.nasa.gov/wp-content/uploads/static/history/alsj/a14/as14psr.pdf'},
  ],
  scale:'Antares and the 2.18 m handcart use their published proportions. The real uphill traverse took hours. The playable terrain and suit oxygen clock compress that distance and time.',
  account:'Shepard and Mitchell towed the MET tool cart up Cone Crater Ridge, about 85 meters above Antares. Their second moonwalk took 4 hours and 35 minutes. They turned back within tens of meters of the rim, carrying ejected rocks collected at sites including Saddle Rock. NASA later matched their photographs and tracks to orbital imagery.',
  World:ConeWorld,
  stages:[
    {
      title:'Take the MET to the first station',
      goal:'Check the cart, walk around Antares, and climb to the marked soil core.',
      venue:'surface',
      spawn:{at:onFraMauro(-2.76,7.07),yaw:.32},
      terrain:coneGround,boundary:coneBounds,
      budget:{label:'Suit oxygen · training units',amount:90,drain:.73},
      shot:{
        title:'A handcart on the Moon',caption:'February 6, 1971. Shepard and Mitchell gear up for a second moonwalk. Cone Crater is uphill from Antares.',
        eye:onFraMauro(-13,10,6.2),target:onFraMauro(-.4,0,2.2),
        to:onFraMauro(-7,7.8,2.6),look:onFraMauro(-1.65,4.35,1.1),seconds:5.6,
      },
      crew:[mitchell(onFraMauro(-3.05,6.19),'My pack and radio are good. Check the tool cart, then we can take a soil core uphill.',{path:[onFraMauro(-3.6,4.1),onFraMauro(-4.21,-1.22)]})],
      fixtures:[
        {id:'met',label:'Check MET tool cart',at:onFraMauro(metPark.x,metPark.z,.67),kind:'tool',reply:'Hasselblad, sample bags, core tubes. We have what we need.'},
        {id:'pastFootpad',label:'Walk clear of the footpad',arrival:true,range:1.1,at:onFraMauro(-4.9,.25,.34),kind:'zone',requires:['met'],reply:'We can follow the rise from here.'},
        {id:'core',label:'Take a soil core',at:onFraMauro(coreSite.x,coreSite.z,.49),kind:'sample',requires:['pastFootpad'],reply:'The tube keeps layers of soil in order. Bag it before we climb.'},
      ],
    },
    {
      title:'Sample at Saddle Rock',
      goal:'Climb to the boulder field, chip a sample, then call Houston to turn back.',
      venue:'surface',
      spawn:{at:onFraMauro(.86,-12),yaw:-.35},
      terrain:coneGround,boundary:coneBounds,
      budget:{label:'Suit oxygen · training units',amount:61,drain:.84},
      shot:{
        title:'The rim hides behind the ridge',caption:'Rolling ground makes it hard to judge distance. A field of large rocks is the clue that you are close to the crater.',
        eye:onFraMauro(3.2,-13.7,2.8),target:onFraMauro(15.1,-35,1.6),
        to:onFraMauro(8.1,-21.1,4.2),look:onFraMauro(saddle.x,saddle.z,.85),seconds:5.45,
      },
      talk:{name:'Edgar Mitchell',line:'We can get the material we came for from these boulders. Save enough oxygen for the walk down.'},
      crew:[mitchell(onFraMauro(6.41,-26.43),'This block came out of the crater. Let’s sample it here and turn back while we have margin.',{yaw:.65})],
      fixtures:[
        {id:'saddleRock',label:'Chip a piece of Saddle Rock',at:onFraMauro(saddle.x,saddle.z,.77),kind:'sample',reply:'Sample bag closed. The impact may have brought this rock up from deep below the surface.'},
        {id:'turnback',label:'Radio the turnaround',at:onFraMauro(7.75,-27.64,1.04),kind:'hold',requires:['saddleRock'],reply:'Houston, we have our sample and are turning for Antares.'},
      ],
    },
    {
      title:'Bring the samples home',
      goal:'Walk back down to the gold lander and stow the bags at its ladder.',
      venue:'surface',
      spawn:{at:onFraMauro(7.54,-26.28),yaw:Math.PI-.265},
      terrain:coneGround,boundary:coneBounds,
      budget:{label:'Return oxygen · training units',amount:60,drain:.78},
      shot:{
        title:'The right time to turn',caption:'The crew never saw into the crater. They already had rocks blasted from below the surface, and they needed time to walk home.',
        eye:onFraMauro(13.1,-30.1,3.08),target:onFraMauro(1,0,5.4),
        to:onFraMauro(9.7,-28,2.15),look:onFraMauro(-.1,0,4.5),seconds:4.7,
      },
      talk:{name:'Houston',line:'Antares is downhill. Bring your bags to the ladder and we’ll get the cabin ready.'},
      crew:[mitchell(onFraMauro(-.9,4.22),'I can take the larger bag. Step to the side of the ladder.')],
      fixtures:[
        {id:'backAtFootpad',label:'Follow the tracks to Antares',arrival:true,range:1.1,at:onFraMauro(-4.8,3.1,.28),kind:'zone',reply:'There’s the ladder. Both of us are back.'},
        {id:'returnAntares',label:'Stow samples at Antares',at:onFraMauro(airlock.x,airlock.z,.85),kind:'zone',requires:['backAtFootpad'],reply:'Both labeled samples are secured for the return to Earth.'},
      ],
    },
  ],
  ending:{
    title:'They brought Fra Mauro back',caption:'Samples from the two moonwalks weighed roughly 43 kilograms. Their locations helped scientists work out how the craters and highlands formed.',
    eye:onFraMauro(-5.25,7.2,3.1),target:onFraMauro(-.1,0,4.1),
    to:onFraMauro(-17.25,14,11.1),look:onFraMauro(4.4,-7.0,5.2),seconds:5.4,
  },
}

export const rover: Chapter = {
  id:'rover',title:'Rear Steering Only',mission:'Apollo 15',date:'31 JUL 1971',place:'Hadley-Apennine',
  player:'David Scott',color:'#d8ada3',
  roster:[
    {name:'David Scott',role:'Commander · Falcon'},
    {name:'James Irwin',role:'Lunar Module Pilot · Falcon'},
    {name:'Alfred Worden',role:'Command Module Pilot · Endeavour'},
  ],
  preview:'Check a suspect battery gauge, drive the first lunar rover with rear steering, and collect a sample at Elbow Crater.',
  source:[
    {label:'NASA Lunar Surface Journal steering and battery notes',url:'https://history.nasa.gov/wp-content/uploads/static/history/alsj/WOTM/WOTM-LRVPerformance.html'},
    {label:'NASA Lunar Roving Vehicle dimensions and systems',url:'https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_lrv.html'},
    {label:'NASA route to Elbow and St. George',url:'https://www.nasa.gov/wp-content/uploads/static/history/SP-4214/ch13-4.html'},
    {label:'NASA basalt catalog for sample 15076',url:'https://www.nasa.gov/wp-content/uploads/static/history/alsj/a15/A15SampleCat_1.pdf'},
  ],
  scale:'LRV width and 2.3 m wheelbase follow NASA dimensions. The route compresses a multi-stop traverse into one sample stop. Steering and remaining charge use simplified simulation.',
  account:'Scott and Irwin left Falcon on rear steering. Both batteries worked even though Battery 2’s voltage and current indicators stayed at zero. They drove about 4.5 km to Elbow Crater, where the samples included basalt from ancient lava flows. Front steering worked again before the second moonwalk.',
  World:HadleyWorld,
  stages:[
    {
      title:'Check the steering and the battery',
      goal:'Check Battery 2’s indicator and switch off the unresponsive front steering.',
      venue:'surface',
      spawn:{at:onHadley(4.54,7.59),yaw:-.84},
      terrain:roverGround,boundary:roverBounds,
      shot:{
        title:'The Moon’s first car',caption:'Scott and Irwin unfold the first lunar rover beside Falcon. They find one steering circuit and a battery indicator behaving unexpectedly.',
        eye:onHadley(-5.5,8.4,4.98),target:onHadley(1.4,1.2,1.4),
        to:onHadley(8.31,8.41,2.7),look:onHadley(4.65,5,.77),seconds:5.9,
      },
      crew:[{
        id:'irwin',name:'James Irwin',role:'Lunar Module Pilot',at:onHadley(5.85,6.37),yaw:-1.3,
        line:'The rear wheels are moving. I’ll watch from here while you run checkout.',
        path:[onHadley(6.01,5.42),onHadley(5.9,4.68)],
      }],
      fixtures:[
        {id:'gauge',label:'Inspect Battery 2 gauge',at:onHadley(4.65,4.65,1.14),kind:'hold',range:2.35,
          reply:'Houston confirms both batteries have power. The Battery 2 readout is the part that failed.'},
        {id:'rear',label:'Set steering to rear only',at:onHadley(4.51,4.82,.87),kind:'switch',range:2.35,requires:['gauge'],reply:'Rear steering is live. Front wheels stay centered. Buckle in.'},
      ],
    },
    {
      title:'Drive to Elbow Crater',
      goal:'Drive toward the Elbow marker. Steer around the crater and come to a stop at Elbow.',
      venue:'drive',
      spawn:{at:onHadley(roverPark[0],roverPark[2]),yaw:.236},
      terrain:roverGround,boundary:roverBounds,crew:[],
      budget:{label:'Rover charge · training units',amount:68,drain:.48},
      shot:{
        title:'A car that turns from the back',caption:'The front wheels stay straight. On the first traverse Scott steers with the rear wheels alone.',
        eye:onHadley(1.48,7.58,1.96),target:onHadley(4.65,4.75,.73),
        to:onHadley(6.60,5.66,1.56),look:onHadley(4.65,4.5,.71),seconds:4.55,
      },
      talk:{name:'James Irwin',line:'Let it settle on the bumps. I’ll call the stop by the bend in the rille.'},
      fixtures:[{id:'elbowPark',label:'Park at Elbow',at:onHadley(elbowStop.x,elbowStop.z,.39),kind:'switch',range:2.8,reply:'Brakes on. We can climb down and document the sample.'}],
    },
    {
      title:'Take a sample before driving back',
      goal:'Step off the rover, work the marked sample site, and load the bag.',
      venue:'surface',
      spawn:{at:onHadley(elbowStop.x+.30,elbowStop.z-.26),yaw:.12},
      terrain:roverGround,boundary:roverBounds,
      budget:{label:'Suit oxygen · training units',amount:55,drain:.75},
      shot:{
        title:'Look into an ancient channel',caption:'Elbow Crater sits above a bend in Hadley Rille. The winding valley is thought to have formed as lava flowed across the surface.',
        eye:onHadley(-9.8,-22,4.2),target:onHadley(-23.3,-34.8,-1.6),
        to:onHadley(-5.6,-24.8,2.8),look:onHadley(elbowSample.x,elbowSample.z,.35),seconds:4.9,
      },
      crew:[{
        id:'irwin',name:'James Irwin',role:'Lunar Module Pilot',at:onHadley(-1.85,-27.7),yaw:-.7,
        line:'Photograph it here before collecting. Its place beside the rille is part of the record.',
      }],
      fixtures:[
        {id:'elbowSample',label:'Document and collect basalt',at:onHadley(elbowSample.x,elbowSample.z,.51),kind:'sample',reply:'Bag 15076 is basalt. This rock formed from cooled lava. Secure it for the return trip.'},
        {id:'loadLrv',label:'Load sample into the rover',at:onHadley(elbowStop.x,elbowStop.z+.88,.67),kind:'tool',requires:['elbowSample'],reply:'Sample tied down. Climb aboard.'},
      ],
    },
    {
      title:'Return to Falcon',
      goal:'Drive back to Falcon and park clear of the ladder.',
      venue:'drive',
      spawn:{at:onHadley(elbowStop.x,elbowStop.z),yaw:Math.PI+.236},
      terrain:roverGround,boundary:roverBounds,crew:[],
      budget:{label:'Return charge · training units',amount:59,drain:.51},
      shot:{
        title:'One stop on a longer traverse',caption:'The historical crew continued to other stations after Elbow. Take this shorter return route to practice steering and conserving charge.',
        eye:onHadley(-6.41,-24.1,3.13),target:onHadley(elbowStop.x,elbowStop.z,.65),
        to:onHadley(-4.21,-28.34,3.0),look:onHadley(2.5,3.8,2.32),seconds:4.2,
      },
      talk:{name:'James Irwin',line:'Falcon is ahead. Keep clear of the footpads while you park.'},
      fixtures:[{id:'falconPark',label:'Park at Falcon',at:onHadley(roverPark[0],roverPark[2],.42),kind:'switch',range:3,reply:'Parking brake set. Both of us can get the samples back aboard.'}],
    },
  ],
  ending:{
    title:'The first lunar road trip',caption:'The rover took Scott and Irwin farther from Falcon than the earlier crews could walk. Their front steering came back before the next drive.',
    eye:onHadley(9.4,9.3,4.6),target:onHadley(1.55,2.8,2.92),
    to:onHadley(12.8,14.3,10),look:onHadley(-1.7,0,2.79),seconds:5.65,
  },
}

const cabinGround = (x:number) => -Math.sin(antaresTilt)*x-.025
const cabinBoundary = (x:number,z:number) => Math.abs(x)<.79 && z>-.93 && z<.69
const cabinSpot = (x:number,z:number) => [x,cabinGround(x),z] as [number,number,number]

export const slope: Chapter = {
  id:'slope',title:'The Sloped Landing Site',mission:'Apollo 14',date:'5–6 FEB 1971',place:'Antares at Fra Mauro',
  player:'Alan Shepard',roster:antaresCrew,color:'#edbf91',
  preview:'Check the tilted lander, secure the sample bags, and prepare the crowded cabin for the night between moonwalks.',
  source:[
    {label:'NASA landing and crew account',url:'https://www.nasa.gov/history/50-years-ago-apollo-14-lands-at-fra-mauro/'},
    {label:'NASA Lunar Surface Journal sleep study',url:'https://nasa.gov/wp-content/uploads/static/history/alsj/WOTM/WOTM-Sleep.html'},
    lmReferences,
  ],
  scale:'The same Antares shell is used outside and inside. NASA’s published 31 ft (9.45 m) landing-gear span and 92 in (2.34 m) front cabin diameter inform its proportions. Cabin checks and dialogue are reconstructed.',
  account:'Antares settled with Mitchell’s side about seven degrees low. The slope was within landing limits, but the tilt and spacesuits made it hard for the crew to sleep in their hammocks. They stayed in their lunar module between moonwalks while Roosa remained in orbit in Kitty Hawk.',
  World:SlopeWorld,
  stages:[
    {
      title:'Check the tilted cabin',
      goal:'Confirm the lander’s attitude and verify that the cabin is holding pressure.',
      venue:'lunar',
      spawn:{at:cabinSpot(-.53,-.65),yaw:Math.PI+.72},
      boundary:cabinBoundary,terrain:cabinGround,
      shot:{
        title:'A safe landing on uneven ground',caption:'The right side of Antares settled about seven degrees low at Fra Mauro. It was safe to stay but uncomfortable to rest.',
        eye:[7.6,.86,7.8],target:[.07,.69,0],
        to:[4.6,.72,5.5],look:[.1,.98,1.18],seconds:5.1,
      },
      crew:[mitchell(cabinSpot(.31,.22),'I’m all right. The lander is down on my side. Check the attitude readout, then verify cabin pressure.',{yaw:-2.38,actorScale:.94})],
      fixtures:[
        {id:'cabinAttitude',label:'Read cabin attitude',at:[.277,1.12,.81],kind:'hold',requires:[],reply:'About seven degrees down on Ed’s side. The lander is inside its limits.',range:1.4},
        {id:'cabinPressure',label:'Verify cabin pressure',at:[-.27,1.08,.80],kind:'hold',requires:['cabinAttitude'],reply:'Pressure is stable. We can prepare the cabin for the rest period.',range:1.4},
      ],
    },
    {
      title:'Make room to rest',
      goal:'Latch the loose bags, rig the hammocks, and dim the cabin lights.',
      venue:'lunar',
      spawn:{at:cabinSpot(.02,.35),yaw:0},
      boundary:cabinBoundary,terrain:cabinGround,
      shot:{
        title:'No spare room in Antares',caption:'Shepard and Mitchell stayed suited in the small lander. The tilt and stiff suit rings made their hammocks hard to settle into.',
        eye:[-.32,1.61,.55],target:[.13,.92,-.49],to:[.21,1.43,.33],look:[0,1.01,-.73],seconds:5,
      },
      crew:[mitchell(cabinSpot(.56,.32),'Our suits are staying on for rest. Get those bags latched and I can help with the hammock clips.',{yaw:-1.25,actorScale:.92})],
      talk:{name:'Stuart Roosa · Kitty Hawk',line:'I’m overhead in orbit. Get what rest you can before the hike tomorrow.'},
      fixtures:[
        {id:'cabinLockers',label:'Latch the sample and equipment bags',at:[.14,.45,-.53],kind:'tool',reply:'Loose gear is secure on the sloping deck.',range:1.2},
        {id:'cabinRest',label:'Clip in both hammocks',at:[0,1.15,-.69],kind:'tool',requires:['cabinLockers'],reply:'Hammocks are up. There is just enough space for both of us.',range:1.2},
        {id:'cabinLights',label:'Set the cabin lights to dim',at:[-.69,1.13,-.56],kind:'switch',requires:['cabinRest'],reply:'Cabin lights low. Houston has our rest-period check-in.',range:1.35},
      ],
    },
  ],
  ending:{
    title:'Ready for the next moonwalk',caption:'Rest was difficult in the tilted cabin. Shepard and Mitchell still headed out again to collect samples on the next moonwalk.',
    eye:[3.71,.3,6.1],target:[.12,.48,0],
    to:[9.3,1.7,10.65],look:[.72,.53,-.17],seconds:5.25,
  },
}
