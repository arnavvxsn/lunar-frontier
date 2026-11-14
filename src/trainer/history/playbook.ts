import type { WeatherId } from '../weather/archive'
import type { Position } from '../outpost/views'

export type Machine = 'scope' | 'key' | 'beacon' | 'hatch' | 'breaker' | 'bus' | 'sensor' | 'capture' | 'cover' | 'dish' | 'recorder' | 'relay' | 'receiver'
export type Fixture = {
  id: string; label: string; kind: Machine; at: Position; action: 'turn' | 'switch' | 'hold' | 'press'
  start?: number; target?: number; below?: string; above?: string
}
export type Objective = { text: string; controls: Fixture[]; ordered?: boolean; clear?: string }
type EventMission = { place: string; preview: string; stages: [Objective, Objective] }
const westSide = (fixture: Fixture): Fixture => ({ ...fixture, at: [-2.34,.74,.72] })
const pad = (fixture: Fixture): Fixture => ({ ...fixture, at: [fixture.at[0],.74,4.30] })
const eastSide = (fixture: Fixture): Fixture => ({ ...fixture, at: [2.34,.74,.72] })
const machine = (id: string, label: string, kind: Machine, x: number, action: Fixture['action'], target?: number, start?: number): Fixture =>
  ({ id, label, kind, at: [x, .74, -1.13], action, target, start })

