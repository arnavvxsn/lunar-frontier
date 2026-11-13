import React from 'react';
import { 
  Calendar, 
  ArrowRight
} from 'lucide-react';
import type { MissionState } from '../../types/scientific';

interface FloatingTimelineProps {
  mission: MissionState;
  onAdvanceDay: () => void;
  onOpenLog: () => void;
}

export const FloatingTimeline: React.FC<FloatingTimelineProps> = ({
  mission,
  onAdvanceDay,
  onOpenLog
}) => {
  const latestLog = mission.log[mission.log.length - 1];

  return (
    <footer className="fixed bottom-4 left-4 right-4 z-30 flex items-center justify-between pointer-events-none select-none">
      {/* Left: 30-Day Step Indicator & Day Phase */}
      <div className="glass-floating-card px-4 py-2.5 pointer-events-auto flex items-center gap-3.5 shadow-lg border border-white/80">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#2A6496]" />
          <span className="text-xs font-bold text-[#12283E]">Timeline</span>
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
                title={`Day ${dayNum}${isShadow ? ' (120-Hour Topographic Eclipse)' : ''}`}
                className={`w-1.5 h-[18px] rounded-full transition-all duration-300 ${
                  isCurrent
                    ? 'bg-[#2A6496] ring-2 ring-white scale-125 h-6'
                    : isCompleted
                    ? 'bg-[#1E8E62]'
                    : isShadow
                    ? 'bg-[#D9822B]/50'
                    : 'bg-[#EDF3F9] border border-white/60'
                }`}
              />
            );
          })}
        </div>

        <span className="text-[11px] font-mono text-[#6C849D]">
          {Math.round(((mission.currentDay - 1) / 30) * 100)}% Complete
        </span>
      </div>

      {/* Center: Latest Mission Transmission or Dilemma notification */}
      {latestLog && (
        <button
          onClick={onOpenLog}
          className="glass-floating-card px-4 py-2 pointer-events-auto flex items-center gap-2.5 shadow-md border border-white/80 max-w-md hover:bg-white/70 active:scale-98 transition-all text-left"
        >
          <span className="w-2 h-2 rounded-full bg-[#1E8E62] animate-pulse shrink-0" />
          <div className="truncate">
            <span className="text-[10px] uppercase font-bold text-[#6C849D] tracking-wider block">
              Mission Log • Day {latestLog.day}
            </span>
            <p className="text-xs font-semibold text-[#12283E] truncate">
              {latestLog.title}
            </p>
          </div>
        </button>
      )}

      {/* Right: Primary Distinct Action Button (Emerald Green for Done / Advance) */}
      <div className="pointer-events-auto">
        <button
          onClick={onAdvanceDay}
          disabled={mission.currentDay >= mission.maxDays}
          className="btn-done-green px-5 py-2.5 rounded-full flex items-center gap-2.5 text-xs font-bold tracking-wide active:scale-95 transition-all shadow-lg cursor-pointer"
        >
          <span>Advance 24 Hours</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </footer>
  );
};
