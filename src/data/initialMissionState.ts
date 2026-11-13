import type { MissionState, OutpostStructure } from '../types/scientific';

export const INITIAL_STRUCTURES: Record<string, OutpostStructure> = {
  habitat_core: {
    id: 'habitat_core',
    name: 'Primary Inflatable Habitat',
    shortDescription: 'Pressurized living quarters and ECLSS primary atmospheric loop',
    detailedPurpose: 'Houses the 4-astronaut crew, air revitalization loop (Sabatier + trace contaminant control), and avionics center.',
    category: 'LIFE_SUPPORT',
    status: 'NOMINAL',
    position: [0, 0, 0],
    metrics: {
      powerDraw: {
        value: 4.2,
        unit: 'kW',
        provenance: 'NASA DERIVED',
        sourceLabel: 'NASA SP-2015-3407 (HIDH)',
        citationUrl: 'https://www.nasa.gov/connect/ebooks/human_integration_design_handbook.html',
        note: 'Continuous life-support baseline for 4 crew members.'
      },
      production: {
        value: '2.47 kg O₂/day (Sabatier)',
        unit: 'recovery',
        provenance: 'NASA DERIVED',
        sourceLabel: 'ISS ECLSS Flight Architecture',
        note: 'Recovers 73.5% of exhaled CO₂ via Sabatier methanation.'
      },
      efficiency: {
        value: 98.4,
        unit: '%',
        provenance: 'SIMULATED GAMEPLAY',
        sourceLabel: 'Outpost Life-Support Benchmark'
      },
      temperature: {
        value: 294.2, // ~21°C
        unit: 'K',
        provenance: 'NASA DERIVED',
        sourceLabel: 'NASA-STD-3001 Vol 2'
      }
    },
    controls: {
      throttling: 100,
      isOnline: true
    },
    provenanceNote: 'Calculated using NASA Human Integration Design Handbook Rev 2 metabolic standards for 4 crew.'
  },

  solar_field: {
    id: 'solar_field',
    name: 'VSAT Solar Tower Array',
    shortDescription: 'Vertical Solar Array Technology tracking grazing polar sunlight',
    detailedPurpose: 'Four 30 m² vertical articulating masts equipped with 30% efficient triple-junction GaAs solar cells that track the sun 360° across the horizon.',
    category: 'POWER',
    status: 'NOMINAL',
    position: [-14, 0, -8],
    metrics: {
      powerDraw: {
        value: -33.6, // negative = generation
        unit: 'kW',
        provenance: 'NASA DERIVED',
        sourceLabel: 'NASA GCD Vertical Solar Array Technology (VSAT)',
        note: 'Peak generation accounting for 20.6% net system efficiency (derating, dust, PDU).'
      },
      production: {
        value: '33.6 kW @ 1,361 W/m²',
        unit: 'electric',
        provenance: 'NASA MEASURED',
        sourceLabel: 'NASA TSIS-1 Solar Irradiance'
      },
      efficiency: {
        value: 92.0,
        unit: '%',
        provenance: 'SIMULATED GAMEPLAY',
        sourceLabel: 'Optical cleanliness factor (8% dust penalty)'
      },
      temperature: {
        value: 340.5,
        unit: 'K',
        provenance: 'SIMULATED GAMEPLAY',
        sourceLabel: 'Equilibrium solar insolation estimate'
      }
    },
    controls: {
      throttling: 100,
      isOnline: true
    },
    provenanceNote: 'Directly derived from NASA TSIS-1 solar constant (1,361 W/m²) and VSAT polar mast designs.'
  },

  greenhouse_dome: {
    id: 'greenhouse_dome',
    name: 'Hydroponic Growth Chamber',
    shortDescription: 'Regolith-shielded botanical module for fresh nutrients & psychological well-being',
    detailedPurpose: 'A 15 m² aeroponic and LED growth chamber cultivating dwarf wheat, tomatoes, and microgreens to supplement packaged astronaut rations.',
    category: 'SCIENCE',
    status: 'NOMINAL',
    position: [12, 0, -5],
    metrics: {
      powerDraw: {
        value: 3.0,
        unit: 'kW',
        provenance: 'SIMULATED GAMEPLAY',
        sourceLabel: 'Scaled from NASA Advanced Plant Habitat (APH)',
        note: 'LED photosynthetically active radiation (PAR) lamps and water pumps.'
      },
      production: {
        value: '0.15 kg O₂/day + 0.8 kg salad/day',
        unit: 'yield',
        provenance: 'SIMULATED GAMEPLAY',
        sourceLabel: 'NASA Veggie Benchmarks',
        note: 'Provides fresh vitamins; supplies ~4.5% of crew daily oxygen.'
      },
      efficiency: {
        value: 94.2,
        unit: '%',
        provenance: 'SIMULATED GAMEPLAY',
        sourceLabel: 'Canopy health index'
      },
      temperature: {
        value: 295.1,
        unit: 'K',
        provenance: 'NASA DERIVED',
        sourceLabel: 'NASA APH Environmental Range'
      }
    },
    controls: {
      throttling: 80,
      isOnline: true
    },
    provenanceNote: 'Derived from NASA Veggie and Advanced Plant Habitat experiments on the International Space Station.'
  },

  isru_sublimator: {
    id: 'isru_sublimator',
    name: 'Cryogenic Ice Sublimation Plant',
    shortDescription: 'Extracts water from polar regolith cold-traps under vacuum',
    detailedPurpose: 'Heats excavated cryogenic regolith from ~40 K to ~240 K to induce rapid ice sublimation in lunar vacuum, capturing vapor in chilled condensers.',
    category: 'ISRU',
    status: 'NOMINAL',
    position: [-8, 0, 12],
    metrics: {
      powerDraw: {
        value: 8.0,
        unit: 'kW',
        provenance: 'NASA DERIVED',
        sourceLabel: 'NASA STMD Lunar ISRU Sublimation Study',
        note: 'Electrical energy: ~3.3 kWh required per kg harvested H₂O with thermal losses.'
      },
      production: {
        value: '29.4 L H₂O / day (535 kg regolith processed)',
        unit: 'harvest',
        provenance: 'NASA DERIVED',
        sourceLabel: 'LCROSS 5.5 wt% Water Concentration in Cabeus',
        note: 'Yields clean water for crew drinking, Sabatier makeup, and fuel cells.'
      },
      efficiency: {
        value: 75.0,
        unit: '%',
        provenance: 'NASA DERIVED',
        sourceLabel: 'Sublimation vapor capture efficiency in vacuum'
      },
      temperature: {
        value: 235.0,
        unit: 'K',
        provenance: 'NASA DERIVED',
        sourceLabel: 'Target sublimation temperature'
      }
    },
    controls: {
      throttling: 60,
      isOnline: true
    },
    provenanceNote: 'Calculated using NASA LCROSS spectral data (5.5 wt% ice) and vacuum sublimation thermodynamics.'
  },

  radiation_bunker: {
    id: 'radiation_bunker',
    name: 'Regolith Storm Bunker & RFC Cell',
    shortDescription: '2-meter regolith overburden with hydrogen-rich water-wall core',
    detailedPurpose: 'Dedicated underground storm shelter and 1,800 kWh Regenerative Fuel Cell (RFC) energy bank for surviving polar shadows and solar particle events.',
    category: 'POWER',
    status: 'NOMINAL',
    position: [0, -1.2, -12],
    metrics: {
      powerDraw: {
        value: 0.8,
        unit: 'kW',
        provenance: 'SIMULATED GAMEPLAY',
        sourceLabel: 'Bunker auxiliary ventilation and RFC monitoring'
      },
      production: {
        value: '1,800 kWh capacity (RFC H₂/O₂)',
        unit: 'storage',
        provenance: 'NASA DERIVED',
        sourceLabel: 'Artemis Base Camp Surface Power Architecture'
      },
      efficiency: {
        value: 72.0, // 72% attenuation of GCR
        unit: '% dose cut',
        provenance: 'NASA DERIVED',
        sourceLabel: 'NASA TP-2005-213601 (Lunar Shielding Benchmarks)',
        note: '2m regolith absorbs ~70% GCR; water-wall stops >99% solar proton flares.'
      },
      temperature: {
        value: 260.0,
        unit: 'K',
        provenance: 'NASA MEASURED',
        sourceLabel: 'Lunar subsurface stable thermal profile (Diviner)'
      }
    },
    controls: {
      throttling: 100,
      isOnline: true
    },
    provenanceNote: 'Ground-truthed against LRO CRaTER dosimeter data and Apollo regolith core density models.'
  },

  rover_dock: {
    id: 'rover_dock',
    name: 'Pressurized Sortie Rover & Dock',
    shortDescription: 'Mobile exploration vehicle and cryogenic regolith hauler',
    detailedPurpose: 'Enables 2-person scientific traverses into permanently shadowed regions (PSRs) and hauls regolith feedstock to the ISRU sublimation plant.',
    category: 'EXPLORATION',
    status: 'NOMINAL',
    position: [10, 0, 8],
    metrics: {
      powerDraw: {
        value: 2.0,
        unit: 'kW (recharge mode)',
        provenance: 'SIMULATED GAMEPLAY',
        sourceLabel: 'Lunar Terrain Vehicle / Pressurized Rover specification'
      },
      production: {
        value: 'Sortie Range: 15 km radius',
        unit: 'mobility',
        provenance: 'SIMULATED GAMEPLAY',
        sourceLabel: 'Artemis Surface Mobility Concept'
      },
      efficiency: {
        value: 98.0,
        unit: '%',
        provenance: 'SIMULATED GAMEPLAY',
        sourceLabel: 'Drive actuator health'
      },
      temperature: {
        value: 280.0,
        unit: 'K',
        provenance: 'SIMULATED GAMEPLAY',
        sourceLabel: 'Thermal radiator loop'
      }
    },
    controls: {
      throttling: 100,
      isOnline: true
    },
    provenanceNote: 'Calibrated operational sortie mechanics based on NASA Artemis rover trade studies.'
  }
};

