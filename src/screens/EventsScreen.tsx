import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  Heart,
  MapPin,
  Plus,
  QrCode,
  Search,
  Sparkles,
  Tag,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PinReelAPI } from '../lib/api';
import { SafeImage } from '../components/SafeImage';
import type { EventBooking, EventItem, FlashDeal } from '../types';

const EVENT_CATEGORIES = [
  'All',
  'Music & Food',
  'Tech & Home',
  'Market & Pop-up',
  'Fashion & Lifestyle',
  'Workshops',
  'Comedy',
  'Art & Craft',
  'Fitness',
  'Food Pop-up',
  'Community',
  'Kids & Family',
  'Books & Talks',
  'Charity',
  'Night Market',
  'Sports',
  'Seasonal Fair',
];

const RADIUS_CHIPS = [
  { id: '2', label: '2 km' },
  { id: '5', label: '5 km' },
  { id: '10', label: '10 km' },
  { id: '25', label: '25 km' },
  { id: '50', label: '50 km' },
  { id: 'city', label: 'City' },
  { id: 'district', label: 'District' },
  { id: 'state', label: 'State' },
  { id: 'all', label: 'All India' },
];

const TIME_FILTERS = [
  { id: '', label: 'All Dates' },
  { id: 'today', label: 'Today' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'weekend', label: 'This Weekend' },
  { id: 'closing_soon', label: 'Closing Soon' },
];

const DEAL_FILTERS = [
  { id: '', label: 'All Active' },
  { id: 'ending_soon', label: 'Ending Soon' },
  { id: 'starting_soon', label: 'Starting Soon' },
  { id: 'biggest_discount', label: 'Biggest Discounts' },
  { id: 'nearby', label: 'Nearby Offers' },
  { id: 'online', label: 'Online Deals' },
  { id: 'in_store', label: 'In-store Deals' },
  { id: 'delivery', label: 'Delivery' },
];

