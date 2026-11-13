import React, { useState } from 'react';
import { 
  X, 
  ExternalLink, 
  Sliders, 
  Zap, 
  Gauge, 
  Thermometer, 
  Sparkles,
  ChevronDown,
  ChevronUp,
  Info,
  CheckCircle2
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
  const [showAdvanced, setShowAdvanced] = useState(false);

  if (!structure) return null;

  const isPowerProducer = structure.metrics.powerDraw.value < 0;
  const powerMagnitude = Math.abs(structure.metrics.powerDraw.value);
  const efficiencyVal = structure.metrics.efficiency.value;

  // Simple kid-friendly takeaways
  const getSimpleMissionTip = () => {
    switch (structure.id) {
      case 'habitat_core':
        return 'Life-support center: scrubs exhaled carbon dioxide and pumps fresh oxygen to keep all 4 astronauts healthy.';
      case 'solar_field':
        return 'Four 30-meter vertical solar towers track the low polar sun 360° around the horizon to generate electricity.';
      case 'greenhouse_dome':
        return 'Hydroponic LED garden growing fresh dwarf wheat, lettuce, and tomatoes to boost crew health and happiness.';
      case 'isru_sublimator':
        return 'Warms frozen lunar soil to harvest water vapor from dark crater bottoms without boiling.';
      case 'radiation_bunker':
        return 'Protected by 2 meters of moon soil to shield astronauts from cosmic rays and solar flares.';
      case 'rover_dock':
        return 'Autonomous pressurized rover that travels into permanently shadowed craters to scoop ice.';
      default:
        return structure.detailedPurpose;
    }
  };

  return (
    <aside className="fixed top-20 right-6 w-[380px] max-h-[calc(100vh-140px)] z-20 glass-drawer rounded-3xl flex flex-col overflow-hidden shadow-2xl border border-white/90 animate-in fade-in slide-in-from-right-4 duration-300 select-none">
      {/* Header */}
      <div className="p-4 border-b border-white/70 bg-white/40 flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#E8EEF5] text-[#2A6496]">
              {structure.category}
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E8F5E9] text-[#1E8E62] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1E8E62] animate-pulse" />
              {structure.status}
            </span>
            <ProvenanceBadge tier={structure.metrics.powerDraw.provenance} className="scale-75 origin-left" />
          </div>

          <h2 className="editorial-heading text-xl font-bold text-[#12283E] leading-tight truncate">
            {structure.name}
          </h2>
          <p className="text-xs text-[#3B536D] mt-1 leading-snug">
            {structure.shortDescription}
          </p>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-full hover:bg-white text-[#6C849D] hover:text-[#12283E] transition-all shrink-0"
          title="Close Inspector (Return to Full 3D View)"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Child-Friendly Educational Card */}
        <div className="glass-subcard p-3 border-l-4 border-l-[#2A6496] bg-white/60">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#12283E] mb-1">
            <Info className="w-3.5 h-3.5 text-[#2A6496]" />
            <span>Mission Role</span>
          </div>
          <p className="text-xs text-[#3B536D] leading-relaxed">
            {getSimpleMissionTip()}
          </p>
        </div>

        {/* Visual Metric Gauges */}
        <div className="space-y-2.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#6C849D] block">
            Subsystem Gauges
          </span>

          <div className="grid grid-cols-2 gap-2.5">
            {/* Power Flow Gauge */}
            <div className="glass-subcard p-3 flex flex-col justify-between">
              <div className="flex justify-between items-center text-[11px] text-[#6C849D] font-medium">
                <span className="flex items-center gap-1">
                  <Zap className={`w-3.5 h-3.5 ${isPowerProducer ? 'text-[#1E8E62]' : 'text-[#D9822B]'}`} />
                  {isPowerProducer ? 'Power Gen' : 'Power Draw'}
                </span>
              </div>
              <div className="mt-2">
                <span className={`text-base font-bold font-mono ${isPowerProducer ? 'text-[#1E8E62]' : 'text-[#12283E]'}`}>
                  {isPowerProducer ? `+${powerMagnitude}` : `-${powerMagnitude}`} <span className="text-[10px] font-normal text-[#6C849D]">kW</span>
                </span>
                <div className="w-full bg-[#E8EEF5] h-1.5 rounded-full overflow-hidden mt-1.5">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${isPowerProducer ? 'bg-[#1E8E62]' : 'bg-[#D9822B]'}`}
                    style={{ width: `${Math.min(100, (powerMagnitude / 35) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Operating Efficiency Radial/Bar */}
            <div className="glass-subcard p-3 flex flex-col justify-between">
              <div className="flex justify-between items-center text-[11px] text-[#6C849D] font-medium">
                <span className="flex items-center gap-1">
                  <Gauge className="w-3.5 h-3.5 text-[#2A6496]" />
                  Efficiency
                </span>
              </div>
              <div className="mt-2">
                <span className="text-base font-bold font-mono text-[#12283E]">
                  {efficiencyVal}%
                </span>
                <div className="w-full bg-[#E8EEF5] h-1.5 rounded-full overflow-hidden mt-1.5">
                  <div 
                    className="h-full rounded-full bg-[#2A6496] transition-all duration-500"
                    style={{ width: `${Math.min(100, efficiencyVal)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Thermal State */}
            <div className="glass-subcard col-span-2 p-3">
              <div className="flex justify-between items-center text-[11px] text-[#6C849D] font-medium mb-1">
                <span className="flex items-center gap-1">
                  <Thermometer className="w-3.5 h-3.5 text-[#0E858E]" />
                  Internal Temperature
                </span>
                <span className="font-mono text-xs text-[#12283E] font-bold">
                  {structure.metrics.temperature.value} K ({(structure.metrics.temperature.value - 273.15).toFixed(1)}°C)
                </span>
              </div>
              <div className="w-full bg-[#E8EEF5] h-1.5 rounded-full overflow-hidden">
                <div 
                  className="h-full rounded-full bg-[#0E858E] transition-all duration-500"
                  style={{ width: `${Math.min(100, (structure.metrics.temperature.value / 350) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Current Active Output */}
        <div className="glass-subcard p-3 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-[#6C849D] tracking-wider">
              Primary Output
            </span>
            <CheckCircle2 className="w-3.5 h-3.5 text-[#1E8E62]" />
          </div>
          <span className="text-sm font-semibold text-[#12283E] block leading-snug">
            {structure.metrics.production.value}
          </span>
          {structure.metrics.production.note && (
            <p className="text-[11px] text-[#3B536D] mt-1 pt-1 border-t border-white/60">
              {structure.metrics.production.note}
            </p>
          )}
        </div>

        {/* Operational Throttling Slider */}
        <div className="glass-subcard p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#12283E] flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-[#2A6496]" />
              Operating Output Throttle
            </span>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-[#2A6496] text-white">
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

          <div className="flex justify-between text-[10px] text-[#6C849D] font-medium">
            <span>Standby (0%)</span>
            <span>Nominal (60-80%)</span>
            <span>Max (100%)</span>
          </div>
        </div>

        {/* Optional Expandable NASA Scientific Telemetry & Citations */}
        <div className="border border-white/80 rounded-2xl overflow-hidden bg-white/30 transition-all">
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full p-3 flex items-center justify-between text-left hover:bg-white/40 transition-colors"
          >
            <span className="text-xs font-bold text-[#12283E] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#2A6496]" />
              Scientific Telemetry & NASA Standards
            </span>
            {showAdvanced ? (
              <ChevronUp className="w-4 h-4 text-[#6C849D]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#6C849D]" />
            )}
          </button>

          {showAdvanced && (
            <div className="p-3.5 border-t border-white/60 bg-white/40 space-y-2.5 animate-in fade-in duration-200">
              <p className="text-[11px] text-[#3B536D] leading-relaxed">
                {structure.detailedPurpose}
              </p>
              <div className="p-2.5 rounded-xl bg-white/60 border border-white/70 space-y-1">
                <span className="text-[10px] uppercase font-bold text-[#6C849D] block">
                  Ground-Truth Citation
                </span>
                <span className="text-xs font-semibold text-[#12283E] block">
                  {structure.provenanceNote}
                </span>
                {structure.metrics.powerDraw.citationUrl && (
                  <a
                    href={structure.metrics.powerDraw.citationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-[#2A6496] hover:underline inline-flex items-center gap-1 font-semibold pt-1"
                  >
                    Explore NASA Citation Documentation <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
