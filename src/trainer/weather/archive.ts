export type WeatherId = 'carrington' | 'apollo' | 'quebec' | 'march91' | 'halloween' | 'stereo' | 'september' | 'crossworld' | 'gannon'
export type SolarRecord = { time: string; instrument: string; url: string; id: string }

type ArchiveEntry = {
  title: string; date: string; era: string; brief: string; history: string; source: string; evidence?: string
  window?: readonly [string, string]; recordId?: string; fallback?: SolarRecord
  alertShift: number; power: number; oxygen: number; stormPower: number; exposure: number; seconds: number; radioCost: number
}

export const weatherArchive: Record<WeatherId, ArchiveEntry> = {
  carrington: {
    title: 'The Carrington Event', date: 'September 1859', era: 'NASA historical archive',
    brief: 'An extreme what-if drill. Bank enough power before the storm and leave a reserve for a disrupted Earth link.',
    history: 'Auroras spread to unusually low latitudes, and electrical currents disrupted telegraph networks on Earth.',
    evidence: 'Historical accounts · telegraph disruption and low-latitude auroras',
    source: 'https://science.nasa.gov/sun/facts/',
    alertShift: 3, power: 68, oxygen: 69, stormPower: -19, exposure: 17, seconds: 58, radioCost: 6,
  },
  apollo: {
    title: 'Between Apollo Missions', date: 'August 1972', era: 'NASA historical archive',
    brief: 'Train against the energetic particle storm that hit between Apollo 16 and Apollo 17.',
    source: 'https://science.nasa.gov/science-research/heliophysics/how-nasa-will-protect-astronauts-from-space-radiation-at-the-moon/',
    evidence: 'NASA historical account · August 1972 solar energetic particle event',
    seconds: 60, radioCost: 0, history: 'A major solar particle event came between Apollo 16 and 17, while both crews were safely on Earth.',
    alertShift: 2, power: 66, oxygen: 70, stormPower: -15, exposure: 15,
  },
  quebec: {
    title: 'The Québec Blackout', date: 'March 1989', era: 'NASA historical archive',
    brief: 'A lunar power-grid drill inspired by Earth’s blackout. Restore life support without exhausting your battery.',
    history: 'On March 13, a geomagnetic storm induced currents that shut down the Hydro-Québec grid. About six million people lost power for nine hours.',
    evidence: 'Earth geomagnetic storm · Hydro-Québec grid collapse',
    source: 'https://sdo.gsfc.nasa.gov/mission/spaceweather/sources.php',
    alertShift: 2, power: 70, oxygen: 72, stormPower: -22, exposure: 8, seconds: 60, radioCost: 4,
  },
  march91: {
    title: 'March ’91 Proton Event', date: 'March 1991', era: 'NASA historical archive',
    brief: 'Replay a solar proton event from the GOES archive with tight air reserves and a later alert.',
    source: 'https://science.nasa.gov/wp-content/uploads/2023/04/4_Solar_Energetic_Particle_Radiation_Hazard_TylkTAGGED.pdf',
    evidence: 'Historical GOES plot · protons above 30 MeV',
    seconds: 64, radioCost: 0, history: 'GOES recorded one of the most intense solar proton events in NOAA’s record.',
    alertShift: 4, power: 64, oxygen: 62, stormPower: -13, exposure: 8,
  },
  halloween: {
    title: 'The Halloween Storms', date: 'October–November 2003', era: 'NASA historical archive',
    brief: 'Successive eruptions leave a shorter warning and put an extra load on the Earth link.',
    history: 'Several eruptions followed in quick succession. Astronauts on the space station moved to a better-shielded module.',
    evidence: 'NASA spacecraft reports · successive solar eruptions',
    source: 'https://ntrs.nasa.gov/api/citations/20200008611/downloads/20200008611.pdf',
    alertShift: 2, power: 65, oxygen: 72, stormPower: -17, exposure: 13, seconds: 58, radioCost: 5,
  },
  stereo: {
    title: 'The Storm That Missed', date: 'July 2012', era: 'NASA STEREO archive',
    brief: 'Replay a what-if where the 2012 near miss heads toward the Moon. Your early shelter window is exceptionally short.',
    history: 'The eruption crossed Earth’s orbit without hitting Earth. NASA’s STEREO-A spacecraft was in its path.',
    evidence: 'STEREO-A · solar eruption observed away from Earth',
    source: 'https://science.nasa.gov/science-research/planetary-science/23jul_superstorm/',
    alertShift: 2, power: 68, oxygen: 70, stormPower: -18, exposure: 15, seconds: 50, radioCost: 3,
  },
  september: {
    title: 'September Particle Storm', date: 'September 2017', era: 'NASA DONKI', brief: 'A fast-moving alert closes the fieldwork window before the greenhouse shift.',
    source: 'https://ccmc.gsfc.nasa.gov/DONKI/view/SEP/13104/-1',
    window: ['2017-09-04', '2017-09-12'], recordId: '2017-09-10T16:45:00-SEP-001',
    fallback: { time: '2017-09-10T16:45Z', instrument: 'GOES13: SEM/EPS >10 MeV', url: 'https://ccmc.gsfc.nasa.gov/DONKI/view/SEP/13104/-1', id: '2017-09-10T16:45:00-SEP-001' },
    seconds: 52, radioCost: 0, history: 'GOES detected energetic protons on September 10. Its measurements were taken near Earth.',
    alertShift: 2, power: 59, oxygen: 68, stormPower: -15, exposure: 10,
  },
  crossworld: {
    title: 'One Storm, Three Worlds', date: 'October 2021', era: 'NASA DONKI',
    brief: 'A wide-reaching particle event arrives late in the run. Save air and keep the shelter powered for the final alert.',
    history: 'Instruments detected particles from this eruption at Earth, the Moon, and Mars. NASA’s Lunar Reconnaissance Orbiter took measurements from lunar orbit.',
    evidence: 'International observations · Earth, Moon and Mars',
    source: 'https://www.esa.int/articles/giant-solar-eruption-felt-on-earth-moon-and-mars',
    window: ['2021-10-28', '2021-10-30'], recordId: '2021-10-28T16:35:00-SEP-001',
    fallback: { time: '2021-10-28T16:35Z', instrument: 'GOES-P: SEISS >100 MeV', url: 'https://ccmc.gsfc.nasa.gov/DONKI/view/SEP/18101/-1', id: '2021-10-28T16:35:00-SEP-001' },
    alertShift: 4, power: 68, oxygen: 67, stormPower: -14, exposure: 10, seconds: 68, radioCost: 0,
  },
  gannon: {
    title: 'Gannon Storm', date: 'May 2024', era: 'NASA DONKI', brief: 'Ride out a solar particle alert during the most active days of the May 2024 storms.',
    source: 'https://ccmc.gsfc.nasa.gov/storms/may2024/',
    window: ['2024-05-08', '2024-05-15'], recordId: '2024-05-10T13:35:00-SEP-001',
    fallback: { time: '2024-05-10T13:35Z', instrument: 'GOES-P: SEISS >10 MeV', url: 'https://ccmc.gsfc.nasa.gov/DONKI/view/SEP/30677/-1', id: '2024-05-10T13:35:00-SEP-001' },
    seconds: 76, radioCost: 0, history: 'Multiple solar eruptions reached Earth in May 2024. The GOES particle observation is one part of that wider storm.',
    alertShift: 3, power: 62, oxygen: 64, stormPower: -11, exposure: 0,
  },
}