export const INITIAL_MISSION_STATE: MissionState = {
  currentDay: 1,
  maxDays: 30,
  missionPhase: 'SURFACE_SURVEY',
  solarIllumination: {
    value: 100,
    unit: '%',
    provenance: 'NASA DERIVED',
    sourceLabel: 'LRO LOLA Shackleton Rim Peak 1 Illumination',
    citationUrl: 'https://doi.org/10.1016/j.icarus.2010.10.030',
    note: 'Day 1 of 18 continuous sunlight days at 89.9°S.'
  },
  netPower: {
    value: 16.7,
    unit: 'kW net surplus',
    provenance: 'NASA DERIVED',
    sourceLabel: 'Generated 33.6 kW - Load 16.9 kW',
    note: 'Charging Regenerative Fuel Cells for upcoming Day 22 shadow.'
  },
  batteryStorage: {
    value: 88,
    unit: '%',
    provenance: 'SIMULATED GAMEPLAY',
    sourceLabel: 'Current RFC + Li-ion State of Charge'
  },
  batteryCapacityKwh: {
    value: 1800,
    unit: 'kWh max',
    provenance: 'NASA DERIVED',
    sourceLabel: 'Sized to survive 120-hour polar topographic shadow'
  },
  oxygenLevel: {
    value: 98.4,
    unit: '% cabin atmosphere',
    provenance: 'NASA MEASURED',
    sourceLabel: 'Nominal 21.0 kPa partial pressure (NASA-STD-3001)'
  },
  waterReserve: {
    value: 840,
    unit: 'Liters',
    provenance: 'SIMULATED GAMEPLAY',
    sourceLabel: 'Base buffer + ISRU yield'
  },
  radiationDoseRate: {
    value: 0.12,
    unit: 'mSv / day (inside base)',
    provenance: 'NASA DERIVED',
    sourceLabel: 'LRO CRaTER GCR baseline attenuated by 2m regolith',
    citationUrl: 'https://doi.org/10.1126/sciadv.aaz2660'
  },
  cumulativeDose: {
    value: 0.12,
    unit: 'mSv total',
    provenance: 'NASA DERIVED',
    sourceLabel: 'Summed across mission days'
  },
  selectedStructureId: 'habitat_core',
  structures: INITIAL_STRUCTURES,
  crew: [
    {
      id: 'crew_1',
      name: 'Dr. Elena Vance',
      role: 'Mission Commander',
      specialty: 'Astrophysics & Flight Operations',
      heartRate: 68,
      absorbedDose: { value: 0.12, unit: 'mSv', provenance: 'NASA DERIVED', sourceLabel: 'Dosimeter badge' },
      healthStatus: 'OPTIMAL'
    },
    {
      id: 'crew_2',
      name: 'Marcus Chen',
      role: 'Chief Systems Engineer',
      specialty: 'Power Grid & Cryo-ISRU',
      heartRate: 72,
      absorbedDose: { value: 0.12, unit: 'mSv', provenance: 'NASA DERIVED', sourceLabel: 'Dosimeter badge' },
      healthStatus: 'OPTIMAL'
    },
    {
      id: 'crew_3',
      name: 'Amina Al-Mansoor',
      role: 'Life Support Specialist',
      specialty: 'ECLSS Closed Loops & Botany',
      heartRate: 65,
      absorbedDose: { value: 0.12, unit: 'mSv', provenance: 'NASA DERIVED', sourceLabel: 'Dosimeter badge' },
      healthStatus: 'OPTIMAL'
    },
    {
      id: 'crew_4',
      name: 'Leo Nowak',
      role: 'Geologist & EVA Specialist',
      specialty: 'Polar Cold-Trap Regolith Sampling',
      heartRate: 70,
      absorbedDose: { value: 0.12, unit: 'mSv', provenance: 'NASA DERIVED', sourceLabel: 'Dosimeter badge' },
      healthStatus: 'OPTIMAL'
    }
  ],
  alerts: [
    {
      id: 'alert_1',
      day: 1,
      severity: 'info',
      title: 'Outpost Initialized at Shackleton Rim',
      message: 'Solar arrays deployed and locked onto grazing polar sun at 2.4° elevation. Net power surplus: +16.7 kW.',
      provenance: 'NASA DERIVED'
    },
    {
      id: 'alert_2',
      day: 1,
      severity: 'info',
      title: 'Space Weather: Solar Quiet Conditions',
      message: 'DONKI reports no active coronal mass ejections directed at Moon-Earth vector. Surface GCR normal.',
      provenance: 'NASA MEASURED'
    }
  ]
};
