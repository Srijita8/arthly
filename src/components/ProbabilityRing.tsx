import React from 'react';
import type { ProbabilityResult } from '../types/arthly';

interface ProbabilityRingProps {
  result: ProbabilityResult;
  size?: number;
  showBreakdown?: boolean;
}

export const ProbabilityRing: React.FC<ProbabilityRingProps> = ({
  result,
  size = 132,
  showBreakdown = false,
}) => {
  const stroke = 11;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - result.score / 100);

  const color =
    result.score >= 80
      ? '#20B67A'
      : result.score >= 65
      ? '#F20A83'
      : result.score >= 45
      ? '#FF9B54'
      : '#E11D48';

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#EDE9F2"
            strokeWidth={stroke}
            fill="none"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-extrabold tracking-tight text-ink">{result.score}%</span>
          <span
            className="mt-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
            style={{ backgroundColor: `${color}1A`, color }}
          >
            {result.band}
          </span>
        </div>
      </div>

      <p className="mt-2 text-center text-[11px] font-medium text-muted">
        Illustrative model · Not a statistical guarantee
      </p>

      {showBreakdown && (
        <div className="mt-4 w-full space-y-2.5">
          {result.factors.map((f) => {
            const pct = Math.round((f.impact / f.max) * 100);
            return (
              <div key={f.label} className="rounded-xl bg-[#F8F7FA] p-2.5">
                <div className="flex items-center justify-between text-xs font-semibold text-ink">
                  <span>{f.label}</span>
                  <span>
                    {f.impact}/{f.max}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E8E3EE]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: color }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-muted">{f.note}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