export const eventMissions: Record<WeatherId, EventMission> = {
  carrington: {
    place: 'Solar observatory & telegraph office',
    preview: 'Focus a projected image of the Sun, then isolate a telegraph line as the storm reaches Earth.',
    stages: [
      { text: 'Turn the focus wheel until the Sun’s image is sharp. Then record the bright patch.', ordered: true, clear: 'Bright patch recorded.', controls: [
        {...machine('focus','Focus the projection','scope',-1.13,'turn',3,0), below:'Blurred', above:'Sharp'},
        machine('mark','Mark the flare','recorder',1.08,'hold'),
      ]},
      { text: 'Pull the incoming line switch, then test the telegraph key.', ordered: true, clear: 'The unwanted current is isolated.', controls: [
        westSide(machine('line','Isolate incoming line','breaker',-1.13,'switch')), eastSide(machine('key','Test telegraph key','key',1.08,'hold')),
      ]},
    ],
  },
  apollo: {
    place: 'Lunar training outpost',
    preview: 'In a lunar what-if, radio the crew home, watch them reach shelter, and seal the hatch.',
    stages: [
      { text: 'Walk onto the landing pad and radio both field teams back to shelter.', clear: 'Both teams are heading to shelter.', controls: [
        pad(machine('ridge','Recall the ridge team','beacon',-1.13,'hold')), pad(machine('rover','Recall the rover team','beacon',1.08,'hold')),
      ]},
      { text: 'Seal the shelter, then check the particle monitor before reopening.', ordered: true, clear: 'The reading is still high. The crew stays sheltered.', controls: [
        westSide(machine('seal','Seal the hatch','hatch',-1.13,'switch')), machine('radiation','Check particle monitor','sensor',1.08,'hold'),
      ]},
    ],
  },
  quebec: {
    place: 'Québec grid control station',
    preview: 'Bring a clinic and emergency radio online without overloading the backup generator.',
    stages: [
      { text: 'The backup bus has 7 units. Power the clinic (4) and emergency radio (3). Leave the arena off.', clear: 'Essential services have power.', controls: [
        machine('clinic','Clinic · 4 units','breaker',-1.53,'switch',1), machine('radio','Radio · 3 units','breaker',0,'switch',1),
        machine('arena','Arena · 5 units','breaker',1.53,'switch',0),
      ]},
      { text: 'Isolate the failed feed, test the spare bus, then reconnect the grid.', ordered: true, clear: 'The practice grid is back online.', controls: [
        machine('isolate','Isolate failed feed','breaker',-1.53,'switch'), machine('verify','Test spare bus','bus',0,'hold'),
        machine('restore','Reconnect the grid','breaker',1.53,'switch'),
      ]},
    ],
  },
  march91: {
    place: 'CRRES orbital instruments',
    preview: 'Sweep a particle sensor across Earth’s radiation belts and record the sudden jump.',
    stages: [
      { text: 'Sweep the sensor inward. Stop when the inner belt responds, then save a reading.', ordered: true, clear: 'The strongest jump is in the inner belt.', controls: [
        {...machine('sweep','Sweep toward the inner belt','sensor',-1.13,'turn',4,0), below:'Outer belt', above:'Inner belt'},
        machine('sample','Capture the particle jump','capture',1.08,'hold'),
      ]},
      { text: 'Hold the recorder steady while CRRES crosses the energized zone.', clear: 'The recorder mapped the new particle band.', controls: [
        machine('band','Track the new radiation band','recorder',0,'hold'),
      ]},
    ],
  },
  halloween: {
    place: 'Satellite operations deck',
    preview: 'Protect the spacecraft through two disturbances and use the gap to collect data.',
    stages: [
      { text: 'Close the instrument cover as the first disturbance arrives.', clear: 'The instrument is covered.', controls: [
        machine('safe','Close the instrument cover','cover',0,'switch'),
      ]},
      { text: 'Use the gap to open the cover and take a reading. Close it again before the next front.', ordered: true, clear: 'You recorded the gap and protected the instruments again.', controls: [
        machine('open','Open the instrument cover','cover',-1.53,'switch',0,1), machine('gap','Record the gap','recorder',0,'hold'),
        machine('again','Close for the second warning','cover',1.53,'switch'),
      ]},
    ],
  },
  stereo: {
    place: 'STEREO-A instrument deck',
    preview: 'Aim a solar instrument along the 2012 eruption’s path and receive its signal at STEREO-A.',
    stages: [
      { text: 'Turn the instrument toward the slanted eruption track. Stop when it aligns, then take an image.', ordered: true, clear: 'You imaged the eruption as it crossed Earth’s orbit.', controls: [
        {...machine('aim','Aim along the eruption path','dish',-1.13,'turn',3,0), below:'Off track', above:'Aligned'},
        machine('image','Capture the eruption','capture',1.08,'hold'),
      ]},
      { text: 'Track the front at STEREO-A and send the spacecraft reading.', clear: 'The front reached STEREO-A while Earth was elsewhere.', controls: [
        {...machine('radio','Relay the STEREO-A reading','relay',0,'hold')},
      ]},
    ],
  },
  september: {
    place: 'Solar imaging & GOES downlink',
    preview: 'Capture the flare at the Sun’s edge, then receive the separate proton detection from GOES.',
    stages: [
      { text: 'Line up the imager with the bright edge of the Sun, then hold Capture.', ordered: true, clear: 'The X8.2 flare peaked at 16:06 UTC.', controls: [
        {...machine('edge','Track the solar limb','scope',-1.13,'turn',2,0), below:'Center disk', above:'Bright edge'},
        machine('flare','Capture the flare','capture',1.08,'hold'),
      ]},
      { text: 'Tune the Earth downlink, then archive the GOES proton signal.', ordered: true, clear: 'The GOES record is from near Earth and begins at 16:45 UTC.', controls: [
        {...machine('goes','Tune the GOES receiver','receiver',-1.13,'turn',3,0), below:'Searching', above:'GOES locked'},
        machine('file','Archive the proton reading','recorder',1.08,'hold'),
      ]},
    ],
  },
  crossworld: {
    place: 'Earth–Moon–Mars relay station',
    preview: 'Use three physical antennas to collect reports from Earth, lunar orbit, and Mars.',
    stages: [
      { text: 'Open the three antenna links. Watch each world light up as its report joins the network.', clear: 'Earth, Moon, and Mars are on the same board.', controls: [
        westSide(machine('earth','Listen to Earth · GOES','relay',-1.53,'hold')), machine('moon','Listen to the Moon · LRO','relay',0,'hold'),
        eastSide(machine('mars','Listen to Mars · TGO','relay',1.53,'hold')),
      ]},
      { text: 'Patch the three links into the master recorder to compare the same eruption across space.', clear: 'One eruption reached all three worlds.', controls: [
        machine('merge','Combine the three reports','bus',0,'hold'),
      ]},
    ],
  },
  gannon: {
    place: 'Earth storm tracking station',
    preview: 'Track the series of incoming solar clouds, then cross-check a navigation receiver during the aurora.',
    stages: [
      { text: 'Log the incoming clouds as they cross the bright mark on the tracker.', clear: 'You caught the buildup from successive arrivals.', controls: [
        machine('arrivals','Log three arriving fronts','capture',0,'press',3),
      ]},
      { text: 'Tune the drifting navigation receiver. Hold Compare to cross-check it with the ground reference.', ordered: true, clear: 'You separated navigation drift from what observers saw in the sky.', controls: [
        {...machine('gps','Correct the navigation drift','receiver',-1.13,'turn',4,0), below:'Drifting', above:'Reference locked'},
        machine('compare','Compare with ground reference','bus',1.08,'hold'),
      ]},
    ],
  },
}
