import React from 'react';

interface StatBarProps {
  label: string;
  value: number;
  colorClass?: string;
  color?: string;
  compact?: boolean;
}

export const StatBar: React.FC<StatBarProps> = ({
  label,
  value,
  colorClass,
  color = '#B8DEC7',
  compact = false,
}) => {
  const rounded = Math.round(Math.max(0, Math.min(100, value)));
  return (
    <div className={compact ? 'space-y-1' : 'space-y-1.5'}>
      <div className="flex items-center justify-between text-[12px] font-label font-bold text-on-surface">
        <span>{label}</span>
        <span className="tabular-nums">{rounded}%</span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-surface-container-low overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${colorClass ?? ''}`}
          style={colorClass ? { width: `${rounded}%` } : { width: `${rounded}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
};
