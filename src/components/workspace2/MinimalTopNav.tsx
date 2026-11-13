import React from 'react';
import { 
  Menu, 
  RotateCcw, 
  Sparkles,
  Zap,
  Droplet,
  Wind,
  ShieldCheck
} from 'lucide-react';
import type { MissionState } from '../../types/scientific';

interface MinimalTopNavProps {
  mission: MissionState;
  onOpenDrawer: () => void;
  onOpenLibrary: () => void;
  onReset: () => void;
}

export const MinimalTopNav: React.FC<MinimalTopNavProps> = ({
  mission,
  onOpenDrawer,
  onOpenLibrary,
  onReset
}) => {
  const energyPercent = Math.round((mission.energyStorageKwh / mission.maxEnergyKwh) * 100);

  return (
    <header className="fixed top-4 left-4 right-4 z-30 flex items-center justify-between pointer-events-none select-none">
      {/* Left: Hamburger Menu & Editorial Mission Title */}
      <div className="flex items-center gap-3 pointer-events-auto">
        <button
          onClick={onOpenDrawer}
          className="w-11 h-11 rounded-full glass-nav flex items-center justify-center text-[#12283E] hover:bg-white/80 active:scale-95 transition-all shadow-md group cursor-pointer"
          title="Open Mission Navigation Drawer"
        >
          <Menu className="w-5 h-5 text-[#12283E] group-hover:scale-110 transition-transform" />
        </button>

        <div className="glass-nav px-4 py-2 flex items-center gap-3.5 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="editorial-heading text-sm font-semibold tracking-tight text-[#12283E]">
                Lunar Frontier
              </span>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#E8EEF5] text-[#2A6496]">
                Day {mission.currentDay} / {mission.maxDays}
              </span>
            </div>
            <p className="text-[10px] text-[#6C849D] font-mono flex items-center gap-1.5 mt-0.5">
              <span>Shackleton Rim (89.9° S)</span>
              <span>•</span>
              <span className="text-[#1E8E62] font-semibold">
                {mission.currentDay <= 18 ? 'Continuous Sunlight' : mission.currentDay <= 21 ? 'Partial Rim Shadow' : mission.currentDay <= 26 ? 'Night Eclipse' : 'Solar Recovery'}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Center: Compact Floating Resource Vitals (Frosted Glass Pill) */}
      <div className="glass-nav px-5 py-2 pointer-events-auto flex items-center gap-6 shadow-md border border-white/80">
        {/* Power Reserve */}
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-[#D9822B]/15 flex items-center justify-center text-[#D9822B]">
            <Zap className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="flex items-center gap-1 text-[10px] text-[#6C849D] font-medium">
              <span>Energy</span>
              <span className="font-mono text-[9px]">({mission.energyStorageKwh} kWh)</span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xs font-bold font-mono text-[#12283E]">
                {energyPercent}%
              </span>
              <div className="w-12 bg-[#E8EEF5] h-1.5 rounded-full overflow-hidden">
                <div 
                  className="h-full rounded-full bg-[#D9822B] transition-all duration-300" 
                  style={{ width: `${energyPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Oxygen */}
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-[#0E858E]/15 flex items-center justify-center text-[#0E858E]">
            <Wind className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="text-[10px] text-[#6C849D] font-medium block">Cabin O₂</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xs font-bold font-mono text-[#12283E]">
                {mission.oxygenCabinPercent}%
              </span>
              <div className="w-12 bg-[#E8EEF5] h-1.5 rounded-full overflow-hidden">
                <div 
                  className="h-full rounded-full bg-[#0E858E] transition-all duration-300" 
                  style={{ width: `${Math.min(100, mission.oxygenCabinPercent)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Water */}
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-[#2A6496]/15 flex items-center justify-center text-[#2A6496]">
            <Droplet className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="text-[10px] text-[#6C849D] font-medium block">Water</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xs font-bold font-mono text-[#12283E]">
                {mission.waterReserveLiters} L
              </span>
              <div className="w-12 bg-[#E8EEF5] h-1.5 rounded-full overflow-hidden">
                <div 
                  className="h-full rounded-full bg-[#2A6496] transition-all duration-300" 
                  style={{ width: `${Math.min(100, (mission.waterReserveLiters / 1000) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Radiation Buffer */}
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-[#1E8E62]/15 flex items-center justify-center text-[#1E8E62]">
            <ShieldCheck className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="text-[10px] text-[#6C849D] font-medium block">Shielding</span>
            <span className="text-xs font-bold font-mono text-[#1E8E62] block mt-0.5">
              Nominal (2m)
            </span>
          </div>
        </div>
      </div>

      {/* Right: Scientific Provenance & Quick Reset Controls */}
      <div className="flex items-center gap-2 pointer-events-auto">
        <button
          onClick={onOpenLibrary}
          className="btn-glass-pill px-3.5 py-2 flex items-center gap-1.5 text-xs font-semibold hover:text-[#2A6496] active:scale-95 shadow-sm cursor-pointer"
          title="NASA Scientific Research & Provenance Library"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#2A6496]" />
          <span>NASA Research</span>
        </button>

        <button
          onClick={onReset}
          className="btn-glass-pill w-9 h-9 flex items-center justify-center text-[#6C849D] hover:text-[#12283E] active:scale-95 shadow-sm cursor-pointer"
          title="Reset Mission to Day 1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