type DonkiEvent = { sepID?: unknown; eventTime?: unknown; instruments?: { displayName?: unknown }[]; link?: unknown }

export function apiUrl(start: string, end: string) {
  return `https://ccmc.gsfc.nasa.gov/DONKI-API/get/SEP?startDate=${start}&endDate=${end}`
}

export async function loadDonkiRecord(id: WeatherId, signal: AbortSignal): Promise<SolarRecord | null> {
  const entry = weatherArchive[id]
  if (!entry.window || !entry.fallback || !entry.recordId) return null
  const response = await fetch(apiUrl(entry.window[0], entry.window[1]), { signal })
  if (!response.ok) throw new Error('NASA DONKI record unavailable')
  const records: unknown = await response.json()
  if (!Array.isArray(records)) throw new Error('Invalid NASA DONKI response')
  const record = (records as DonkiEvent[]).find(item => item?.sepID === entry.recordId)
  if (typeof record?.eventTime !== 'string' || !Number.isFinite(Date.parse(record.eventTime))) throw new Error('Missing DONKI event')
  const instrument = Array.isArray(record.instruments) ? record.instruments.map(item => item?.displayName).find(name =>
    typeof name === 'string' && /^GOES/i.test(name)) : null
  if (typeof instrument !== 'string') throw new Error('Missing GOES instrument')
  return { time: record.eventTime, instrument, url: entry.fallback.url, id: entry.recordId }
}

export function archiveRecord(id: WeatherId): SolarRecord | null {
  const entry = weatherArchive[id]
  return entry.fallback ?? null
}

export function eventTime(time: string) {
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', hour12: false, timeZone: 'UTC' })
    .format(new Date(time)) + ' UTC'
}
