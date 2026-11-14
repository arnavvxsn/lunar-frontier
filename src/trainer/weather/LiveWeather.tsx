import { useEffect, useState } from 'react'
import { Radio } from 'lucide-react'

const feed = 'https://services.swpc.noaa.gov/json/goes/primary/integral-protons-6-hour.json'
const source = 'https://www.spaceweather.gov/products/goes-proton-flux'
type Proton = { time: number; flux: number; satellite: number }

export default function LiveWeather() {
  const [now, setNow] = useState(Date.now)
  const [reading, setReading] = useState<Proton | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let current: AbortController | undefined
    let killed = false
    async function poll() {
      current?.abort()
      current = new AbortController()
      const signal = current.signal
      const timer = window.setTimeout(() => current?.abort(), 6500)
      try {
        const response = await fetch(feed, { signal })
        if (!response.ok) throw new Error('Station feed unavailable')
        const data: unknown = await response.json()
        if (!Array.isArray(data)) throw new Error('Invalid station feed')
        let latest: Proton | null = null
        for (const row of data) {
          if (!row || row.energy !== '>=10 MeV' || typeof row.flux !== 'number' || !Number.isFinite(row.flux) || row.flux < 0 || typeof row.satellite !== 'number') continue
          const time = Date.parse(row.time_tag)
          if (Number.isFinite(time) && (!latest || latest.time < time)) latest = { time, flux: row.flux, satellite: row.satellite }
        }
        if (!killed && !signal.aborted) setReading(latest)
      } catch {
        // Keep the last stamped observation through a short connection loss.
      } finally {
        window.clearTimeout(timer)
        if (!killed) setLoading(false)
      }
    }
    void poll()
    const interval = window.setInterval(poll, 300000)
    const clock = window.setInterval(() => setNow(Date.now()), 1000)
    return () => { killed = true; current?.abort(); window.clearInterval(interval); window.clearInterval(clock) }
  }, [])
  const stamp = (value: number) => new Date(value).toISOString().slice(11, 19) + ' UTC'
  const fresh = reading && now - reading.time >= -300000 && now - reading.time < 45 * 60000
  return <aside className="archive-live" aria-label="Live space weather">
    <Radio size={17} aria-hidden="true" />
    <div><strong>{stamp(now)}</strong><span>{loading ? 'Checking NOAA GOES' : reading ? `${fresh ? 'GOES' : 'Last GOES reading'}-${reading.satellite} · ${reading.flux.toFixed(2)} pfu at ≥10 MeV` : 'NOAA GOES feed unavailable'}</span></div>
    {reading && <small>Observed {stamp(reading.time)}</small>}
    <a href={source} target="_blank" rel="noreferrer">NOAA ↗</a>
  </aside>
}
