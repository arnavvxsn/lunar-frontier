import type { EventId } from './catalog'

type Photo = { file:string; title:string; caption:string; source:string; id?:string }
const fra='https://www.nasa.gov/history/50-years-ago-apollo-14-lands-at-fra-mauro/'
const desc='https://www.nasa.gov/history/apollo-16-on-the-moon-at-descartes/'
const recovery='https://www.nasa.gov/history/apollo-13-crew-returns-safely-to-earth/'
const hadley='https://www.nasa.gov/specials/apollo50th/photos.html'
const album = {
  eagle: {
    photos:[
      {file:'eagle.jpg',title:'Down the ladder',caption:'Neil Armstrong photographed Buzz Aldrin climbing out of Eagle at Tranquility Base.',source:'https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/a11_h_40_5868.html',id:'AS11-40-5868'},
      {file:'archive/aldrin.jpg',title:'On the Moon',caption:'Look closely at Aldrin’s visor. It reflects Armstrong, the photographer, and part of the lunar module.',source:'https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/a11_h_40_5903.html',id:'AS11-40-5903'},
    ],
  },
  lightning: {
    checkpoint:1,
    photos:[
      {file:'lightning.jpg',title:'Lightning at Pad 39A',caption:'This ground camera caught the first flash. Apollo 12 was already climbing when the strike disrupted capsule telemetry.',source:'https://science.nasa.gov/resource/lightning-strikes-twice/'},
      {file:'archive/survey.jpg',title:'They made it to the Moon',caption:'Pete Conrad examined Surveyor 3 during Apollo 12’s later moonwalk. Intrepid is visible above and behind the probe.',source:'https://www.nasa.gov/image-article/astronauts-pay-visit-surveyor-3/',id:'AS12-48-7134'},
    ],
  },
  lifeboat: {
    checkpoint:2,
    photos:[
      {file:'lifeboat.jpg',title:'The real adapter',caption:'The crew photographed their work with a canister, bag, tape, and suit hose aboard Aquarius.',source:'https://www.nasa.gov/history/houston-weve-had-a-problem/',id:'AS13-62-9004'},
      {file:'archive/odyssey.jpg',title:'Odyssey under parachutes',caption:'Three main parachutes carried Odyssey toward the Pacific on April 17, 1970.',source:recovery,id:'S70-35652'},
      {file:'archive/recovered.jpg',title:'All three home',caption:'Fred Haise, Jack Swigert, and Jim Lovell aboard USS Iwo Jima after recovery.',source:recovery,id:'S70-35629'},
    ],
  },
  abort: {
    checkpoint:2,
    photos:[
      {file:'abort.jpg',title:'Antares before descent',caption:'Stuart Roosa’s view of Antares after undocking, before Shepard and Mitchell set out for Fra Mauro.',source:fra,id:'AS14-74-10205'},
      {file:'archive/antares-window.jpg',title:'Fra Mauro through the window',caption:'The crew photographed the terrain from Antares after landing.',source:fra,id:'AS14-65-9209'},
    ],
  },
  slope: {
    checkpoint:0,
    photos:[
      {file:'archive/antares-window.jpg',title:'The view from the tilted cabin',caption:'Antares came to rest on a slope. This is a photograph through one of its windows after touchdown.',source:fra,id:'AS14-65-9209'},
      {file:'slope.jpg',title:'Looking back at Antares',caption:'The astronauts photographed their lunar module from the experiment site during their first moonwalk.',source:fra,id:'AS14-67-9367'},
    ],
  },
  cone: {
    checkpoint:1,
    photos:[
      {file:'cone.jpg',title:'The real Saddle Rock',caption:'A hammer, sample container, and Edgar Mitchell’s shadow appear beside the place where the crew chipped a sample.',source:fra,id:'AS14-68-9453'},
      {file:'archive/met.jpg',title:'On the Fra Mauro traverse',caption:'Alan Shepard pulls the two-wheeled equipment cart uphill during the second moonwalk.',source:fra,id:'AS14-68-9422'},
    ],
  },
  rover: {
    checkpoint:1,
    photos:[
      {file:'rover.jpg',title:'The rover at Hadley',caption:'David Scott photographed Jim Irwin working beside the rover during their first moonwalk.',source:'https://science.nasa.gov/resource/apollo-15-on-the-moon/',id:'AS15-86-11603'},
      {file:'archive/hadley.jpg',title:'Back beside Falcon',caption:'Jim Irwin salutes beside the flag. Falcon and the rover sit behind him, with Hadley Delta in the distance.',source:hadley,id:'AS15-88-11866'},
    ],
  },
  orion: {
    checkpoint:1,
    photos:[
      {file:'archive/casper.jpg',title:'Casper seen from Orion',caption:'The crew photographed Casper after undocking. Orion’s departure for the surface came after the steering investigation.',source:desc,id:'AS16-113-18294'},
      {file:'archive/descartes.jpg',title:'First photograph from Descartes',caption:'John Young took this photograph from Orion after he and Charlie Duke reached the Moon’s surface.',source:desc,id:'AS16-113-18296'},
    ],
  },
} satisfies Record<EventId,{checkpoint?:number;photos:Photo[]}>

export const archiveFor = (id:EventId):{checkpoint?:number;photos:Photo[]} => album[id]
