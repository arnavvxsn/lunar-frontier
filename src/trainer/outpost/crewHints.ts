import type { ShiftId } from '../mission'

export const crewHints = {
  sunlight: { name: 'Mira · Pilot', line: 'The sun’s up. Charging now gives you a buffer for shadow. The rover brings back two samples if you can spare the power.' },
  prepare: { name: 'Idris · Engineer', line: 'Extra shielding helps inside the base during the storm. Someone outside in a suit still takes the full risk.' },
  crops: { name: 'Jo · Plant scientist', line: 'The greens can save meal-heater power during repairs. The rock lab gets you closer to the sample target right now.' },
  storm: { name: 'Tess · Crew lead', line: 'The shelter takes power and air, but it offers the best protection. Check the safety forecast before sending anyone outside.' },
  repair: { name: 'Idris · Engineer', line: 'Low on air? Repair and refill gives you the most. If power is tighter, the backup tank buys some breathing room.' },
  radio: { name: 'Mira · Pilot', line: 'We need three samples on Earth. A short check-in can carry only two. A compressed upload saves power, but waiting uses air.' },
} satisfies Record<ShiftId, { name: string; line: string }>
