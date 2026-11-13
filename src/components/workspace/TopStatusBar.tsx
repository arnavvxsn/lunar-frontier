import React from 'react';
import type { MissionState } from '../../types/scientific';
import { ProvenanceBadge } from '../glass/ProvenanceBadge';
import { 
  Sun, 
  Zap, 
  Wind, 
  Droplet, 
  Sparkles,
  RotateCcw
} from 'lucide-react';

interface TopStatusBarProps {
  mission: MissionState;
  onReset: () => void;
  onToggleLibrary: () => void;
}

export const TopStatusBar: React.FC<TopStatusBarProps> = ({ mission, onReset, onToggleLibrary }) => {
  return (
    <header className="glass-panel w-full px-5 py-3 flex items-center justify-between gap-4 z-30 select-none">
      {/* Left: NASA Branding & Outpost Coordinates */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-full bg-[#183653] flex items-center justify-center text-white font-bold text-xs shadow-sm">
          <span className="text-[#A9C7E8] font-black tracking-tighter">LF</span>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold tracking-tight text-[#183653]">LUNAR FRONTIER</h1>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#DCE8F5] text-[#2E6DA4]">
              ARTEMIS EXPEDITION
            </span>
          </div>
          <p className="text-[11px] text-[#6B8299] flex items-center gap-1 font-mono">
            <span>OUTPOST MALAPERT</span>
            <span>•</span>
            <span>SHACKLETON RIM (89.9° S, 120.0° E)</span>
          </p>
        </div>
      </div>

      {/* Center: Real-Time Telemetry Gauges (Scientific High-Contrast Monospace) */}
      <div className="flex items-center gap-5">
        {/* Day Clock */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/70 border border-white shadow-sm">
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-[#6B8299] block tracking-wider">Mission Elapsed</span>
            <span className="text-sm font-bold font-mono text-[#183653]">
              Day {mission.currentDay} <span className="text-xs font-normal text-[#6B8299]">/ {mission.maxDays}</span>
            </span>
          </div>
        </div>

        {/* Solar Illumination */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/70 border border-white shadow-sm">
          <Sun className="w-4 h-4 text-[#D49A32]" />
          <div>
            <div className="flex items-center gap-1">
              <span className="text-[10px] uppercase font-bold text-[#6B8299] tracking-wider">Sunlight</span>
              <ProvenanceBadge tier={mission.solarIllumination.provenance} className="scale-75 origin-left" />
            </div>
            <span className="text-sm font-bold font-mono text-[#183653]">
              {mission.solarIllumination.value}% <span className="text-[10px] text-[#6B8299]">elev 2.4°</span>
            </span>
          </div>
        </div>

        {/* Net Power Surplus */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/70 border border-white shadow-sm">
          <Zap className="w-4 h-4 text-[#2E6DA4]" />
          <div>
            <div className="flex items-center gap-1">
              <span className="text-[10px] uppercase font-bold text-[#6B8299] tracking-wider">Grid Balance</span>
              <ProvenanceBadge tier={mission.netPower.provenance} className="scale-75 origin-left" />
            </div>
            <span className="text-sm font-bold font-mono text-[#2E7D5B]">
              +{mission.netPower.value} <span className="text-xs font-normal text-[#425B74]">kW surplus</span>
            </span>
          </div>
        </div>

        {/* Oxygen Biosphere */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/70 border border-white shadow-sm">
          <Wind className="w-4 h-4 text-[#3E8D76]" />
          <div>
            <span className="text-[10px] uppercase font-bold text-[#6B8299] block tracking-wider">Cabin O₂</span>
            <span className="text-sm font-bold font-mono text-[#183653]">
              {mission.oxygenLevel.value}% <span className="text-[10px] text-[#2E7D5B]">Nominal</span>
            </span>
          </div>
        </div>

        {/* Water Stockpile */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/70 border border-white shadow-sm">
          <Droplet className="w-4 h-4 text-[#2E6DA4]" />
          <div>
            <span className="text-[10px] uppercase font-bold text-[#6B8299] block tracking-wider">Water Reserve</span>
            <span className="text-sm font-bold font-mono text-[#183653]">
              {mission.waterReserve.value} <span className="text-xs font-normal text-[#425B74]">L</span>
            </span>
          </div>
        </div>
      </div>

      {/* Right: Actions & NASA Library Toggle */}
      <div className="flex items-center gap-2">
        <button 
          onClick={onToggleLibrary}
          className="glass-button text-xs font-semibold text-[#183653] hover:text-[#2E6DA4]"
          title="Open NASA verified research citations & data provenance"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#2E6DA4]" />
          NASA Research
        </button>

        <button 
          onClick={onReset}
          className="glass-button text-xs font-semibold text-[#6B8299] hover:text-[#183653]"
          title="Reset simulation to Day 1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
