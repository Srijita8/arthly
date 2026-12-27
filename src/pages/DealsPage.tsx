import React from 'react';
import { Check, Info, Sparkles } from 'lucide-react';
import type { Goal, ProductDeal, UserProfile } from '../types/arthly';
import { getDealsForGoal } from '../data/catalog';
import { formatINR } from '../lib/format';

interface DealsPageProps {
  profile: UserProfile;
  activeGoal: Goal | null;
  masked: boolean;
  onApplyDeal: (deal: ProductDeal) => void;
}

export const DealsPage: React.FC<DealsPageProps> = ({
  activeGoal,
  masked,
  onApplyDeal,
}) => {
  if (!activeGoal) {
    return (
      <div className="arthly-card p-8 text-center text-sm text-muted">
        Choose a product from the catalog to view 3 matched deals.
      </div>
    );
  }

  const deals: ProductDeal[] = getDealsForGoal(activeGoal);
  const gName = activeGoal.name || activeGoal.title;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">Deal Hunter</h1>
          <p className="text-sm text-muted">
            Showing 3 deals matched strictly to <strong className="text-ink">{gName}</strong>.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF2E8] px-3 py-1.5 text-[11px] font-bold text-[#C25D16]">
          <Info className="h-3.5 w-3.5" /> Simulated Mock Listings (API-Ready)
        </span>
      </div>

      <div className="arthly-card p-5 sm:p-6">
        <div className="mb-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1E6] px-3 py-1 text-xs font-bold text-[#B95712]">
            <Sparkles className="h-3.5 w-3.5" /> Deal Hunter AI found
          </span>
          <h2 className="mt-2 text-lg font-extrabold text-ink">
            Best offers for {gName}
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {deals.map((d) => {
            const isApplied = activeGoal.appliedDealId === d.id;
            return (
              <div
                key={d.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 ${
                  d.isBest ? 'border-[#9BE2C3] bg-[#F2FCF7]' : 'border-border bg-[#FAF9FC]'
                } ${isApplied ? 'ring-2 ring-success/30' : ''}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-ink">{d.source}</span>
                    {d.isBest ? (
                      <span className="rounded-full bg-[#E8F8F1] px-2 py-0.5 text-[10px] font-bold text-success">
                        Best Deal
                      </span>
                    ) : (
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-muted">
                        -{d.discountPct}%
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-xl font-extrabold text-ink">
                      {formatINR(d.price, masked)}
                    </span>
                    <span className="text-xs text-muted line-through">
                      {formatINR(d.mrp, masked)}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-bold text-success">
                    Save {formatINR(d.discount, masked)}
                  </div>
                  <p className="mt-2 text-xs text-muted">{d.note}</p>
                </div>
                <button
                  onClick={() => onApplyDeal(d)}
                  className={`mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition ${
                    isApplied
                      ? 'bg-success text-white'
                      : d.isBest
                      ? 'arthly-btn-primary'
                      : 'bg-[#FFF0F7] text-primary hover:bg-primary hover:text-white'
                  }`}
                >
                  {isApplied ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Applied to Goal
                    </>
                  ) : (
                    'Apply this deal'
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
