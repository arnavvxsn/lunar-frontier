import { useCallback, useEffect, useRef } from 'react'
import type { Activity } from './views'

type Sound = 'breath' | 'impact' | 'scan' | 'accept' | 'tablet' | 'door' | 'boots' | 'radio' | 'motor' | 'pump' | 'switch' | 'fan' | 'lift'

const soundDesign = {
  breath: [2.1, 0, .11, .21],
  impact: [.72, 0, .025, .67],
  scan: [.14, 620, .10, .09],
  accept: [.34, 530, .07, .14],
  tablet: [.28, 286, .075, .12],
  door: [.58, 115, .20, .15],
  boots: [.16, 0, .17, .095],
  radio: [.64, 780, .30, .085],
  motor: [1.48, 116, .048, .13],
  pump: [1.58, 75, .12, .15],
  switch: [.25, 220, .32, .085],
  fan: [1.15, 123, .13, .075],
  lift: [1.26, 62, .11, .18],
} satisfies Record<Sound, number[]>

export const activitySounds = {
  charge: 'motor', oxygen: 'pump', rover: 'motor', reinforce: 'lift', conserve: 'switch',
  grow: 'fan', lab: 'scan', shelter: 'door', repair: 'pump', backup: 'pump',
  radio: 'radio', received: 'accept', recall: 'radio',
} satisfies Record<Activity, Sound>

export function playSuitSound(audio: AudioContext, kind: Sound, volume = 1) {
  const [segment, frequency, coefficient, amplitude] = soundDesign[kind]
  const buffer = audio.createBuffer(1, Math.round(audio.sampleRate * segment), audio.sampleRate)
  const samples = buffer.getChannelData(0)
  let filtered = 0
  for (let index = 0; index < samples.length; index++) {
    filtered += ((Math.random() * 2 - 1) - filtered) * coefficient
    const t = index / samples.length
    const envelope = kind === 'impact' ? Math.exp(-t * 6) : Math.sin(t * Math.PI) ** (kind === 'boots' ? 3 : 1.4)
    const hz = frequency * (kind === 'accept' || kind === 'radio' ? 1 + .28 * Math.floor(t * 3) : 1 + .25 * t)
    const tone = hz ? Math.sin(index * 2 * Math.PI * hz / audio.sampleRate) * (kind === 'scan' ? .82 : .39) : 0
    samples[index] = (tone + filtered * (hz ? .56 : 1)) * amplitude * envelope * volume
  }
  const sound = audio.createBufferSource()
  sound.buffer = buffer
  sound.connect(audio.destination)
  sound.start()
}

export function useMissionAudio(enabled: boolean) {
  const output = useRef<AudioContext | null>(null)
  useEffect(() => () => { void output.current?.close(); output.current = null }, [])
  const play = useCallback((kind: Sound, volume?: number, unlock = false) => {
    if (!enabled && !unlock || !window.AudioContext) return
    try {
      output.current ??= new AudioContext()
      const device = output.current
      if (device.state === 'running') playSuitSound(device, kind, volume)
      else if (unlock) void device.resume().then(() => playSuitSound(device, kind, volume)).catch(() => {})
    } catch {
      // Audio is optional on unsupported browsers.
    }
  }, [enabled])
  return play
}
