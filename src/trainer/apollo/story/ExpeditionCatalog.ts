import { photoActivity } from './evaActivities'
import type { EvaActivity } from './evaActivities'

export type ExpeditionNumber = 12 | 14 | 15 | 16 | 17
type TerrainFeature = readonly [x: number, z: number, width: number, depth: number]
type Highland = readonly [x: number, z: number, rx: number, rz: number, height: number]

export type ExpeditionAction = {
  label: string
  hint: string
  activity: EvaActivity
  pose?: 'scoop' | 'reach' | 'deploy'
}

export type FieldStation = {
  name: string
  title: string
  approach: string
  tool: string
  x: number
  z: number
  reach: number
  actions: readonly ExpeditionAction[]
  report: string
}

export type Expedition = {
  number: ExpeditionNumber
  module: string
  commander: string
  partner: string
  site: string
  date: string
  step: string
  payload: string
  source: string
  style: {
    radius: number
    seed: number
    tint: readonly [r: number, g: number, b: number]
    craters: readonly TerrainFeature[]
    highlands: readonly Highland[]
    rille?: boolean
  }
  stations: readonly [FieldStation, FieldStation]
}

export const expeditions = {
  12: {
    number: 12, module: 'Intrepid', commander: 'Pete Conrad', partner: 'Alan Bean',
    site: 'Ocean of Storms', date: 'NOV 19–20 · 1969 UTC',
    step: 'Intrepid landed near a robotic scout that had been on the Moon for more than two and a half years.',
    payload: 'Surveyor camera',
    source: 'https://www.nasa.gov/missions/apollo/apollo-12-the-pinpoint-mission/',
    style: { radius: 87, seed: 112, tint: [.88,.87,.86], craters: [[30,40,23,6.5],[-29,15,13,2.1],[13,-27,7,1.3],[70,-31,18,2.4]], highlands: [[64,34,38,17,2.8]] },
    stations: [
      { name: 'Surveyor rim', title: 'Find the robotic lander', approach: 'Follow the rim until the robot comes into view. Stop at the survey marker to document where it landed.', tool: 'Open the survey camera',
        x: 20.5, z: 18, reach: 2.3, actions: [
          { label: 'Photograph Surveyor 3', hint: 'Pan until the lander fits the viewfinder. Take a wide photograph before removing parts.', activity: photoActivity('pan', 13), pose: 'reach' },
        ], report: 'Surveyor 3 explored this crater in 1967. This photo records the spacecraft in its original position.' },
      { name: 'Surveyor 3', title: 'Recover the television camera', approach: 'Follow the shallower slope into the crater. The camera is the dark cylinder mounted high on the robot.', tool: 'Unpack the shearing cutters',
        x: 32.9, z: 30.7, reach: 2.7, actions: [
          { label: 'Hold to shear the camera support', hint: 'Center the jaws over the strut, then squeeze the cutters. The camera stays tethered by its cable.', activity: { kind: 'hold', scale: { label: 'Cutter jaws', initial: 77, min: 0, max: 100, lower: 43, upper: 58, unit: '%' }, active: 'Shearing the support', duration: 1250 }, pose: 'reach' },
          { label: 'Free the camera from its cable', hint: 'Support the camera with one hand. With the cutters, free what still connects it to the lander.', pose: 'reach', activity: { kind: 'choice', options: [
            { label: 'Cut the soil scoop linkage', error: 'That linkage moves the soil scoop. Look for the electrical connection to the TV camera.' },
            { label: 'Clip the TV cable' },
            { label: 'Grab the lens assembly', error: 'Protect the lens. The camera stays tethered until its cable is cut.' },
          ] } },
          { label: 'Bag the television camera', hint: 'Protect the lens and use the padded bag for the trip home.', activity: { kind: 'sequence', order: ['Cover the lens', 'Slide into the padded bag', 'Fasten the bag'], retry: 'Cover the lens first. Bag the camera before you fasten the bag.' }, pose: 'reach' },
        ], report: 'Camera secured. Conrad and Bean returned it to Earth for engineers to examine.' },
    ],
  },
  14: {
    number: 14, module: 'Antares', commander: 'Alan Shepard', partner: 'Edgar Mitchell',
    site: 'Fra Mauro', date: 'FEB 5–6 · 1971 UTC',
    step: 'The Fra Mauro highlands are hilly. Shepard and Mitchell used a small cart to bring tools and bags on their traverse.',
    payload: 'Fra Mauro breccia',
    source: 'https://science.nasa.gov/photojournal/trail-of-discovery-at-fra-mauro/',
    style: { radius: 94, seed: 114, tint: [1.04,.98,.91], craters: [[63,-18,22,7],[6,-24,7,1.9],[-23,-12,9,1.8],[-27,25,15,3]], highlands: [[60,-17,45,33,11],[85,23,28,42,6],[-53,14,30,18,2.7]] },
    stations: [
      { name: 'Equipment transporter', title: 'Prepare the handcart', approach: 'Reach the two-wheeled cart near Antares. It carries maps, tools, and bags up the slope.', tool: 'Open the cart checklist',
        x: -8.2, z: 8, reach: 1.9, actions: [
          { label: 'Lock the tow handle', hint: 'Raise the tow handle until its latch lines up.', activity: { kind: 'adjust', scale: { label: 'Handle angle', initial: 12, min: 0, max: 90, lower: 62, upper: 74, unit: '°' }, success: 'Latch and handle are lined up.' }, pose: 'reach' },
          { label: 'Secure the tools and bags', hint: 'Clip both straps to their anchor points before heading uphill.', activity: { kind: 'pair', items: [['Tool strap', 'Tool anchor'], ['Bag strap', 'Bag anchor']], retry: 'Give the tools and the bags their own anchors.' }, pose: 'reach' },
        ], report: 'Cart ready. Look for Saddle Rock on the climb and follow the navigation marker when the rim disappears from view.' },
      { name: 'Saddle Rock', title: 'Document the breccia', approach: 'Hike toward Cone Crater. Stop at the large saddle-shaped boulder the real crew visited before turning back.', tool: 'Set out the field tools',
        x: 41, z: -15, reach: 2.4, actions: [
          { label: 'Photograph the rock and scale', hint: 'Tilt down to include the scale beside the rock. It gives geologists the size of the fragments.', activity: photoActivity('tilt', 12), pose: 'reach' },
          { label: 'Chip a breccia sample', hint: 'Tap the hammer to free a small piece from the loose cluster next to the boulder.', activity: { kind: 'press', control: 'Tap the rock hammer', count: 3, progress: 'Hammer taps' }, pose: 'scoop' },
          { label: 'Label the sample bag', hint: 'A label connects a rock to the place it came from. Use the station name in your field log.', activity: { kind: 'choice', options: [{ label: 'Station C1 · Saddle Rock' }, { label: 'Station A · Antares', error: 'You have walked away from Antares. Record Station C1.' }, { label: 'Apollo 15 · Spur Crater', error: 'Spur Crater is at the Apollo 15 landing site.' }] }, pose: 'reach' },
        ], report: 'Breccia is a rock made of fragments stuck together. The crew stopped near the rim and used samples like this to study impact debris.' },
    ],
  },
  15: {
    number: 15, module: 'Falcon', commander: 'David Scott', partner: 'James Irwin',
    site: 'Hadley–Apennine', date: 'JUL 30–AUG 2 · 1971 UTC',
    step: 'The Apennine Mountains rise above Hadley Rille. Falcon carried the first Lunar Roving Vehicle to help reach more geology sites.',
    payload: 'Genesis Rock',
    source: 'https://www.nasa.gov/history/50-years-ago-apollo-15-on-the-moon-at-hadley-apennine/',
    style: { radius: 108, seed: 115, tint: [.96,.95,.91], craters: [[39,48,15,5.2],[19,17,5.2,.8],[-20,26,9,1.7],[-6,-31,13,2.6]], highlands: [[88,113,69,66,46],[133,-23,51,60,42],[103,-97,48,43,29]], rille: true },
    stations: [
      { name: 'Lunar Roving Vehicle', title: 'Unfold the lunar rover', approach: 'Go to Falcon’s equipment bay. The lightweight two-seat rover was folded up to fit on the lander.', tool: 'Inspect the deployment reels',
        x: -8.4, z: 7.5, reach: 2.8, actions: [
          { label: 'Release the transport latch', hint: 'Prepare the deployment line before opening the latch on the lander.', activity: { kind: 'sequence', order: ['Free the deployment line', 'Hand the line to Irwin', 'Pull the latch ring'], retry: 'Give Irwin the loose line before opening the latch. He will help guide the rover down.' }, pose: 'reach' },
          { label: 'Hold to lower and unfold the rover', hint: 'Keep tension on the deployment strap while the wheels unfold and reach the ground.', activity: { kind: 'hold', scale: { label: 'Strap tension', initial: 17, min: 0, max: 100, lower: 45, upper: 66, unit: '%' }, active: 'Lowering the rover', duration: 1850 }, pose: 'reach' },
          { label: 'Set the steering switches', hint: 'Both batteries have power. The rear wheels turn, but the front wheels are stuck straight. Set the working steering controls.', pose: 'reach', activity: { kind: 'switches',
            controls: [{ label: 'Front steering', initial: true, target: false }, { label: 'Rear steering', initial: false, target: true }],
            instructions: 'Isolate the stuck front steering and switch on the working rear steering.', success: 'Rear steering is ready for the first traverse.',
          } },
        ], report: 'Scott drove the first traverse using the rear wheels to steer. Front steering worked by the second moonwalk, when they drove to Spur Crater.' },
      { name: 'Spur Crater', title: 'Collect the Genesis Rock', approach: 'Follow the marked traverse to Spur Crater, on the mountain slope beyond Falcon.', tool: 'Inspect the outcrop',
        x: 27, z: 37, reach: 2.5, actions: [
          { label: 'Photograph the pale crystal', hint: 'Pan the camera to show the pale specimen sitting on the dark clod before you lift it.', activity: photoActivity('pan', -11), pose: 'reach' },
          { label: 'Choose a specimen', hint: 'Scott sees a pale rock with shiny, broad crystals perched on darker rubble. Check which piece you should collect.', pose: 'scoop', activity: { kind: 'choice', options: [
            { label: 'Lift the white crystalline piece' },
            { label: 'Lift the dark soil clod below it', error: 'That clod was beneath the specimen. Look for the pale piece with shiny crystals.' },
            { label: 'Lift the nearby black rock', error: 'The black rock looks different. Check the pale piece on top of the clod.' },
          ] } },
          { label: 'Seal specimen 15415', hint: 'Pair the specimen with its own bag and tag its location.', activity: { kind: 'pair', items: [['Genesis Rock', 'Bag 15415'], ['Location tag', 'Station 7 record']], retry: 'Put the specimen in the numbered bag and the location tag on the field record.' }, pose: 'reach' },
        ], report: 'Sample 15415 is called the Genesis Rock. Its crystals preserve evidence of the Moon’s ancient crust.' },
    ],
  },
  16: {
    number: 16, module: 'Orion', commander: 'John Young', partner: 'Charlie Duke',
    site: 'Descartes Highlands', date: 'APR 21–23 · 1972 UTC',
    step: 'Orion landed in the bright highlands. Young and Duke went to Plum Crater to collect rocks and investigate how the terrain formed.',
    payload: 'Big Muley and the readings',
    source: 'https://www.nasa.gov/history/apollo-16-on-the-moon-at-descartes/',
    style: { radius: 99, seed: 116, tint: [1.11,1.07,1.02], craters: [[-47,16,17,6.5],[-21,-15,10,2.8],[33,28,14,3.6],[47,-30,13,3.1],[4,31,5.1,1.3]], highlands: [[37,118,65,55,23],[-69,-104,50,23,11],[-36,32,31,21,4.5]] },
    stations: [
      { name: 'Plum Crater', title: 'Document Big Muley', approach: 'Go west to the rim of Plum Crater. Look for the football-sized rock with a pale upper edge.', tool: 'Set out the sampling gear',
        x: -34, z: 12, reach: 2.3, actions: [
          { label: 'Place the photo scale', hint: 'Set the scale where all three feet can plant safely and the sample stays visible.', activity: { kind: 'choice', options: [{ label: 'Beside the rock, on firm ground' }, { label: 'On top of Big Muley', error: 'The scale would hide part of the sample. Place it beside the rock.' }, { label: 'Below the crater rim', error: 'Keep the scale beside the sample so the photo shows both.' }] }, pose: 'deploy' },
          { label: 'Photograph sample 61016', hint: 'Tilt the camera until you can record the rock in place with its scale.', activity: photoActivity('tilt', 11), pose: 'reach' },
          { label: 'Hold to lift Big Muley', hint: 'The rock is bulky even in lunar gravity. Grip it near its middle, then lift.', activity: { kind: 'hold', scale: { label: 'Grip on rock', initial: 24, min: 0, max: 100, lower: 42, upper: 58, unit: '%' }, active: 'Lifting Big Muley', duration: 1570 }, pose: 'scoop' },
        ], report: 'Big Muley weighed nearly 12 kilograms on Earth. It was the largest single rock returned by any Apollo crew.' },
      { name: 'Spook Crater', title: 'Measure the local magnetic field', approach: 'Head to the marker at Spook Crater on the way back to Orion. Keep the sensor away from metal equipment.', tool: 'Open the portable magnetometer',
        x: -19, z: -4, reach: 2.1, actions: [
          { label: 'Level the sensor', hint: 'Turn the setting until the bubble is centered.', activity: { kind: 'adjust', scale: { label: 'Sensor level', initial: 21, min: -28, max: 28, lower: -3, upper: 3, unit: '°' }, success: 'Bubble centered. The sensor is level.' }, pose: 'deploy' },
          { label: 'Hold to record a steady reading', hint: 'Wait for the instrument to settle before logging the field.', activity: { kind: 'hold', active: 'Magnetic reading settling', duration: 1680 }, pose: 'reach' },
        ], report: 'The reading adds another datapoint to the map of the local lunar magnetic field.' },
    ],
  },
  17: {
    number: 17, module: 'Challenger', commander: 'Gene Cernan', partner: 'Jack Schmitt',
    site: 'Taurus–Littrow', date: 'DEC 12–14 · 1972 UTC',
    step: 'Massifs rise on both sides of the Taurus–Littrow valley. Schmitt saw a patch of orange soil during the crew’s second excursion.',
    payload: 'orange soil and the Goodwill Rock',
    source: 'https://www.nasa.gov/history/50-years-ago-apollo-17-lands-at-taurus-littrow/',
    style: { radius: 105, seed: 117, tint: [1.00,.97,.93], craters: [[-57,28,17,6.4],[-17,-22,10,2.6],[33,22,5.2,.9],[-29,10,6,1.3]], highlands: [[-43,-111,105,48,51],[49,-121,98,50,43],[-52,116,83,41,44],[54,126,98,42,51],[-128,46,40,48,21]] },
    stations: [
      { name: 'Shorty Crater', title: 'Take a core of the orange soil', approach: 'Follow the valley to the rim of Shorty Crater. Look for the orange patch Schmitt spotted beneath the gray surface.', tool: 'Unpack the double drive tube',
        x: -45, z: 21, reach: 2.5, actions: [
          { label: 'Photograph the orange layer', hint: 'Tilt the viewfinder to include the orange patch and the gray soil around it.', activity: photoActivity('tilt', -14), pose: 'reach' },
          { label: 'Line up the core tube', hint: 'Set the tube upright so it keeps the layers in order.', activity: { kind: 'adjust', scale: { label: 'Tube angle', initial: 21, min: -28, max: 28, lower: -3, upper: 3, unit: '°' }, success: 'Tube upright. Both layers can enter in order.' }, pose: 'deploy' },
          { label: 'Drive the core tube', hint: 'Strike the tube until it reaches the depth mark. Pull it straight back out to preserve the layers.', activity: { kind: 'press', control: 'Strike the tube', count: 4, progress: 'Core depth' }, pose: 'scoop' },
          { label: 'Pack the layered core', hint: 'Cap the separate tubes and match each one to the depth it sampled.', pose: 'reach', activity: { kind: 'pair', items: [['Upper tube', 'Surface layer'], ['Lower tube', 'Deeper layer']], retry: 'The upper tube reached the surface. The lower tube went deeper.' } },
        ], report: 'The orange material contains tiny glass beads from ancient volcanic eruptions. The core kept that layer in order.' },
      { name: 'Goodwill Rock', title: 'Collect the last Apollo sample', approach: 'Return to the area near Challenger. At the end of the final moonwalk, the crew chose a rock to share with people on Earth.', tool: 'Inspect the Goodwill Rock',
        x: -9, z: 8, reach: 2.1, actions: [
          { label: 'Bag the Goodwill Rock', hint: 'Choose the dark basalt beside the marker. Houston will log it as sample 70017.', activity: { kind: 'choice', options: [{ label: 'Dark basalt beside the marker' }, { label: 'Orange soil from Shorty Crater', error: 'The orange soil is a separate sample. Look beside the marker.' }, { label: 'Pale rock on the rim', error: 'Look for the dark basalt selected near the lander.' }] }, pose: 'scoop' },
          { label: 'Send the dedication to Houston', hint: 'Call Houston, name the sample and relay why the crew is bringing it home.', activity: { kind: 'sequence', order: ['Call Houston', 'Identify sample 70017', 'Send the Goodwill dedication'], retry: 'Open the radio call first. Identify the sample so Houston can log the dedication.' }, pose: 'reach' },
        ], report: 'That was Apollo’s final surface sample. As Cernan, make your last footprints on the way back to Challenger.' },
    ],
  },
} satisfies Record<ExpeditionNumber, Expedition>
