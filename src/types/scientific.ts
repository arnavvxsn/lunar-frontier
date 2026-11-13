/**
 * Core Types for LUNAR FRONTIER 2.0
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
  position: [number, number, number];
  iconName: string;
  metrics: {
    powerDraw: ScientificValue<number>;
    production: ScientificValue<string>;
    efficiency: ScientificValue<number>;
    temperature: ScientificValue<number>;
  };
  controls: {
    throttling: number; // 0 - 100%
    isOnline: boolean;
  };
  provenanceNote: string;
}

export interface CrewMember {
  id: string;
  name: string;
  role: string;
  specialty: string;
  health: number; // 0 - 100%
  morale: number; // 0 - 100%
  absorbedDose: ScientificValue<number>; // mSv
  avatarColor: string;
}

export interface MissionDecisionOption {
  id: string;
  label: string;
  description: string;
  costs: {
    energyKwh?: number;
    waterLiters?: number;
    oxygenKg?: number;
  };
  effects: {
    energyDelta?: number;
    waterDelta?: number;
    healthDelta?: number;
    sciencePoints?: number;
    shieldingBoost?: boolean;
  };
  explanation: string;
}

export interface MissionEvent {
  id: string;
  triggerDay: number;
  title: string;
  subtitle: string;
  description: string;
  provenance: ProvenanceTier;
  sourceCitation: string;
  options: MissionDecisionOption[];
}

export type ActiveDrawerSection = 
  | null
  | 'OVERVIEW'
  | 'EXPLORER'
  | 'ENGINEERING'
  | 'CREW'
  | 'RESEARCH'
  | 'LOG';

export interface MissionState {
  currentDay: number; // 1 to 30
  maxDays: number;
  missionStatus: 'IN_PROGRESS' | 'COMPLETED_SUCCESS' | 'MISSION_FAILED';
  failureReason?: string;
  sciencePoints: number;

  // Primary Vitals
  energyStorageKwh: number; // Current kWh (max 1800)
  maxEnergyKwh: number;
  waterReserveLiters: number; // Liters
  oxygenCabinPercent: number; // % (nominal 98.4%)
  foodSupplyDays: number;
  radiationCumulativeMsv: number;

  // Selected object in 3D
  selectedStructureId: OutpostStructureId | null;
  structures: Record<OutpostStructureId, OutpostStructure>;
  crew: CrewMember[];

  // Pending event dilemma
  pendingEvent: MissionEvent | null;
  
  // History log
  log: {
    id: string;
    day: number;
    title: string;
    description: string;
    type: 'EVENT' | 'DECISION' | 'ALERT';
    provenance: ProvenanceTier;
  }[];
}
