import React from 'react';
import type { ProvenanceTier } from '../../types/scientific';

interface ProvenanceBadgeProps {
  tier: ProvenanceTier;
  sourceLabel?: string;
  className?: string;
}

export const ProvenanceBadge: React.FC<ProvenanceBadgeProps> = ({ tier, sourceLabel, className = '' }) => {
  const getStyle = () => {
    switch (tier) {
      case 'NASA MEASURED':
        return {
          bg: 'var(--badge-measured-bg)',
          color: 'var(--badge-measured-text)',
          border: 'var(--badge-measured-border)',
          label: 'NASA MEASURED'
        };
      case 'NASA DERIVED':
        return {
          bg: 'var(--badge-derived-bg)',
          color: 'var(--badge-derived-text)',
          border: 'var(--badge-derived-border)',
          label: 'NASA DERIVED'
        };
      case 'SIMULATED GAMEPLAY':
      default:
        return {
          bg: 'var(--badge-simulated-bg)',
          color: 'var(--badge-simulated-text)',
          border: 'var(--badge-simulated-border)',
          label: 'SIMULATED GAMEPLAY'
        };
    }
  };

  const style = getStyle();

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase transition-all ${className}`}
      style={{
        backgroundColor: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`,
        letterSpacing: '0.04em'
      }}
      title={sourceLabel ? `Provenance: ${style.label} (${sourceLabel})` : `Provenance: ${style.label}`}
    >
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: style.color }}
      />
      {style.label}
    </span>
  );
};
