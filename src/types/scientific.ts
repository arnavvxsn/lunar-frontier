/**
 * Scientific Value & Provenance Classification Types
 * Every scientific value in LUNAR FRONTIER carries strict metadata.
 */

export type ProvenanceTier = 'NASA MEASURED' | 'NASA DERIVED' | 'SIMULATED GAMEPLAY';

export interface ScientificValue<T = number> {
  value: T;
  unit: string;
  provenance: ProvenanceTier;
  sourceLabel: string;
  citationUrl?: string;
  note?: string;
}

export type OutpostStructureId = 
  | 'habitat_core'
  | 'solar_field'
  | 'greenhouse_dome'
  | 'isru_sublimator'
  | 'radiation_bunker'
  | 'rover_dock';

export interface OutpostStructure {
  id: OutpostStructureId;
  name: string;
  shortDescription: string;
  detailedPurpose: string;
  category: 'LIFE_SUPPORT' | 'POWER' | 'SCIENCE' | 'EXPLORATION' | 'ISRU';
  status: 'NOMINAL' | 'STANDBY' | 'WARNING' | 'OFFLINE';
  position: [number, number, number]; // 3D coordinates in Three.js space
  metrics: {
    powerDraw: ScientificValue<number>;
    production: ScientificValue<string>;
    efficiency: ScientificValue<number>; // percentage
    temperature: ScientificValue<number>; // Kelvin
  };
  controls: {
    throttling: number; // 0 to 100%
    isOnline: boolean;
  };
  provenanceNote: string;
}

export interface CrewMember {
  id: string;
  name: string;
  role: string;
  specialty: string;
  heartRate: number; // bpm
  absorbedDose: ScientificValue<number>; // mSv
  healthStatus: 'OPTIMAL' | 'MONITOR' | 'CRITICAL';
}

export interface MissionState {
  currentDay: number; // 1 to 30 Earth days
  maxDays: number;
  missionPhase: 'SURFACE_SURVEY' | 'BASE_OPERATIONS' | 'POLAR_SHADOW' | 'EXPEDITION_WRAP';
  solarIllumination: ScientificValue<number>; // 0 to 100%
  netPower: ScientificValue<number>; // kW (+ or -)
  batteryStorage: ScientificValue<number>; // %
  batteryCapacityKwh: ScientificValue<number>; // kWh
  oxygenLevel: ScientificValue<number>; // %
  waterReserve: ScientificValue<number>; // Liters
  radiationDoseRate: ScientificValue<number>; // mSv / day
  cumulativeDose: ScientificValue<number>; // mSv
  selectedStructureId: OutpostStructureId | null;
  structures: Record<OutpostStructureId, OutpostStructure>;
  crew: CrewMember[];
  alerts: {
    id: string;
    day: number;
    severity: 'info' | 'warning' | 'critical';
    title: string;
    message: string;
    provenance: ProvenanceTier;
  }[];
}
