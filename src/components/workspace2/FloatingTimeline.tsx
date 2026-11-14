import React from 'react';
import { 
  Calendar, 
  ArrowRight,
  Sparkles,
  Zap,
  Droplet,
  Sprout,
  Sun
} from 'lucide-react';
import type { MissionState } from '../../types/scientific';

interface FloatingTimelineProps {
  mission: MissionState;
  onAdvanceDay: () => void;
  onOpenLog: () => void;
  onTriggerTacticalAction?: (actionId: 'ROVER_ICE' | 'HARVEST_CROPS' | 'BOOST_POWER' | 'CLEAN_PANELS') => void;
}

export const FloatingTimeline: React.FC<FloatingTimelineProps> = ({
  mission,
  onAdvanceDay,
  onOpenLog,
  onTriggerTacticalAction
}) => {
  const latestLog = mission.log[mission.log.length - 1];
  const isEclipse = mission.currentDay >= 22 && mission.currentDay <= 26;

  return (
    <footer className="fixed bottom-4 left-4 right-4 z-30 flex flex-col gap-2 pointer-events-none select-none">
      
      {/* Tactical Base Command Bar (Real Video Game Interactive Actions!) */}
      {onTriggerTacticalAction && mission.missionStatus === 'IN_PROGRESS' && (
        <div className="self-center pointer-events-auto glass-nav px-3 py-1.5 flex items-center gap-2 shadow-lg border border-white/80 bg-white/70 animate-in fade-in duration-300">
          <span className="text-[10px] font-mono font-bold uppercase text-[#6C849D] px-1 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#2A6496]" /> Actions:
          </span>

          <button
            onClick={() => onTriggerTacticalAction('ROVER_ICE')}
            className="px-2.5 py-1 rounded-xl bg-white/80 hover:bg-white text-[#12283E] text-xs font-bold transition-all shadow-sm border border-white/90 flex items-center gap-1.5 active:scale-95 cursor-pointer"
            title="Dispatch Rover into crater shadow (+35 L Water, costs 40 kWh power)"
          >
            <Droplet className="w-3.5 h-3.5 text-[#2A6496]" />
            <span>Mine Ice (+35L)</span>
          </button>

          <button
            onClick={() => onTriggerTacticalAction('HARVEST_CROPS')}
            className="px-2.5 py-1 rounded-xl bg-white/80 hover:bg-white text-[#12283E] text-xs font-bold transition-all shadow-sm border border-white/90 flex items-center gap-1.5 active:scale-95 cursor-pointer"
            title="Pick fresh tomatoes & wheat (+Salads, +6% Crew Morale, costs 15 kWh)"
          >
            <Sprout className="w-3.5 h-3.5 text-[#1E8E62]" />
            <span>Harvest Crops</span>
          </button>

          <button
            onClick={() => onTriggerTacticalAction('BOOST_POWER')}
            className="px-2.5 py-1 rounded-xl bg-white/80 hover:bg-white text-[#12283E] text-xs font-bold transition-all shadow-sm border border-white/90 flex items-center gap-1.5 active:scale-95 cursor-pointer"
            title="Overcharge fuel cells (+75 kWh battery storage, costs 15 science)"
          >
            <Zap className="w-3.5 h-3.5 text-[#D9822B]" />
            <span>Overcharge (+75 kWh)</span>
          </button>

          <button
            onClick={() => onTriggerTacticalAction('CLEAN_PANELS')}
            className="px-2.5 py-1 rounded-xl bg-white/80 hover:bg-white text-[#12283E] text-xs font-bold transition-all shadow-sm border border-white/90 flex items-center gap-1.5 active:scale-95 cursor-pointer"
            title="Pulse Electric Dust Shield to sweep abrasive regolith dust (+10% solar output)"
          >
            <Sun className="w-3.5 h-3.5 text-[#D9822B]" />
            <span>Dust Sweep</span>
          </button>
        </div>
      )}

      {/* Main Timeline Bar */}
      <div className="flex items-center justify-between gap-3 w-full">
        {/* Left: 30-Day Step Indicator & Day Phase */}
        <div className="glass-floating-card px-4 py-2 pointer-events-auto flex items-center gap-3.5 shadow-md border border-white/80">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#2A6496]" />
            <span className="text-xs font-bold text-[#12283E]">Sol Strip</span>
          </div>

          {/* Visual 30-Day Pip Strip */}
          <div className="flex items-center gap-1">
            {Array.from({ length: 30 }).map((_, i) => {
              const dayNum = i + 1;
              const isCompleted = dayNum < mission.currentDay;
              const isCurrent = dayNum === mission.currentDay;
              const isShadow = dayNum >= 22 && dayNum <= 26;

              return (
                <div
                  key={dayNum}
                  title={`Sol ${dayNum}${isShadow ? ' (120-Hour Topographic Eclipse)' : ''}`}
                  className={`w-1.5 h-[18px] rounded-md transition-all duration-300 ${
                    isCurrent
                      ? 'bg-[#2A6496] ring-2 ring-white scale-125 h-5.5'
                      : isCompleted
                      ? 'bg-[#1E8E62]'
                      : isShadow
                      ? 'bg-[#D9822B]/60'
                      : 'bg-[#EDF3F9] border border-white/60'
                  }`}
                />
              );
            })}
          </div>

          <span className="text-[11px] font-mono text-[#6C849D]">
            {isEclipse ? '🌑 Eclipse Active' : `${Math.round(((mission.currentDay - 1) / 30) * 100)}% Survived`}
          </span>
        </div>

        {/* Center: Latest Mission Transmission or Dilemma notification */}
        {latestLog && (
          <button
            onClick={onOpenLog}
            className="glass-floating-card px-4 py-2 pointer-events-auto flex items-center gap-2.5 shadow-md border border-white/80 max-w-md hover:bg-white/70 active:scale-98 transition-all text-left cursor-pointer truncate"
          >
            <span className="w-2 h-2 rounded-full bg-[#1E8E62] animate-pulse shrink-0" />
            <div className="truncate">
              <span className="text-[9px] uppercase font-bold text-[#6C849D] tracking-wider block">
                Mission Log • Sol {latestLog.day}
              </span>
              <p className="text-xs font-semibold text-[#12283E] truncate">
                {latestLog.title}
              </p>
            </div>
          </button>
        )}

        {/* Right: Primary Distinct Action Button (macOS 14px radius) */}
        <div className="pointer-events-auto">
          <button
            onClick={onAdvanceDay}
            disabled={mission.currentDay >= mission.maxDays}
            className="btn-done-green px-5 py-2.5 rounded-xl flex items-center gap-2.5 text-xs font-bold tracking-wide active:scale-95 transition-all shadow-lg cursor-pointer"
          >
            <span>Complete Sol {mission.currentDay}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </footer>
  );
};
