export type Scope = 'space' | 'signal' | 'ground' | 'tool'
type Base = { instruction: string; note: string }
export type Probe = Base & { type:'probe'; items: { label:string; value:string; needle:number; select?:true }[] }
export type Keys = Base & { type:'keys'; program:string[] }
export type Sequence = Base & { type:'sequence'; steps:string[]; layout:number[] }
type Position = readonly [number,number]
export type Slot = { item:string; socket:string; mark:string }
export type Route = Base & { type:'route'; slots:Slot[]; layout:number[]; variant:'lead'|'gear' }
export type Align = Base & {
  type:'align'; target:Position; start:Position; axes:PositionNames; scope:Scope; tolerance:number; steady?:number
}
type PositionNames = readonly [string,string]
export type Trace = Base & {
  type:'trace'; start:number; finish:number; checkpoint:number; links:[number,number][]; labels:Record<number,string>; blocked:number[]
  terrain?:true
}
export type Seal = Base & { type:'seal'; rings:{ label:string; start:number; stop:number; tint:string }[]; check:string }
export type Wave = Base & { type:'wave'; start:Position; target:Position; labels:PositionNames }
export type Sort = Base & { type:'sort'; bins:string[]; pieces:{ name:string; bin:number }[] }
export type Exercise = Probe | Keys | Sequence | Route | Align | Trace | Seal | Wave | Sort

const probe = (instruction:string,note:string,items:Probe['items']): Probe => ({type:'probe',instruction,note,items})
const keys = (instruction:string,note:string,program:string[]): Keys => ({type:'keys',instruction,note,program})
const sequence = (instruction:string,note:string,steps:string[],layout:number[]): Sequence =>
  ({type:'sequence',instruction,note,steps,layout})
const route = (variant:Route['variant'],instruction:string,note:string,slots:Slot[],layout:number[]): Route =>
  ({type:'route',variant,instruction,note,slots,layout})
const align = (scope:Scope,instruction:string,note:string,axes:PositionNames,start:Position,target:Position,tolerance=8,steady?:number): Align =>
  ({type:'align',scope,instruction,note,axes,start,target,tolerance,steady})

const trace = (instruction:string,note:string,start:number,finish:number,checkpoint:number,links:Trace['links'],labels:Trace['labels'],blocked:number[]):Trace =>
  ({type:'trace',instruction,note,start,finish,checkpoint,links,labels,blocked})
const seal = (instruction:string,note:string,rings:Seal['rings'],check:string):Seal => ({type:'seal',instruction,note,rings,check})
const wave = (instruction:string,note:string,start:Position,target:Position,labels:PositionNames):Wave => ({type:'wave',instruction,note,start,target,labels})
const sort = (instruction:string,note:string,bins:Sort['bins'],pieces:Sort['pieces']):Sort => ({type:'sort',instruction,note,bins,pieces})

