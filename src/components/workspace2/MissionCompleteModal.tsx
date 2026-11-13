import React from 'react';
import { 
  Trophy, 
  RotateCcw
} from 'lucide-react';
import type { MissionState } from '../../types/scientific';

interface MissionCompleteModalProps {
  mission: MissionState;
  onRestart: () => void;
}

export const MissionCompleteModal: React.FC<MissionCompleteModalProps> = ({ mission, onRestart }) => {
  const isSuccess = mission.missionStatus === 'COMPLETED_SUCCESS';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#12283E]/40 backdrop-blur-md animate-in fade-in duration-300 select-none">
      <div className="glass-drawer w-full max-w-2xl rounded-3xl flex flex-col overflow-hidden shadow-2xl border border-white/90 p-8 text-center space-y-6">
        {/* Badge Icon */}
        <div className="w-16 h-16 rounded-full bg-[#1E8E62]/15 text-[#1E8E62] mx-auto flex items-center justify-center shadow-inner border border-white">
          <Trophy className="w-8 h-8" />
        </div>

        <div>
          <span className="text-[11px] font-mono uppercase font-bold text-[#2A6496] tracking-widest block mb-1">
            Artemis Outpost Malapert • Mission Debrief
          </span>
          <h2 className="editorial-heading text-3xl font-bold text-[#12283E]">
            {isSuccess ? '30-Day Expedition Completed' : 'Mission Terminated'}
          </h2>
          <p className="text-sm text-[#3B536D] max-w-md mx-auto mt-2 leading-relaxed">
            {isSuccess
              ? 'Congratulations, Mission Commander. You navigated polar sun and eclipse cycles, conserved essential ECLSS buffers, and achieved all primary directives.'
              : mission.failureReason || 'Outpost vital resources were depleted.'}
          </p>
        </div>

        {/* Mission Scorecards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="glass-subcard p-4">
            <span className="text-[10px] uppercase font-bold text-[#6C849D] block mb-1">
              Final Energy Buffer
            </span>
            <span className="text-lg font-bold font-mono text-[#12283E]">
              {mission.energyStorageKwh} <span className="text-xs text-[#6C849D]">kWh</span>
            </span>
          </div>

          <div className="glass-subcard p-4">
            <span className="text-[10px] uppercase font-bold text-[#6C849D] block mb-1">
              Water Reserves
            </span>
            <span className="text-lg font-bold font-mono text-[#2A6496]">
              {mission.waterReserveLiters} <span className="text-xs text-[#6C849D]">L</span>
            </span>
          </div>

          <div className="glass-subcard p-4">
            <span className="text-[10px] uppercase font-bold text-[#6C849D] block mb-1">
              Science Points
            </span>
            <span className="text-lg font-bold font-mono text-[#1E8E62]">
              {mission.sciencePoints}
            </span>
          </div>
        </div>

        {/* Crew Status Summary */}
        <div className="glass-subcard p-4 text-left">
          <span className="text-xs font-bold text-[#12283E] block mb-2">
            Astronaut Vitality & Dosimetry Report:
          </span>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {mission.crew.map((c) => (
              <div key={c.id} className="flex justify-between items-center text-[#3B536D]">
                <span>{c.name}:</span>
                <span className="font-mono font-semibold text-[#1E8E62]">{c.health}% (Dose: {c.absorbedDose.value} mSv)</span>
              </div>
            ))}
          </div>
        </div>

        {/* Restart Button */}
        <div>
          <button
            onClick={onRestart}
            className="btn-done-green px-6 py-3 rounded-full text-sm font-bold shadow-lg hover:scale-105 active:scale-95 transition-all inline-flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Launch New 30-Day Expedition</span>
          </button>
        </div>
      </div>
    </div>
  );
};
