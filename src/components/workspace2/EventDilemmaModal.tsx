import React from 'react';
import { 
  ArrowRight,
  AlertTriangle,
  Zap,
  Heart,
  Droplet,
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import type { MissionDecisionOption, MissionEvent } from '../../types/scientific';
import { ProvenanceBadge } from '../glass/ProvenanceBadge';

interface EventDilemmaModalProps {
  event: MissionEvent | null;
  onSelectOption: (option: MissionDecisionOption) => void;
}

export const EventDilemmaModal: React.FC<EventDilemmaModalProps> = ({ event, onSelectOption }) => {
  if (!event) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#12283E]/35 backdrop-blur-md animate-in fade-in duration-200">
      <div className="glass-drawer w-full max-w-2xl rounded-3xl flex flex-col overflow-hidden shadow-2xl border border-white/90">
        {/* Header */}
        <div className="p-6 border-b border-white/70 bg-white/40 flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#D9822B]/20 text-[#D9822B] flex items-center justify-center shrink-0 shadow-sm border border-white">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#E8EEF5] text-[#2A6496]">
                Mission Event • Day {event.triggerDay}
              </span>
              <ProvenanceBadge tier={event.provenance} />
            </div>
            <h2 className="editorial-heading text-xl font-bold text-[#12283E]">
              {event.title}
            </h2>
            <p className="text-xs text-[#3B536D] mt-0.5 font-medium">
              {event.subtitle}
            </p>
          </div>
        </div>

        {/* Narrative Description */}
        <div className="p-6 space-y-4">
          <div className="glass-subcard p-4 bg-white/50">
            <p className="text-sm text-[#12283E] leading-relaxed">
              {event.description}
            </p>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[10px] uppercase font-bold text-[#6C849D] tracking-wider block">
              Strategic Decision Required • Select Strategy
            </span>
            <span className="text-[10px] font-mono text-[#2A6496] font-semibold">
              Consequences will apply immediately
            </span>
          </div>

          {/* Decision Cards with Before / After Previews */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {event.options.map((opt) => (
              <button
                key={opt.id}
                onClick={() => onSelectOption(opt)}
                className="glass-subcard p-4 flex flex-col justify-between text-left hover:bg-white/85 active:scale-98 transition-all border border-white/80 hover:border-[#2A6496] shadow-sm group cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#E8EEF5] text-[#2A6496]">
                      Strategy Option
                    </span>
                    {opt.effects.shieldingBoost && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E8F5E9] text-[#1E8E62] flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" /> 100% Safe
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-[#12283E] group-hover:text-[#2A6496] transition-colors leading-snug">
                    {opt.label}
                  </h3>
                  <p className="text-xs text-[#3B536D] mt-1.5 leading-relaxed">
                    {opt.description}
                  </p>
                </div>

                {/* Before/After Visual Delta Pill */}
                <div className="pt-3 mt-3 border-t border-white/60 space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {opt.costs.energyKwh && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[#FFF8E7] text-[#D9822B] border border-[#FEE2B3] flex items-center gap-1">
                        <Zap className="w-3 h-3" /> -{opt.costs.energyKwh} kWh
                      </span>
                    )}
                    {opt.effects.healthDelta && opt.effects.healthDelta < 0 && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[#FDE8E8] text-[#D13438] border border-[#FCD2D2] flex items-center gap-1">
                        <Heart className="w-3 h-3" /> {opt.effects.healthDelta}% Vitality
                      </span>
                    )}
                    {opt.effects.waterDelta && opt.effects.waterDelta > 0 && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[#E8F4FD] text-[#2A6496] border border-[#CDE5FC] flex items-center gap-1">
                        <Droplet className="w-3 h-3" /> +{opt.effects.waterDelta} L Water
                      </span>
                    )}
                    {opt.effects.sciencePoints && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[#E8F5E9] text-[#1E8E62] border border-[#C8E6C9] flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> +{opt.effects.sciencePoints} Science
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-bold text-[#1E8E62] flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                      Authorize Strategy <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Scientific Citation Footer */}
          <div className="p-3 rounded-xl bg-white/40 border border-white/60 text-[11px] text-[#6C849D] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#2A6496] shrink-0" />
            <span>NASA Grounding: {event.sourceCitation}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
