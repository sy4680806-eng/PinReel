import React, { useEffect, useState } from 'react';
import { Award, Check, QrCode, Send, Sparkles, Ticket, Users, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PinReelAPI } from '../lib/api';
import type { Coupon, LoyaltyData } from '../types';

const REWARD_OPTIONS = ['₹150 Off', '10% VIP', 'Free Gift'];

export function LoyaltyCouponsScreen() {
  const { session, showToast, navigate } = useApp();
  const [data, setData] = useState<LoyaltyData | null>(null);
  const [tab, setTab] = useState<'pass' | 'issue'>('pass');
  const [qrCoupon, setQrCoupon] = useState<Coupon | null>(null);
  const [selectedReward, setSelectedReward] = useState('₹150 Off');

  useEffect(() => {
    PinReelAPI.getLoyalty()
      .then(setData)
      .catch(() => {});
  }, []);

  const handleIssueCoupon = async (regularId: string, name: string) => {
    if (!session) {
      navigate('login');
      return;
    }
    try {
      const res = await PinReelAPI.issueLoyaltyCoupon({
        regular_id: regularId,
        reward_label: selectedReward,
      });
      setData(res.loyalty);
      showToast(`Sent ${selectedReward} coupon to ${name}`);
    } catch (err) {
      showToast((err as Error).message || 'Switch to Business mode to issue coupons');
    }
  };

  const handleRedeem = async (cpn: Coupon) => {
    try {
      const res = await PinReelAPI.redeemCoupon(cpn.id);
      setData(res.loyalty);
      setQrCoupon(null);
      showToast(`Coupon ${cpn.code} applied!`);
    } catch (err) {
      showToast((err as Error).message || 'Sign in to redeem');
    }
  };

  if (!data) {
    return (
      <div className="nearby-card rounded-2xl p-6 text-center text-xs opacity-75">
        Loading loyalty pass...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Mode Switcher */}
      <div className="nearby-card rounded-2xl p-1.5 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setTab('pass')}
          className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
            tab === 'pass' ? 'nearby-gradient shadow-sm' : 'opacity-75'
          }`}
        >
          <Ticket className="w-4 h-4" />
          <span>My Business Pass</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('issue')}
          className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
            tab === 'issue' ? 'nearby-gradient shadow-sm' : 'opacity-75'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Issue to Regulars</span>
        </button>
      </div>

      {tab === 'pass' ? (
        <>
          {/* VIP 5-Stamp Card */}
          <section className="nearby-gradient rounded-2xl p-5 shadow-xl flex flex-col gap-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider opacity-85 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" />
                  <span>{data.vip_tier}</span>
                </span>
                <h2 className="font-headline text-xl font-bold mt-1">Nearby Regular Pass</h2>
              </div>
              <div className="text-right font-tabular">
                <p className="font-mono text-lg font-bold">{data.points} pts</p>
                <p className="text-[11px] opacity-80">
                  {data.stamps}/{data.max_stamps} visits
                </p>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: data.max_stamps }).map((_, idx) => {
                const filled = idx < data.stamps;
                return (
                  <div
                    key={idx}
                    className={`aspect-square rounded-xl flex items-center justify-center border font-mono text-xs font-bold ${
                      filled
                        ? 'bg-white text-brand-navy border-white shadow'
                        : 'bg-white/10 border-white/30 text-white/70'
                    }`}
                  >
                    {filled ? <Check className="w-5 h-5" /> : idx + 1}
                  </div>
                );
              })}
            </div>

            <p className="text-xs opacity-90">
              1 more local pickup or delivery unlocks a free reward at participating market shops!
            </p>
          </section>

          {/* Coupons List */}
          <section className="flex flex-col gap-3">
            <h3 className="font-headline text-sm font-bold text-white">Your Active Shop Coupons</h3>
            {data.coupons.map((cpn) => (
              <div
                key={cpn.id}
                className="nearby-card rounded-2xl p-4 flex items-center justify-between gap-3 shadow-sm"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-offer-surface text-on-offer-surface font-mono text-[11px] font-bold">
                      {cpn.discount_label}
                    </span>
                    <span className="text-xs font-semibold opacity-75 truncate">
                      {cpn.shop_name}
                    </span>
                  </div>
                  <h4 className="font-headline text-sm font-bold mt-1">{cpn.title}</h4>
                  <p className="text-[11px] opacity-65 font-mono mt-0.5">
                    Code: {cpn.code} · {cpn.valid_until}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={cpn.is_used}
                  onClick={() => setQrCoupon(cpn)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    cpn.is_used
                      ? 'bg-black/10 opacity-50 cursor-not-allowed'
                      : 'nearby-gradient shadow-sm'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>{cpn.is_used ? 'Used' : 'Use QR'}</span>
                </button>
              </div>
            ))}
          </section>
        </>
      ) : (
        /* Shopkeeper Issue to Regulars Tab */
        <section className="flex flex-col gap-4">
          <div className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-headline text-base font-bold">Reward Your Regulars</h3>
                <p className="text-xs opacity-75 font-tabular">
                  {data.regulars_count} repeat neighborhood customers this month
                </p>
              </div>
              <Sparkles className="w-5 h-5 text-verified-teal dark:text-dark-primary" />
            </div>

            <div className="grid grid-cols-3 gap-2">
              {REWARD_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSelectedReward(opt)}
                  className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    selectedReward === opt
                      ? 'nearby-gradient shadow-sm'
                      : 'bg-black/5 dark:bg-white/10'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {data.regulars.map((reg) => (
              <div
                key={reg.id}
                className="nearby-card rounded-2xl p-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-headline text-sm font-bold">{reg.name}</p>
                  <p className="text-[11px] opacity-75 font-tabular">
                    {reg.visits} visits · Last: {reg.last_visit}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleIssueCoupon(reg.id, reg.name)}
                  className="px-3 py-2 rounded-xl nearby-gradient text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{reg.reward_sent ? `Sent (${reg.reward_sent})` : 'Send Coupon'}</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* QR Code Modal */}
      {qrCoupon && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-xs nearby-card rounded-2xl p-5 flex flex-col items-center text-center gap-4 shadow-2xl">
            <div className="w-full flex items-center justify-between">
              <span className="text-xs font-bold">{qrCoupon.shop_name}</span>
              <button
                type="button"
                onClick={() => setQrCoupon(null)}
                aria-label="Close QR modal"
                className="p-1 rounded-lg hover:bg-black/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="w-40 h-40 rounded-2xl bg-white p-3 flex items-center justify-center border border-black/10">
              <QrCode className="w-32 h-32 text-brand-navy" />
            </div>
            <div>
              <p className="font-mono text-lg font-bold tracking-wider">{qrCoupon.code}</p>
              <p className="text-xs opacity-75">{qrCoupon.title}</p>
            </div>
            <button
              type="button"
              onClick={() => handleRedeem(qrCoupon)}
              className="w-full nearby-gradient py-2.5 rounded-xl text-xs font-bold cursor-pointer"
            >
              Mark Used at Counter
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
