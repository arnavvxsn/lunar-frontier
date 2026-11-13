import React from 'react';
import { 
  X, 
  Compass, 
  Zap, 
  Users, 
  BookOpen, 
  FileText, 
  Activity,
  ChevronRight,
  Heart,
  Smile,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  TrendingUp,
  Droplet
} from 'lucide-react';
import type { ActiveDrawerSection, MissionState, OutpostStructureId } from '../../types/scientific';
import { ProvenanceBadge } from '../glass/ProvenanceBadge';

interface NavigationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeSection: ActiveDrawerSection;
  onSelectSection: (section: ActiveDrawerSection) => void;
  mission: MissionState;
  onSelectStructure?: (id: OutpostStructureId) => void;
}

export const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  isOpen,
  onClose,
  activeSection,
  onSelectSection,
  mission,
  onSelectStructure
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-40 flex">
      {/* Semi-transparent Backdrop - Clicking closes drawer */}
      <div 
        onClick={onClose}
        className="fixed inset-0 bg-[#12283E]/25 backdrop-blur-sm animate-in fade-in duration-200"
      />

      {/* Frosted Glass Side Drawer (VisionOS Floating Surface) */}
      <aside className="relative w-[420px] max-w-[92vw] h-full glass-drawer z-50 flex flex-col shadow-2xl border-r border-white/80 animate-in slide-in-from-left duration-300">
        {/* Drawer Header */}
        <div className="p-4.5 border-b border-white/70 bg-white/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#12283E] text-white flex items-center justify-center font-bold text-xs shadow-md border border-white/40">
              <span className="text-[#A9C7E8] font-mono tracking-wider">LF2</span>
            </div>
            <div>
              <h2 className="editorial-heading text-lg font-bold text-[#12283E]">
                Mission Workspace
              </h2>
              <span className="text-[11px] text-[#6C849D] font-mono">
                Artemis Base Camp • Shackleton Rim
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white text-[#6C849D] hover:text-[#12283E] transition-all"
            title="Close Drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Navigation Pills */}
        <div className="p-2.5 grid grid-cols-3 gap-1.5 border-b border-white/60 bg-white/20">
          {[
            { id: 'OVERVIEW', label: 'Overview', icon: Activity },
            { id: 'EXPLORER', label: '3D Outpost', icon: Compass },
            { id: 'ENGINEERING', label: 'Grid & Flow', icon: Zap },
            { id: 'CREW', label: 'Crew', icon: Users },
            { id: 'RESEARCH', label: 'Citations', icon: BookOpen },
            { id: 'LOG', label: 'Log', icon: FileText }
          ].map((item) => {
            const Icon = item.icon;
            const isSelected = activeSection === item.id;

            return (
              <button
                key={item.id}
                onClick={() => onSelectSection(item.id as ActiveDrawerSection)}
                className={`p-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-all text-center ${
                  isSelected
                    ? 'bg-white shadow-sm border border-white text-[#12283E]'
                    : 'hover:bg-white/50 text-[#3B536D]'
                }`}
              >
                <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-[#2A6496] text-white' : 'bg-[#E8EEF5] text-[#2A6496]'}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] font-bold block">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Detail Content inside Drawer */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* SECTION 1: OVERVIEW */}
          {activeSection === 'OVERVIEW' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#6C849D]">
                  30-Day Expedition Status
                </span>
                <span className="text-xs font-mono font-bold text-[#2A6496]">
                  Day {mission.currentDay} of {mission.maxDays}
                </span>
              </div>

              {/* Directive 1: 30 Days */}
              <div className="glass-subcard p-3 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-[#12283E] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1E8E62]" />
                    1. Survive 30 Days at South Pole
                  </span>
                  <span className="text-[11px] font-mono font-bold text-[#1E8E62]">
                    {Math.round(((mission.currentDay - 1) / 30) * 100)}%
                  </span>
                </div>
                <div className="w-full bg-[#E8EEF5] h-2 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full bg-[#1E8E62] transition-all duration-500"
                    style={{ width: `${Math.min(100, ((mission.currentDay - 1) / 30) * 100)}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#3B536D]">
                  Survive low-angle sun phases and the 120-hour crater rim eclipse without depleting ECLSS reserves.
                </p>
              </div>

              {/* Directive 2: Battery Storage Buffer */}
              <div className="glass-subcard p-3 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-[#12283E] flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-[#D9822B]" />
                    2. Maintain 1,800 kWh Battery Buffer
                  </span>
                  <span className="text-[11px] font-mono font-bold text-[#D9822B]">
                    {Math.round((mission.energyStorageKwh / mission.maxEnergyKwh) * 100)}%
                  </span>
                </div>
                <div className="w-full bg-[#E8EEF5] h-2 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full bg-[#D9822B] transition-all duration-500"
                    style={{ width: `${Math.min(100, (mission.energyStorageKwh / mission.maxEnergyKwh) * 100)}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#3B536D]">
                  Currently {mission.energyStorageKwh} / {mission.maxEnergyKwh} kWh. Crucial for powering survival heaters during shadow ingress (Days 22–26).
                </p>
              </div>

              {/* Directive 3: Water Ice Extraction */}
              <div className="glass-subcard p-3 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-[#12283E] flex items-center gap-1.5">
                    <Droplet className="w-3.5 h-3.5 text-[#2A6496]" />
                    3. Extract Cryogenic Ice Volatiles
                  </span>
                  <span className="text-[11px] font-mono font-bold text-[#2A6496]">
                    {mission.waterReserveLiters} L Reserve
                  </span>
                </div>
                <div className="w-full bg-[#E8EEF5] h-2 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full bg-[#2A6496] transition-all duration-500"
                    style={{ width: `${Math.min(100, (mission.waterReserveLiters / 1200) * 100)}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#3B536D]">
                  Water supplies drinking rations, oxygen electrolysis, and regenerative fuel cell hydrogen loop.
                </p>
              </div>
            </div>
          )}

          {/* SECTION 2: OUTPOST EXPLORER */}
          {activeSection === 'EXPLORER' && (
            <div className="space-y-2.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6C849D] block">
                Selectable Outpost Modules (Click to Focus 3D Camera)
              </span>
              {Object.values(mission.structures).map((struct) => (
                <button
                  key={struct.id}
                  onClick={() => {
                    if (onSelectStructure) onSelectStructure(struct.id);
                  }}
                  className={`w-full glass-subcard p-3 flex items-center justify-between text-left hover:bg-white/80 transition-all border ${
                    mission.selectedStructureId === struct.id ? 'border-[#2A6496] shadow-sm bg-white' : 'border-white/70'
                  }`}
                >
                  <div className="flex-1 min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#12283E] block truncate">{struct.name}</span>
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#E8EEF5] text-[#2A6496]">
                        {struct.category}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#6C849D] block truncate mt-0.5">{struct.shortDescription}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#2A6496] shrink-0" />
                </button>
              ))}
            </div>
          )}

          {/* SECTION 3: ENGINEERING & RESOURCE FLOW DIAGRAM */}
          {activeSection === 'ENGINEERING' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#6C849D]">
                  Interactive Power Grid Flux
                </span>
                <span className="text-xs font-mono font-bold text-[#1E8E62] flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" /> +16.7 kW Surplus
                </span>
              </div>

              {/* Visual Flow Diagram */}
              <div className="glass-subcard p-3.5 space-y-3 bg-white/60">
                {/* Generation Node */}
                <div className="p-2.5 rounded-xl bg-[#FFF8E7] border border-[#FEE2B3] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#D9822B] text-white flex items-center justify-center font-bold">
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-[#12283E] block">VSAT Solar Array (120 m²)</span>
                      <span className="text-[10px] text-[#6C849D]">Grazing sunlight @ 1,361 W/m²</span>
                    </div>
                  </div>
                  <span className="text-xs font-bold font-mono text-[#D9822B]">+33.6 kW</span>
                </div>

                {/* Power Flow Down Indicator */}
                <div className="flex items-center justify-center py-0.5 text-[#2A6496]">
                  <ArrowRight className="w-4 h-4 rotate-90 animate-bounce" />
                </div>

                {/* Consumer Loads */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#6C849D] block">
                    Base Consumption Load: 16.9 kW
                  </span>
                  {[
                    { name: 'Hab Core & Sabatier Air Scrubber', draw: '4.2 kW', color: '#0E858E' },
                    { name: 'Cryogenic ISRU Sublimator (Ice Harvester)', draw: '8.0 kW', color: '#2A6496' },
                    { name: 'Hydroponic Greenhouse LED Array', draw: '3.0 kW', color: '#1E8E62' },
                    { name: 'Rover Dock Charging Pad', draw: '2.0 kW', color: '#6B46C1' },
                    { name: 'Radiation Bunker Avionics & Monitoring', draw: '0.8 kW', color: '#D9822B' }
                  ].map((load, idx) => (
                    <div key={idx} className="p-2 rounded-lg bg-white/70 border border-white/80 flex items-center justify-between text-xs">
                      <span className="text-[#3B536D] truncate max-w-[240px]">{load.name}</span>
                      <span className="font-mono font-bold text-[#D13438]">-{load.draw}</span>
                    </div>
                  ))}
                </div>

                {/* Net Surplus to Batteries */}
                <div className="pt-2 border-t border-white/80 p-2.5 rounded-xl bg-[#E8F5E9] border border-[#C8E6C9] flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-[#1B5E20] block">Regenerative Fuel Cell Buffer</span>
                    <span className="text-[10px] text-[#2E7D5B]">Charging buffer for Day 22 shadow</span>
                  </div>
                  <span className="text-xs font-bold font-mono text-[#1B5E20]">+16.7 kW Net</span>
                </div>
              </div>

              {/* Sabatier ECLSS Closed Loop */}
              <div className="glass-subcard p-3.5 space-y-2">
                <span className="text-xs font-bold text-[#12283E] block">
                  Closed-Loop Sabatier Methanation
                </span>
                <p className="text-[11px] text-[#3B536D] leading-relaxed">
                  CO₂ exhaled by 4 astronauts is reacted with hydrogen to regenerate <strong>2.47 kg O₂/day</strong> (73.5% closed-loop recovery). The remaining deficit is continuously supplied via water electrolysis.
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <ProvenanceBadge tier="NASA DERIVED" sourceLabel="NASA-STD-3001" />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4: CREW & DOSIMETRY */}
          {activeSection === 'CREW' && (
            <div className="space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6C849D] block">
                Artemis Flight Crew (4 Astronauts)
              </span>

              {mission.crew.map((member) => (
                <div key={member.id} className="glass-subcard p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div 
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-bold text-xs shadow-sm"
                        style={{ backgroundColor: member.avatarColor }}
                      >
                        {member.name.charAt(0)}
                      </div>
                      <div>
                        <span className="text-xs font-bold text-[#12283E] block">{member.name}</span>
                        <span className="text-[10px] text-[#6C849D]">{member.role}</span>
                      </div>
                    </div>

                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E8F5E9] text-[#1E8E62]">
                      Nominal
                    </span>
                  </div>

                  {/* Health & Morale Visual Meters */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 rounded-lg bg-white/60 border border-white/70">
                      <div className="flex justify-between items-center text-[10px] text-[#6C849D] mb-1">
                        <span className="flex items-center gap-1">
                          <Heart className="w-3 h-3 text-[#D13438]" /> Health
                        </span>
                        <span className="font-mono font-bold text-[#12283E]">{member.health}%</span>
                      </div>
                      <div className="w-full bg-[#E8EEF5] h-1.5 rounded-full overflow-hidden">
                        <div 
                          className="h-full rounded-full bg-[#1E8E62]"
                          style={{ width: `${member.health}%` }}
                        />
                      </div>
                    </div>

                    <div className="p-2 rounded-lg bg-white/60 border border-white/70">
                      <div className="flex justify-between items-center text-[10px] text-[#6C849D] mb-1">
                        <span className="flex items-center gap-1">
                          <Smile className="w-3 h-3 text-[#2A6496]" /> Morale
                        </span>
                        <span className="font-mono font-bold text-[#12283E]">{member.morale}%</span>
                      </div>
                      <div className="w-full bg-[#E8EEF5] h-1.5 rounded-full overflow-hidden">
                        <div 
                          className="h-full rounded-full bg-[#2A6496]"
                          style={{ width: `${member.morale}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Radiation Dosimeter */}
                  <div className="p-2 rounded-lg bg-white/40 border border-white/50 flex justify-between items-center text-[11px]">
                    <span className="text-[#6C849D] flex items-center gap-1">
                      <ShieldAlert className="w-3.5 h-3.5 text-[#D9822B]" /> Absorbed Dose:
                    </span>
                    <span className="font-mono font-bold text-[#D9822B]">
                      {member.absorbedDose.value} mSv (Well below limit)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SECTION 5: RESEARCH & CITATIONS */}
          {activeSection === 'RESEARCH' && (
            <div className="space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6C849D] block">
                Verified NASA Literature Base
              </span>

              <div className="glass-subcard p-3 space-y-1.5">
                <span className="text-xs font-bold text-[#12283E] block">NASA-STD-3001 Vol 2</span>
                <p className="text-[11px] text-[#3B536D] leading-relaxed">
                  Establishes the metabolic rate of 0.84 kg O₂/crew-day and 2.5 L water intake for active surface operations.
                </p>
                <ProvenanceBadge tier="NASA DERIVED" />
              </div>

              <div className="glass-subcard p-3 space-y-1.5">
                <span className="text-xs font-bold text-[#12283E] block">LRO LOLA & CRaTER Missions</span>
                <p className="text-[11px] text-[#3B536D] leading-relaxed">
                  Measured grazing polar solar illumination along Shackleton Crater rim and lunar cosmic ray dose rates (0.35–0.45 mSv/day unshielded).
                </p>
                <ProvenanceBadge tier="NASA MEASURED" />
              </div>

              <div className="glass-subcard p-3 space-y-1.5">
                <span className="text-xs font-bold text-[#12283E] block">LCROSS Cabeus Impact Data</span>
                <p className="text-[11px] text-[#3B536D] leading-relaxed">
                  Identified 5.5 wt% water ice in permanently shadowed polar cold traps, forming the basis for cryogenic sublimation ISRU.
                </p>
                <ProvenanceBadge tier="NASA MEASURED" />
              </div>
            </div>
          )}

          {/* SECTION 6: MISSION LOG */}
          {activeSection === 'LOG' && (
            <div className="space-y-2.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6C849D] block">
                Expedition Telemetry Timeline
              </span>
              {mission.log.map((entry) => (
                <div key={entry.id} className="glass-subcard p-3 space-y-1">
                  <div className="flex justify-between items-center text-[10px] font-mono text-[#6C849D]">
                    <span className="font-bold text-[#2A6496]">Day {entry.day}</span>
                    <ProvenanceBadge tier={entry.provenance} className="scale-75 origin-right" />
                  </div>
                  <span className="text-xs font-bold text-[#12283E] block leading-snug">{entry.title}</span>
                  <p className="text-[11px] text-[#3B536D] leading-relaxed">{entry.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-white/70 bg-white/40 flex justify-between items-center">
          <span className="text-[11px] text-[#6C849D] font-mono">
            Expedition Science: <strong className="text-[#2A6496] font-bold">{mission.sciencePoints} pts</strong>
          </span>
          <button
            onClick={onClose}
            className="btn-done-green text-xs font-bold px-5 py-2 rounded-full cursor-pointer hover:scale-105 active:scale-95 transition-all shadow-sm"
          >
            Done
          </button>
        </div>
      </aside>
    </div>
  );
};
