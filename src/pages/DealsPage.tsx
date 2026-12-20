import React, { useState } from 'react';
import { Check, Info, MapPin, Tag } from 'lucide-react';
import type { DealOffer, Goal, UserProfile } from '../types/arthly';
import { SIMULATED_DEALS } from '../data/seed';
import { formatDateFull, formatINR } from '../lib/format';

interface DealsPageProps {
  profile: UserProfile;
  activeGoal: Goal | null;
  masked: boolean;
  onApplyDeal: (deal: DealOffer) => void;
}

const FILTER_OPTIONS: Array<{ id: 'all' | DealOffer['type']; label: string }> = [
  { id: 'all', label: 'All Offers' },
  { id: 'dealer', label: 'Dealer Discounts' },
  { id: 'festive', label: 'Festive Offers' },
  { id: 'preowned', label: 'Pre-Owned' },
  { id: 'alternative', label: 'Alternatives' },
];

export const DealsPage: React.FC<DealsPageProps> = ({
  profile,
  activeGoal,
  masked,
  onApplyDeal,
}) => {
  const [filter, setFilter] = useState<'all' | DealOffer['type']>('all');

  const deals = SIMULATED_DEALS.filter((d) => {
    if (filter !== 'all' && d.type !== filter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">Deal Hunter</h1>
          <p className="text-sm text-muted">
            Lower your target purchase price with outright-cash offers near {profile.city}.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF2E8] px-3 py-1.5 text-[11px] font-bold text-[#C25D16]">
          <Info className="h-3.5 w-3.5" /> Simulated Mock Listings (API-Ready)
        </span>
      </div>

      {/* Highlighted Hero Offer */}
      <div className="rounded-2xl border border-[#FFD1E8] bg-gradient-to-r from-[#FFF0F7] to-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-white shadow-pink">
              <Tag className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-extrabold text-ink">
                Great news, {profile.name}! A dealer in {profile.city} is offering ₹7,000 off your
                selected bike.
              </div>
              <p className="text-xs text-muted">
                Simulated prototype offer · Malwa Motors, Vijay Nagar · Valid till 31 Jan 2027
              </p>
            </div>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-success shadow-sm">
            Outright Cash Advantage
          </span>
        </div>
      </div>

      {/* Filter Chips */}
      <div className="flex flex-wrap gap-2">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            onClick={() => setFilter(opt.id)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
              filter === opt.id
                ? 'bg-ink text-white shadow-sm'
                : 'bg-white text-muted hover:text-ink'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Deal Cards */}
      <div className="grid gap-5 md:grid-cols-2">
        {deals.map((deal) => {
          const saving = deal.originalPrice - deal.discountedPrice;
          const isApplied = activeGoal?.appliedDealId === deal.id;
          return (
            <div key={deal.id} className="arthly-card overflow-hidden">
              <div className="flex flex-col sm:flex-row">
                <div className="relative h-44 w-full shrink-0 bg-[#F5F4F7] sm:h-auto sm:w-40">
                  <img
                    src={deal.imageUrl}
                    alt={deal.title}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold text-primary shadow-sm">
                    {deal.badge}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-muted">
                      <MapPin className="h-3 w-3 text-primary" />
                      {deal.dealerName} · {deal.city}
                    </div>
                    <h3 className="mt-1 text-base font-extrabold text-ink">{deal.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{deal.highlight}</p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-end justify-between gap-2 border-t border-border pt-3">
                    <div>
                      <div className="text-[11px] text-muted line-through">
                        {formatINR(deal.originalPrice, masked)}
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-extrabold text-ink">
                          {formatINR(deal.discountedPrice, masked)}
                        </span>
                        <span className="rounded-full bg-[#E8F8F1] px-2 py-0.5 text-[10px] font-bold text-success">
                          Save {formatINR(saving, masked)}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-muted">
                        Valid till {formatDateFull(deal.validUntil)} · Simulated
                      </div>
                    </div>

                    <button
                      onClick={() => onApplyDeal(deal)}
                      disabled={!activeGoal}
                      className={`inline-flex items-center gap-1 rounded-full px-4 py-2 text-xs font-bold transition ${
                        isApplied
                          ? 'bg-success text-white'
                          : 'bg-[#FFF0F7] text-primary hover:bg-primary hover:text-white'
                      }`}
                    >
                      {isApplied ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> Applied
                        </>
                      ) : (
                        'Apply to Goal'
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-center text-xs text-muted">
        All deal prices above are <strong>simulated mock listings</strong> for demonstration and are
        not verified live dealer quotes. Dealer API adapters can replace{' '}
        <code>SIMULATED_DEALS</code> in production.
      </p>
    </div>
  );
};
