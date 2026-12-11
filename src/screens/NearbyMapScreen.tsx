import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  ChevronDown,
  Crosshair,
  Flame,
  Globe,
  Map as MapIcon,
  MapPin,
  Navigation,
  PlusCircle,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Ticket,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PinReelAPI } from '../lib/api';
import type { Shop, StoryGroup } from '../types';
import { SafeImage } from '../components/SafeImage';

const MAP_BG_SRC = '/src/assets/images/map_neighborhood_bg_1796976885150.jpg';
const AREA_CHIPS = ['Nearby', 'Market / Village', 'City', 'State', 'Country'];
const LOCATIONS = [
  { name: 'Lajpat Nagar, Delhi', sub: 'Central Market & Amar Colony' },
  { name: 'Connaught Place, Delhi', sub: 'Inner & Outer Circle' },
  { name: 'Indiranagar, Bengaluru', sub: '100 Feet Road & 12th Main' },
];
const RANGES = [
  { label: '2 km', val: '2' },
  { label: '5 km', val: '5' },
  { label: '10 km', val: '10' },
  { label: 'Global', val: 'global' },
];

export function NearbyMapScreen() {
  const { navigate, locationLabel, setLocationLabel, radiusKm, setRadiusKm, showToast } =
    useApp();
  const [shops, setShops] = useState<Shop[]>([]);
  const [stories, setStories] = useState<StoryGroup[]>([]);
  const [selectedShop, setSelectedShop] = useState<Shop | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [searchScope, setSearchScope] = useState<'Local' | 'Global'>('Local');
  const [localArea, setLocalArea] = useState('Nearby');
  const [searchQuery, setSearchQuery] = useState('');
  const [mapFilter, setMapFilter] = useState<'all' | 'offers' | 'open' | 'reels'>('all');
  const [mapView, setMapView] = useState<'pins' | 'gmap'>('pins');

  useEffect(() => {
    PinReelAPI.listStories()
      .then((res) => setStories(res.stories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const effectiveRadius = searchScope === 'Global' ? 'global' : radiusKm;
    PinReelAPI.listShops({ radiusKm: effectiveRadius })
      .then((res) => {
        const list = res.shops || [];
        setShops(list);
        if (list.length > 0) {
          setSelectedShop((prev) =>
            prev && list.some((s) => s.id === prev.id) ? prev : list[0],
          );
        }
      })
      .catch(() => {});
  }, [radiusKm, searchScope]);

  const filteredShops = useMemo(() => {
    return shops.filter((s) => {
      if (mapFilter === 'offers' && !s.liveOffer) return false;
      if (mapFilter === 'open' && !s.is_open_now) return false;
      if (mapFilter === 'reels' && s.category !== 'Food & Chai' && s.category !== 'Electronics') {
        return false;
      }
      return true;
    });
  }, [shops, mapFilter]);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return shops.filter(
      (s) =>
        s.shop_name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.locality.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q),
    );
  }, [shops, searchQuery]);

  const handleSelectShop = (shop: Shop) => {
    setSelectedShop(shop);
    setSearchQuery('');
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Location & Radius Selector Bar */}
      <section className="nearby-card rounded-2xl p-3.5 flex flex-col gap-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen((o) => !o)}
            aria-expanded={drawerOpen}
            className="flex items-center gap-2 text-left min-w-0 cursor-pointer"
          >
            <span className="w-9 h-9 rounded-xl nearby-gradient flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <span className="font-headline text-sm font-bold truncate">{locationLabel}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${drawerOpen ? 'rotate-180' : ''}`}
                />
              </div>
              <p className="text-[11px] opacity-75 font-tabular">
                Radius: {radiusKm === 'global' ? 'Global' : `${radiusKm} km`} ·{' '}
                {filteredShops.length} shops active
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('top-rated')}
            className="px-3 py-2 rounded-xl bg-offer-surface text-on-offer-surface text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Award className="w-3.5 h-3.5" />
            <span>Best Rated</span>
          </button>
        </div>

        {/* Collapsible Location & Range Drawer */}
        {drawerOpen && (
          <div className="pt-3 border-t border-black/10 dark:border-white/10 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold opacity-80">Choose Neighborhood &amp; Range</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close location drawer"
                className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {RANGES.map((r) => {
                const active = radiusKm === r.val;
                return (
                  <button
                    key={r.val}
                    type="button"
                    onClick={() => {
                      setRadiusKm(r.val);
                      setSearchScope(r.val === 'global' ? 'Global' : 'Local');
                    }}
                    className={`py-2 rounded-lg text-xs font-semibold font-tabular cursor-pointer ${
                      active
                        ? 'nearby-gradient shadow-sm'
                        : 'bg-black/5 dark:bg-white/10 hover:bg-black/10'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-1.5">
              {LOCATIONS.map((loc) => (
                <button
                  key={loc.name}
                  type="button"
                  onClick={() => {
                    setLocationLabel(loc.name);
                    setDrawerOpen(false);
                    showToast(`Exploring shops near ${loc.name}`);
                  }}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-black/5 dark:bg-white/5 hover:bg-offer-surface/70 text-left cursor-pointer transition"
                >
                  <div>
                    <p className="text-xs font-bold">{loc.name}</p>
                    <p className="text-[11px] opacity-70">{loc.sub}</p>
                  </div>
                  <MapPin className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Search Input + Local/Global Toggle */}
        <div className="relative">
          <div className="flex items-center gap-2 bg-black/5 dark:bg-white/10 rounded-xl px-3 py-2 border border-black/5 dark:border-white/10">
            <Search className="w-4 h-4 opacity-60 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                searchScope === 'Global'
                  ? 'Search any shop name globally...'
                  : `Search shop name in ${localArea}...`
              }
              className="flex-1 bg-transparent text-xs outline-none min-w-0"
            />
            <button
              type="button"
              onClick={() => setSearchScope((s) => (s === 'Local' ? 'Global' : 'Local'))}
              className="px-2.5 py-1 rounded-lg nearby-gradient text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Globe className="w-3 h-3" />
              <span>{searchScope}</span>
            </button>
          </div>

          {searchQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1.5 z-30 nearby-card rounded-xl shadow-xl border border-black/10 overflow-hidden max-h-60 overflow-y-auto">
              {searchMatches.length === 0 ? (
                <div className="p-3 text-xs opacity-75">
                  No registered shops found matching "{searchQuery}"
                </div>
              ) : (
                searchMatches.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelectShop(s)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-black/5 dark:hover:bg-white/10 border-b border-black/5 last:border-none cursor-pointer"
                  >
                    <div>
                      <p className="text-xs font-bold">{s.shop_name}</p>
                      <p className="text-[11px] opacity-70">
                        {s.locality}, {s.city} · {s.distanceKm} km
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-verified-teal dark:text-dark-primary font-tabular">
                      {s.avg_rating.toFixed(1)} ★
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Local Scope Chips */}
        {searchScope === 'Local' && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {AREA_CHIPS.map((area) => {
              const active = localArea === area;
              return (
                <button
                  key={area}
                  type="button"
                  onClick={() => setLocalArea(area)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 cursor-pointer transition ${
                    active
                      ? 'nearby-gradient shadow-sm'
                      : 'bg-black/5 dark:bg-white/10 opacity-80 hover:opacity-100'
                  }`}
                >
                  {area}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Stories + Filter Strip */}
      <section className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {stories.map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => navigate('story', { storyId: st.id })}
            className="nearby-card px-2.5 py-1.5 rounded-full flex items-center gap-2 shrink-0 shadow-sm cursor-pointer hover:scale-[1.02] transition"
          >
            <div className="relative">
              <SafeImage
                src={st.avatar_url}
                alt={st.shop_name}
                className="w-7 h-7 rounded-full object-cover"
              />
              <Briefcase className="w-2.5 h-2.5 absolute -bottom-0.5 -right-0.5 text-light-primary dark:text-dark-primary bg-white rounded-full p-0.5" />
            </div>
            <div className="text-left">
              <span className="text-[11px] font-bold block leading-none">{st.shop_name.split(' ')[0]}</span>
              {st.has_offer && (
                <span className="text-[9px] font-bold text-verified-teal dark:text-dark-primary">
                  LIVE OFFER
                </span>
              )}
            </div>
          </button>
        ))}
      </section>

      {/* Map Filter & Shortcut Chips */}
      <section className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'all', label: 'All Nearby', icon: <Store className="w-3.5 h-3.5" /> },
          { id: 'offers', label: 'Live Offers', icon: <Flame className="w-3.5 h-3.5" /> },
          { id: 'open', label: 'Open Now', icon: <Sparkles className="w-3.5 h-3.5" /> },
          { id: 'reels', label: 'Reels', icon: <PlayIcon /> },
        ].map((f) => {
          const active = mapFilter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setMapFilter(f.id as typeof mapFilter)}
              className={`px-3 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer transition ${
                active
                  ? 'bg-white text-brand-navy shadow-md dark:bg-dark-primary dark:text-dark-on-primary'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              {f.icon}
              <span>{f.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => navigate('loyalty')}
          className="px-3 py-2 rounded-full text-xs font-semibold bg-offer-surface text-on-offer-surface flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Ticket className="w-3.5 h-3.5" />
          <span>Loyalty</span>
        </button>

        <button
          type="button"
          onClick={() =>
            navigate('reserve', { shopId: selectedShop?.id || 'biz_verma_electronics' })
          }
          className="px-3 py-2 rounded-full text-xs font-semibold bg-white/15 text-white hover:bg-white/25 flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>Reserve</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('create')}
          className="px-3 py-2 rounded-full text-xs font-semibold bg-white/15 text-white hover:bg-white/25 flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>Post Reel</span>
        </button>
      </section>

      {/* Interactive Map Stage */}
      <section className="relative rounded-2xl overflow-hidden border border-white/25 shadow-xl bg-light-surface-container-low h-[340px] sm:h-[400px]">
        {/* Map Mode Toggle Pill */}
        <div className="absolute top-3 left-3 z-20 nearby-card rounded-full p-1 flex items-center gap-1 shadow-md">
          <button
            type="button"
            onClick={() => setMapView('pins')}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
              mapView === 'pins' ? 'nearby-gradient' : 'opacity-75'
            }`}
          >
            <MapPin className="w-3 h-3" />
            <span>Nearby Pins</span>
          </button>
          <button
            type="button"
            onClick={() => setMapView('gmap')}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
              mapView === 'gmap' ? 'nearby-gradient' : 'opacity-75'
            }`}
          >
            <MapIcon className="w-3 h-3" />
            <span>Google Map</span>
          </button>
        </div>

        {/* Recenter Button */}
        <button
          type="button"
          onClick={() => {
            if (filteredShops[0]) setSelectedShop(filteredShops[0]);
            showToast(`Centered on ${locationLabel}`);
          }}
          aria-label="Recenter map"
          className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full nearby-card flex items-center justify-center shadow-md cursor-pointer"
        >
          <Crosshair className="w-4 h-4" />
        </button>

        {mapView === 'pins' ? (
          <div className="relative w-full h-full">
            <SafeImage
              src={MAP_BG_SRC}
              alt="Neighborhood interactive map"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-emerald-950/15 pointer-events-none" />

            {/* User You-Are-Here Marker */}
            <div
              style={{ left: '50%', top: '52%' }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none"
            >
              <span className="w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-md block" />
            </div>

            {/* Interactive Shop Pins */}
            {filteredShops.map((shop) => {
              const active = selectedShop?.id === shop.id;
              return (
                <button
                  key={shop.id}
                  type="button"
                  onClick={() => handleSelectShop(shop)}
                  style={{ left: `${shop.pin_x}%`, top: `${shop.pin_y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 transition-transform cursor-pointer ${
                    active ? 'scale-110 z-20' : 'hover:scale-105'
                  }`}
                >
                  <div
                    className={`px-2.5 py-1.5 rounded-xl shadow-lg flex items-center gap-1.5 border ${
                      active
                        ? 'nearby-gradient border-white'
                        : 'bg-white text-light-on-surface border-black/15'
                    }`}
                  >
                    <Store className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-[11px] font-bold whitespace-nowrap">
                      {shop.shop_name.split(' ')[0]}
                    </span>
                    {shop.liveOffer && (
                      <span className="px-1.5 py-0.5 rounded bg-offer-surface text-on-offer-surface text-[9px] font-bold">
                        OFFER
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <iframe
            title="Neighborhood Google Map"
            src={`https://maps.google.com/maps?q=${encodeURIComponent(
              selectedShop ? `${selectedShop.shop_name}, ${selectedShop.locality}` : locationLabel,
            )}&z=15&output=embed`}
            className="w-full h-full border-0"
            loading="lazy"
          />
        )}
      </section>

      {/* Selected Shop Preview Card */}
      {selectedShop && (
        <section
          aria-label="Selected shop preview"
          className="nearby-card rounded-2xl p-4 shadow-lg flex flex-col sm:flex-row items-stretch sm:items-center gap-4"
        >
          <SafeImage
            src={selectedShop.logo_url}
            alt={selectedShop.shop_name}
            className="w-full sm:w-24 h-36 sm:h-24 rounded-xl object-cover shrink-0"
          />
          <div className="flex-1 min-w-0 flex flex-col gap-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-headline text-base font-bold truncate">
                  {selectedShop.shop_name}
                </h2>
                <p className="text-xs opacity-75 font-tabular">
                  {selectedShop.is_open_now ? 'Open' : 'Closed'} · {selectedShop.opening_hours} ·{' '}
                  {selectedShop.distanceKm} km
                </p>
              </div>
              <span className="px-2 py-1 rounded-lg bg-offer-surface text-on-offer-surface font-mono text-xs font-bold font-tabular flex items-center gap-1 shrink-0">
                {selectedShop.avg_rating.toFixed(1)}
                <Star className="w-3 h-3 fill-current" />
              </span>
            </div>

            <p className="text-xs font-medium text-verified-teal dark:text-dark-primary truncate">
              {selectedShop.liveOffer
                ? selectedShop.liveOffer.title
                : `${selectedShop.category} · ${selectedShop.locality}`}
            </p>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => navigate('route', { shopId: selectedShop.id })}
                className="flex-1 bg-black/5 dark:bg-white/10 hover:bg-black/10 py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span className="font-tabular">
                  Route · {Math.max(2, Math.round(selectedShop.distanceKm * 6))} min
                </span>
              </button>
              <button
                type="button"
                onClick={() => navigate('shop', { shopId: selectedShop.id })}
                className="flex-1 nearby-gradient py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Store className="w-3.5 h-3.5" />
                <span>Visit Business</span>
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function PlayIcon() {
  return <Sparkles className="w-3.5 h-3.5" />;
}
