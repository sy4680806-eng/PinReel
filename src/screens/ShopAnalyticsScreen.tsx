import React, { useEffect, useState } from 'react';
import { Eye, MessageSquare, Navigation, Rocket, Tag, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PinReelAPI } from '../lib/api';
import type { AnalyticsData } from '../types';
import { SafeImage } from '../components/SafeImage';

const TIMEFRAMES = ['Last 7 Days', 'Last 30 Days', 'This Month'] as const;
const RADII = [2, 5, 10];
const PLANS = ['₹99 · 24h', '₹199 · 3d', '₹499 · 7d'];

export function ShopAnalyticsScreen() {
  const { activeShopId, session, switchDemoRole, showToast } = useApp();
  const targetShopId = session?.shops?.[0]?.id || activeShopId || 'biz_verma_electronics';

  const [timeframe, setTimeframe] = useState<(typeof TIMEFRAMES)[number]>('Last 7 Days');
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [radiusKm, setRadiusKm] = useState(5);
  const [plan, setPlan] = useState('₹199 · 3d');
  const [boosting, setBoosting] = useState(false);

  useEffect(() => {
    PinReelAPI.getAnalytics(targetShopId)
      .then(setData)
      .catch(() => {});
  }, [targetShopId]);

  const multiplier = timeframe === 'Last 7 Days' ? 1 : timeframe === 'Last 30 Days' ? 3.4 : 2.1;

  const handleLaunchBoost = async () => {
    setBoosting(true);
    try {
      if (session?.user.role !== 'merchant') {
        await switchDemoRole('merchant');
      }
      const updated = await PinReelAPI.boostShop(targetShopId, {
        radius_km: radiusKm,
        plan_label: plan,
      });
      setData(updated);
      showToast(`Instant Ad Boost active across ${radiusKm} km (${plan})!`);
    } catch (err) {
      showToast((err as Error).message || 'Could not launch boost');
    } finally {
      setBoosting(false);
    }
  };

  if (!data) {
    return (
      <div className="nearby-card rounded-2xl p-6 text-center text-xs opacity-75">
        Loading shop insights...
      </div>
    );
  }

  const metrics = [
    {
      label: 'Reel Views',
      value: Math.round(data.reel_views * multiplier).toLocaleString('en-IN'),
      delta: '+24%',
      icon: <Eye className="w-4 h-4" />,
    },
    {
      label: 'Route Clicks',
      value: Math.round(data.route_clicks * multiplier).toLocaleString('en-IN'),
      delta: '+18%',
      icon: <Navigation className="w-4 h-4" />,
    },
    {
      label: 'Offer Claims',
      value: Math.round(data.offer_claims * multiplier).toLocaleString('en-IN'),
      delta: '+31%',
      icon: <Tag className="w-4 h-4" />,
    },
    {
      label: 'DM Inquiries',
      value: Math.round(data.dm_inquiries * multiplier).toLocaleString('en-IN'),
      delta: '+12%',
      icon: <MessageSquare className="w-4 h-4" />,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      {/* Timeframe Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {TIMEFRAMES.map((tf) => (
          <button
            key={tf}
            type="button"
            onClick={() => setTimeframe(tf)}
            className={`px-3.5 py-2 rounded-full text-xs font-semibold shrink-0 cursor-pointer ${
              timeframe === tf
                ? 'bg-white text-brand-navy shadow dark:bg-dark-primary dark:text-dark-on-primary'
                : 'bg-white/15 text-white'
            }`}
          >
            {tf}
          </button>
        ))}
      </div>

      {/* 2x2 KPI Grid */}
      <section className="grid grid-cols-2 gap-3">
        {metrics.map((m) => (
          <div key={m.label} className="nearby-card rounded-2xl p-4 flex flex-col gap-2 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="w-8 h-8 rounded-xl bg-offer-surface text-on-offer-surface flex items-center justify-center">
                {m.icon}
              </span>
              <span className="text-[11px] font-mono font-bold text-verified-teal dark:text-dark-primary flex items-center gap-0.5">
                <TrendingUp className="w-3 h-3" />
                {m.delta}
              </span>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold font-tabular">{m.value}</p>
              <p className="text-xs opacity-75">{m.label}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Instant Ad Boost Card */}
      <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3.5 shadow-lg border-2 border-verified-teal/25">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="px-2 py-0.5 rounded bg-offer-surface text-on-offer-surface text-[10px] font-bold uppercase tracking-wider">
              INSTANT AD BOOST
            </span>
            <h2 className="font-headline text-base font-bold mt-1">
              Pin Your Shop at Top of Local Map &amp; Shorts
            </h2>
          </div>
          <Rocket className="w-5 h-5 text-verified-teal dark:text-dark-primary shrink-0" />
        </div>

        <div>
          <span className="text-xs font-semibold block mb-1.5">Target Radius</span>
          <div className="grid grid-cols-3 gap-2">
            {RADII.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRadiusKm(r)}
                className={`py-2 rounded-xl text-xs font-bold font-tabular cursor-pointer ${
                  radiusKm === r ? 'nearby-gradient' : 'bg-black/5 dark:bg-white/10'
                }`}
              >
                {r} km
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="text-xs font-semibold block mb-1.5">Boost Plan</span>
          <div className="grid grid-cols-3 gap-2">
            {PLANS.map((pl) => (
              <button
                key={pl}
                type="button"
                onClick={() => setPlan(pl)}
                className={`py-2 rounded-xl text-xs font-bold font-tabular cursor-pointer ${
                  plan === pl ? 'nearby-gradient' : 'bg-black/5 dark:bg-white/10'
                }`}
              >
                {pl}
              </button>
            ))}
          </div>
        </div>

        {data.boost_active && (
          <div className="rounded-xl bg-offer-surface text-on-offer-surface px-3 py-2 text-xs font-semibold">
            Boost Live: {data.boost_active.expires_label} ({data.boost_active.plan_label})
          </div>
        )}

        <button
          type="button"
          disabled={boosting}
          onClick={handleLaunchBoost}
          className="w-full nearby-gradient py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow cursor-pointer disabled:opacity-50"
        >
          <Rocket className="w-4 h-4" />
          <span>{boosting ? 'Activating...' : `Launch ${radiusKm} km Boost (${plan})`}</span>
        </button>
      </section>

      {/* Top Performing Content */}
      <section className="flex flex-col gap-3">
        <h3 className="font-headline text-sm font-bold text-white">Top Performing Content</h3>
        {data.top_content.map((item) => (
          <div
            key={item.id}
            className="nearby-card rounded-2xl p-3 flex items-center gap-3 shadow-sm"
          >
            <SafeImage
              src={item.media_url}
              alt={item.title}
              className="w-16 h-16 rounded-xl object-cover shrink-0"
            />
            <div className="flex-1 min-w-0">
              <span className="px-2 py-0.5 rounded bg-offer-surface text-on-offer-surface text-[10px] font-bold">
                {item.tag}
              </span>
              <h4 className="font-headline text-sm font-bold truncate mt-1">{item.title}</h4>
              <p className="font-mono text-xs opacity-75 font-tabular mt-0.5">
                {item.views.toLocaleString('en-IN')} views · {item.actions} route/save actions
              </p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
