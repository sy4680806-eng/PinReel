import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, MapPin, Navigation, Star, Store } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PinReelAPI } from '../lib/api';
import type { Shop } from '../types';
import { SafeImage } from '../components/SafeImage';

const SCOPES = ['City', 'State', 'Country', 'Global'];
const CATEGORIES = [
  'All Businesses',
  'Live Offers Only',
  'Food & Chai',
  'Electronics',
  'Kirana',
  'Clothes',
  'Medical',
  'Salon',
];

export function TopRatedScreen() {
  const { navigate, showToast, session } = useApp();
  const [scope, setScope] = useState('City');
  const [category, setCategory] = useState('All Businesses');
  const [shops, setShops] = useState<Shop[]>([]);

  // Review form state
  const [reviewShopId, setReviewShopId] = useState('biz_verma_electronics');
  const [rating, setRating] = useState(5);
  const [reviewBody, setReviewBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadTopShops = () => {
    PinReelAPI.listShops({
      radiusKm: scope === 'City' ? '10' : 'global',
      category,
    })
      .then((res) => {
        const sorted = [...(res.shops || [])].sort((a, b) => b.avg_rating - a.avg_rating);
        setShops(sorted);
        if (sorted[0]) setReviewShopId(sorted[0].id);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadTopShops();
  }, [scope, category]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      navigate('login');
      return;
    }
    if (!reviewBody.trim()) {
      showToast('Please write a brief review first.');
      return;
    }
    setSubmitting(true);
    try {
      await PinReelAPI.addReview(reviewShopId, { rating, body: reviewBody.trim() });
      setReviewBody('');
      showToast('Verified visit review published!');
      loadTopShops();
    } catch (err) {
      showToast((err as Error).message || 'Could not submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const topOne = shops[0];
  const rest = shops.slice(1);

  return (
    <div className="flex flex-col gap-5">
      {/* Scope & Category Filters */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {SCOPES.map((sc) => (
            <button
              key={sc}
              type="button"
              onClick={() => setScope(sc)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 cursor-pointer ${
                scope === sc
                  ? 'bg-white text-brand-navy shadow dark:bg-dark-primary dark:text-dark-on-primary'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              {sc}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium shrink-0 cursor-pointer ${
                category === cat
                  ? 'nearby-gradient shadow-sm font-semibold'
                  : 'bg-white/10 text-white/85 hover:bg-white/20'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* #1 Spotlight Store */}
      {topOne && (
        <section className="nearby-card rounded-2xl overflow-hidden shadow-xl">
          <div className="relative h-44">
            <SafeImage
              src={topOne.cover_url}
              alt={topOne.shop_name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-amber-400 text-black text-xs font-bold flex items-center gap-1 shadow">
              <Award className="w-3.5 h-3.5" />
              <span>#1 BEST IN {scope.toUpperCase()}</span>
            </span>
            <div className="absolute bottom-3 inset-x-4 text-white flex items-end justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="font-headline text-lg font-bold">{topOne.shop_name}</h2>
                  {topOne.is_verified && <CheckCircle2 className="w-4 h-4 text-dark-primary" />}
                </div>
                <p className="text-xs text-white/80 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {topOne.locality} · {topOne.distanceKm} km
                </p>
              </div>
              <div className="text-right font-tabular">
                <p className="font-mono text-lg font-bold text-amber-300">
                  {topOne.avg_rating.toFixed(1)} ★
                </p>
                <p className="text-[11px] text-white/75">{topOne.review_count} reviews</p>
              </div>
            </div>
          </div>

          <div className="p-4 flex flex-col gap-3">
            {/* Rating Distribution Bars */}
            <div className="grid grid-cols-3 gap-3 text-xs font-tabular">
              {[
                { label: '5 ★', pct: 88 },
                { label: '4 ★', pct: 10 },
                { label: '3 ★', pct: 2 },
              ].map((bar) => (
                <div key={bar.label} className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] font-semibold">
                    <span>{bar.label}</span>
                    <span>{bar.pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full nearby-gradient rounded-full"
                      style={{ width: `${bar.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => navigate('shop', { shopId: topOne.id })}
                className="flex-1 nearby-gradient py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Store className="w-3.5 h-3.5" />
                <span>Visit Storefront</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('route', { shopId: topOne.id })}
                className="px-4 py-2.5 rounded-xl bg-black/5 dark:bg-white/10 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Directions</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Ranked List #2+ */}
      <section className="flex flex-col gap-3">
        {rest.map((shop, idx) => (
          <div
            key={shop.id}
            className="nearby-card rounded-2xl p-3.5 flex items-center gap-3.5 shadow-sm"
          >
            <span className="w-8 h-8 rounded-xl bg-offer-surface text-on-offer-surface font-mono text-xs font-bold font-tabular flex items-center justify-center shrink-0">
              #{idx + 2}
            </span>
            <SafeImage
              src={shop.logo_url}
              alt={shop.shop_name}
              className="w-14 h-14 rounded-xl object-cover shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1">
                <h3 className="font-headline text-sm font-bold truncate">{shop.shop_name}</h3>
                {shop.is_verified && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-verified-teal dark:text-dark-primary shrink-0" />
                )}
              </div>
              <p className="text-[11px] opacity-75 truncate">
                {shop.category} · {shop.locality} · {shop.distanceKm} km
              </p>
              <div className="mt-1 flex items-center gap-2 text-xs font-tabular">
                <span className="font-mono font-bold text-verified-teal dark:text-dark-primary">
                  {shop.avg_rating.toFixed(1)} ★
                </span>
                <span className="opacity-65 text-[11px]">({shop.review_count} verified)</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('shop', { shopId: shop.id })}
              className="px-3 py-2 rounded-xl nearby-gradient text-xs font-semibold shrink-0 cursor-pointer"
            >
              View
            </button>
          </div>
        ))}
      </section>

      {/* Rate Your Recent Visit Form */}
      <section className="nearby-card rounded-2xl p-4 shadow-md flex flex-col gap-3">
        <div>
          <h3 className="font-headline text-base font-bold">Rate Your Recent Visit</h3>
          <p className="text-xs opacity-75">
            Share honest neighborhood feedback — verified reviews help local shops shine.
          </p>
        </div>

        <form onSubmit={handleReviewSubmit} className="flex flex-col gap-3">
          <select
            value={reviewShopId}
            onChange={(e) => setReviewShopId(e.target.value)}
            aria-label="Select shop to rate"
            className="bg-black/5 dark:bg-white/10 rounded-xl px-3 py-2.5 text-xs font-semibold outline-none"
          >
            {shops.map((s) => (
              <option key={s.id} value={s.id} className="text-black">
                {s.shop_name} ({s.locality})
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                aria-label={`Rate ${star} stars`}
                className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <Star
                  className={`w-6 h-6 ${
                    star <= rating ? 'fill-amber-400 text-amber-400' : 'opacity-30'
                  }`}
                />
              </button>
            ))}
            <span className="text-xs font-mono font-bold font-tabular ml-1">{rating}.0 / 5.0</span>
          </div>

          <textarea
            rows={2}
            value={reviewBody}
            onChange={(e) => setReviewBody(e.target.value)}
            placeholder="How was the quality, pricing, or service?"
            className="bg-black/5 dark:bg-white/10 rounded-xl p-3 text-xs outline-none focus:ring-2 focus:ring-light-primary resize-none"
          />

          <button
            type="submit"
            disabled={submitting}
            className="nearby-gradient py-2.5 rounded-xl text-xs font-bold shadow-sm cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Publishing...' : 'Submit Verified Review'}
          </button>
        </form>
      </section>
    </div>
  );
}
