import React from 'react';
import { X, ExternalLink, BookOpen, ShieldCheck, Sun, Droplets, Atom } from 'lucide-react';
import { ProvenanceBadge } from '../glass/ProvenanceBadge';

interface ResearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ResearchModal: React.FC<ResearchModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#183653]/25 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="glass-inspector w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-white">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/80 bg-white/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#DCE8F5] text-[#2E6DA4]">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#183653]">NASA Scientific Research & Provenance Library</h2>
              <p className="text-xs text-[#6B8299]">
                Traceable source documents, peer-reviewed instruments, and scientific derivations used in LUNAR FRONTIER.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white text-[#6B8299] hover:text-[#183653] transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Research Items */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Provenance Tier Guide */}
          <div className="p-4 rounded-xl bg-white/70 border border-white shadow-sm space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#183653]">Provenance Classification Standard</h3>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="p-2.5 rounded-lg bg-[#E3F2FD] border border-[#BBDEFB]">
                <ProvenanceBadge tier="NASA MEASURED" className="mb-1" />
                <p className="text-[11px] text-[#0D47A1] mt-1 leading-relaxed">
                  Direct empirical measurements made by NASA lunar instruments (e.g., LRO LOLA, CRaTER, TSIS-1).
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-[#E8F5E9] border border-[#C8E6C9]">
                <ProvenanceBadge tier="NASA DERIVED" className="mb-1" />
                <p className="text-[11px] text-[#1B5E20] mt-1 leading-relaxed">
                  Values calculated using standard NASA equations and engineering handbooks (e.g., NASA-STD-3001, HIDH).
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-[#F3E5F5] border border-[#E1BEE7]">
                <ProvenanceBadge tier="SIMULATED GAMEPLAY" className="mb-1" />
                <p className="text-[11px] text-[#6A1B9A] mt-1 leading-relaxed">
                  Calibrated mission mechanics, turn steps, and trade-off tuners balanced for student comprehension.
                </p>
              </div>
            </div>
          </div>

          {/* Research Cards */}
          {/* Card 1: Life Support */}
          <div className="glass-subcard space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#183653] flex items-center gap-2">
                <Atom className="w-4 h-4 text-[#2E6DA4]" />
                Human Metabolic Rates & ECLSS Loop
              </span>
              <ProvenanceBadge tier="NASA DERIVED" sourceLabel="NASA-STD-3001" />
            </div>
            <p className="text-xs text-[#425B74] leading-relaxed">
              Crew oxygen consumption is derived from NASA-STD-3001 Vol 2 at <strong>0.84 kg O₂/crew-day</strong> (3.36 kg/day for 4 astronauts). The Sabatier methanation reactor (CO₂ + 4H₂ → CH₄ + 2H₂O) recovers 73.5% of expired oxygen, with the deficit supplied by electrolyzing water.
            </p>
            <a 
              href="https://standards.nasa.gov/standard/NASA/NASA-STD-3001-2" 
              target="_blank" 
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2E6DA4] hover:underline"
            >
              NASA-STD-3001 Standard Documentation <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Card 2: Solar VSAT */}
          <div className="glass-subcard space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#183653] flex items-center gap-2">
                <Sun className="w-4 h-4 text-[#D49A32]" />
                Vertical Solar Array Technology (VSAT) at Polar Peaks
              </span>
              <ProvenanceBadge tier="NASA DERIVED" sourceLabel="NASA GCD VSAT Project" />
            </div>
            <p className="text-xs text-[#425B74] leading-relaxed">
              At Shackleton Rim (89.9°S), polar sunlight grazes the horizon at 1.5°–3.0° elevation. Vertical panels normal to azimuth capture the full solar flux (1,361 W/m²). With 120 m² area and 20.57% net system efficiency, peak daytime generation is calculated at <strong>33.56 kW</strong>.
            </p>
            <a 
              href="https://doi.org/10.1016/j.icarus.2010.10.030" 
              target="_blank" 
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2E6DA4] hover:underline"
            >
              LRO LOLA Polar Illumination Study (Mazarico et al.) <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Card 3: Regolith Shielding */}
          <div className="glass-subcard space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#183653] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#2E7D5B]" />
                Radiation Environment & Regolith Attenuation
              </span>
              <ProvenanceBadge tier="NASA MEASURED" sourceLabel="LRO CRaTER Instrument" />
            </div>
            <p className="text-xs text-[#425B74] leading-relaxed">
              Unshielded lunar surface dose equivalent is 0.35–0.45 mSv/day (LRO CRaTER). Active electromagnetic deflection is omitted as unproven for near-term bases. Instead, 2 meters of lunar regolith overburden attenuates Galactic Cosmic Rays by ~70% down to <strong>0.12 mSv/day</strong>, while water-walls protect during solar storms.
            </p>
            <a 
              href="https://doi.org/10.1126/sciadv.aaz2660" 
              target="_blank" 
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2E6DA4] hover:underline"
            >
              Lunar Surface Radiation Measurement (Zhang et al., Science Advances) <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Card 4: ISRU Sublimation */}
          <div className="glass-subcard space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#183653] flex items-center gap-2">
                <Droplets className="w-4 h-4 text-[#2E6DA4]" />
                Cryogenic Regolith Sublimation Thermodynamics
              </span>
              <ProvenanceBadge tier="NASA DERIVED" sourceLabel="NASA LCROSS Findings" />
            </div>
            <p className="text-xs text-[#425B74] leading-relaxed">
              In lunar vacuum (&lt;10⁻¹⁰ torr), water ice sublimates rapidly when warmed to 220–250 K (-23°C to -53°C); boiling to 373 K is unnecessary. Processing 5.5 wt% icy regolith requires <strong>~3.26 kWh electrical energy per kg of harvested water</strong>, accounting for thermal conduction and vacuum sealing losses.
            </p>
            <a 
              href="https://doi.org/10.1126/science.1186986" 
              target="_blank" 
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2E6DA4] hover:underline"
            >
              LCROSS Detection of Water in Cabeus Crater (Science) <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-white/80 bg-white/60 flex items-center justify-end">
          <button
            onClick={onClose}
            className="glass-button primary text-xs font-bold px-4 py-1.5"
          >
            Close Library
          </button>
        </div>
      </div>
    </div>
  );
};
