import React from 'react';
import { 
  X, 
  Compass, 
  Zap, 
  Users, 
  BookOpen, 
  FileText, 
  Activity,
  ChevronRight
} from 'lucide-react';
import type { ActiveDrawerSection, MissionState } from '../../types/scientific';
import { ProvenanceBadge } from '../glass/ProvenanceBadge';

interface NavigationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeSection: ActiveDrawerSection;
  onSelectSection: (section: ActiveDrawerSection) => void;
  mission: MissionState;
}

export const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  isOpen,
  onClose,
  activeSection,
  onSelectSection,
  mission
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-40 flex">
      {/* Semi-transparent Backdrop - Clicking closes drawer */}
      <div 
        onClick={onClose}
        className="fixed inset-0 bg-[#12283E]/20 backdrop-blur-sm animate-in fade-in duration-200"
      />

      {/* Frosted Glass Side Drawer (VisionOS Floating Surface) */}
      <aside className="relative w-[380px] h-full glass-drawer z-50 flex flex-col shadow-2xl border-r border-white/80 animate-in slide-in-from-left duration-300">
        {/* Drawer Header */}
        <div className="p-5 border-b border-white/70 bg-white/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#12283E] text-white flex items-center justify-center font-bold text-xs shadow-sm">
              <span className="text-[#A9C7E8]">LF</span>
            </div>
            <div>
              <h2 className="editorial-heading text-base font-bold text-[#12283E]">
                Mission Navigation
              </h2>
              <span className="text-[10px] text-[#6C849D] font-mono">
                Outpost Malapert • Artemis Base
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white text-[#6C849D] hover:text-[#12283E] transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Navigation Items */}
        <div className="p-3 space-y-1.5 border-b border-white/60 bg-white/20">
          {[
            { id: 'OVERVIEW', label: 'Mission Overview', icon: Activity, desc: 'Executive vitals & 30-day goals' },
            { id: 'EXPLORER', label: 'Outpost Explorer', icon: Compass, desc: 'Select & orbit 3D lunar modules' },
            { id: 'ENGINEERING', label: 'Engineering & Grid', icon: Zap, desc: 'Power routing & ECLSS loops' },
            { id: 'CREW', label: 'Crew & Life Support', icon: Users, desc: '4 astronauts & radiation badges' },
            { id: 'RESEARCH', label: 'NASA Research Centre', icon: BookOpen, desc: 'Verified datasets & citations' },
            { id: 'LOG', label: 'Mission Log', icon: FileText, desc: 'Telemetry & event history' }
          ].map((item) => {
            const Icon = item.icon;
            const isSelected = activeSection === item.id;

            return (
              <button
                key={item.id}
                onClick={() => onSelectSection(item.id as ActiveDrawerSection)}
                className={`w-full p-2.5 rounded-xl flex items-center justify-between transition-all text-left ${
                  isSelected
                    ? 'bg-white shadow-sm border border-white text-[#12283E]'
                    : 'hover:bg-white/50 text-[#3B536D]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${isSelected ? 'bg-[#2A6496] text-white' : 'bg-[#E8EEF5] text-[#2A6496]'}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold block">{item.label}</span>
                    <span className="text-[10px] text-[#6C849D]">{item.desc}</span>
                  </div>
                </div>
                <ChevronRight className={`w-4 h-4 ${isSelected ? 'text-[#2A6496]' : 'text-[#6C849D]/50'}`} />
              </button>
            );
          })}
        </div>

        {/* Dynamic Detail Content inside Drawer */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {activeSection === 'OVERVIEW' && (
            <div className="space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6C849D] block">
                Primary Mission Directives
              </span>
              <div className="glass-subcard p-3 space-y-1">
                <span className="text-xs font-bold text-[#12283E] block">1. Survive 30 Days at Shackleton</span>
                <p className="text-[11px] text-[#3B536D] leading-relaxed">
                  Maintain life-support reserves and crew radiation exposure well within NASA career benchmarks.
                </p>
              </div>
              <div className="glass-subcard p-3 space-y-1">
                <span className="text-xs font-bold text-[#12283E] block">2. Charge 1,800 kWh Battery Buffer</span>
                <p className="text-[11px] text-[#3B536D] leading-relaxed">
                  Currently {Math.round((mission.energyStorageKwh / mission.maxEnergyKwh) * 100)}% ({mission.energyStorageKwh} kWh). Must reach 100% before Day 22 shadow ingress.
                </p>
              </div>
              <div className="glass-subcard p-3 space-y-1">
                <span className="text-xs font-bold text-[#12283E] block">3. Harvest 100 kg Water Ice</span>
                <p className="text-[11px] text-[#3B536D] leading-relaxed">
                  Sublimate cryogenic volatiles from permanently shadowed cold-traps.
                </p>
              </div>
            </div>
          )}

          {activeSection === 'EXPLORER' && (
            <div className="space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6C849D] block">
                Selectable Outpost Modules
              </span>
              {Object.values(mission.structures).map((struct) => (
                <div key={struct.id} className="glass-subcard p-2.5 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-[#12283E] block">{struct.name}</span>
                    <span className="text-[10px] text-[#6C849D]">{struct.shortDescription}</span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E8F5E9] text-[#1E8E62]">
                    {struct.status}
                  </span>
                </div>
              ))}
            </div>
          )}

          {activeSection === 'ENGINEERING' && (
            <div className="space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6C849D] block">
                Engineering Resource Loops
              </span>
              <div className="glass-subcard p-3 space-y-1.5">
                <div className="flex justify-between items-center text-xs font-bold text-[#12283E]">
                  <span>Power Grid Flux</span>
                  <span className="font-mono text-[#1E8E62]">+16.7 kW surplus</span>
                </div>
                <p className="text-[11px] text-[#3B536D]">
                  33.6 kW solar generation exceeds 16.9 kW daytime load; charging fuel cells.
                </p>
                <ProvenanceBadge tier="NASA DERIVED" sourceLabel="TSIS-1 + VSAT" />
              </div>

              <div className="glass-subcard p-3 space-y-1.5">
                <div className="flex justify-between items-center text-xs font-bold text-[#12283E]">
                  <span>Sabatier Methanation</span>
                  <span className="font-mono text-[#2A6496]">73.5% O₂ Recycled</span>
                </div>
                <p className="text-[11px] text-[#3B536D]">
                  Recovers 2.47 kg O₂/day from expired CO₂. Deficit made up by water electrolysis.
                </p>
                <ProvenanceBadge tier="NASA DERIVED" sourceLabel="NASA-STD-3001" />
              </div>
            </div>
          )}

          {activeSection === 'CREW' && (
            <div className="space-y-2.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6C849D] block">
                Flight Crew Health & Dosimetry
              </span>
              {mission.crew.map((member) => (
                <div key={member.id} className="glass-subcard p-3 space-y-1">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs font-bold text-[#12283E] block">{member.name}</span>
                      <span className="text-[10px] text-[#2A6496]">{member.role}</span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E8F5E9] text-[#1E8E62]">
                      {member.health}% Vitality
                    </span>
                  </div>
                  <div className="pt-1 border-t border-white/50 flex justify-between text-[10px] text-[#6C849D]">
                    <span>Specialty: {member.specialty}</span>
                    <span className="font-mono font-semibold text-[#D9822B]">
                      {member.absorbedDose.value} mSv
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeSection === 'RESEARCH' && (
            <div className="space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6C849D] block">
                NASA Citation Library
              </span>
              <div className="glass-subcard p-3 space-y-1">
                <span className="text-xs font-bold text-[#12283E] block">NASA-STD-3001 Vol 2</span>
                <p className="text-[11px] text-[#3B536D]">
                  Standard metabolic rates for human spaceflight (0.84 kg O₂/crew-day, 2.5 L water/crew-day).
                </p>
                <ProvenanceBadge tier="NASA DERIVED" />
              </div>

              <div className="glass-subcard p-3 space-y-1">
                <span className="text-xs font-bold text-[#12283E] block">LRO LOLA & CRaTER</span>
                <p className="text-[11px] text-[#3B536D]">
                  South Pole crater rim illumination profiles and surface cosmic ray dosage measurements.
                </p>
                <ProvenanceBadge tier="NASA MEASURED" />
              </div>
            </div>
          )}

          {activeSection === 'LOG' && (
            <div className="space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6C849D] block">
                Mission Event History
              </span>
              {mission.log.map((entry) => (
                <div key={entry.id} className="glass-subcard p-2.5 space-y-1">
                  <div className="flex justify-between items-center text-[10px] font-mono text-[#6C849D]">
                    <span>Day {entry.day}</span>
                    <ProvenanceBadge tier={entry.provenance} className="scale-75 origin-right" />
                  </div>
                  <span className="text-xs font-bold text-[#12283E] block">{entry.title}</span>
                  <p className="text-[11px] text-[#3B536D] leading-relaxed">{entry.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-white/70 bg-white/40 flex justify-between items-center">
          <span className="text-[10px] text-[#6C849D] font-mono">
            Science Points: <strong className="text-[#2A6496] font-bold">{mission.sciencePoints}</strong>
          </span>
          <button
            onClick={onClose}
            className="btn-done-green text-xs font-bold px-4 py-1.5 rounded-full"
          >
            Done
          </button>
        </div>
      </aside>
    </div>
  );
};
