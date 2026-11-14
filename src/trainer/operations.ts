import type { Station } from './outpost/views'

export type Operation = 'survival' | 'expedition'
export const operations = {
  survival: { title: 'Base Survival', description: 'Restore air, finish a crop, and check the habitat. Keep Shackleton ready for the crew.',
    steps: [
      { station: 'oxygen', title: 'Restore the oxygen supply', instruction: 'Follow the amber markers to the oxygen maker and reconnect its water loop.' },
      { station: 'greenhouse', title: 'Grow food for the crew', instruction: 'Enter the greenhouse and set the grow lamps at its terminal.' },
      { station: 'habitat', title: 'Pressurize the habitat', instruction: 'Enter the habitat and finish the cabin pressure check.' },
    ], summary: 'Air is flowing, the grow lamps are set, and the crew has a pressurized habitat.',
  },
  expedition: { title: 'Field Expeditions', description: 'Drive to the core drill, recover ice, and find the missing recorder in a debris field.',
    steps: [
      { station: 'drill', title: 'Recover a drill core', instruction: 'Board the rover to deliver tools to the drilling rig. Park, exit, and use its terminal.' },
      { station: 'ice', title: 'Recover water ice', instruction: 'Drive to the cold-trap station. Sort ice-bearing material from the dry rock.' },
      { station: 'samples', title: 'Find the missing recorder', instruction: 'Drive to the debris field. Inspect the fragments and recover the recorder with its data port intact.' },
    ], summary: 'The core, ice, and recovered recorder are ready for the lab.',
  },
} satisfies Record<Operation, { title: string; description: string; steps: { station: Station; title: string; instruction: string }[]; summary: string }>
