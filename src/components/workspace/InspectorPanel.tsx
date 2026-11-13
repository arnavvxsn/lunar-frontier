import React from 'react';
import type { OutpostStructure } from '../../types/scientific';
import { ProvenanceBadge } from '../glass/ProvenanceBadge';
import { 
  Zap, 
  Thermometer, 
  Gauge, 
  Sliders, 
  ExternalLink,
  Layers,
  Sparkles
} from 'lucide-react';

interface InspectorPanelProps {
  structure: OutpostStructure | null;
  onUpdateThrottling: (structureId: string, value: number) => void;
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({ structure, onUpdateThrottling }) => {
  if (!structure) {
    return (
      <aside className="glass-inspector w-[340px] h-full p-6 flex flex-col items-center justify-center text-center z-20">
        <Layers className="w-10 h-10 text-[#A9C7E8] mb-3 stroke-[1.5]" />
        <h3 className="text-sm font-bold text-[#183653] mb-1">No Structure Selected</h3>
        <p className="text-xs text-[#6B8299] max-w-[220px]">
          Click on any building in the 3D lunar viewport or select from the modules tab to inspect its engineering telemetry.
        </p>
      </aside>
    );
  }

  return (
    <aside className="glass-inspector w-[340px] h-full flex flex-col overflow-hidden z-20">
      {/* Structure Header */}
      <div className="p-4 border-b border-white/80 bg-white/50">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-[#DCE8F5] text-[#2E6DA4]">
            {structure.category}
          </span>
          <span className="flex items-center gap-1.5 text-[10px] font-bold text-[#2E7D5B] bg-[#E8F5E9] px-2 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-[#2E7D5B]" />
            {structure.status}
          </span>
        </div>

        <h2 className="text-base font-bold text-[#183653] leading-snug">{structure.name}</h2>
        <p className="text-xs text-[#425B74] mt-1 leading-relaxed">{structure.shortDescription}</p>
      </div>

      {/* Scrollable Metrics & Controls Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Engineering Metrics Grid */}
        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#6B8299] mb-2.5 flex items-center justify-between">
            <span>Engineering Telemetry</span>
            <ProvenanceBadge tier={structure.metrics.powerDraw.provenance} className="scale-75 origin-right" />
          </h4>

          <div className="grid grid-cols-2 gap-2">
            {/* Power Flow */}
            <div className="glass-subcard">
              <span className="text-[10px] text-[#6B8299] flex items-center gap-1 font-semibold">
                <Zap className="w-3 h-3 text-[#2E6DA4]" />
                Power Flow
              </span>
              <span className="text-sm font-bold font-mono text-[#183653] block mt-0.5">
                {structure.metrics.powerDraw.value > 0 ? `+${structure.metrics.powerDraw.value}` : structure.metrics.powerDraw.value} {structure.metrics.powerDraw.unit}
              </span>
            </div>

            {/* Subsystem Efficiency */}
            <div className="glass-subcard">
              <span className="text-[10px] text-[#6B8299] flex items-center gap-1 font-semibold">
                <Gauge className="w-3 h-3 text-[#2E7D5B]" />
                Efficiency
              </span>
              <span className="text-sm font-bold font-mono text-[#183653] block mt-0.5">
                {structure.metrics.efficiency.value} {structure.metrics.efficiency.unit}
              </span>
            </div>

            {/* Operating Temperature */}
            <div className="glass-subcard col-span-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-[#6B8299] flex items-center gap-1 font-semibold">
                  <Thermometer className="w-3 h-3 text-[#C7821B]" />
                  Thermal State
                </span>
                <span className="text-[10px] font-mono text-[#6B8299]">
                  ({(structure.metrics.temperature.value - 273.15).toFixed(1)}°C)
                </span>
              </div>
              <span className="text-sm font-bold font-mono text-[#183653] block mt-0.5">
                {structure.metrics.temperature.value} {structure.metrics.temperature.unit}
              </span>
            </div>
          </div>
        </div>

        {/* Primary Function & Yield */}
        <div className="glass-subcard">
          <span className="text-[10px] text-[#6B8299] font-bold uppercase tracking-wider block mb-1">
            Current Subsystem Output
          </span>
          <span className="text-xs font-semibold text-[#183653] block leading-relaxed">
            {structure.metrics.production.value}
          </span>
          {structure.metrics.production.note && (
            <p className="text-[10px] text-[#425B74] mt-1 pt-1 border-t border-white/60">
              {structure.metrics.production.note}
            </p>
          )}
        </div>

        {/* Operational Throttling Controls */}
        <div className="p-3 rounded-xl border border-white/80 bg-white/70 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#183653] flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-[#2E6DA4]" />
              Operational Throttle
            </span>
            <span className="text-xs font-mono font-bold text-[#2E6DA4]">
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
            className="w-full accent-[#2E6DA4] cursor-pointer"
          />

          <div className="flex justify-between text-[10px] text-[#6B8299]">
            <span>Standby (0%)</span>
            <span>Nominal (60-80%)</span>
            <span>Max (100%)</span>
          </div>
        </div>

        {/* Scientific Details & NASA Citation Box */}
        <div className="p-3 rounded-xl bg-[#EAF0F7]/70 border border-[#A9C7E8]/40 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#183653]">
            <Sparkles className="w-3.5 h-3.5 text-[#2E6DA4]" />
            Scientific Grounding
          </div>
          <p className="text-[11px] text-[#425B74] leading-relaxed">
            {structure.detailedPurpose}
          </p>
          <div className="pt-1.5 border-t border-[#A9C7E8]/30 flex items-center justify-between">
            <span className="text-[10px] text-[#6B8299] font-medium truncate max-w-[200px]" title={structure.provenanceNote}>
              {structure.provenanceNote}
            </span>
            {structure.metrics.powerDraw.citationUrl && (
              <a 
                href={structure.metrics.powerDraw.citationUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[10px] text-[#2E6DA4] hover:underline flex items-center gap-0.5 font-semibold"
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
