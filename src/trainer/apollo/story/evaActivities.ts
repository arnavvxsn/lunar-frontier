export type ActivityScale = {
  label: string
  initial: number
  min: number
  max: number
  lower: number
  upper: number
  unit?: string
}

type Choice = { label: string; error?: string }

export type EvaActivity =
  | { kind: 'sequence'; order: readonly string[]; retry: string }
  | { kind: 'pair'; items: readonly (readonly [item: string, receiver: string])[]; retry: string }
  | { kind: 'choice'; options: readonly Choice[] }
  | { kind: 'switches'; controls: readonly { label: string; initial: boolean; target: boolean }[]; success: string; instructions: string }
  | { kind: 'adjust'; scale: ActivityScale; success: string }
  | { kind: 'frame'; axis: 'pan' | 'tilt'; scale: ActivityScale }
  | { kind: 'hold'; scale?: ActivityScale; active: string; duration: number }
  | { kind: 'press'; control: string; count: number; progress: string }

export function photoActivity(axis: 'pan' | 'tilt', initial: number): EvaActivity {
  return { kind: 'frame', axis, scale: {
    label: axis === 'pan' ? 'Camera pan' : 'Camera tilt', initial, min: -20, max: 20, lower: -2, upper: 2, unit: '°',
  } }
}

export const cabinActivities = {
  oxygen: { kind: 'choice', options: [
    { label: 'Cabin pressure', error: 'That gauge reads the cabin. Check the line feeding the suits.' },
    { label: 'Suit oxygen supply' },
    { label: 'Helium pressure', error: 'That line serves spacecraft propulsion. Look for the oxygen supply gauge.' },
  ] },
  pack: { kind: 'pair', items: [['Oxygen hose', 'O₂ coupling'], ['Water hose', 'Cooling coupling']],
    retry: 'Match oxygen to the breathing connection and water to the cooling connection.' },
  hatch: { kind: 'sequence', order: ['Open the cabin vent', 'Verify pressure is near zero', 'Release the hatch latch'],
    retry: 'Vent the cabin first. Wait until the pressure reads near zero before releasing the hatch.' },
  scoop: { kind: 'hold', scale: { label: 'Scoop angle', initial: -19, min: -40, max: 40, lower: -10, upper: 8, unit: '°' },
    active: 'Filling the contingency bag', duration: 1150 },
  bag: { kind: 'sequence', order: ['Fold the opening', 'Crimp the seal', 'Stow in suit pocket'],
    retry: 'Close and seal the bag before slipping it into the suit pocket.' },
  cache: { kind: 'adjust', scale: { label: 'Retaining pin travel', initial: 0, min: 0, max: 100, lower: 90, upper: 100, unit: '%' },
    success: 'Pin clear. The packed reflector can be lifted.' },
  carry: { kind: 'sequence', order: ['Set down the case', 'Unfold the support', 'Raise the reflector face'],
    retry: 'Put the case on the ground and open its support before raising the reflector face.' },
  stow: { kind: 'sequence', order: ['Secure the payload', 'Swing the hatch shut', 'Lock the hatch latch'],
    retry: 'Secure the payload before closing the hatch. Then lock its latch.' },
} satisfies Record<string, EvaActivity>
