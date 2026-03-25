import React from 'react';
import { cn } from '../utils';

interface GaugeProps {
  value: number;
  max: number;
  label: string;
  unit?: string;
  color: string;
  size?: number;
}

export const Gauge: React.FC<GaugeProps> = ({ value, max, label, unit, color, size = 120 }) => {
  const radius = (size - 20) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (value / max) * circumference;
  const dashOffset = circumference - progress;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="text-[10px] font-mono uppercase tracking-widest text-white/50 mb-1">
        {label}
      </div>
      <div className="gauge-container" style={{ width: size, height: size }}>
        <svg className="gauge-svg" width={size} height={size}>
          <circle
            className="gauge-bg"
            cx={size / 2}
            cy={size / 2}
            r={radius}
          />
          <circle
            className="gauge-progress"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold font-mono tracking-tighter">
            {value.toFixed(1).endsWith('.0') ? Math.round(value) : value.toFixed(1)}
          </span>
          {unit && <span className="text-[10px] text-white/40 font-medium">{unit}</span>}
        </div>
      </div>
    </div>
  );
};
