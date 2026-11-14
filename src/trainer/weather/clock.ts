export type Difficulty = 'training' | 'mission' | 'commander'

export const difficulties: Record<Difficulty, { label: string; note: string }> = {
  training: { label: 'Training', note: 'No deadline. Emergency recall keeps the crew safe.' },
  mission: { label: 'Mission', note: 'Real-time alerts. Crew survival depends on your choices.' },
  commander: { label: 'Commander', note: 'Shorter alerts, tighter reserves, and higher exposure.' },
}

export const secondsLeft = (deadline: number) => Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
export const durationLabel = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

export const archiveTaskSeconds: Record<Difficulty, number | null> = { training: null, mission: 45, commander: 25 }
