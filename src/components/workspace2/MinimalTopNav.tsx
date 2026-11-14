import React, { useState } from 'react';
import { 
  Menu, 
  RotateCcw, 
  Sparkles,
  Zap,
  Droplet,
  Wind,
  ShieldCheck,
  Compass,
  Users,
  Activity,
  FileText,
  X
} from 'lucide-react';
import type { ActiveDrawerSection, MissionState } from '../../types/scientific';

interface MinimalTopNavProps {
  mission: MissionState;
  onOpenDrawer: (section?: ActiveDrawerSection) => void;
  onOpenLibrary: () => void;
  onReset: () => void;
}

export const MinimalTopNav: React.FC<MinimalTopNavProps> = ({
  mission,
  onOpenDrawer,
  onOpenLibrary,
  onReset
}) => {
  const [showTutorial, setShowTutorial] = useState(true);
  const energyPercent = Math.round((mission.energyStorageKwh / mission.maxEnergyKwh) * 100);

  return (
    <header className="fixed top-4 left-4 right-4 z-30 flex flex-col gap-2 pointer-events-none select-none">
      {/* Primary Top HUD Navigation Bar (macOS 18px Window Style) */}
      <div className="flex items-center justify-between gap-3 w-full">
        
        {/* Left: Hamburger & Direct Quick Navigation Tabs */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {/* Hamburger Menu Button */}
          <button
            onClick={() => onOpenDrawer('OVERVIEW')}
            className="w-10 h-10 rounded-2xl glass-nav flex items-center justify-center text-[#12283E] hover:bg-white/85 active:scale-95 transition-all shadow-md group cursor-pointer"
            title="Open Mission Navigation Drawer"
          >
            <Menu className="w-5 h-5 text-[#12283E] group-hover:scale-110 transition-transform" />
          </button>

          {/* Mission Title Badge */}
          <div className="glass-nav px-3.5 py-1.5 flex items-center gap-2.5 shadow-sm">
            <span className="editorial-heading text-sm font-semibold tracking-tight text-[#12283E]">
              Lunar Frontier
            </span>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg bg-[#E8EEF5] text-[#2A6496]">
              Sol {mission.currentDay} / {mission.maxDays}
            </span>
          </div>

          {/* Direct Self-Explanatory Game Mode Tabs (No need to guess inside hamburger!) */}
          <div className="hidden lg:flex items-center gap-1.5 glass-nav p-1 shadow-sm">
            <button
              onClick={() => onOpenDrawer('OVERVIEW')}
              className="px-2.5 py-1 rounded-xl text-xs font-bold text-[#12283E] hover:bg-white/80 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5 text-[#2A6496]" />
              <span>Directives</span>
            </button>
            <button
              onClick={() => onOpenDrawer('ENGINEERING')}
              className="px-2.5 py-1 rounded-xl text-xs font-bold text-[#12283E] hover:bg-white/80 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-[#D9822B]" />
              <span>Power Grid</span>
            </button>
            <button
              onClick={() => onOpenDrawer('CREW')}
              className="px-2.5 py-1 rounded-xl text-xs font-bold text-[#12283E] hover:bg-white/80 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-[#1E8E62]" />
              <span>Crew (4)</span>
            </button>
            <button
              onClick={() => onOpenDrawer('EXPLORER')}
              className="px-2.5 py-1 rounded-xl text-xs font-bold text-[#12283E] hover:bg-white/80 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-[#6B46C1]" />
              <span>Outpost 3D</span>
            </button>
            <button
              onClick={() => onOpenDrawer('LOG')}
              className="px-2.5 py-1 rounded-xl text-xs font-bold text-[#12283E] hover:bg-white/80 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#2A6496]" />
              <span>Log</span>
            </button>
          </div>
        </div>

        {/* Center: Live Resource Vitals Display */}
        <div className="glass-nav px-4 py-1.5 pointer-events-auto flex items-center gap-4 md:gap-5 shadow-md border border-white/80">
          {/* Energy Battery */}
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-[#D9822B]/15 flex items-center justify-center text-[#D9822B]">
              <Zap className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="flex items-center gap-1 text-[9px] text-[#6C849D] font-medium">
                <span>Power</span>
                <span className="font-mono text-[8px]">({mission.energyStorageKwh} kWh)</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-xs font-bold font-mono text-[#12283E]">{energyPercent}%</span>
                <div className="w-10 bg-[#E8EEF5] h-1.5 rounded-md overflow-hidden">
                  <div className="h-full rounded-md bg-[#D9822B]" style={{ width: `${energyPercent}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Cabin O2 */}
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-[#0E858E]/15 flex items-center justify-center text-[#0E858E]">
              <Wind className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="text-[9px] text-[#6C849D] font-medium block">Cabin O₂</span>
              <div className="flex items-center gap-1">
                <span className="text-xs font-bold font-mono text-[#12283E]">{mission.oxygenCabinPercent}%</span>
                <div className="w-10 bg-[#E8EEF5] h-1.5 rounded-md overflow-hidden">
                  <div className="h-full rounded-md bg-[#0E858E]" style={{ width: `${Math.min(100, mission.oxygenCabinPercent)}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Water */}
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-[#2A6496]/15 flex items-center justify-center text-[#2A6496]">
              <Droplet className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="text-[9px] text-[#6C849D] font-medium block">Water</span>
              <div className="flex items-center gap-1">
                <span className="text-xs font-bold font-mono text-[#12283E]">{mission.waterReserveLiters} L</span>
                <div className="w-10 bg-[#E8EEF5] h-1.5 rounded-md overflow-hidden">
                  <div className="h-full rounded-md bg-[#2A6496]" style={{ width: `${Math.min(100, (mission.waterReserveLiters / 1000) * 100)}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Shielding */}
          <div className="hidden sm:flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-[#1E8E62]/15 flex items-center justify-center text-[#1E8E62]">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="text-[9px] text-[#6C849D] font-medium block">Shielding</span>
              <span className="text-xs font-bold font-mono text-[#1E8E62]">2m Regolith</span>
            </div>
          </div>
        </div>

        {/* Right: NASA Research & Reset Controls */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            onClick={onOpenLibrary}
            className="btn-glass-pill px-3 py-1.5 flex items-center gap-1.5 text-xs font-bold text-[#12283E] hover:text-[#2A6496] active:scale-95 shadow-sm cursor-pointer"
            title="NASA Open Science Hub & Space Apps Challenge Lab"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#2A6496]" />
            <span>NASA Science</span>
          </button>

          <button
            onClick={onReset}
            className="btn-glass-pill w-8 h-8 flex items-center justify-center text-[#6C849D] hover:text-[#12283E] active:scale-95 shadow-sm cursor-pointer"
            title="Restart Mission to Sol 1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Dismissible Kid-Friendly Commander Welcome / Goal Banner (Only on early sols) */}
      {showTutorial && mission.currentDay <= 3 && (
        <div className="self-center pointer-events-auto glass-nav px-4 py-2 flex items-center gap-3 shadow-lg border border-[#A9C7E8]/60 bg-white/80 animate-in fade-in duration-300 max-w-2xl">
          <span className="text-base">🚀</span>
          <p className="text-xs text-[#12283E] leading-snug flex-1">
            <strong>Mission Goal:</strong> Keep your 4 astronauts alive for <strong>30 lunar days</strong>! Charge your fuel cell battery above 1,600 kWh before the <strong>5-Day pitch-black eclipse on Day 22</strong>!
          </p>
          <button
            onClick={() => setShowTutorial(false)}
            className="px-2 py-0.5 rounded-lg bg-[#2A6496] text-white text-[10px] font-bold hover:bg-[#1E4E77] transition-colors cursor-pointer"
          >
            Got it!
          </button>
          <button
            onClick={() => setShowTutorial(false)}
            className="text-[#6C849D] hover:text-[#12283E] p-0.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </header>
  );
};
