import { exercises } from '../campaign/equipment/exercises'
import type { Exercise } from '../campaign/equipment/exercises'

export type ApolloLandingNumber = 11 | 12 | 14 | 15 | 16 | 17

export type ApolloLandingMission = {
  number: ApolloLandingNumber
  lunarModule: string
  commander: string
  pilot: string
  commandPilot: string
  commandModule: string
  site: string
  landingLabel: string
  guidanceTitle: string
  guidanceBrief: string
  source: string
}

export const eagleLanding: ApolloLandingMission = {
  number: 11, lunarModule: 'Eagle', commander: 'Neil Armstrong', pilot: 'Buzz Aldrin', commandPilot: 'Michael Collins',
  commandModule: 'Columbia', site: 'Sea of Tranquility', landingLabel: '20 Jul 1969', guidanceTitle: 'Program alarm 1202',
  guidanceBrief: 'Houston reports the critical guidance systems are still working. Read the alarm on the panel before you take over.',
  source: 'https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.landing.html',
}

type GuidanceCheck = {
  title: string
  action: string
  code: string
  brief: string
  detail: string
  exercise: Exercise
  beforeIgnition?: true
}

export const landingChecks: Record<ApolloLandingNumber, GuidanceCheck[]> = {
  11: [],
  12: [
    {
      title: 'The landing-point designator', action: 'Move the aim point', code: 'LPD',
      brief: 'The three craters look like a snowman. Redesignate the landing point to the clear ground beside Surveyor’s crater.',
      detail: 'Target updated. Conrad changed the automatic target seven times before taking manual control.',
      exercise: {
        type: 'align', scope: 'ground', axes: ['Crossrange', 'Downrange'], start: [25, 27], target: [67, 64], tolerance: 8,
        instruction: 'Move the aim point right and farther downrange to the marked patch beside the crater.',
        note: 'The crew looked through marks on the window to find the landing point. Conrad moved the hand controller to give the guidance computer a new target.',
      },
    },
    {
      title: 'Cross-pointer check', action: 'Find the settled drift readings', code: 'DRIFT',
      brief: 'Conrad used two needles to check motion across the ground. Verify which readings mean Intrepid is no longer sliding.',
      detail: 'Both cross-pointers read zero. Use your drift readout to settle over the narrow rim.',
      exercise: {
        type: 'probe', instruction: 'Select both horizontal readings that show zero speed across the ground.',
        note: 'The cross-pointers show speed in two horizontal directions. The separate rate display tells you how fast the lander is descending.',
        items: [
          { label: 'CROSSRANGE', value: '0 ft/s', needle: 50, select: true },
          { label: 'VERTICAL', value: '−4 ft/s', needle: 31 },
          { label: 'DOWNRANGE', value: '0 ft/s', needle: 50, select: true },
        ],
      },
    },
  ],
  14: [
    {
      title: 'A false abort', action: 'Find the false abort signal', code: 'ABORT', beforeIgnition: true,
      brief: 'Mitchell’s switch hasn’t moved, but the computer thinks the crew wants to abort.',
      detail: 'The switch is at rest. Houston has sent the first part of a workaround for the false input.',
      exercise: exercises['abort-contact'],
    },
    {
      title: 'Houston’s first DSKY entry', action: 'Key in the abort workaround', code: 'DSKY', beforeIgnition: true,
      brief: 'The first command changes the computer’s mode temporarily. Follow Mitchell’s key sequence before ignition.',
      detail: 'The temporary mode is set. After ignition, Mitchell will enter the rest of Houston’s workaround and restore descent guidance.',
      exercise: {
        type: 'keys', program: ['VERB', '2', '1', 'NOUN', '0', '1', 'ENTER', '1', '0', '1', '0', 'ENTER', '1', '0', '7', 'ENTER'],
        instruction: 'Key in the first instruction Houston gave Mitchell. Follow the procedure strip from left to right.',
        note: 'Verb 21 writes one value. Address 1010 is the mode register. The value 107 tells the computer to treat an abort as already underway while the crew completes the workaround. This is the real first entry of a longer procedure.',
      },
    },
    {
      title: 'Return to powered descent', action: 'Finish Houston’s procedure', code: 'P63',
      brief: 'Antares has ignited at minimum thrust. Finish Houston’s procedure so the guidance computer can take control again.',
      detail: 'Automatic guidance is back in charge of descent. A real abort would still be possible through the backup system.',
      exercise: {
        type: 'sequence', steps: ['Throttle up manually at 26 seconds', 'Enter the guidance and abort flag updates', 'Restore Program 63 and automatic throttle'], layout: [1, 2, 0],
        instruction: 'Complete the remaining actions in Houston’s order after the first DSKY entry. Keep the backup abort system available.',
        note: 'Shepard operated the throttle while Mitchell keyed the commands. Program 63 steered Antares through the first part of powered descent. This checklist groups several real key sequences into one step.',
      },
    },
    {
      title: 'Recover the landing radar', action: 'Reset the radar breaker', code: 'RADAR',
      brief: 'Primary descent guidance is back, but radar has no lock. Houston is calling a breaker reset.',
      detail: 'Radar has locked onto the surface. Mitchell can now call altitude and ground speed as you land between the craters.',
      exercise: {
        type: 'sequence', steps: ['Pull the radar breaker', 'Push the breaker back in', 'Verify radar lock'], layout: [2, 0, 1],
        instruction: 'Cut power to the landing radar, restore it, then check that it can see the ground.',
        note: 'The landing radar measures height and speed relative to the surface. Recycling its circuit breaker let Antares acquire valid readings.',
      },
    },
  ],
  15: [
    {
      title: 'Clear the Apennine front', action: 'Set the ridge clearance', code: 'PATH',
      brief: 'Falcon’s steeper descent path crosses the Apennine front. Keep your height until you reach the shelf beyond the ridge.',
      detail: 'Hadley approach set. Hold height over the ridge and use the clear shelf to the right of the rille.',
      exercise: {
        type: 'align', scope: 'ground', axes: ['Approach angle', 'Lateral aim'], start: [13, 22], target: [26, 72], tolerance: 6,
        instruction: 'Set the approach to the 26° band and adjust the aim until it lines up with the shelf east of the rille.',
        note: 'Apollo 15 used a 26-degree approach, the steepest used up to that mission, to reach Hadley–Apennine. This panel scales the actual approach into a short training exercise.',
      },
    },
  ],
  16: [
    {
      title: 'Hold in lunar orbit', action: 'Relay the Casper steering report', code: 'HOLD', beforeIgnition: true,
      brief: 'Mattingly reports a shaking backup steering system on Casper. Orion has to wait in orbit while Houston investigates.',
      detail: 'Houston has cleared Orion to descend. The real crew spent nearly six hours waiting for that decision.',
      exercise: {
        type: 'sequence', steps: ['Identify Casper’s backup yaw steering', 'Hold Orion in lunar orbit', 'Wait for Houston’s GO'], layout: [2, 0, 1],
        instruction: 'Report which system is acting up. Hold the landing until Houston sends its clearance.',
        note: 'Casper’s service module steered its engine by tilting it on gimbals. The problem was in the backup yaw control, on Casper. Ground engineers found the movement was within tolerances and cleared the two crews to continue.',
      },
    },
    {
      title: 'A landing after the hold', action: 'Compare the reference readings', code: 'RATE',
      brief: 'Orion has clearance. Compare the altitude and speed references before approaching the highland bench.',
      detail: 'The radar and guidance agree. Slow down early for touchdown on the Descartes highlands.',
      exercise: {
        type: 'wave', start: [22, 73], target: [57, 38], labels: ['Rate scale', 'Time offset'],
        instruction: 'Overlay the live radar trace on the reference trace. Use the two controls to line up the peaks.',
        note: 'This comparison represents the two ways the crew could estimate motion. Radar measured motion over the ground. The guidance computer estimated motion from its inertial instruments.',
      },
    },
  ],
  17: [
    {
      title: 'Read the valley', action: 'Chart the valley approach', code: 'VALLEY',
      brief: 'Camelot Crater is beyond the landing site. Use the craters and mountains to pick a route along the valley floor.',
      detail: 'Route set. Stop at the valley floor before Camelot. Schmitt will call contact so you can cut the engine.',
      exercise: {
        type: 'trace', terrain: true, start: 8, finish: 2, checkpoint: 6, links: [[8, 4], [8, 9], [8, 5], [9, 6], [5, 6], [5, 4], [6, 2], [6, 7], [6, 3], [7, 3]],
        labels: { 8: 'Approach', 4: 'South Massif', 5: 'Valley mouth', 6: 'Valley floor', 2: 'Landing site', 7: 'North Massif', 3: 'Camelot', 9: 'Valley edge' }, blocked: [4, 7, 3],
        instruction: 'Trace the approach through the valley floor to the landing site. Avoid the mountains and crater.',
        note: 'At pitch-over, Gene Cernan recognized Camelot Crater beyond the landing site. A valley framed by mountains gave the crew visible landmarks all the way down.',
      },
    },
  ],
}
