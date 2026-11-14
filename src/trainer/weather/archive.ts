export type WeatherId = 'gannon' | 'september' | 'march91' | 'apollo'
export type SolarRecord = { time: string; instrument: string; url: string; id: string }

export const weatherArchive = {
  gannon: {
    title: 'Gannon Storm', date: 'May 2024', era: 'NASA DONKI', brief: 'Ride out a solar particle alert during the most active days of the May 2024 storms.',
    source: 'https://ccmc.gsfc.nasa.gov/storms/may2024/',
    window: ['2024-05-08', '2024-05-15'], recordId: '2024-05-10T13:35:00-SEP-001',
    fallback: { time: '2024-05-10T13:35Z', instrument: 'GOES-P: SEISS >10 MeV', url: 'https://ccmc.gsfc.nasa.gov/DONKI/view/SEP/30677/-1', id: '2024-05-10T13:35:00-SEP-001' },
    alertShift: 3, power: 62, oxygen: 64, stormPower: -11, exposure: 0,
  },
  september: {
    title: 'September Particle Storm', date: 'September 2017', era: 'NASA DONKI', brief: 'A fast-moving alert closes the fieldwork window before the greenhouse shift.',
    source: 'https://ccmc.gsfc.nasa.gov/DONKI/view/SEP/13104/-1',
    window: ['2017-09-04', '2017-09-12'], recordId: '2017-09-10T16:45:00-SEP-001',
    fallback: { time: '2017-09-10T16:45Z', instrument: 'GOES13: SEM/EPS >10 MeV', url: 'https://ccmc.gsfc.nasa.gov/DONKI/view/SEP/13104/-1', id: '2017-09-10T16:45:00-SEP-001' },
    alertShift: 2, power: 59, oxygen: 68, stormPower: -15, exposure: 10,
  },
  march91: {
    title: 'March ’91 Proton Event', date: 'March 1991', era: 'NASA historical archive',
    brief: 'Replay a solar proton event from the GOES archive with tight air reserves and a later alert.',
    source: 'https://science.nasa.gov/wp-content/uploads/2023/04/4_Solar_Energetic_Particle_Radiation_Hazard_TylkTAGGED.pdf',
    evidence: 'Historical GOES plot · protons above 30 MeV',
    alertShift: 4, power: 64, oxygen: 62, stormPower: -13, exposure: 8,
  },
  apollo: {
    title: 'Between Apollo Missions', date: 'August 1972', era: 'NASA historical archive',
    brief: 'Train against the energetic particle storm that hit between Apollo 16 and Apollo 17.',
    source: 'https://science.nasa.gov/science-research/heliophysics/how-nasa-will-protect-astronauts-from-space-radiation-at-the-moon/',
    evidence: 'NASA historical account · August 1972 solar energetic particle event',
    alertShift: 2, power: 66, oxygen: 70, stormPower: -15, exposure: 15,
  },
} as const

type DonkiEvent = { sepID?: unknown; eventTime?: unknown; instruments?: { displayName?: unknown }[]; link?: unknown }

export function apiUrl(start: string, end: string) {
  return `https://ccmc.gsfc.nasa.gov/DONKI-API/get/SEP?startDate=${start}&endDate=${end}`
}

export async function loadDonkiRecord(id: WeatherId, signal: AbortSignal): Promise<SolarRecord | null> {
  const entry = weatherArchive[id]
  if (!('window' in entry)) return null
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
  return 'fallback' in entry ? entry.fallback : null
}

export function eventTime(time: string) {
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', hour12: false, timeZone: 'UTC' })
    .format(new Date(time)) + ' UTC'
}