function formatCountdown(targetIso: string, nowMs: number, prefix: string): string {
  const diff = new Date(targetIso).getTime() - nowMs;
  if (Number.isNaN(diff) || diff <= 0) return 'Live Now';
  const totalSecs = Math.floor(diff / 1000);
  const days = Math.floor(totalSecs / 86400);
  const hrs = Math.floor((totalSecs % 86400) / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;
  if (days > 0) return `${prefix} ${days}d ${hrs}h`;
  return `${prefix} ${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

function QrCodeMatrix({ value }: { value: string }) {
  const cells = useMemo(() => {
    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const size = 11;
    const grid: boolean[] = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const isFinder =
          (r < 3 && c < 3) ||
          (r < 3 && c >= size - 3) ||
          (r >= size - 3 && c < 3);
        if (isFinder) {
          const border =
            (r === 0 || r === 2 || r === size - 1 || r === size - 3 || c === 0 || c === 2 || c === size - 1 || c === size - 3);
          const center = (r === 1 && c === 1) || (r === 1 && c === size - 2) || (r === size - 2 && c === 1);
          grid.push(border || center);
        } else {
          hash ^= r * 31 + c * 17;
          hash = Math.imul(hash, 16777619);
          grid.push((hash & 1) === 1);
        }
      }
    }
    return grid;
  }, [value]);

  return (
    <div
      className="bg-white p-2 rounded-xl border border-black/10 inline-grid grid-cols-11 gap-0.5 shrink-0"
      aria-label={`QR Ticket ${value}`}
    >
      {cells.map((filled, idx) => (
        <span
          key={idx}
          className={`w-1.5 h-1.5 rounded-[1px] ${filled ? 'bg-slate-900' : 'bg-transparent'}`}
        />
      ))}
    </div>
  );
}

export function EventsScreen() {
  const { navParams, navigate, showToast, session } = useApp();
  const [activeTab, setActiveTab] = useState<'discover' | 'deals' | 'my-tickets' | 'organizer'>(
    navParams.eventsTab || 'discover',
  );

  // Sync tab if navigated externally with navParams.eventsTab
  useEffect(() => {
    if (navParams.eventsTab) {
      setActiveTab(navParams.eventsTab);
    }
  }, [navParams.eventsTab]);

  // Live synced server clock
  const serverOffsetRef = useRef(0);
  const [nowMs, setNowMs] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => {
      setNowMs(Date.now() + serverOffsetRef.current);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Events state
  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventSearch, setEventSearch] = useState('');
  const [eventCat, setEventCat] = useState('All');
  const [scopeChip, setScopeChip] = useState('all');
  const [timeFilter, setTimeFilter] = useState('');
  const [priceFilter, setPriceFilter] = useState<'' | 'free' | 'paid'>('');
  const [loadingEvents, setLoadingEvents] = useState(true);

  // Deals state
  const [deals, setDeals] = useState<FlashDeal[]>([]);
  const [dealSearch, setDealSearch] = useState('');
  const [dealFilter, setDealFilter] = useState('');
  const [dealCat, setDealCat] = useState('All');
  const [showPublishDeal, setShowPublishDeal] = useState(false);
  const [newDealTitle, setNewDealTitle] = useState('');
  const [newDealOrig, setNewDealOrig] = useState('999');
  const [newDealPrice, setNewDealPrice] = useState('599');
  const [newDealPromo, setNewDealPromo] = useState('FLASH40');

  // Tickets state
  const [ticketTab, setTicketTab] = useState<'upcoming' | 'past' | 'cancelled'>('upcoming');
  const [bookings, setBookings] = useState<EventBooking[]>([]);

  // Checkout modal state
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [selectedTierId, setSelectedTierId] = useState('');
  const [ticketQty, setTicketQty] = useState(1);
  const [attendeeName, setAttendeeName] = useState(session?.profile.full_name || 'Akash Sharma');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'free'>('upi');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingErr, setBookingErr] = useState('');

  // Organizer state
  const [qrEventId, setQrEventId] = useState('');
  const [qrTokenInput, setQrTokenInput] = useState('');
  const [qrResult, setQrResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [newEvtTitle, setNewEvtTitle] = useState('');
  const [newEvtCat, setNewEvtCat] = useState('Music & Food');
  const [newEvtVenue, setNewEvtVenue] = useState('Central Market Plaza, Lajpat Nagar');
  const [newEvtPrice, setNewEvtPrice] = useState('0');
  const [newEvtCap, setNewEvtCap] = useState('120');

  useEffect(() => {
    if (session?.profile.full_name) {
      setAttendeeName(session.profile.full_name);
    }
  }, [session?.profile.full_name]);

  const fetchEvents = useCallback(async () => {
    setLoadingEvents(true);
    try {
      const radius_km = ['2', '5', '10', '25', '50'].includes(scopeChip) ? scopeChip : undefined;
      const city = scopeChip === 'city' ? 'New Delhi' : undefined;
      const district = scopeChip === 'district' ? 'South Delhi' : undefined;
      const state = scopeChip === 'state' ? 'Delhi' : undefined;
      const res = await PinReelAPI.listEvents({
        q: eventSearch,
        category: eventCat,
        radius_km,
        city,
        district,
        state,
        time_filter: timeFilter,
        price_filter: priceFilter,
      });
      if (res.server_now_ms) {
        serverOffsetRef.current = res.server_now_ms - Date.now();
      }
      setEvents(res.events || []);
      if (!qrEventId && res.events?.[0]?.id) {
        setQrEventId(res.events[0].id);
      }
    } catch {
      // handled gracefully
    } finally {
      setLoadingEvents(false);
    }
  }, [eventSearch, eventCat, scopeChip, timeFilter, priceFilter, qrEventId]);

  const fetchDeals = useCallback(async () => {
    try {
      const res = await PinReelAPI.listDeals({
        q: dealSearch,
        filter: dealFilter,
        category: dealCat,
      });
      if (res.server_now_ms) {
        serverOffsetRef.current = res.server_now_ms - Date.now();
      }
      setDeals(res.deals || []);
    } catch {
      // ignore
    }
  }, [dealSearch, dealFilter, dealCat]);

  const fetchTickets = useCallback(async () => {
    if (!session) return;
    try {
      const res = await PinReelAPI.listMyTickets(ticketTab);
      setBookings(res.bookings || []);
    } catch {
      // ignore
    }
  }, [session, ticketTab]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    if (activeTab === 'deals') fetchDeals();
  }, [activeTab, fetchDeals]);

  useEffect(() => {
    if (activeTab === 'my-tickets') fetchTickets();
  }, [activeTab, fetchTickets]);

  const openCheckout = (ev: EventItem) => {
    setSelectedEvent(ev);
    const firstTier = ev.ticket_types[0];
    setSelectedTierId(firstTier?.id || '');
    setTicketQty(1);
    setPaymentMethod(firstTier?.price_paise === 0 ? 'free' : 'upi');
    setBookingErr('');
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;
    if (!session) {
      navigate('login');
      return;
    }
    setBookingBusy(true);
    setBookingErr('');
    try {
      const tier =
        selectedEvent.ticket_types.find((t) => t.id === selectedTierId) ||
        selectedEvent.ticket_types[0];
      const res = await PinReelAPI.bookEventTicket(selectedEvent.id, {
        ticket_type_id: tier.id,
        quantity: ticketQty,
        attendee_name: attendeeName,
        payment_method: tier.price_paise === 0 ? 'free' : paymentMethod,
      });
      showToast(`Confirmed ${res.booking.quantity} pass(es)! Code: ${res.booking.tickets[0]?.ticket_code}`);
      setSelectedEvent(null);
      setActiveTab('my-tickets');
      fetchEvents();
      fetchTickets();
    } catch (err) {
      setBookingErr((err as Error).message || 'Could not complete booking');
    } finally {
      setBookingBusy(false);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      navigate('login');
      return;
    }
    try {
      await PinReelAPI.createEvent({
        title: newEvtTitle,
        category: newEvtCat,
        venue_address: newEvtVenue,
        price_rupees: Number(newEvtPrice || 0),
        capacity: Number(newEvtCap || 100),
      });
      setNewEvtTitle('');
      showToast('Event published to Nearby Explore & Events!');
      fetchEvents();
    } catch (err) {
      showToast((err as Error).message || 'Could not publish event');
    }
  };

  const handlePublishDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      navigate('login');
      return;
    }
    try {
      await PinReelAPI.createDeal({
        title: newDealTitle,
        original_price_rupees: Number(newDealOrig),
        deal_price_rupees: Number(newDealPrice),
        promo_code: newDealPromo,
      });
      setNewDealTitle('');
      setShowPublishDeal(false);
      showToast('Flash deal live for nearby shoppers!');
      fetchDeals();
    } catch (err) {
      showToast((err as Error).message || 'Could not publish sale');
    }
  };

  const handleScanQr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrEventId) return;
    setQrResult(null);
    try {
      const res = await PinReelAPI.scanEventQr(qrEventId, qrTokenInput);
      setQrResult({
        ok: true,
        msg: `Checked in ${res.ticket.attendee_name} (${res.ticket.ticket_code}) at ${res.ticket.checked_in_at}`,
      });
      setQrTokenInput('');
    } catch (err) {
      setQrResult({ ok: false, msg: (err as Error).message || 'Check-in failed' });
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Primary Section Tabs */}
      <div className="nearby-card rounded-2xl p-1.5 grid grid-cols-4 gap-1">
        {(
          [
            { id: 'discover', label: 'Events', icon: Calendar },
            { id: 'deals', label: 'Big Sales', icon: Flame },
            { id: 'my-tickets', label: 'Tickets', icon: Ticket },
            { id: 'organizer', label: 'Host', icon: QrCode },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`min-h-[44px] px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all whitespace-nowrap ${
                active ? 'nearby-gradient shadow-sm' : 'opacity-75 hover:opacity-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* ---------- DISCOVER EVENTS TAB ---------- */}
      {activeTab === 'discover' && (
        <>
          <section className="nearby-card rounded-2xl p-3 flex flex-col gap-2.5">
            <div className="flex items-center gap-2 bg-black/5 dark:bg-white/10 rounded-xl px-3 min-h-[44px]">
              <Search className="w-4 h-4 opacity-60 shrink-0" />
              <input
                type="text"
                value={eventSearch}
                onChange={(e) => setEventSearch(e.target.value)}
                placeholder="Search concerts, pop-ups, workshops, markets..."
                className="flex-1 bg-transparent text-xs outline-none"
              />
            </div>

            {/* Radius & Geo Scope Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {RADIUS_CHIPS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setScopeChip(r.id)}
                  className={`min-h-[34px] px-3 rounded-xl text-[11px] font-semibold shrink-0 cursor-pointer whitespace-nowrap ${
                    scopeChip === r.id
                      ? 'nearby-gradient shadow-sm'
                      : 'bg-black/5 dark:bg-white/10 opacity-80'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            {/* Time + Free/Paid Filters */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {TIME_FILTERS.map((tf) => (
                <button
                  key={tf.id || 'all_dates'}
                  type="button"
                  onClick={() => setTimeFilter(tf.id)}
                  className={`min-h-[34px] px-3 rounded-xl text-[11px] font-semibold shrink-0 cursor-pointer whitespace-nowrap ${
                    timeFilter === tf.id
                      ? 'bg-verified-teal text-white'
                      : 'bg-black/5 dark:bg-white/10 opacity-80'
                  }`}
                >
                  {tf.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPriceFilter((p) => (p === 'free' ? '' : 'free'))}
                className={`min-h-[34px] px-3 rounded-xl text-[11px] font-semibold shrink-0 cursor-pointer whitespace-nowrap ${
                  priceFilter === 'free'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-black/5 dark:bg-white/10 opacity-80'
                }`}
              >
                Free Only
              </button>
              <button
                type="button"
                onClick={() => setPriceFilter((p) => (p === 'paid' ? '' : 'paid'))}
                className={`min-h-[34px] px-3 rounded-xl text-[11px] font-semibold shrink-0 cursor-pointer whitespace-nowrap ${
                  priceFilter === 'paid'
                    ? 'bg-amber-600 text-white'
                    : 'bg-black/5 dark:bg-white/10 opacity-80'
                }`}
              >
                Ticketed
              </button>
            </div>

            {/* 17 Categories */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {EVENT_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setEventCat(cat)}
                  className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer whitespace-nowrap ${
                    eventCat === cat
                      ? 'nearby-gradient'
                      : 'border border-black/10 dark:border-white/15 opacity-75'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </section>

          {loadingEvents ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2].map((n) => (
                <div key={n} className="nearby-card rounded-2xl h-64 animate-pulse" />
              ))}
            </div>
          ) : events.length === 0 ? (
            <div className="nearby-card rounded-2xl p-8 text-center">
              <p className="font-headline text-sm font-bold">No matching neighborhood events</p>
              <p className="text-xs opacity-70 mt-1">Try widening radius or selecting All Dates.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {events.map((ev) => {
                const minPrice = ev.ticket_types[0]?.price_paise || 0;
                const soldOut = ev.ticket_types.every((t) => t.available_qty <= 0);
                return (
                  <article
                    key={ev.id}
                    className="nearby-card rounded-2xl overflow-hidden shadow-md flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative h-44 bg-black/10">
                        <SafeImage
                          src={ev.banner_url}
                          alt={ev.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />
                        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-black/65 text-white text-[11px] font-bold backdrop-blur-sm">
                            {ev.category}
                          </span>
                          <span className="px-2.5 py-1 rounded-lg bg-offer-surface text-on-offer-surface text-[11px] font-bold font-tabular flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatCountdown(ev.starts_at, nowMs, 'Starts in')}
                          </span>
                        </div>
                        <div className="absolute bottom-2.5 left-3 right-3 text-white">
                          <h3 className="font-headline text-base font-bold leading-snug line-clamp-2">
                            {ev.title}
                          </h3>
                          <p className="text-[11px] text-white/85 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              {ev.venue_address} · {ev.distance_km} km
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="p-3.5 flex flex-col gap-2">
                        <p className="text-xs opacity-80 line-clamp-2">{ev.description}</p>
                        <div className="flex items-center justify-between text-xs pt-1">
                          <span className="font-semibold flex items-center gap-1 opacity-85">
                            <Users className="w-3.5 h-3.5 text-verified-teal" />
                            <span className="font-tabular">{ev.interested_count} interested</span>
                          </span>
                          <span className="font-mono font-bold text-light-primary dark:text-dark-primary">
                            {ev.is_free ? 'FREE ENTRY' : `From ₹${Math.round(minPrice / 100)}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="px-3.5 pb-3.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          if (!session) return navigate('login');
                          const r = await PinReelAPI.toggleEventRsvp(ev.id);
                          setEvents((prev) =>
                            prev.map((x) =>
                              x.id === ev.id
                                ? { ...x, is_interested: r.is_interested, interested_count: r.interested_count }
                                : x,
                            ),
                          );
                        }}
                        className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                          ev.is_interested
                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                            : 'bg-black/5 dark:bg-white/10'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${ev.is_interested ? 'fill-current' : ''}`} />
                        <span>Interested</span>
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          await PinReelAPI.remindEvent(ev.id);
                          showToast('Reminder added to Offer Alerts');
                        }}
                        aria-label="Remind me"
                        className="min-h-[44px] px-3 rounded-xl bg-black/5 dark:bg-white/10 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Bell className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        disabled={soldOut || ev.status === 'cancelled' || ev.status === 'paused' || ev.status === 'sales_closed'}
                        onClick={() => openCheckout(ev)}
                        className="flex-1 min-h-[44px] px-3 rounded-xl nearby-gradient text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Ticket className="w-3.5 h-3.5" />
                        <span>
                          {soldOut
                            ? 'Sold Out'
                            : ev.status === 'paused'
                              ? 'Paused'
                              : ev.status === 'sales_closed'
                                ? 'Closed'
                                : ev.status === 'cancelled'
                                  ? 'Cancelled'
                                  : ev.is_free
                                    ? 'Get Free Pass'
                                    : 'Book Tickets'}
                        </span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ---------- BIG SALES / FLASH DEALS TAB ---------- */}
      {activeTab === 'deals' && (
        <>
          <section className="nearby-card rounded-2xl p-3 flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <div className="flex-1 flex items-center gap-2 bg-black/5 dark:bg-white/10 rounded-xl px-3 min-h-[44px]">
                <Search className="w-4 h-4 opacity-60 shrink-0" />
                <input
                  type="text"
                  value={dealSearch}
                  onChange={(e) => setDealSearch(e.target.value)}
                  placeholder="Search flash drops, promo codes, categories..."
                  className="flex-1 bg-transparent text-xs outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowPublishDeal((v) => !v)}
                className="min-h-[44px] px-3.5 rounded-xl nearby-gradient text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Publish Sale</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {DEAL_FILTERS.map((df) => (
                <button
                  key={df.id || 'all_deals'}
                  type="button"
                  onClick={() => setDealFilter(df.id)}
                  className={`min-h-[34px] px-3 rounded-xl text-[11px] font-semibold shrink-0 cursor-pointer whitespace-nowrap ${
                    dealFilter === df.id
                      ? 'nearby-gradient shadow-sm'
                      : 'bg-black/5 dark:bg-white/10 opacity-80'
                  }`}
                >
                  {df.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {['All', 'Electronics', 'Food & Chai', 'Kirana', 'Clothes', 'Medical'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setDealCat(c)}
                  className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer whitespace-nowrap ${
                    dealCat === c
                      ? 'bg-verified-teal text-white'
                      : 'border border-black/10 dark:border-white/15 opacity-75'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            {showPublishDeal && (
              <form
                onSubmit={handlePublishDeal}
                className="p-3 rounded-xl bg-black/5 dark:bg-white/5 flex flex-col gap-2 mt-1"
              >
                <p className="text-xs font-bold">Publish Local Flash Deal</p>
                <input
                  type="text"
                  required
                  value={newDealTitle}
                  onChange={(e) => setNewDealTitle(e.target.value)}
                  placeholder="Deal headline (e.g., 35% Off Evening Snack Combo)"
                  className="bg-white/70 dark:bg-black/40 rounded-lg px-3 py-2 text-xs outline-none"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    required
                    value={newDealOrig}
                    onChange={(e) => setNewDealOrig(e.target.value)}
                    placeholder="MRP ₹"
                    className="bg-white/70 dark:bg-black/40 rounded-lg px-3 py-2 text-xs outline-none"
                  />
                  <input
                    type="number"
                    required
                    value={newDealPrice}
                    onChange={(e) => setNewDealPrice(e.target.value)}
                    placeholder="Deal ₹"
                    className="bg-white/70 dark:bg-black/40 rounded-lg px-3 py-2 text-xs outline-none"
                  />
                  <input
                    type="text"
                    value={newDealPromo}
                    onChange={(e) => setNewDealPromo(e.target.value)}
                    placeholder="Promo code"
                    className="bg-white/70 dark:bg-black/40 rounded-lg px-3 py-2 text-xs outline-none uppercase font-mono"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-xl nearby-gradient text-xs font-bold cursor-pointer"
                >
                  Launch Live Flash Sale
                </button>
              </form>
            )}
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {deals.map((deal) => (
              <article
                key={deal.id}
                className="nearby-card rounded-2xl overflow-hidden shadow-md flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-40">
                    <SafeImage
                      src={deal.banner_url}
                      alt={deal.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />
                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold font-tabular">
                        {deal.discount_percent}% OFF
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-black/70 text-white text-[11px] font-bold font-tabular flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatCountdown(deal.ends_at, nowMs, 'Ends in')}
                      </span>
                    </div>
                    <div className="absolute bottom-2.5 left-3 right-3 text-white flex items-center gap-2">
                      <SafeImage
                        src={deal.shop_avatar}
                        alt={deal.shop_name}
                        className="w-7 h-7 rounded-full object-cover border border-white/60"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{deal.shop_name}</p>
                        <p className="text-[10px] text-white/80 font-tabular">
                          {deal.distance_km} km away · {deal.channel.replace('_', ' ')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 flex flex-col gap-2">
                    <h3 className="font-headline text-sm font-bold leading-snug">{deal.title}</h3>
                    <p className="text-xs opacity-75">{deal.description}</p>
                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-baseline gap-2 font-tabular">
                        <span className="font-mono text-base font-extrabold text-light-primary dark:text-dark-primary">
                          ₹{Math.round(deal.deal_price_paise / 100)}
                        </span>
                        <span className="text-xs line-through opacity-55">
                          ₹{Math.round(deal.original_price_paise / 100)}
                        </span>
                      </div>
                      {deal.promo_code && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(deal.promo_code || '').catch(() => {});
                            showToast(`Copied promo code: ${deal.promo_code}`);
                          }}
                          className="px-2.5 py-1 rounded-lg border border-dashed border-verified-teal text-[11px] font-mono font-bold text-verified-teal dark:text-dark-primary flex items-center gap-1 cursor-pointer"
                        >
                          <Tag className="w-3 h-3" />
                          <span>{deal.promo_code}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-3.5 pb-3.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!session) return navigate('login');
                      const res = await PinReelAPI.toggleDealSave(deal.id);
                      setDeals((prev) =>
                        prev.map((x) => (x.id === deal.id ? { ...x, saved: res.saved } : x)),
                      );
                    }}
                    className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                      deal.saved
                        ? 'bg-verified-teal/15 text-verified-teal dark:text-dark-primary'
                        : 'bg-black/5 dark:bg-white/10'
                    }`}
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${deal.saved ? 'fill-current' : ''}`} />
                    <span>{deal.saved ? 'Saved' : 'Save'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await PinReelAPI.remindDeal(deal.id);
                      showToast('Deal reminder added to alerts');
                    }}
                    aria-label="Remind me"
                    className="min-h-[44px] px-3 rounded-xl bg-black/5 dark:bg-white/10 text-xs font-semibold flex items-center cursor-pointer"
                  >
                    <Bell className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('shop', { shopId: deal.shop_id })}
                    className="flex-1 min-h-[44px] px-3 rounded-xl nearby-gradient text-xs font-bold cursor-pointer"
                  >
                    Claim at Shop
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {/* ---------- MY TICKETS TAB ---------- */}
      {activeTab === 'my-tickets' && (
        <section className="flex flex-col gap-3">
          <div className="nearby-card rounded-2xl p-1.5 grid grid-cols-3 gap-1">
            {(['upcoming', 'past', 'cancelled'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setTicketTab(st)}
                className={`min-h-[40px] rounded-xl text-xs font-bold capitalize cursor-pointer ${
                  ticketTab === st ? 'nearby-gradient shadow-sm' : 'opacity-75'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {!session ? (
            <div className="nearby-card rounded-2xl p-6 text-center">
              <p className="text-sm font-bold">Sign in to view your event passes</p>
              <button
                type="button"
                onClick={() => navigate('login')}
                className="mt-3 px-4 py-2 rounded-xl nearby-gradient text-xs font-bold cursor-pointer"
              >
                Sign In
              </button>
            </div>
          ) : bookings.length === 0 ? (
            <div className="nearby-card rounded-2xl p-8 text-center">
              <Ticket className="w-8 h-8 mx-auto opacity-50 mb-2" />
              <p className="font-headline text-sm font-bold">No {ticketTab} passes</p>
              <button
                type="button"
                onClick={() => setActiveTab('discover')}
                className="mt-3 px-4 py-2 rounded-xl nearby-gradient text-xs font-bold cursor-pointer"
              >
                Browse Local Events
              </button>
            </div>
          ) : (
            bookings.map((b) => (
              <article
                key={b.id}
                className="nearby-card rounded-2xl p-4 flex flex-col gap-3 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                        b.status === 'cancelled'
                          ? 'bg-rose-500/15 text-rose-600'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {b.status}
                    </span>
                    <h3 className="font-headline text-base font-bold mt-1">{b.event_title}</h3>
                    <p className="text-xs opacity-75">
                      {b.ticket_type_name} × {b.quantity} · {b.event_venue}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-bold text-light-primary dark:text-dark-primary">
                    {b.total_paise === 0 ? 'FREE' : `₹${Math.round(b.total_paise / 100)}`}
                  </span>
                </div>

                {b.tickets.map((t) => (
                  <div
                    key={t.ticket_code}
                    className="p-3 rounded-xl bg-black/5 dark:bg-white/5 flex items-center justify-between gap-3"
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <span className="font-mono text-sm font-extrabold tracking-wider">
                        {t.ticket_code}
                      </span>
                      <span className="text-xs opacity-80">Attendee: {t.attendee_name}</span>
                      <span className="text-[11px] font-semibold text-verified-teal dark:text-dark-primary">
                        {t.checked_in ? `Checked in (${t.checked_in_at})` : 'Valid for gate scan'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(t.ticket_code).catch(() => {});
                          setQrTokenInput(t.ticket_code);
                          showToast(`Copied ticket code ${t.ticket_code}`);
                        }}
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold opacity-75 hover:opacity-100 w-fit cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Copy Code for Check-in</span>
                      </button>
                    </div>
                    <QrCodeMatrix value={t.qr_token} />
                  </div>
                ))}

                {b.status === 'confirmed' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={async () => {
                        await PinReelAPI.cancelBooking(b.id);
                        showToast('Booking cancelled & seat released');
                        fetchTickets();
                        fetchEvents();
                      }}
                      className="min-h-[38px] px-3.5 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-bold cursor-pointer"
                    >
                      Cancel & Request Refund
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </section>
      )}

      {/* ---------- ORGANIZER / HOST TAB ---------- */}
      {activeTab === 'organizer' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* QR Check-in Scanner */}
          <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <QrCode className="w-4 h-4 text-verified-teal" />
              <h2 className="font-headline text-sm font-bold">Gate QR Check-In Scanner</h2>
            </div>
            <form onSubmit={handleScanQr} className="flex flex-col gap-2.5">
              <select
                value={qrEventId}
                onChange={(e) => setQrEventId(e.target.value)}
                className="min-h-[42px] rounded-xl bg-black/5 dark:bg-white/10 px-3 text-xs font-semibold outline-none"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={qrTokenInput}
                onChange={(e) => setQrTokenInput(e.target.value)}
                placeholder="Enter ticket code (e.g. NBY-482910) or QR token"
                className="min-h-[42px] rounded-xl bg-black/5 dark:bg-white/10 px-3 text-xs font-mono outline-none"
              />
              <button
                type="submit"
                className="min-h-[44px] rounded-xl nearby-gradient text-xs font-bold cursor-pointer"
              >
                Verify & Check In Pass
              </button>
            </form>
            {qrResult && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                  qrResult.ok
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{qrResult.msg}</span>
              </div>
            )}
          </section>

          {/* Publish Event */}
          <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-verified-teal" />
              <h2 className="font-headline text-sm font-bold">Publish Local Event</h2>
            </div>
            <form onSubmit={handleCreateEvent} className="flex flex-col gap-2.5">
              <input
                type="text"
                required
                value={newEvtTitle}
                onChange={(e) => setNewEvtTitle(e.target.value)}
                placeholder="Event title (e.g., Sunday Chai Acoustic Jam)"
                className="min-h-[42px] rounded-xl bg-black/5 dark:bg-white/10 px-3 text-xs outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newEvtCat}
                  onChange={(e) => setNewEvtCat(e.target.value)}
                  className="min-h-[40px] rounded-xl bg-black/5 dark:bg-white/10 px-3 text-xs outline-none"
                >
                  {EVENT_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  value={newEvtPrice}
                  onChange={(e) => setNewEvtPrice(e.target.value)}
                  placeholder="Price ₹ (0 = Free)"
                  className="min-h-[40px] rounded-xl bg-black/5 dark:bg-white/10 px-3 text-xs outline-none"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={newEvtVenue}
                  onChange={(e) => setNewEvtVenue(e.target.value)}
                  placeholder="Venue address"
                  className="col-span-2 min-h-[40px] rounded-xl bg-black/5 dark:bg-white/10 px-3 text-xs outline-none"
                />
                <input
                  type="number"
                  min={5}
                  value={newEvtCap}
                  onChange={(e) => setNewEvtCap(e.target.value)}
                  placeholder="Seats"
                  className="min-h-[40px] rounded-xl bg-black/5 dark:bg-white/10 px-3 text-xs outline-none"
                />
              </div>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl nearby-gradient text-xs font-bold cursor-pointer"
              >
                Publish Event Now
              </button>
            </form>
          </section>

          {/* Manage Hosted Events */}
          <section className="md:col-span-2 nearby-card rounded-2xl p-4 flex flex-col gap-3">
            <h2 className="font-headline text-sm font-bold">Manage Live Events & Capacity</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 rounded-xl bg-black/5 dark:bg-white/5 flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{ev.title}</p>
                      <p className="text-[11px] opacity-70 font-tabular">
                        {ev.ticket_types.reduce((s, t) => s + t.available_qty, 0)}/{ev.capacity} seats left · Status:{' '}
                        <span className="font-bold uppercase">{ev.status}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={async () => {
                        await PinReelAPI.updateEventStatus(ev.id, ev.status === 'paused' ? 'upcoming' : 'paused');
                        fetchEvents();
                        showToast('Updated event status');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-bold cursor-pointer"
                    >
                      {ev.status === 'paused' ? 'Resume' : 'Pause'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await PinReelAPI.updateEventStatus(ev.id, 'sales_closed');
                        fetchEvents();
                        showToast('Ticket sales closed');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-black/10 dark:bg-white/10 text-[11px] font-bold cursor-pointer"
                    >
                      Close Sales
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await PinReelAPI.updateEventStatus(ev.id, 'cancelled');
                        fetchEvents();
                        showToast('Event marked cancelled');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[11px] font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ---------- TICKET CHECKOUT MODAL ---------- */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="nearby-card rounded-3xl w-full max-w-md p-5 shadow-2xl flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-headline text-base font-bold">{selectedEvent.title}</h2>
                <p className="text-xs opacity-70">{selectedEvent.venue_address}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmBooking} className="flex flex-col gap-3">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold">Select Pass Tier</label>
                {selectedEvent.ticket_types.map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => {
                      setSelectedTierId(tier.id);
                      setPaymentMethod(tier.price_paise === 0 ? 'free' : 'upi');
                    }}
                    className={`p-3 rounded-xl text-left border transition-all cursor-pointer ${
                      selectedTierId === tier.id
                        ? 'border-verified-teal bg-verified-teal/10'
                        : 'border-black/10 dark:border-white/15'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{tier.name}</span>
                      <span className="font-mono text-xs font-bold">
                        {tier.price_paise === 0 ? 'FREE' : `₹${Math.round(tier.price_paise / 100)}`}
                      </span>
                    </div>
                    <p className="text-[11px] opacity-70 mt-0.5 font-tabular">
                      {tier.available_qty} left · {tier.description || 'Instant QR Pass'}
                    </p>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 items-center">
                <label className="text-xs font-bold col-span-2">Quantity (1–10)</label>
                <div className="flex items-center justify-between bg-black/5 dark:bg-white/10 rounded-xl px-2 py-1">
                  <button
                    type="button"
                    onClick={() => setTicketQty((q) => Math.max(1, q - 1))}
                    className="w-7 h-7 rounded-lg font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="font-mono text-xs font-bold">{ticketQty}</span>
                  <button
                    type="button"
                    onClick={() => setTicketQty((q) => Math.min(10, q + 1))}
                    className="w-7 h-7 rounded-lg font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold block mb-1">
                  Attendee Full Name (type FAIL to test payment decline)
                </label>
                <input
                  type="text"
                  required
                  value={attendeeName}
                  onChange={(e) => setAttendeeName(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl bg-black/5 dark:bg-white/10 px-3 text-xs outline-none"
                />
              </div>

              {paymentMethod !== 'free' && (
                <div className="grid grid-cols-2 gap-2">
                  {(['upi', 'card'] as const).map((pm) => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setPaymentMethod(pm)}
                      className={`min-h-[40px] rounded-xl text-xs font-bold uppercase cursor-pointer ${
                        paymentMethod === pm
                          ? 'nearby-gradient'
                          : 'bg-black/5 dark:bg-white/10 opacity-75'
                      }`}
                    >
                      {pm === 'upi' ? 'UPI Instant' : 'Card'}
                    </button>
                  ))}
                </div>
              )}

              {bookingErr && (
                <div className="p-2.5 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-semibold">
                  {bookingErr}
                </div>
              )}

              <button
                type="submit"
                disabled={bookingBusy}
                className="min-h-[46px] rounded-xl nearby-gradient text-xs font-bold shadow-md cursor-pointer disabled:opacity-50"
              >
                {bookingBusy
                  ? 'Confirming...'
                  : (() => {
                      const tier =
                        selectedEvent.ticket_types.find((t) => t.id === selectedTierId) ||
                        selectedEvent.ticket_types[0];
                      const total = ((tier?.price_paise || 0) * ticketQty) / 100;
                      return total === 0
                        ? `Confirm ${ticketQty} Free Pass(es)`
                        : `Pay ₹${total} & Issue QR Ticket`;
                    })()}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
