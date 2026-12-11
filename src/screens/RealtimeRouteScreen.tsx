import React, { useEffect, useState } from 'react';
import {
  Bike,
  Car,
  CornerUpRight,
  Footprints,
  Map as MapIcon,
  MapPin,
  Navigation,
  Phone,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PinReelAPI } from '../lib/api';
import type { Shop } from '../types';
import { SafeImage } from '../components/SafeImage';

const MAP_BG_SRC = '/src/assets/images/map_neighborhood_bg_1796976885150.jpg';

export function RealtimeRouteScreen() {
  const { navParams, activeShopId, goBack, showToast } = useApp();
  const targetShopId = navParams.shopId || activeShopId || 'biz_verma_electronics';
  const [shop, setShop] = useState<Shop | null>(null);
  const [mode, setMode] = useState<'walk' | 'bike' | 'car'>('walk');
  const [view, setView] = useState<'pins' | 'gmap'>('pins');

  useEffect(() => {
    PinReelAPI.trackEvent(targetShopId, 'route_click');
    PinReelAPI.getShop(targetShopId)
      .then((res) => setShop(res.shop))
      .catch(() => {});
  }, [targetShopId]);

  const baseDist = shop?.distanceKm ?? 0.45;
  const distMeters = Math.round(baseDist * 1000);
  const modes = {
    walk: {
      label: 'Walk',
      eta: `${Math.max(2, Math.round(baseDist * 8))} min`,
      dist: `${distMeters} m`,
      icon: <Footprints className="w-4 h-4" />,
    },
    bike: {
      label: 'Bike',
      eta: `${Math.max(1, Math.round(baseDist * 3.5))} min`,
      dist: `${distMeters + 70} m`,
      icon: <Bike className="w-4 h-4" />,
    },
    car: {
      label: 'Car',
      eta: `${Math.max(2, Math.round(baseDist * 5))} min`,
      dist: `${distMeters + 200} m`,
      icon: <Car className="w-4 h-4" />,
    },
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Turn-by-Turn Top Instruction Banner */}
      <section className="nearby-gradient rounded-2xl p-4 shadow-lg flex items-center gap-3.5">
        <span className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
          <CornerUpRight className="w-7 h-7" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs font-bold uppercase tracking-wider opacity-85 font-tabular">
            120 m · Next Turn
          </p>
          <h2 className="font-headline text-base sm:text-lg font-bold leading-snug">
            Turn right onto Central Market Rd toward {shop?.shop_name || 'Destination'}
          </h2>
        </div>
      </section>

      {/* Route Map Stage */}
      <section className="relative rounded-2xl overflow-hidden border border-white/25 shadow-xl h-[340px] sm:h-[390px] bg-black/20">
        <div className="absolute top-3 left-3 z-20 nearby-card rounded-full p-1 flex items-center gap-1 shadow-md">
          <button
            type="button"
            onClick={() => setView('pins')}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
              view === 'pins' ? 'nearby-gradient' : 'opacity-75'
            }`}
          >
            <Navigation className="w-3 h-3" />
            <span>Live Path</span>
          </button>
          <button
            type="button"
            onClick={() => setView('gmap')}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
              view === 'gmap' ? 'nearby-gradient' : 'opacity-75'
            }`}
          >
            <MapIcon className="w-3 h-3" />
            <span>Google Map</span>
          </button>
        </div>

        {view === 'pins' ? (
          <div className="relative w-full h-full">
            <SafeImage
              src={MAP_BG_SRC}
              alt="Route map view"
              className="w-full h-full object-cover"
            />
            <svg
              viewBox="0 0 400 320"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              <path
                d="M 90 250 L 90 155 L 250 155 L 250 85"
                fill="none"
                stroke="#08341F"
                strokeWidth="10"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 90 250 L 90 155 L 250 155 L 250 85"
                fill="none"
                stroke="#8BD159"
                strokeWidth="5"
                strokeDasharray="10 8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="90" cy="250" r="9" fill="#2563EB" stroke="#FFFFFF" strokeWidth="3" />
            </svg>

            <div
              style={{ left: '62%', top: '23%' }}
              className="absolute -translate-x-1/2 -translate-y-1/2 nearby-gradient px-3 py-1.5 rounded-xl shadow-xl flex items-center gap-1.5 border border-white"
            >
              <MapPin className="w-4 h-4" />
              <span className="text-xs font-bold whitespace-nowrap">
                {shop?.shop_name || 'Shop'}
              </span>
            </div>
          </div>
        ) : (
          <iframe
            title="Live Google Directions"
            src={`https://maps.google.com/maps?q=${encodeURIComponent(
              shop ? `${shop.shop_name}, ${shop.address}` : 'Lajpat Nagar, Delhi',
            )}&z=16&output=embed`}
            className="w-full h-full border-0"
          />
        )}
      </section>

      {/* Travel Mode Switcher */}
      <section className="grid grid-cols-3 gap-2.5">
        {(['walk', 'bike', 'car'] as const).map((m) => {
          const active = mode === m;
          const info = modes[m];
          return (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`p-3 rounded-2xl flex flex-col items-center gap-1 cursor-pointer transition font-tabular ${
                active ? 'nearby-gradient shadow-md' : 'nearby-card hover:opacity-95'
              }`}
            >
              {info.icon}
              <span className="text-xs font-bold">
                {info.label} · {info.eta}
              </span>
              <span className="text-[11px] opacity-80 font-mono">{info.dist}</span>
            </button>
          );
        })}
      </section>

      {/* Bottom ETA & Action Card */}
      <section className="nearby-card rounded-2xl p-4 flex items-center justify-between gap-3 shadow-md">
        <div className="min-w-0">
          <p className="font-mono text-lg font-bold text-light-primary dark:text-dark-primary font-tabular">
            {modes[mode].eta} ({modes[mode].dist})
          </p>
          <p className="text-xs opacity-75 truncate">
            Arriving at {shop?.shop_name || 'Shop'} · {shop?.opening_hours}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={`tel:${(shop?.phone || '+919811042190').replace(/\s+/g, '')}`}
            onClick={() => showToast(`Calling ${shop?.shop_name || 'Business'}`)}
            className="px-3 py-2.5 rounded-xl bg-offer-surface text-on-offer-surface text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Call</span>
          </a>
          <button
            type="button"
            onClick={goBack}
            className="px-3.5 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>End Route</span>
          </button>
        </div>
      </section>
    </div>
  );
}
