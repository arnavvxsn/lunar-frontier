import React from 'react';
import { 
  Zap, 
  Droplet, 
  Wind, 
  ShieldCheck, 
  Sparkles, 
  ArrowRight,
  Moon,
  Sun,
  AlertTriangle
} from 'lucide-react';
import type { MissionState } from '../../types/scientific';

interface DayTransitionModalProps {
  isOpen: boolean;
  onContinue: () => void;
  dayCompleted: number;
  mission: MissionState;
}

export const DayTransitionModal: React.FC<DayTransitionModalProps> = ({
  isOpen,
  onContinue,
  dayCompleted,
  mission
}) => {
  if (!isOpen) return null;

  const isEclipse = dayCompleted >= 22 && dayCompleted <= 26;
  const isApproachingEclipse = dayCompleted >= 19 && dayCompleted <= 21;
  const nextDay = Math.min(30, dayCompleted + 1);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-[#070E17]/96 backdrop-blur-xl animate-in fade-in duration-300 select-none">
      <div className="w-full max-w-xl rounded-2xl bg-[#0F1B2A]/90 border border-white/20 shadow-2xl p-6 md:p-8 text-white space-y-6">
        
        {/* Header Banner */}
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[10px] font-mono tracking-widest uppercase text-[#A9C7E8] mb-1">
            {isEclipse ? (
              <span className="flex items-center gap-1.5 text-[#F59E0B]">
                <Moon className="w-3.5 h-3.5" /> 120-Hour Topographic Eclipse Active
              </span>
            ) : isApproachingEclipse ? (
              <span className="flex items-center gap-1.5 text-[#FBBF24]">
                <AlertTriangle className="w-3.5 h-3.5" /> Approaching Crater Rim Shadow
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-[#34D399]">
                <Sun className="w-3.5 h-3.5" /> Nominal Polar Sunlight (2.4° Horizon)
              </span>
            )}
          </div>

          <h2 className="editorial-heading text-3xl md:text-4xl font-bold tracking-tight text-white">
            Sol {dayCompleted} Survived
          </h2>
          <p className="text-xs text-[#94A3B8] font-mono">
            Outpost Malapert • Shackleton Crater Rim • Artemis Base Camp
          </p>
        </div>

        {/* Daily Telemetry Recapitulation Grid */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          
          {/* Energy Flux */}
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1">
            <div className="flex justify-between items-center text-[#94A3B8]">
              <span className="flex items-center gap-1.5 font-medium">
                <Zap className="w-4 h-4 text-[#F59E0B]" /> Battery Buffer
              </span>
              <span className="font-mono text-[10px]">
                {Math.round((mission.energyStorageKwh / mission.maxEnergyKwh) * 100)}%
              </span>
            </div>
            <div className="flex justify-between items-baseline pt-1">
              <span className="text-base font-bold font-mono text-white">
                {mission.energyStorageKwh} <span className="text-[10px] font-normal text-[#94A3B8]">kWh</span>
              </span>
              <span className={`font-mono font-bold text-xs ${isEclipse ? 'text-[#EF4444]' : 'text-[#10B981]'}`}>
                {isEclipse ? '-280 kWh draw' : '+16.7 kW surplus'}
              </span>
            </div>
          </div>

          {/* Life Support Cabin O2 */}
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1">
            <div className="flex justify-between items-center text-[#94A3B8]">
              <span className="flex items-center gap-1.5 font-medium">
                <Wind className="w-4 h-4 text-[#06B6D4]" /> Cabin Oxygen
              </span>
              <span className="font-mono text-[10px] text-[#34D399]">Nominal</span>
            </div>
            <div className="flex justify-between items-baseline pt-1">
              <span className="text-base font-bold font-mono text-white">
                {mission.oxygenCabinPercent}%
              </span>
              <span className="font-mono font-bold text-xs text-[#06B6D4]">
                73.5% Recycled
              </span>
            </div>
          </div>

          {/* Water Reserves */}
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1">
            <div className="flex justify-between items-center text-[#94A3B8]">
              <span className="flex items-center gap-1.5 font-medium">
                <Droplet className="w-4 h-4 text-[#38BDF8]" /> Water Reserves
              </span>
              <span className="font-mono text-[10px]">Cold-Trap ISRU</span>
            </div>
            <div className="flex justify-between items-baseline pt-1">
              <span className="text-base font-bold font-mono text-white">
                {mission.waterReserveLiters} <span className="text-[10px] font-normal text-[#94A3B8]">L</span>
              </span>
              <span className="font-mono font-bold text-xs text-[#38BDF8]">
                {isEclipse ? '-8 L / Sol' : '+20 L / Sol'}
              </span>
            </div>
          </div>

          {/* Radiation Shielding */}
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1">
            <div className="flex justify-between items-center text-[#94A3B8]">
              <span className="flex items-center gap-1.5 font-medium">
                <ShieldCheck className="w-4 h-4 text-[#34D399]" /> Regolith Shield
              </span>
              <span className="font-mono text-[10px] text-[#34D399]">2m Depth</span>
            </div>
            <div className="flex justify-between items-baseline pt-1">
              <span className="text-base font-bold font-mono text-white">
                0.12 <span className="text-[10px] font-normal text-[#94A3B8]">mSv/day</span>
              </span>
              <span className="font-mono font-bold text-xs text-[#34D399]">
                -70% GCR cut
              </span>
            </div>
          </div>
        </div>

        {/* Crew Transmission Log */}
        <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 text-xs space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
            <span className="font-bold text-white flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" /> Crew Sol Log Summary
            </span>
            <span className="font-mono text-[#38BDF8]">+15 Science Points</span>
          </div>
          <p className="text-[11px] text-[#CBD5E1] italic leading-relaxed">
            {isEclipse 
              ? '"Darkness has engulfed the outpost. Heaters are holding habitat at 21°C on fuel cell power. All crew accounted for in core bunkering."'
              : isApproachingEclipse
              ? '"Solar wings tracking 2.4° grazing sun across 360° azimuth. Batteries topping off before darkness ingress."'
              : '"Nominal surface operations continued. ISRU cold-trap sublimator extracted volatile ice smoothly. Crew health at 100%."'}
          </p>
        </div>

        {/* Action Button to Next Sol */}
        <div className="pt-2 flex items-center justify-between">
          <span className="text-xs text-[#94A3B8] font-mono">
            Next: <strong className="text-white font-bold">Sol {nextDay} / 30</strong>
          </span>

          <button
            onClick={onContinue}
            className="btn-done-green px-6 py-3 rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            <span>Proceed to Sol {nextDay}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
