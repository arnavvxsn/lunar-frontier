import type { ChapterId } from './types'
import { apolloSource } from '../apollo/flight'

export type EventId = 'eagle' | ChapterId

export const campaignCatalog: {
  id: EventId; title: string; mission: string; date: string; color: string; actor: string; preview: string; source: string; photoSource: string
}[] = [
  { id:'eagle', title:'The 1202 Alarm', mission:'Apollo 11', date:'July 1969', color:'#d8bea2', actor:'Neil Armstrong',
    preview:'Check in with Buzz Aldrin, listen to Houston’s call on the computer alarm, and fly Eagle past the boulder field into Tranquility Base, then take the first steps and collect the emergency sample.',
    source:apolloSource, photoSource:'https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/a11_h_40_5868.html' },
  { id:'lightning', title:'Lightning at Launch', mission:'Apollo 12', date:'November 1969', color:'#82bedf', actor:'Alan Bean',
    preview:'Ride Saturn V through two lightning strikes. Restore telemetry and bring the fuel cells back while the rocket keeps climbing.',
    source:'https://sma.nasa.gov/SignificantIncidents/assets/a12_missionreport.pdf', photoSource:'https://science.nasa.gov/resource/lightning-strikes-twice/' },
  { id:'lifeboat', title:'Three Seats Home', mission:'Apollo 13', date:'April 1970', color:'#edaf7b', actor:'Jim Lovell',
    preview:'Move the three-person crew from Odyssey into Aquarius. Save battery power, build a carbon-dioxide filter adapter, and set up the return to Earth.',
    source:'https://sma.nasa.gov/SignificantIncidents/assets/apollo-13-mission-report.pdf', photoSource:'https://www.nasa.gov/history/houston-weve-had-a-problem/' },
  { id:'abort', title:'The False Abort Signal', mission:'Apollo 14', date:'February 1971', color:'#f1ac80', actor:'Edgar Mitchell',
    preview:'In Antares, check an abort signal with Shepard and Houston. Use the guidance computer and recover the radar before landing.',
    source:'https://www.nasa.gov/wp-content/uploads/static/history/alsj/a14/A14_MissionReport.pdf', photoSource:'https://www.nasa.gov/history/50-years-ago-apollo-14-lands-at-fra-mauro/' },
  { id:'slope', title:'The Sloped Landing Site', mission:'Apollo 14', date:'February 1971', color:'#e7be89', actor:'Alan Shepard',
    preview:'Antares has touched down on a seven-degree slope. Check the cabin, secure the gear, and rig the hammocks between moonwalks.',
    source:'https://www.nasa.gov/history/50-years-ago-apollo-14-lands-at-fra-mauro/', photoSource:'https://www.nasa.gov/history/50-years-ago-apollo-14-lands-at-fra-mauro/' },
  { id:'cone', title:'Cone Crater Traverse', mission:'Apollo 14', date:'February 1971', color:'#bcd9be', actor:'Alan Shepard',
    preview:'Climb the rolling terrain of Fra Mauro with Edgar Mitchell, sample Saddle Rock, and get back to Antares before suit reserves run low.',
    source:'https://svs.gsfc.nasa.gov/4883', photoSource:'https://www.nasa.gov/history/50-years-ago-apollo-14-lands-at-fra-mauro/' },
  { id:'rover', title:'Rear Steering Only', mission:'Apollo 15', date:'July 1971', color:'#ddcd91', actor:'David Scott',
    preview:'Check the rover with Jim Irwin, steer with the rear wheels across Hadley, and bring back a sample without stranding the crew.',
    source:'https://history.nasa.gov/wp-content/uploads/static/history/alsj/WOTM/WOTM-LRVPerformance.html', photoSource:'https://science.nasa.gov/resource/apollo-15-on-the-moon/' },
  { id:'orion', title:'The Delayed Landing', mission:'Apollo 16', date:'April 1972', color:'#b2cae8', actor:'Ken Mattingly',
    preview:'Investigate the backup engine steering aboard Casper, then switch to John Young after Houston clears Orion for Descartes.',
    source:'https://www.nasa.gov/history/apollo-16-on-the-moon-at-descartes/', photoSource:'https://www.nasa.gov/history/apollo-16-on-the-moon-at-descartes/' },
]