export const exercises = {
  'eagle-alarm': probe('Houston says guidance is still running. Select the overloaded computer readout, then fly Eagle.',
    'The computer reported excess work. Controllers checked that critical guidance was still operating.',[
      {label:'PROGRAM ALARM',value:'1202',needle:83,select:true},
      {label:'LANDING RADAR',value:'TRACK',needle:55},
      {label:'ATTITUDE CONTROL',value:'ACTIVE',needle:62},
    ]),
  batteries: probe('Check both backup batteries. Select the channels in the marked 24–32 V band.',
    'The onboard batteries could carry the spacecraft’s electrical load when its fuel cells disconnected.',[
      {label:'ENTRY BAT A',value:'29 V',needle:67,select:true},{label:'PAD SUPPLY',value:'0 V',needle:6},
      {label:'ENTRY BAT B',value:'28 V',needle:63,select:true},{label:'FUEL CELL TEST',value:'22 V',needle:43},
    ]),
  powerreport: route('lead','Connect the three restored signals to the matching telemetry inputs.',
    'SCE AUX restored usable readings. The fuel cells needed their own reset.',[
      {item:'Bus voltage',socket:'VOLT input',mark:'V'},{item:'Fuel cell load',socket:'AMP input',mark:'A'},{item:'Guidance',socket:'NAV input',mark:'G'},
    ],[1,2,0]),
  orbit: wave('Match the gyroscope’s learned reference to the fixed trace. Turn the two reference dials until they overlap.',
    'An inertial platform provides a reference for the spacecraft’s orientation.',[31,18],[61,72],['Reference height','Reference offset']),
  guidance: sequence('Build the checkout call in flight order.',
    'Houston needs the reference status before the crew clears the next maneuver.',
    ['Identify Yankee Clipper','Report reference stable','Request go for next burn'],[2,0,1]),
  pressure: probe('Tap the two oxygen tank gauges that need attention. Steady cabin pressure buys the crew time.',
    'The two oxygen tanks supplied the fuel cells needed for both electricity and water.',[
      {label:'CABIN',value:'PRESSURE STABLE',needle:65},
      {label:'O₂ TANK 2',value:'EMPTY',needle:3,select:true},
      {label:'ENTRY BAT',value:'STANDBY',needle:52},
      {label:'O₂ TANK 1',value:'FALLING',needle:21,select:true},
    ]),
  lifeline: trace('Trace the call from the headset through the cabin relay to Aquarius. Avoid the failed bus.',
    'The other spacecraft became the lifeboat. Mission Control helped coordinate power-up.',
    0,11,6,[[0,1],[0,4],[1,5],[4,5],[1,2],[2,6],[5,6],[5,9],[6,7],[6,10],[10,11],[7,11]],
    {0:'Headset',6:'Cabin relay',11:'Aquarius'},[5]),
  transfer: seal('Turn the two hatch collars until their marks meet the agreement marks. Then release the hatch.',
    'The command and lunar modules met at a narrow docking tunnel. The crew passed through one person at a time.',
    [{label:'Outer lock',start:1,stop:5,tint:'#b7dfe0'},{label:'Inner handle',start:6,stop:3,tint:'#e8b981'}],'Release tunnel hatch'),
  voyage: align('signal','Bring the fan and return flow into the operating band.',
    'The fan sends cabin air through the filter so it can remove carbon dioxide.',
    ['Fan speed','Return flow'],[24,71],[61,45],9),
  filter: route('gear','Seat the square spare cartridge and support the bag with the cardboard arch.',
    'A square Odyssey filter needed an adapter to work with the round Aquarius connection.',[
      {item:'Square cartridge',socket:'Filter seat',mark:'▣'},{item:'Cardboard arch',socket:'Over the cartridge',mark:'∩'},
    ],[1,0]),
  bag: seal('Move the sealing bands into the marked positions before closing the air path.',
    'Air must pass through the filter medium. Gaps let cabin air bypass it.',
    [{label:'Bag edge',start:2,stop:6,tint:'#e9c789'},{label:'Tape seam',start:6,stop:1,tint:'#9ed4c6'}],'Seal the adapter'),
  hose: route('lead','Connect both ends of the hose to complete the air path.',
    'The crew used a suit hose to pull cabin air through the modified filter.',[
      {item:'Intake end',socket:'Bag opening',mark:'IN'},{item:'Return end',socket:'Cabin air port',mark:'OUT'},
    ],[1,0]),
  mount: wave('The dashed line is routed cabin air. Adjust flow and test phase until the live trace matches it.',
    'A stable airflow reading checks that the improvised filter has a sealed path.',[65,22],[40,60],['Airflow','Test phase']),
  horizon: align('space','Set yaw and pitch to line up Earth’s horizon with the sighting mark.',
    'A visual sighting let the crew save electrical power while preparing a correction.',
    ['Yaw','Pitch'],[69,66],[35,46],7),
  burn: align('signal','Balance engine output and attitude trim. Keep the reading in the band to finish the correction.',
    'The Lunar Module descent engine helped correct the course back toward Earth.',
    ['Engine output','Attitude trim'],[33,75],[56,52],9,1.65),
  entryGo: sequence('Build the check-in call for reentry.',
    'Odyssey’s batteries, heat shield and parachutes were needed for the return.',
    ['Count all three crew','Confirm entry power','Report entry ready'],[1,2,0]),
  'abort-contact': probe('Compare the untouched switch with the incorrect ABORT input. Mark both readings.',
    'The faulty switch contact made the computer see an abort command before descent.',[
      {label:'ABORT SWITCH',value:'AT REST',needle:13,select:true},
      {label:'RADAR ALTITUDE',value:'STANDBY',needle:51},
      {label:'GUIDANCE INPUT',value:'ABORT',needle:86,select:true},
      {label:'MANUAL THROTTLE',value:'IDLE',needle:19},
    ]),
  'dsky-verb': keys('Enter the first line from Houston on the display and keyboard unit.',
    'The teaching entry shows how Verb and Noun tell the Apollo Guidance Computer what to do and where to do it.',
    ['VERB','2','1','NOUN','0','1','ENTER']),
  'dsky-confirm': keys('Load the second training entry. Read the procedure strip before using the keys.',
    'The historical workaround had several parts. This line represents the return to descent guidance.',
    ['VERB','3','7','ENTER','6','3','ENTER']),
  'align-target': align('ground','Move the landing reticle into the clear patch beside the craters.',
    'The landing point designator helped the commander identify the spot indicated by the computer.',
    ['Crossrange','Downrange'],[24,33],[69,63],9),
  met: sort('Put the gear in the compartment where it belongs. Secure the cart when both trays are packed.',
    'The two-wheeled MET carried survey gear, cameras, and tools for collecting samples.',
    ['Sampling tray','Survey tray'],[{name:'Hasselblad camera',bin:1},{name:'Drive tube',bin:0},{name:'Traverse map',bin:1},{name:'Sample bag',bin:0}]),
  core: align('tool','Straighten the tube, then seat it inside the soil target.',
    'A core tube preserves the order of soil layers. The upper and lower material can record different impacts.',
    ['Tube tilt','Insertion'],[22,29],[52,72],8,1),
  saddleRock: align('ground','Line the hammer up with the exposed edge beside the marker. Keep the tool steady to chip a sample.',
    'Saddle Rock is material thrown out during the impact that formed Cone Crater.',
    ['Across the face','Tool height'],[75,71],[36,48],9,1),
  turnback: sequence('Assemble the turnaround call for Houston.',
    'The team used its remaining time and suit reserves to decide when to return.',
    ['Identify Saddle Rock','Report the sample secured','Call the return to Antares'],[2,0,1]),
  returnAntares: sort('Sort the labeled samples and the used tools into their return containers.',
    'Preserving a sample tag lets researchers link the rock or soil to a specific stop.',
    ['Sample hold','Tool rack'],[{name:'Core tube · capped',bin:0},{name:'Saddle Rock pouch',bin:0},{name:'Sampling hammer',bin:1},{name:'Camera',bin:1}]),
  gauge: probe('Identify the two Battery 2 readouts stuck at zero. Compare them with the charge indicator.',
    'Apollo 15 could still drive. Battery 2’s volt/amp meter failed while both batteries supplied power.',[
      {label:'BATT 1 VOLTS',value:'36 V',needle:69},
      {label:'BATT 2 AMPS',value:'0 A',needle:0,select:true},
      {label:'BATT 2 CHARGE',value:'105 Ah',needle:72},
      {label:'BATT 2 VOLTS',value:'0 V',needle:0,select:true},
    ]),
  elbowSample: align('ground','Center the camera on the exposed basalt before collecting it.',
    'The photograph records where the rock sat. The numbered bag keeps that context with the sample.',
    ['Camera left / right','Camera up / down'],[27,27],[65,51],8),
  loadLrv: seal('Bring both ratchet marks around to the witness lines before locking the sample rack.',
    'The sample should ride in the rear rack, clear of the crew seats and controls.',
    [{label:'Port strap',start:6,stop:2,tint:'#c4e2a3'},{label:'Starboard strap',start:0,stop:3,tint:'#e4b393'}],'Lock cargo rack'),
  cabinAttitude: probe('Read the three axes. Select the one that tells you which side of the cabin sits low.',
    'The Lunar Module could rest safely on this slope. The sideways lean made sleeping awkward.',[
      {label:'PITCH',value:'1° NOSE DOWN',needle:49},
      {label:'ROLL',value:'7° RIGHT LOW',needle:70,select:true},
      {label:'YAW',value:'HEADING STEADY',needle:50},
    ]),
  cabinPressure: wave('Match the pressure-test trace to the reference before recording a stable cabin.',
    'A steady cabin atmosphere is a sign the pressure hull and seals are doing their job.',[15,73],[46,35],['Regulator','Return flow']),
  cabinLockers: sort('Place the bags where they will stay put on the sloping deck.',
    'Keeping the aisle clear made it easier to move around the small cabin.',
    ['Hard restraint','Soft stowage'],[{name:'Sample container',bin:0},{name:'Spare webbing',bin:1},{name:'Tool caddy',bin:0},{name:'Hammock bag',bin:1}]),
  cabinRest: route('gear','Clip each hammock end into its cabin fitting.',
    'Two hammocks fit inside Antares. The astronauts could rest without lying on the tilted floor.',[
      {item:'High strap',socket:'Upper clip',mark:'H'},{item:'Low strap',socket:'Lower clip',mark:'L'},
    ],[1,0]),
  secondary: wave('Compare the backup output to the measured reference. Match the oscillation before recording it.',
    'The backup steering channel made Casper shake and delayed the landing.',[22,72],[74,28],['Sweep gain','Signal phase']),
  primary: align('signal','Bring the primary channel trace into the steady band and compare it with the backup.',
    'Engineers needed to know whether the primary steering channel was affected too.',
    ['Yaw trim','Test gain'],[78,78],[47,47],8),
  go: trace('Follow the telemetry link through Mission Control before forwarding Houston’s clearance to Orion.',
    'Controllers evaluated the backup channel while Casper and Orion stayed in lunar orbit.',
    8,3,5,[[8,4],[4,0],[4,5],[5,1],[5,9],[9,10],[1,2],[2,3],[10,11],[7,11],[3,7]],
    {8:'Casper',5:'Houston link',3:'Orion'},[0,10]),
  ready: sequence('Call in both required checks, then send the ready report.',
    'Young and Duke prepared Orion again after several extra hours in orbit.',
    ['Cast a look at the landing site','Confirm Duke at his station','Report descent ready'],[2,0,1]),
  path: align('ground','Move the landing reticle off the crater and onto the clear patch.',
    'The crew adjusted the final approach to avoid rough ground at Descartes.',
    ['Crossrange trim','Downrange trim'],[25,61],[72,41],8),
  descent: align('signal','Keep descent rate and drift within the marked limits until the contact light is ready.',
    'It takes a low descent rate and little sideways drift to settle safely on the gear.',
    ['Descent rate','Sideways drift'],[75,23],[46,56],8,1.7),
} satisfies Record<string,Exercise>

export function exerciseFor(id:string): Exercise | undefined {
  return (exercises as Record<string,Exercise>)[id]
}

export function inTarget(exercise: Align, position:Position) {
  return Math.abs(position[0]-exercise.target[0])<=exercise.tolerance && Math.abs(position[1]-exercise.target[1])<=exercise.tolerance
}
