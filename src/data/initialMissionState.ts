import type { OutpostStructure, MissionEvent, CrewMember, MissionState } from '../types/scientific';

export const INITIAL_STRUCTURES: Record<string, OutpostStructure> = {
  habitat_core: {
    id: 'habitat_core',
    name: 'Primary Inflatable Habitat',
    shortDescription: 'Pressurized crew quarters & primary life-support core',
    detailedPurpose: 'Houses the 4-astronaut crew, primary air revitalization (Sabatier CO₂ scrubber), and central avionics.',
    category: 'LIFE_SUPPORT',
    status: 'NOMINAL',
    position: [0, 0, 0],
    iconName: 'Home',
    metrics: {
      powerDraw: {
        value: 4.2,
        unit: 'kW',
        provenance: 'NASA DERIVED',
        sourceLabel: 'NASA SP-2015-3407 (HIDH)',
        citationUrl: 'https://www.nasa.gov/connect/ebooks/human_integration_design_handbook.html',
        note: 'Continuous baseline for 4 astronauts.'
      },
      production: {
        value: '2.47 kg O₂/day',
        unit: 'recovery',
        provenance: 'NASA DERIVED',
        sourceLabel: 'ISS ECLSS Flight Architecture',
        note: 'Recovers 73.5% of exhaled CO₂ via Sabatier reactor.'
      },
      efficiency: {
        value: 98.4,
        unit: '%',
        provenance: 'SIMULATED GAMEPLAY',
        sourceLabel: 'ECLSS loop integrity'
      },
      temperature: {
        value: 294.2,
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
    shortDescription: 'Vertical solar wings capturing grazing polar sunlight',
    detailedPurpose: 'Four 30 m² vertical articulating masts tracking low-elevation sun across 360° azimuth.',
    category: 'POWER',
    status: 'NOMINAL',
    position: [-14, 0, -8],
    iconName: 'Sun',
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
        unit: 'generation',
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
    shortDescription: 'Botanical module for fresh vitamins & psychological morale',
    detailedPurpose: 'A 15 m² LED growth chamber cultivating dwarf wheat, tomatoes, and salad greens to supplement rations.',
    category: 'SCIENCE',
    status: 'NOMINAL',
    position: [12, 0, -5],
    iconName: 'Sprout',
    metrics: {
      powerDraw: {
        value: 3.0,
        unit: 'kW',
        provenance: 'SIMULATED GAMEPLAY',
        sourceLabel: 'Scaled from NASA Advanced Plant Habitat (APH)',
        note: 'LED PAR lamps and nutrient dosing pumps.'
      },
      production: {
        value: '+0.8 kg fresh salads / day',
        unit: 'biomass',
        provenance: 'SIMULATED GAMEPLAY',
        sourceLabel: 'NASA Veggie Benchmarks',
        note: 'Provides essential vitamins; supplies ~4.5% of crew daily O₂.'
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
    shortDescription: 'Extracts water from polar regolith cold-traps',
    detailedPurpose: 'Warms icy regolith to ~240 K under vacuum, sublimating volatiles into chilled condensers.',
    category: 'ISRU',
    status: 'NOMINAL',
    position: [-8, 0, 12],
    iconName: 'Droplets',
    metrics: {
      powerDraw: {
        value: 8.0,
        unit: 'kW',
        provenance: 'NASA DERIVED',
        sourceLabel: 'NASA STMD Lunar ISRU Sublimation Study',
        note: '~3.3 kWh electrical input per kg harvested H₂O with thermal conduction losses.'
      },
      production: {
        value: '+29.4 L H₂O / day',
        unit: 'harvest',
        provenance: 'NASA DERIVED',
        sourceLabel: 'LCROSS 5.5 wt% Water Concentration in Cabeus',
        note: 'Yields clean water for drinking, Sabatier recycling, and fuel cells.'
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
    shortDescription: '2-meter regolith overburden with water-wall storm core',
    detailedPurpose: 'Dedicated underground bunker and 1,800 kWh Regenerative Fuel Cell energy storage bank.',
    category: 'POWER',
    status: 'NOMINAL',
    position: [0, -1.2, -12],
    iconName: 'Shield',
    metrics: {
      powerDraw: {
        value: 0.8,
        unit: 'kW',
        provenance: 'SIMULATED GAMEPLAY',
        sourceLabel: 'Bunker auxiliary ventilation and RFC monitoring'
      },
      production: {
        value: '1,800 kWh capacity (RFC)',
        unit: 'storage',
        provenance: 'NASA DERIVED',
        sourceLabel: 'Artemis Base Camp Surface Power Architecture'
      },
      efficiency: {
        value: 72.0,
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
    shortDescription: 'Exploration vehicle & regolith hauler',
    detailedPurpose: 'Traverses into permanently shadowed regions (PSRs) to haul cryogenic regolith feedstock.',
    category: 'EXPLORATION',
    status: 'NOMINAL',
    position: [10, 0, 8],
    iconName: 'Navigation',
    metrics: {
      powerDraw: {
        value: 2.0,
        unit: 'kW (recharge mode)',
        provenance: 'SIMULATED GAMEPLAY',
        sourceLabel: 'Lunar Terrain Vehicle / Pressurized Rover specification'
      },
      production: {
        value: 'Range: 15 km sortie radius',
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

export const INITIAL_CREW: CrewMember[] = [
  {
    id: 'crew_1',
    name: 'Dr. Elena Vance',
    role: 'Mission Commander',
    specialty: 'Astrophysics & Flight Operations',
    health: 100,
    morale: 95,
    absorbedDose: { value: 0.12, unit: 'mSv', provenance: 'NASA DERIVED', sourceLabel: 'Dosimeter badge' },
    avatarColor: '#2A6496'
  },
  {
    id: 'crew_2',
    name: 'Marcus Chen',
    role: 'Chief Systems Engineer',
    specialty: 'Power Grid & Cryo-ISRU',
    health: 100,
    morale: 92,
    absorbedDose: { value: 0.12, unit: 'mSv', provenance: 'NASA DERIVED', sourceLabel: 'Dosimeter badge' },
    avatarColor: '#D9822B'
  },
  {
    id: 'crew_3',
    name: 'Amina Al-Mansoor',
    role: 'Life Support Specialist',
    specialty: 'ECLSS Closed Loops & Botany',
    health: 100,
    morale: 96,
    absorbedDose: { value: 0.12, unit: 'mSv', provenance: 'NASA DERIVED', sourceLabel: 'Dosimeter badge' },
    avatarColor: '#1E8E62'
  },
  {
    id: 'crew_4',
    name: 'Leo Nowak',
    role: 'Geologist & EVA Specialist',
    specialty: 'Polar Cold-Trap Regolith Sampling',
    health: 100,
    morale: 90,
    absorbedDose: { value: 0.12, unit: 'mSv', provenance: 'NASA DERIVED', sourceLabel: 'Dosimeter badge' },
    avatarColor: '#6B46C1'
  }
];

export const MISSION_EVENTS_DATABASE: MissionEvent[] = [
  {
    id: 'event_day_5',
    triggerDay: 5,
    title: 'DONKI Space Weather Alert: Solar Flare Ingress',
    subtitle: 'Coronal Mass Ejection detected on Sun-Earth line',
    description: 'NASA Space Weather satellites detect an M-class solar flare. Energetic protons are projected to reach the lunar surface in 14 hours. Unshielded exposure will exceed safe thresholds.',
    provenance: 'NASA MEASURED',
    sourceCitation: 'NASA Community Coordinated Modeling Center (DONKI C25 CME Index)',
    options: [
      {
        id: 'shelter_crew',
        label: 'Order Full Retreat to Regolith Storm Bunker',
        description: 'Astronauts relocate to the 2m regolith-shielded core. Stand down surface EVAs and scientific drills for 36 hours.',
        costs: {
          energyKwh: 60
        },
        effects: {
          healthDelta: 0,
          sciencePoints: 50,
          shieldingBoost: true
        },
        explanation: '100% crew safety is preserved behind the 2m regolith berm and water-wall buffer. Science output paused.'
      },
      {
        id: 'rover_harvest_risk',
        label: 'Keep Rover Sortie Active, Astronauts in Habitat',
        description: 'Send rover to complete high-priority icy regolith haul before returning. Crew stays in standard habitat without deep bunker retreat.',
        costs: {
          waterLiters: -15
        },
        effects: {
          healthDelta: -10,
          sciencePoints: 180
        },
        explanation: 'Rover gathers extra water ice, but crew sustains elevated radiation dose (+0.8 mSv), reducing vitality.'
      }
    ]
  },
  {
    id: 'event_day_9',
    triggerDay: 9,
    title: 'Deep Space Network (DSN) Comm Relay Shadow',
    subtitle: 'Goldstone antenna handoff experiencing 1.3s speed-of-light delay',
    description: 'Earth-Moon orbital geometry places the primary Goldstone DSN antenna behind the limb for 8 hours. Radio signals must relay through Madrid and Lunar Gateway with a speed-of-light handshake.',
    provenance: 'NASA DERIVED',
    sourceCitation: 'NASA Deep Space Network (DSN) 810-005 Operations Handshake Standard',
    options: [
      {
        id: 'autonomous_mode',
        label: 'Switch Outpost to Autonomous Local AI Mode',
        description: 'Let outpost avionics make localized ECLSS adjustments without waiting for Houston clearance. Conserves transmitter wattage.',
        costs: {
          energyKwh: 10
        },
        effects: {
          healthDelta: 0,
          sciencePoints: 60
        },
        explanation: 'Local automation manages life-support loops smoothly while saving 20 kWh of antenna amplifier power.'
      },
      {
        id: 'boost_relay',
        label: 'Boost High-Gain S-Band Transmitter (+15 kW power)',
        description: 'Overdrive the directional parabolic antenna array to maintain continuous voice and telemetry link with Canberra DSN.',
        costs: {
          energyKwh: 90
        },
        effects: {
          healthDelta: 0,
          sciencePoints: 120
        },
        explanation: 'Guarantees uninterrupted scientific data downlink to Earth, but expends valuable battery reserves.'
      }
    ]
  },
  {
    id: 'event_day_14',
    triggerDay: 14,
    title: 'ISRU Vapor Condenser Pressure Anomaly',
    subtitle: 'Cryogenic cold-trap frost buildup in intake valves',
    description: 'The vacuum sublimation plant reports sublimation vapor freezing on intake valve conduits instead of flowing to condensers. Water extraction efficiency dropped by 35%.',
    provenance: 'NASA DERIVED',
    sourceCitation: 'NASA STMD Lunar ISRU Sublimation Thermal Tests & LCROSS Data',
    options: [
      {
        id: 'thermal_purge',
        label: 'Thermal Defrost Cycle (+8 kW power surge)',
        description: 'Divert power to auxiliary heaters to melt and clear the conduit ice into condenser tanks.',
        costs: {
          energyKwh: 120
        },
        effects: {
          waterDelta: 40,
          sciencePoints: 80
        },
        explanation: 'Restores 100% water harvest rate, but consumes valuable battery buffer reserves.'
      },
      {
        id: 'mechanical_brush',
        label: 'Astronaut Sortie EVA to Clear Vent',
        description: 'Send Leo Nowak and Marcus Chen on a 3-hour EVA to manually inspect and clear the hopper valve.',
        costs: {
          oxygenKg: 1.2
        },
        effects: {
          healthDelta: -4,
          waterDelta: 25,
          sciencePoints: 110
        },
        explanation: 'Saves electrical power, but expends EVA suit oxygen and increases astronaut fatigue.'
      }
    ]
  },
  {
    id: 'event_day_18',
    triggerDay: 18,
    title: 'NASA OSDR Botanical Optimization Opportunity',
    subtitle: 'Microgravity photoperiod recommendations from OSD-37 Veggie experiment',
    description: 'Telemetry from NASA Open Science Data Repository (OSDR) indicates extending LED lighting to 18 hours per sol accelerates dwarf wheat crop maturity and boosts crew psychological morale.',
    provenance: 'NASA MEASURED',
    sourceCitation: 'NASA Open Science Data Repository (OSDR Study OSD-37: Spaceflight Veggie Crops)',
    options: [
      {
        id: 'boost_greenhouse',
        label: 'Extend Photoperiod to 18 Hours (+45 kWh draw)',
        description: 'Ramp LED PAR arrays to provide astronauts with fresh harvest salads before the 5-day darkness ingress.',
        costs: {
          energyKwh: 75
        },
        effects: {
          healthDelta: 4,
          sciencePoints: 140
        },
        explanation: 'Fresh produce supplies essential vitamins and elevates crew morale to 98% before the cold eclipse.'
      },
      {
        id: 'conserve_photoperiod',
        label: 'Stick to Standard 12-Hour Photoperiod',
        description: 'Maintain strict energy discipline to ensure batteries are fully topped off before crater rim shadow ingress.',
        costs: {
          energyKwh: 0
        },
        effects: {
          healthDelta: 0,
          sciencePoints: 50
        },
        explanation: 'Conserves 75 kWh of electricity to maximize storage buffers.'
      }
    ]
  },
  {
    id: 'event_day_21',
    triggerDay: 21,
    title: 'Approaching 120-Hour Topographic Eclipse',
    subtitle: 'Shackleton crater rim shadow ingress imminent',
    description: 'Astronomical calculations confirm solar elevation drops below the local crater horizon in 24 hours. The outpost will experience 5 continuous Earth days (120 hours) of complete darkness.',
    provenance: 'NASA DERIVED',
    sourceCitation: 'LRO LOLA Shackleton Rim Topography Study (Mazarico et al.)',
    options: [
      {
        id: 'conserve_strict',
        label: 'Strict Survival Conservation Mode',
        description: 'Shut down ISRU and dim greenhouse LED arrays to 20%. Allocate all 1,800 kWh RFC power to habitat heaters and life support.',
        costs: {
          energyKwh: 0
        },
        effects: {
          healthDelta: 0,
          sciencePoints: 40
        },
        explanation: 'Safely ensures the 1,800 kWh Regenerative Fuel Cell lasts through the entire 5-day shadow period.'
      },
      {
        id: 'maintain_greenhouse',
        label: 'Maintain Full Greenhouse Lighting for Crew Morale',
        description: 'Keep plant growth lights running at 100%. Astronauts receive fresh greens, but energy depletion risk increases significantly.',
        costs: {
          energyKwh: 180
        },
        effects: {
          healthDelta: 5,
          sciencePoints: 90
        },
        explanation: 'Boosts crew psychological morale, but draws dangerously on battery reserves before sunlight returns.'
      }
    ]
  },
  {
    id: 'event_day_27',
    triggerDay: 27,
    title: 'Solar Dawn Recovery & Electrostatic Dust Cling',
    subtitle: 'Sunlight re-emerges over Shackleton rim with levitating regolith dust',
    description: 'The 120-hour eclipse ends as solar elevation climbs back to +1.8°. However, electrostatic charges created by the terminator passage have coated the vertical solar wings with a fine layer of abrasive moon dust, cutting efficiency by 22%.',
    provenance: 'NASA MEASURED',
    sourceCitation: 'Apollo 17 Lunar Ejecta and Meteorites (LEAM) & Artemis Dust Mitigation Test',
    options: [
      {
        id: 'electrostatic_sweep',
        label: 'Deploy Electrostatic Dust Wiper Sweep',
        description: 'Pulse High-Voltage Electric Dust Shields (EDS) to repel charged dust particles off the photovoltaic glass.',
        costs: {
          energyKwh: 40
        },
        effects: {
          healthDelta: 0,
          sciencePoints: 160
        },
        explanation: 'Restores 100% solar generation capacity immediately, bringing power surplus back to +16.7 kW.'
      },
      {
        id: 'passive_settling',
        label: 'Accept 22% Reduced Output & Conserve Power',
        description: 'Avoid expending battery power on the sweep and allow space weathering to gradually clean the panels.',
        costs: {
          energyKwh: 0
        },
        effects: {
          healthDelta: -2,
          sciencePoints: 60
        },
        explanation: 'Conserves 40 kWh of battery power, but daytime charging rate is significantly dampened.'
      }
    ]
  }
];

export const INITIAL_MISSION_STATE_2: MissionState = {
  currentDay: 1,
  maxDays: 30,
  missionStatus: 'IN_PROGRESS',
  sciencePoints: 120,

  // Primary Vitals
  energyStorageKwh: 1580,
  maxEnergyKwh: 1800,
  waterReserveLiters: 840,
  oxygenCabinPercent: 98.4,
  foodSupplyDays: 28,
  radiationCumulativeMsv: 0.12,

  selectedStructureId: 'habitat_core',
  structures: INITIAL_STRUCTURES,
  crew: INITIAL_CREW,

  pendingEvent: null,

  log: [
    {
      id: 'log_init',
      day: 1,
      title: 'Artemis Outpost Initialized at Shackleton Rim',
      description: 'Solar arrays deployed and locked to grazing polar sun at 2.4° elevation. Grid power surplus: +16.7 kW.',
      type: 'ALERT',
      provenance: 'NASA DERIVED'
    }
  ]
};
