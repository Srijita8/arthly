import React from 'react';
import { Award, CheckCircle2, Plus } from 'lucide-react';
import type { MiniGoal } from '../types/arthly';
import { formatINR } from '../lib/format';

interface MiniGoalsPanelProps {
  miniGoals: MiniGoal[];
  masked?: boolean;
  onAddProgress: (id: string, delta: number) => void;
}

export const MiniGoalsPanel: React.FC<MiniGoalsPanelProps> = ({
  miniGoals,
  masked = false,
  onAddProgress,
}) => {
  return (
    <div className="arthly-card p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-extrabold text-ink">Mini Goals &amp; Milestones</h3>
          <p className="text-xs text-muted">Small savings sprints that keep momentum high.</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF2E8] px-2.5 py-1 text-xs font-bold text-[#C25D16]">
          <Award className="h-3.5 w-3.5" />
          {miniGoals.filter((m) => m.completed).length}/{miniGoals.length} Earned
        </span>
      </div>

      <div className="mt-4 space-y-3">
        {miniGoals.map((mg) => {
          const pct = Math.min(100, Math.round((mg.savedAmount / mg.targetAmount) * 100));
          return (
            <div
              key={mg.id}
              className={`rounded-2xl border p-3.5 transition ${
                mg.completed
                  ? 'border-[#C8F0DF] bg-[#F2FCF7]'
                  : 'border-border bg-[#FAF9FC]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    {mg.completed && <CheckCircle2 className="h-4 w-4 text-success" />}
                    <span className="text-sm font-bold text-ink">{mg.title}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-medium text-muted">
                    <span className="rounded-full bg-white px-2 py-0.5 font-bold text-primary">
                      {mg.badge}
                    </span>
                    <span>{mg.durationLabel}</span>
                  </div>
                </div>
                {!mg.completed && (
                  <button
                    onClick={() => onAddProgress(mg.id, 250)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-primary shadow-sm transition hover:bg-primary hover:text-white"
                  >
                    <Plus className="h-3 w-3" /> ₹250
                  </button>
                )}
              </div>

              <div className="mt-2.5 flex items-center justify-between text-xs font-semibold">
                <span className="text-ink">
                  {formatINR(mg.savedAmount, masked)} / {formatINR(mg.targetAmount, masked)}
                </span>
                <span className={mg.completed ? 'text-success' : 'text-primary'}>{pct}%</span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: mg.completed ? '#20B67A' : '#F20A83',
                  }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-muted">{mg.message}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
