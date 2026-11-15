import type { Chapter, Crew, Spot } from '../types'
import { AntaresWorld } from './AntaresWorld'
import { antaresControlPositions as controls } from './layout'

const primary = 'https://www.nasa.gov/wp-content/uploads/static/history/alsj/a14/A14_MissionReport.pdf'
const crew: Crew = {
  id:'shepard', name:'Alan Shepard', role:'Commander aboard Antares', at:[-.585,0,-.10], yaw:.93, actorScale:.94,
  line:'My harness is secure and cabin pressure is steady. Your side has the computer and the radar, Ed.',
}
const pilot: Spot = { at:[.24,1.68,.79], yaw:.14 }

export const abort: Chapter = {
  id:'abort',
  title:'The False Abort Signal',
  mission:'Apollo 14 · Antares',
  date:'February 5, 1971',
  place:'Lunar orbit to Fra Mauro',
  player:'Edgar Mitchell',
  roster:[
    {name:'Edgar Mitchell',role:'Lunar module pilot · you'},
    {name:'Alan Shepard',role:'Commander · Antares'},
    {name:'Stuart Roosa',role:'Command module pilot · Kitty Hawk'},
    {name:'Fred Haise',role:'Mission Control radio · Houston'},
  ],
  color:'#d8b879',
  preview:'A stuck switch tells the computer to abandon the landing. Check the crew, work with Houston, then recover radar as Shepard descends toward Fra Mauro.',
  scale:'Antares uses the Apollo 14 press kit’s 2.34 m forward cabin diameter, 6.99 m overall height and 9.45 m landing gear span. The same hull and windows are visible inside and out. Local terrain, control positions, register entries and flight time are simplified for training.',
  account:'Before powered descent, controllers detected an abort instruction although the crew had not commanded one. Ground engineers created a four-part workaround. Mitchell entered it while Shepard managed throttle and steering. A separate radar fault was corrected by cycling its breaker. Shepard landed Antares safely at Fra Mauro, while Roosa remained aboard Kitty Hawk.',
  source:[
    {label:'NASA Apollo 14 mission report (§§ 8.4, 9.4, 14.2.4)',url:primary},
    {label:'NASA Apollo 14 press kit and LM dimensions',url:'https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A14_PressKit.pdf'},
    {label:'MIT on the computer workaround',url:'https://web.mit.edu/aeroastro/news/magazine/aeroastro6/mit-apollo.html'},
    {label:'NASA Lunar Reconnaissance Orbiter imagery',url:'https://svs.gsfc.nasa.gov/4720/'},
  ],
  stages:[
    {
      title:'Unexpected abort input',
      goal:'Check in with Alan, then examine the abort switch contact with Houston.',
      venue:'lunar',fixed:true,spawn:pilot,
      crew:[crew],
      shot:{
        eye:[10.42,2.72,-10.72],target:[-2.42,.67,-3.7],to:[6.17,1.97,-7.29],look:[-.1,.35,-1.08],seconds:6.1,
        title:'Two spacecraft over the Moon',
        caption:'Roosa circles with Kitty Hawk. In Antares, Shepard and Mitchell are preparing for descent when Houston sees an abort signal.',
      },
      talk:{name:'Fred Haise · Houston',line:'Antares, hold your descent setup. Guidance sees an abort command. Tell us what the physical switch is doing.'},
      fixtures:[
        {
          id:'abort-contact',label:'Inspect abort contact',at:controls.circuit,kind:'hold',
          hint:'Read the switch position and compare it with the illuminated ABORT INPUT.',
          reply:'The switch was never commanded. Its contact is sending a false signal. Houston has a workaround.',
        },
      ],
    },
    {
      title:'Keep the backup available',
      goal:'Ready backup guidance. Enter the first DSKY command, cue manual throttle, then confirm Houston’s remaining update.',
      venue:'lunar',fixed:true,spawn:pilot,
      crew:[{...crew,line:'I can raise the throttle by hand while you finish the entries. Keep the backup guidance available.'}],
      shot:{
        eye:[.92,1.87,.78],target:[.53,1.22,-.73],to:[.42,1.62,.34],look:[.078,1.255,-.71],seconds:5,
        title:'A workaround by radio',
        caption:'Engineers worked out commands that let the main computer continue descent. The backup guidance system would still be needed for a real abort.',
      },
      talk:{name:'Fred Haise · Houston',line:'Verify backup guidance. Then put the workaround in the display and keyboard unit, the DSKY. Al, stand by for manual throttle.'},
      fixtures:[
        {
          id:'backup-ready',label:'Ready backup guidance',at:controls.backup,kind:'switch',
          hint:'Lift the guard for the independent Abort Guidance System.',
          reply:'Backup guidance is available if we need to abort for real.',
        },
        {
          id:'dsky-verb',label:'DSKY · enter Verb and Noun',at:controls.verb,kind:'key',requires:['backup-ready'],completes:['dsky-noun','dsky-preload'],
          hint:'Follow the procedure strip to enter the first guidance command.',
          reply:'Temporary mode register loaded. The descent program is still running.',
        },
        {
          id:'manual-throttle',label:'Confirm manual throttle',at:controls.throttle,kind:'switch',requires:['dsky-preload'],
          hint:'Shepard takes manual throttle while you finish on DSKY.',
          reply:'Throttle is up. Enter the remaining guidance changes now.',
        },
        {
          id:'dsky-confirm',label:'Enter remaining guidance changes',at:controls.postload,kind:'key',requires:['manual-throttle'],
          hint:'The full historical workaround took four entries. The exercise groups the remaining steps.',
          reply:'Descent mode P63 is back on the display. The false signal is blocked from triggering a primary abort.',
        },
      ],
    },
    {
      title:'Radar stuck on low range',
      goal:'Pull the landing-radar circuit breaker out, push it in, then accept the restored radar data.',
      venue:'lunar',fixed:true,spawn:pilot,
      crew:[{...crew,line:'No reliable distance yet. Keep looking for radar lock before I fly closer.'}],
      shot:{
        eye:[.91,1.72,.81],target:[.73,1.375,-.763],to:[.39,1.44,.35],look:[.88,1.401,-.22],seconds:4.6,
        title:'No landing radar lock',
        caption:'A separate fault left the radar on its short-distance scale. The crew needed altitude and speed measurements well before touchdown.',
      },
      talk:{name:'Fred Haise · Houston',line:'Cycle the landing radar breaker. Pull it all the way out and push it back in, then look for the return.'},
      fixtures:[
        {
          id:'radar-out',label:'Pull landing radar breaker',at:controls.radar,kind:'switch',
          hint:'The radar breaker is in the bank on your right.',
          reply:'Radar power is off. Push the same breaker back in.',
        },
        {
          id:'radar-in',label:'Push landing radar breaker',at:controls.radar,kind:'switch',requires:['radar-out'],
          hint:'Resetting the breaker returns the radar to the right scale.',
          reply:'We have lock. Altitude and velocity are coming in.',
        },
        {
          id:'radar-data',label:'Accept radar data',at:controls.data,kind:'switch',requires:['radar-in'],
          hint:'Use the RADAR DATA switch after the radar reports LOCK.',
          reply:'Computer is accepting altitude and velocity. Alan can take the final landing by sight.',
        },
      ],
    },
    {
      title:'Fra Mauro in sight',
      goal:'Confirm the landing point with Alan. At surface contact, confirm the engine cutoff.',
      venue:'lunar',fixed:true,spawn:pilot,
      crew:[{...crew,yaw:Math.PI,line:'Doublet and Triplet are in view. I can fly to that patch between them. Call contact when the light comes up.'}],
      shot:{
        eye:[.53,1.89,.48],target:[.735,1.78,-1.31],to:[.862,1.89,-.37],look:[.96,.98,-5.5],seconds:4.9,
        title:'Pitchover at Fra Mauro',
        caption:'Shepard pitched forward, recognized the terrain, and took manual control for the final approach. Mitchell monitored the instruments and called out the descent.',
      },
      talk:{name:'Alan Shepard',line:'I’ve got the hand controller. Check our landing point just between those two craters.'},
      budget:{label:'Descent fuel',amount:68,drain:1.1},
      fixtures:[
        {
          id:'align-target',label:'Confirm clear ground',at:controls.approach,kind:'hold',
          hint:'Use the attitude panel while Alan lines up the final approach.',
          reply:'Fra Mauro in sight. Coming down gently. Watch for CONTACT.',
        },
        {
          id:'engine-cutoff',label:'Confirm engine cutoff',at:controls.cutoff,kind:'switch',requires:['align-target'],
          hint:'Confirm shutdown after the CONTACT light comes up.',
          reply:'Engine is off. Antares is down at Fra Mauro.',
        },
      ],
    },
  ],
  ending:{
    eye:[7.78,.58,-9.36],target:[-.044,0,-.03],to:[10.64,2.75,-13.15],look:[-.36,.18,-1.04],seconds:6.15,
    title:'Antares is down',
    caption:'Two separate failures nearly blocked descent. The crew and Houston contained each one, then finished the landing and prepared for two moonwalks.',
  },
  World:AntaresWorld,
}
