import React from 'react';

export type StatOrbTone = 'atk' | 'def' | 'hp' | 'mag' | 'gold' | 'hp-low';
export type StatOrbSize = 'xs' | 'sm' | 'md';

interface StatOrbProps {
  label: string;
  value: number | string;
  tone: StatOrbTone;
  size?: StatOrbSize;
  className?: string;
}

const ORB_PALETTE: Record<
  StatOrbTone,
  {
    rim: string;
    bg: string;
    text: string;
    label: string;
    border: string;
  }
> = {
  atk: {
    rim: 'linear-gradient(145deg, #FCA5A5 0%, #E05252 48%, #7F1D1D 100%)',
    bg: 'radial-gradient(circle at 32% 28%, #3A1216 0%, #1C080B 68%, #100406 100%)',
    text: '#FFFFFF',
    label: '#FCA5A5',
    border: 'rgba(224, 82, 82, 0.72)',
  },
  def: {
    rim: 'linear-gradient(145deg, #93C5FD 0%, #3B82F6 48%, #1E3A8A 100%)',
    bg: 'radial-gradient(circle at 32% 28%, #132544 0%, #0B1529 68%, #070D1A 100%)',
    text: '#FFFFFF',
    label: '#93C5FD',
    border: 'rgba(59, 130, 246, 0.72)',
  },
  hp: {
    rim: 'linear-gradient(145deg, #86EFAC 0%, #22C55E 48%, #14532D 100%)',
    bg: 'radial-gradient(circle at 32% 28%, #0F2E1E 0%, #091B12 68%, #05100B 100%)',
    text: '#FFFFFF',
    label: '#86EFAC',
    border: 'rgba(34, 197, 94, 0.72)',
  },
  'hp-low': {
    rim: 'linear-gradient(145deg, #FCA5A5 0%, #F85149 48%, #7F1D1D 100%)',
    bg: 'radial-gradient(circle at 32% 28%, #3B1014 0%, #1F070A 68%, #120406 100%)',
    text: '#FFFFFF',
    label: '#FECACA',
    border: 'rgba(248, 81, 73, 0.78)',
  },
  mag: {
    rim: 'linear-gradient(145deg, #7DD3FC 0%, #38BDF8 48%, #0C4A6E 100%)',
    bg: 'radial-gradient(circle at 32% 28%, #0F283C 0%, #081726 68%, #050E18 100%)',
    text: '#FFFFFF',
    label: '#BAE6FD',
    border: 'rgba(56, 189, 248, 0.72)',
  },
  gold: {
    rim: 'linear-gradient(145deg, #FDE68A 0%, #F2B84B 48%, #78350F 100%)',
    bg: 'radial-gradient(circle at 32% 28%, #33240D 0%, #1A1206 68%, #100B04 100%)',
    text: '#FFFFFF',
    label: '#FDE68A',
    border: 'rgba(242, 184, 75, 0.72)',
  },
};

const SIZE_CLASSES: Record<
  StatOrbSize,
  {
    shell: string;
    value: string;
    label: string;
  }
> = {
  xs: {
    shell: 'w-[28px] h-[28px] p-[1.5px]',
    value: 'text-[9.5px] font-extrabold',
    label: 'text-[5.5px] font-extrabold tracking-[0.06em]',
  },
  sm: {
    shell: 'w-[38px] h-[38px] p-[1.5px]',
    value: 'text-[12px] font-extrabold',
    label: 'text-[6.5px] font-extrabold tracking-[0.08em]',
  },
  md: {
    shell: 'w-[54px] h-[54px] p-[2px]',
    value: 'text-[15.5px] font-extrabold',
    label: 'text-[8px] font-extrabold tracking-[0.08em]',
  },
};

/**
 * Solid, high-contrast circular stat orb matching the card's stat badge language.
 * Never glassy or washed out.
 */
export const StatOrb: React.FC<StatOrbProps> = ({
  label,
  value,
  tone,
  size = 'sm',
  className = '',
}) => {
  const palette = ORB_PALETTE[tone];
  const dims = SIZE_CLASSES[size];

  return (
    <div
      className={`relative rounded-full shrink-0 inline-flex items-center justify-center ${dims.shell} ${className}`}
      style={{
        background: palette.rim,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.42), 0 4px 10px rgba(0,0,0,0.65)',
      }}
    >
      <div
        className="w-full h-full rounded-full flex flex-col items-center justify-center leading-none tabular-nums"
        style={{ background: palette.bg }}
      >
        <span className={`${dims.value} leading-none`} style={{ color: palette.text }}>
          {value}
        </span>
        <span
          className={`${dims.label} uppercase leading-none mt-[1px]`}
          style={{ color: palette.label }}
        >
          {label}
        </span>
      </div>
    </div>
  );
};
