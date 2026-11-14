import React from 'react';
import { 
  Trophy, 
  RotateCcw,
  Star,
  Award,
  AlertOctagon,
  Heart,
  Droplet,
  Zap,
  Sparkles
} from 'lucide-react';
import type { MissionState } from '../../types/scientific';

interface MissionCompleteModalProps {
  mission: MissionState;
  onRestart: () => void;
}

export const MissionCompleteModal: React.FC<MissionCompleteModalProps> = ({ mission, onRestart }) => {
  const isSuccess = mission.missionStatus === 'COMPLETED_SUCCESS';

  // Calculate Star Rating (1 to 3 stars)
  const allCrewAlive = mission.crew.every(c => c.health > 50);
  const goodBattery = mission.energyStorageKwh > 400;
  const highScience = mission.sciencePoints >= 250;
  
  let starCount = 1;
  if (isSuccess) {
    if (allCrewAlive && goodBattery) starCount = 2;
    if (allCrewAlive && goodBattery && highScience) starCount = 3;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-[#070E17]/92 backdrop-blur-xl animate-in fade-in duration-300 select-none">
      <div className="w-full max-w-2xl rounded-2xl bg-[#0F1B2A]/95 border border-white/20 shadow-2xl p-6 md:p-8 text-center space-y-6 text-white">
        
        {/* Top Trophy or Failure Icon */}
        <div className={`w-18 h-18 rounded-2xl mx-auto flex items-center justify-center shadow-lg border ${
          isSuccess 
            ? 'bg-[#10B981]/20 text-[#34D399] border-[#34D399]/40' 
            : 'bg-[#EF4444]/20 text-[#F87171] border-[#F87171]/40'
        }`}>
          {isSuccess ? <Trophy className="w-10 h-10" /> : <AlertOctagon className="w-10 h-10" />}
        </div>

        {/* Title & Stars */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-mono uppercase font-bold tracking-widest text-[#94A3B8] block">
            Artemis Base Camp • Shackleton Rim • Sol 30 Debrief
          </span>

          <h2 className="editorial-heading text-3xl md:text-4xl font-bold tracking-tight text-white">
            {isSuccess ? '30-Day Expedition Victorious!' : 'Mission Terminated Early'}
          </h2>

          {isSuccess && (
            <div className="flex items-center justify-center gap-1.5 pt-1">
              {Array.from({ length: 3 }).map((_, i) => (
                <Star
                  key={i}
                  className={`w-6 h-6 ${
                    i < starCount 
                      ? 'text-[#F59E0B] fill-[#F59E0B] animate-bounce' 
                      : 'text-[#475569]'
                  }`}
                  style={{ animationDelay: `${i * 150}ms` }}
                />
              ))}
            </div>
          )}

          <p className="text-xs md:text-sm text-[#CBD5E1] max-w-lg mx-auto pt-1 leading-relaxed">
            {isSuccess
              ? 'Outstanding leadership, Commander! You survived the 120-hour polar eclipse, maintained life-support buffers, and established a sustained human presence on the Moon.'
              : mission.failureReason || 'Outpost vital life-support or power reserves were depleted.'}
          </p>
        </div>

        {/* Victory Badges Unlocked */}
        {isSuccess && (
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-2">
            <span className="text-[10px] uppercase font-bold tracking-wider text-[#94A3B8] flex items-center justify-center gap-1">
              <Award className="w-3.5 h-3.5 text-[#F59E0B]" /> Commendation Medals Earned
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="px-3 py-1 rounded-lg bg-[#3B82F6]/20 border border-[#3B82F6]/40 text-xs font-bold text-[#60A5FA]">
                🌑 120-Hour Eclipse Survivor
              </span>
              <span className="px-3 py-1 rounded-lg bg-[#10B981]/20 border border-[#10B981]/40 text-xs font-bold text-[#34D399]">
                👨‍🚀 Zero Casualties
              </span>
              <span className="px-3 py-1 rounded-lg bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 text-xs font-bold text-[#A78BFA]">
                🔬 NASA Science Pioneer ({mission.sciencePoints} pts)
              </span>
            </div>
          </div>
        )}

        {/* Failure Tactical Advice */}
        {!isSuccess && (
          <div className="p-4 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-left text-xs space-y-1">
            <span className="font-bold text-[#F87171] block">Tactical Post-Mortem Advice for Next Run:</span>
            <p className="text-[#CBD5E1] leading-relaxed">
              The 120-hour polar eclipse (Days 22–26) cuts all solar generation. During the daylight phase (Days 1–21), prioritize charging your regenerative fuel cells to at least <strong>1,600 kWh</strong> and avoid non-essential power drains!
            </p>
          </div>
        )}

        {/* Mission Stats Grid */}
        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
            <span className="text-[10px] text-[#94A3B8] flex items-center justify-center gap-1 font-medium">
              <Zap className="w-3.5 h-3.5 text-[#F59E0B]" /> Final Battery
            </span>
            <span className="text-base font-bold font-mono text-white block mt-1">
              {mission.energyStorageKwh} <span className="text-[10px] font-normal text-[#94A3B8]">kWh</span>
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
            <span className="text-[10px] text-[#94A3B8] flex items-center justify-center gap-1 font-medium">
              <Droplet className="w-3.5 h-3.5 text-[#38BDF8]" /> Water Reserves
            </span>
            <span className="text-base font-bold font-mono text-white block mt-1">
              {mission.waterReserveLiters} <span className="text-[10px] font-normal text-[#94A3B8]">L</span>
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
            <span className="text-[10px] text-[#94A3B8] flex items-center justify-center gap-1 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-[#34D399]" /> Science Score
            </span>
            <span className="text-base font-bold font-mono text-[#34D399] block mt-1">
              {mission.sciencePoints} <span className="text-[10px] font-normal text-[#94A3B8]">pts</span>
            </span>
          </div>
        </div>

        {/* Astronaut Status Summary */}
        <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 text-left text-xs space-y-2">
          <span className="font-bold text-white flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5 text-[#F43F5E]" /> Flight Crew Medical Debrief:
          </span>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            {mission.crew.map((c) => (
              <div key={c.id} className="flex justify-between items-center text-[#94A3B8]">
                <span>{c.name}:</span>
                <span className={`font-mono font-bold ${c.health > 50 ? 'text-[#34D399]' : 'text-[#F87171]'}`}>
                  {c.health}% Vitality
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Restart Button */}
        <div>
          <button
            onClick={onRestart}
            className="btn-done-green px-8 py-3.5 rounded-xl text-sm font-bold shadow-xl hover:scale-105 active:scale-95 transition-all inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Launch New 30-Day Expedition</span>
          </button>
        </div>
      </div>
    </div>
  );
};
