import React from 'react';
import { CheckCircle2, Edit3, Plus, Trash2 } from 'lucide-react';
import type { EmiBreakdown, FinancialAssumptions, Goal, GoalMetrics } from '../types/arthly';
import { calculateEmiBreakdown, calculateGoalMetrics } from '../lib/finance';
import { formatDateShort, formatINR } from '../lib/format';
import { EmiComparison } from '../components/EmiComparison';

interface GoalsPageProps {
  goals: Goal[];
  activeGoalId: string;
  assumptions: FinancialAssumptions;
  masked: boolean;
  onSelectGoal: (id: string) => void;
  onOpenNewGoal: () => void;
  onEditGoal: (goal: Goal) => void;
  onDeleteGoal: (id: string) => void;
  onUpdateGoal: (goal: Goal) => void;
}

export const GoalsPage: React.FC<GoalsPageProps> = ({
  goals,
  activeGoalId,
  assumptions,
  masked,
  onSelectGoal,
  onOpenNewGoal,
  onEditGoal,
  onDeleteGoal,
  onUpdateGoal,
}) => {
  const activeGoal = goals.find((g) => g.id === activeGoalId) ?? goals[0] ?? null;
  const activeMetrics: GoalMetrics | null = activeGoal
    ? calculateGoalMetrics(activeGoal, assumptions)
    : null;
  const activeEmi: EmiBreakdown | null = activeGoal
    ? calculateEmiBreakdown(activeGoal, assumptions)
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">My Financial Goals</h1>
          <p className="text-sm text-muted">
            Inflation-adjusted pricing using Future Price = Current Price × (1 + Inflation)^Years.
          </p>
        </div>
        <button
          onClick={onOpenNewGoal}
          className="arthly-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-sm"
        >
          <Plus className="h-4 w-4" /> Add New Goal
        </button>
      </div>

      {/* Goal Cards */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {goals.map((g) => {
          const m = calculateGoalMetrics(g, assumptions);
          const isActive = g.id === activeGoal?.id;
          return (
            <div
              key={g.id}
              onClick={() => onSelectGoal(g.id)}
              className={`arthly-card cursor-pointer overflow-hidden border-2 transition ${
                isActive ? 'border-primary ring-2 ring-primary/15' : 'border-transparent'
              }`}
            >
              <div className="relative h-40 w-full bg-[#F5F4F7]">
                <img src={g.imageUrl} alt={g.title} className="h-full w-full object-cover" />
                {isActive && (
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold text-white">
                    <CheckCircle2 className="h-3 w-3" /> Active
                  </span>
                )}
                <div className="absolute right-3 top-3 flex gap-1.5">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditGoal(g);
                    }}
                    className="rounded-xl bg-white/90 p-2 text-ink shadow-sm hover:text-primary"
                    aria-label="Edit goal"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteGoal(g.id);
                    }}
                    className="rounded-xl bg-white/90 p-2 text-ink shadow-sm hover:text-red-500"
                    aria-label="Delete goal"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-muted">
                      {g.category}
                    </div>
                    <h3 className="text-base font-extrabold text-ink">{g.title}</h3>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-extrabold text-ink">
                      {formatINR(m.discountedTarget, masked)}
                    </div>
                    <div className="text-[10px] text-muted">
                      Today: {formatINR(g.currentPrice, masked)}
                    </div>
                  </div>
                </div>

                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EFEBF3]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FF4FA3] to-[#D90072]"
                    style={{ width: `${m.completionPct}%` }}
                  />
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <span className="text-muted">Saved</span>
                    <div className="font-bold text-ink">{formatINR(g.existingSavings, masked)}</div>
                  </div>
                  <div>
                    <span className="text-muted">SIP/mo</span>
                    <div className="font-bold text-primary">
                      {formatINR(g.monthlyContribution, masked)}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-muted">Target</span>
                    <div className="font-bold text-ink">{formatDateShort(g.targetDate)}</div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* EMI vs Arthly Deep Dive */}
      {activeGoal && activeMetrics && activeEmi && (
        <EmiComparison
          goal={activeGoal}
          metrics={activeMetrics}
          emi={activeEmi}
          masked={masked}
          onUpdateGoalEmi={(patch) => onUpdateGoal({ ...activeGoal, ...patch })}
        />
      )}
    </div>
  );
};
