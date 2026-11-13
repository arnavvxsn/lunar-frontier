import React from 'react';
import { 
  X, 
  ExternalLink, 
  Sliders, 
  Zap, 
  Gauge, 
  Thermometer, 
  Sparkles
} from 'lucide-react';
import type { OutpostStructure } from '../../types/scientific';
import { ProvenanceBadge } from '../glass/ProvenanceBadge';

interface FloatingInspectorProps {
  structure: OutpostStructure | null;
  onClose: () => void;
  onUpdateThrottling: (structureId: string, value: number) => void;
}

export const FloatingInspector: React.FC<FloatingInspectorProps> = ({
  structure,
  onClose,
  onUpdateThrottling
}) => {
  if (!structure) return null;

  return (
    <aside className="fixed top-20 right-6 w-[360px] max-h-[calc(100vh-160px)] z-20 glass-drawer rounded-2xl flex flex-col overflow-hidden shadow-2xl border border-white/90 animate-in fade-in slide-in-from-right-4 duration-300 select-none">
      {/* Header */}
      <div className="p-4 border-b border-white/70 bg-white/40 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#E8EEF5] text-[#2A6496]">
              {structure.category}
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E8F5E9] text-[#1E8E62] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1E8E62]" />
              {structure.status}
            </span>
          </div>
          <h2 className="editorial-heading text-lg font-bold text-[#12283E] leading-tight">
            {structure.name}
          </h2>
          <p className="text-xs text-[#3B536D] mt-1 leading-relaxed">
            {structure.shortDescription}
          </p>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-full hover:bg-white text-[#6C849D] hover:text-[#12283E] transition-all"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Telemetry & Controls Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Visual Metric Gauges */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#6C849D]">
              Subsystem Telemetry
            </span>
            <ProvenanceBadge tier={structure.metrics.powerDraw.provenance} className="scale-75 origin-right" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* Power Flow */}
            <div className="glass-subcard p-2.5">
              <span className="text-[10px] text-[#6C849D] flex items-center gap-1 font-medium">
                <Zap className="w-3 h-3 text-[#2A6496]" />
                Power Flow
              </span>
              <span className="text-sm font-bold font-mono text-[#12283E] block mt-0.5">
                {structure.metrics.powerDraw.value > 0 ? `+${structure.metrics.powerDraw.value}` : structure.metrics.powerDraw.value} {structure.metrics.powerDraw.unit}
              </span>
            </div>

            {/* Efficiency */}
            <div className="glass-subcard p-2.5">
              <span className="text-[10px] text-[#6C849D] flex items-center gap-1 font-medium">
                <Gauge className="w-3 h-3 text-[#1E8E62]" />
                Efficiency
              </span>
              <span className="text-sm font-bold font-mono text-[#12283E] block mt-0.5">
                {structure.metrics.efficiency.value} {structure.metrics.efficiency.unit}
              </span>
            </div>

            {/* Operating Temp */}
            <div className="glass-subcard col-span-2 p-2.5">
              <div className="flex justify-between items-center">
                <span className="text-[10px] text-[#6C849D] flex items-center gap-1 font-medium">
                  <Thermometer className="w-3 h-3 text-[#D9822B]" />
                  Thermal State
                </span>
                <span className="text-[10px] font-mono text-[#6C849D]">
                  ({(structure.metrics.temperature.value - 273.15).toFixed(1)}°C)
                </span>
              </div>
              <span className="text-sm font-bold font-mono text-[#12283E] block mt-0.5">
                {structure.metrics.temperature.value} {structure.metrics.temperature.unit}
              </span>
            </div>
          </div>
        </div>

        {/* Current Output Card */}
        <div className="glass-subcard p-3">
          <span className="text-[10px] uppercase font-bold text-[#6C849D] tracking-wider block mb-1">
            Current Subsystem Output
          </span>
          <span className="text-xs font-semibold text-[#12283E] block leading-snug">
            {structure.metrics.production.value}
          </span>
          {structure.metrics.production.note && (
            <p className="text-[10px] text-[#3B536D] mt-1.5 pt-1.5 border-t border-white/60">
              {structure.metrics.production.note}
            </p>
          )}
        </div>

        {/* Operational Throttling Slider */}
        <div className="glass-subcard p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#12283E] flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-[#2A6496]" />
              Operational Throttle
            </span>
            <span className="text-xs font-mono font-bold text-[#2A6496]">
              {structure.controls.throttling}%
            </span>
          </div>

          <input
            type="range"
            min="0"
            max="100"
            step="10"
            value={structure.controls.throttling}
            onChange={(e) => onUpdateThrottling(structure.id, parseInt(e.target.value, 10))}
            className="w-full accent-[#2A6496] cursor-pointer"
          />

          <div className="flex justify-between text-[10px] text-[#6C849D]">
            <span>Standby (0%)</span>
            <span>Nominal (60-80%)</span>
            <span>Max (100%)</span>
          </div>
        </div>

        {/* Scientific Grounding Note */}
        <div className="glass-subcard p-3 space-y-1.5 border border-[#A9C7E8]/40 bg-[#EDF3F9]/60">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#12283E]">
            <Sparkles className="w-3.5 h-3.5 text-[#2A6496]" />
            NASA Engineering Grounding
          </div>
          <p className="text-[11px] text-[#3B536D] leading-relaxed">
            {structure.detailedPurpose}
          </p>
          <div className="pt-1.5 border-t border-white/50 flex items-center justify-between">
            <span className="text-[10px] text-[#6C849D] truncate max-w-[200px]" title={structure.provenanceNote}>
              {structure.provenanceNote}
            </span>
            {structure.metrics.powerDraw.citationUrl && (
              <a
                href={structure.metrics.powerDraw.citationUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[10px] text-[#2A6496] hover:underline flex items-center gap-0.5 font-semibold"
              >
                Source <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};
