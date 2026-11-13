import React from 'react';
import type { MissionState } from '../../types/scientific';
import { ProvenanceBadge } from '../glass/ProvenanceBadge';
import { 
  AlertTriangle, 
  Info, 
  Calendar,
  ArrowRight
} from 'lucide-react';

interface TimelineBarProps {
  mission: MissionState;
  onAdvanceDay: () => void;
}

export const TimelineBar: React.FC<TimelineBarProps> = ({ mission, onAdvanceDay }) => {
  const latestAlert = mission.alerts[mission.alerts.length - 1];

  return (
    <footer className="glass-panel w-full px-5 py-3 flex items-center justify-between gap-6 z-30 select-none">
      {/* Left: Mission Timeline Progress Tracker */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#183653]">
          <Calendar className="w-4 h-4 text-[#2E6DA4]" />
          <span>Timeline</span>
        </div>

        {/* 30-Day Step Indicator */}
        <div className="flex items-center gap-1">
          {Array.from({ length: 30 }).map((_, i) => {
            const dayNum = i + 1;
            const isCompleted = dayNum < mission.currentDay;
            const isCurrent = dayNum === mission.currentDay;
            const isShadow = dayNum >= 22 && dayNum <= 26;

            return (
              <div
                key={dayNum}
                title={`Day ${dayNum}${isShadow ? ' (Topographic Shadow Period)' : ''}`}
                className={`w-2 h-5 rounded-sm transition-all duration-300 ${
                  isCurrent
                    ? 'bg-[#2E6DA4] ring-2 ring-[#A9C7E8] h-6 scale-110'
                    : isCompleted
                    ? 'bg-[#2E7D5B]/80'
                    : isShadow
                    ? 'bg-[#C7821B]/40'
                    : 'bg-[#EAF0F7] border border-white'
                }`}
              />
            );
          })}
        </div>

        <span className="text-[11px] font-mono font-semibold text-[#6B8299]">
          Phase: {mission.currentDay <= 18 ? 'Polar Daylight (100%)' : mission.currentDay <= 21 ? 'Partial Shadow (40%)' : mission.currentDay <= 26 ? 'Night Shadow (0%)' : 'Recovery (100%)'}
        </span>
      </div>

      {/* Center: Live Mission Alert / Space Weather Notification */}
      <div className="flex-1 max-w-xl mx-2">
        {latestAlert && (
          <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-white/70 border border-white shadow-sm">
            {latestAlert.severity === 'critical' ? (
              <AlertTriangle className="w-4 h-4 text-[#BD3D3D] shrink-0" />
            ) : latestAlert.severity === 'warning' ? (
              <AlertTriangle className="w-4 h-4 text-[#C7821B] shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-[#2E6DA4] shrink-0" />
            )}
            <div className="flex-1 truncate">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-[#183653]">{latestAlert.title}</span>
                <ProvenanceBadge tier={latestAlert.provenance} className="scale-75 origin-left" />
              </div>
              <p className="text-[11px] text-[#425B74] truncate">{latestAlert.message}</p>
            </div>
          </div>
        )}
      </div>

      {/* Right: Primary Simulation Action Button (Advance Turn) */}
      <div className="flex items-center gap-3">
        <button
          onClick={onAdvanceDay}
          disabled={mission.currentDay >= mission.maxDays}
          className="glass-button primary text-xs font-bold px-5 py-2.5 flex items-center gap-2 shadow-md hover:scale-[1.02] active:scale-[0.98]"
        >
          <span>Advance 24 Hours</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </footer>
  );
};
