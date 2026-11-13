import React from 'react';
import { 
  ArrowRight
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#12283E]/30 backdrop-blur-md animate-in fade-in duration-200">
      <div className="glass-drawer w-full max-w-2xl rounded-2xl flex flex-col overflow-hidden shadow-2xl border border-white/90">
        {/* Header */}
        <div className="p-6 border-b border-white/70 bg-white/40 flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#D9822B]/20 text-[#D9822B] flex items-center justify-center shrink-0 shadow-sm border border-white font-bold text-lg">
            ⚠️
          </div>
          <div>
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
          <p className="text-sm text-[#12283E] leading-relaxed">
            {event.description}
          </p>

          <span className="text-[10px] uppercase font-bold text-[#6C849D] tracking-wider block pt-2">
            Mission Decision: Choose an Engineering Strategy
          </span>

          {/* Decision Options */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {event.options.map((opt) => (
              <button
                key={opt.id}
                onClick={() => onSelectOption(opt)}
                className="glass-subcard p-4 flex flex-col justify-between text-left hover:bg-white/80 active:scale-98 transition-all border border-white/80 hover:border-[#2A6496] shadow-sm group cursor-pointer"
              >
                <div>
                  <h3 className="text-sm font-bold text-[#12283E] group-hover:text-[#2A6496] transition-colors leading-snug">
                    {opt.label}
                  </h3>
                  <p className="text-xs text-[#3B536D] mt-1.5 leading-relaxed">
                    {opt.description}
                  </p>
                </div>

                <div className="pt-3 mt-3 border-t border-white/60">
                  <div className="text-[10px] font-mono text-[#6C849D] mb-2 flex items-center gap-2">
                    {opt.costs.energyKwh && (
                      <span className="text-[#D9822B] font-semibold">
                        ⚡ Cost: {opt.costs.energyKwh} kWh
                      </span>
                    )}
                    {opt.effects.healthDelta && opt.effects.healthDelta < 0 && (
                      <span className="text-[#D13438] font-semibold">
                        ❤️ Health: {opt.effects.healthDelta}%
                      </span>
                    )}
                    {opt.effects.sciencePoints && (
                      <span className="text-[#1E8E62] font-semibold">
                        ✨ +{opt.effects.sciencePoints} Science
                      </span>
                    )}
                  </div>

                  <span className="text-xs font-bold text-[#1E8E62] flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    Authorize Strategy <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* Scientific Attribution */}
          <div className="p-3 rounded-xl bg-white/40 border border-white/60 text-[11px] text-[#6C849D]">
            <span>NASA Scientific Context: {event.sourceCitation}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
