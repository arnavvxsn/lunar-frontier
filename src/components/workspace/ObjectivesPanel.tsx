import React, { useState } from 'react';
import type { MissionState, OutpostStructureId } from '../../types/scientific';
import { ProvenanceBadge } from '../glass/ProvenanceBadge';
import { 
  CheckCircle2, 
  Circle, 
  Heart, 
  ShieldAlert, 
  ChevronDown, 
  ChevronRight
} from 'lucide-react';

interface ObjectivesPanelProps {
  mission: MissionState;
  onSelectStructure: (id: OutpostStructureId) => void;
}

export const ObjectivesPanel: React.FC<ObjectivesPanelProps> = ({ mission, onSelectStructure }) => {
  const [activeTab, setActiveTab] = useState<'OBJECTIVES' | 'CREW' | 'BASE_MAP'>('OBJECTIVES');
  const [expandedSection, setExpandedSection] = useState<'POWER' | 'ECLSS' | 'SHIELDING' | null>(null);

  const toggleSection = (section: 'POWER' | 'ECLSS' | 'SHIELDING') => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  return (
    <aside className="glass-panel w-[310px] h-full flex flex-col overflow-hidden z-20">
      {/* Tab Switcher */}
      <div className="p-3 border-b border-white/60 flex items-center justify-between gap-1 bg-white/40">
        <button
          onClick={() => setActiveTab('OBJECTIVES')}
          className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'OBJECTIVES'
              ? 'bg-white shadow-sm text-[#183653] font-bold'
              : 'text-[#6B8299] hover:text-[#183653]'
          }`}
        >
          Directives
        </button>
        <button
          onClick={() => setActiveTab('CREW')}
          className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'CREW'
              ? 'bg-white shadow-sm text-[#183653] font-bold'
              : 'text-[#6B8299] hover:text-[#183653]'
          }`}
        >
          Crew (4)
        </button>
        <button
          onClick={() => setActiveTab('BASE_MAP')}
          className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'BASE_MAP'
              ? 'bg-white shadow-sm text-[#183653] font-bold'
              : 'text-[#6B8299] hover:text-[#183653]'
          }`}
        >
          Modules
        </button>
      </div>

      {/* Main Tab Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === 'OBJECTIVES' && (
          <>
            {/* Primary Mission Goals */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#183653]">Mission Directives</h3>
                <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[#EAF0F7] text-[#2E6DA4]">
                  Phase: {mission.missionPhase}
                </span>
              </div>

              <div className="space-y-2">
                <div className="glass-subcard flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#2E7D5B] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs font-semibold text-[#183653] block">1. Deploy Vertical Solar Towers</span>
                    <p className="text-[11px] text-[#6B8299] leading-relaxed">
                      Lock VSAT arrays onto grazing polar sun vector to achieve positive power balance.
                    </p>
                  </div>
                </div>

                <div className="glass-subcard flex items-start gap-2.5">
                  <Circle className="w-4 h-4 text-[#2E6DA4] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs font-semibold text-[#183653] block">2. Charge 1,800 kWh RFC Battery Buffer</span>
                    <p className="text-[11px] text-[#6B8299] leading-relaxed">
                      Current: {mission.batteryStorage.value}% ({Math.round(1800 * (mission.batteryStorage.value / 100))} kWh). Must reach 100% before Day 22 shadow ingress.
                    </p>
                  </div>
                </div>

                <div className="glass-subcard flex items-start gap-2.5">
                  <Circle className="w-4 h-4 text-[#6B8299] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs font-semibold text-[#183653] block">3. Harvest 100 kg Water Ice via ISRU</span>
                    <p className="text-[11px] text-[#6B8299] leading-relaxed">
                      Sublimate cryogenic cold-trap volatiles from Cabeus crater rim to supply oxygen replenishment.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Core Outpost Vitals (Ages 7-12 High-Level Visual Gauges) */}
            <div className="pt-2 border-t border-white/60">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#183653] mb-2.5 flex items-center justify-between">
                <span>Vital Systems</span>
                <span className="text-[10px] text-[#6B8299] font-normal">Ages 7–12 Overview</span>
              </h3>

              {/* Grid Power Reserve Bar */}
              <div className="space-y-1 mb-3">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#183653] flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#2E6DA4]" />
                    Energy Reserves
                  </span>
                  <span className="font-mono text-[#2E6DA4]">{mission.batteryStorage.value}%</span>
                </div>
                <div className="w-full h-2 bg-[#EAF0F7] rounded-full overflow-hidden p-0.5 border border-white">
                  <div 
                    className="h-full rounded-full transition-all duration-500"
                    style={{ 
                      width: `${mission.batteryStorage.value}%`,
                      backgroundColor: mission.batteryStorage.value > 50 ? '#2E6DA4' : '#C7821B'
                    }}
                  />
                </div>
              </div>

              {/* Water Stockpile Bar */}
              <div className="space-y-1 mb-3">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#183653] flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#3E8D76]" />
                    Water Buffer (Potable + WRS)
                  </span>
                  <span className="font-mono text-[#3E8D76]">{mission.waterReserve.value} L</span>
                </div>
                <div className="w-full h-2 bg-[#EAF0F7] rounded-full overflow-hidden p-0.5 border border-white">
                  <div 
                    className="h-full bg-[#3E8D76] rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, (mission.waterReserve.value / 1000) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Radiation Shelter Shielding */}
              <div className="space-y-1 mb-3">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#183653] flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#2E7D5B]" />
                    Radiation Shielding (2m Regolith)
                  </span>
                  <span className="font-mono text-[#2E7D5B]">0.12 mSv/d</span>
                </div>
                <div className="w-full h-2 bg-[#EAF0F7] rounded-full overflow-hidden p-0.5 border border-white">
                  <div className="h-full bg-[#2E7D5B] rounded-full w-[94%]" />
                </div>
              </div>
            </div>

            {/* Expandable Engineering Accordions (Technical details for older students) */}
            <div className="pt-2 border-t border-white/60 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B8299] block">
                Technical Physics & Engineering
              </span>

              {/* Power Accordion */}
              <div className="rounded-xl border border-white/80 bg-white/50 overflow-hidden">
                <button
                  onClick={() => toggleSection('POWER')}
                  className="w-full px-3 py-2 flex items-center justify-between text-xs font-semibold text-[#183653] hover:bg-white/60"
                >
                  <span>Power Grid Physics</span>
                  {expandedSection === 'POWER' ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                </button>
                {expandedSection === 'POWER' && (
                  <div className="p-3 text-[11px] text-[#425B74] space-y-1.5 border-t border-white/60 bg-white/70">
                    <div className="flex justify-between">
                      <span>Solar Constant (1 AU):</span>
                      <span className="font-mono font-semibold">1,361 W/m²</span>
                    </div>
                    <div className="flex justify-between">
                      <span>VSAT Active Area:</span>
                      <span className="font-mono font-semibold">120 m²</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Net System Efficiency:</span>
                      <span className="font-mono font-semibold">20.57%</span>
                    </div>
                    <div className="flex justify-between text-[#2E7D5B] font-bold">
                      <span>Peak Output:</span>
                      <span className="font-mono">33.56 kW</span>
                    </div>
                    <ProvenanceBadge tier="NASA DERIVED" sourceLabel="TSIS-1 + VSAT" className="mt-1" />
                  </div>
                )}
              </div>

              {/* ECLSS Accordion */}
              <div className="rounded-xl border border-white/80 bg-white/50 overflow-hidden">
                <button
                  onClick={() => toggleSection('ECLSS')}
                  className="w-full px-3 py-2 flex items-center justify-between text-xs font-semibold text-[#183653] hover:bg-white/60"
                >
                  <span>Closed-Loop ECLSS Rates</span>
                  {expandedSection === 'ECLSS' ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                </button>
                {expandedSection === 'ECLSS' && (
                  <div className="p-3 text-[11px] text-[#425B74] space-y-1.5 border-t border-white/60 bg-white/70">
                    <div className="flex justify-between">
                      <span>Crew O₂ Intake:</span>
                      <span className="font-mono font-semibold">3.36 kg / day</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Sabatier Recovery:</span>
                      <span className="font-mono font-semibold">2.47 kg / day (73.5%)</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Water Recycling Rate:</span>
                      <span className="font-mono font-semibold">93.0%</span>
                    </div>
                    <ProvenanceBadge tier="NASA DERIVED" sourceLabel="NASA-STD-3001" className="mt-1" />
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Crew Tab */}
        {activeTab === 'CREW' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#183653]">Artemis Flight Roster</h3>
              <ProvenanceBadge tier="NASA DERIVED" sourceLabel="NASA-STD-3001" />
            </div>

            {mission.crew.map((member) => (
              <div key={member.id} className="glass-subcard space-y-1.5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-[#183653] block">{member.name}</span>
                    <span className="text-[10px] text-[#2E6DA4] font-medium">{member.role}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E8F5E9] text-[#2E7D5B]">
                    {member.healthStatus}
                  </span>
                </div>

                <div className="text-[10px] text-[#6B8299] pt-1 border-t border-white/50 flex justify-between">
                  <span className="flex items-center gap-1">
                    <Heart className="w-3 h-3 text-[#BD3D3D]" />
                    {member.heartRate} bpm
                  </span>
                  <span className="flex items-center gap-1 font-mono">
                    <ShieldAlert className="w-3 h-3 text-[#C7821B]" />
                    Dose: {member.absorbedDose.value} mSv
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Base Map / Modules Tab */}
        {activeTab === 'BASE_MAP' && (
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#183653] mb-2">Selectable Infrastructure</h3>
            {Object.values(mission.structures).map((struct) => (
              <button
                key={struct.id}
                onClick={() => onSelectStructure(struct.id)}
                className={`w-full text-left p-2.5 rounded-xl border transition-all ${
                  mission.selectedStructureId === struct.id
                    ? 'bg-white border-[#2E6DA4] shadow-sm'
                    : 'bg-white/50 border-white/70 hover:bg-white/80'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-[#183653]">{struct.name}</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EAF0F7] text-[#2E6DA4]">
                    {struct.category}
                  </span>
                </div>
                <p className="text-[11px] text-[#6B8299] line-clamp-1">{struct.shortDescription}</p>
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};
