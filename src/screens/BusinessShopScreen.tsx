import React, { useEffect, useState } from 'react';
import {
  Accessibility,
  Bell,
  Bookmark,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Plus,
  Share2,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PinReelAPI } from '../lib/api';
import type { Product, Reel, Review, Shop, ShopSmartData } from '../types';
import { SafeImage } from '../components/SafeImage';

const QUICK_ASK_CHIPS = [
  'Is this in stock?',
  'Open now?',
  'Delivery available?',
  'Best price?',
  'Reserve for pickup?',
  'Delivery charges?',
];

export function BusinessShopScreen() {
  const { navParams, activeShopId, navigate, showToast, session } = useApp();
  const targetShopId = navParams.shopId || activeShopId || 'biz_verma_electronics';

  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reels, setReels] = useState<Reel[]>([]);
  const [smart, setSmart] = useState<ShopSmartData | null>(null);

  const [tab, setTab] = useState<
    'catalog' | 'updates' | 'services' | 'photos' | 'videos' | 'reviews' | 'about'
  >('catalog');
  const [showDailyInfo, setShowDailyInfo] = useState(false);
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [showBookModal, setShowBookModal] = useState(false);
  const [bookServiceName, setBookServiceName] = useState('Shop Visit & Consultation');
  const [bookDate, setBookDate] = useState('Today');
  const [bookSlot, setBookSlot] = useState('5:30 PM');
  const [bookNotes, setBookNotes] = useState('');

  const [showAddReview, setShowAddReview] = useState(false);
  const [revRating, setRevRating] = useState(5);
  const [revBody, setRevBody] = useState('');

  const loadShop = () => {
    PinReelAPI.getShop(targetShopId)
      .then((res) => {
        setShop(res.shop);
        setProducts(res.products || []);
        setReviews(res.reviews || []);
        setReels(res.reels || []);
      })
      .catch(() => {});

    PinReelAPI.getShopSmart(targetShopId)
      .then((res) => setSmart(res.smart))
      .catch(() => {});
  };

  useEffect(() => {
    loadShop();
  }, [targetShopId]);

  const handleFollow = async () => {
    if (!shop) return;
    if (!session) return navigate('login');
    try {
      const res = await PinReelAPI.followShop(shop.id);
      setShop((prev) =>
        prev ? { ...prev, following: res.following, follower_count: res.follower_count } : prev,
      );
      showToast(res.following ? `Following ${shop.shop_name}` : `Unfollowed ${shop.shop_name}`);
    } catch (err) {
      showToast((err as Error).message || 'Could not update follow');
    }
  };

  const handleQuickAsk = async (question: string) => {
    if (!shop) return;
    try {
      const res = await PinReelAPI.startConversation(shop.id);
      navigate('chat', {
        shopId: shop.id,
        conversationId: res.conversation.id,
        initialMessage: question,
      });
    } catch {
      navigate('chat', { shopId: shop.id, initialMessage: question });
    }
  };

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop) return;
    if (!session) return navigate('login');
    try {
      await PinReelAPI.bookAppointment(shop.id, {
        service_name: bookServiceName,
        date_label: bookDate,
        time_slot: bookSlot,
        notes: bookNotes,
      });
      setShowBookModal(false);
      setBookNotes('');
      showToast(`Appointment requested for ${bookDate} at ${bookSlot}`);
    } catch (err) {
      showToast((err as Error).message || 'Could not book visit');
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop || !revBody.trim()) return;
    if (!session) return navigate('login');
    try {
      const res = await PinReelAPI.addReview(shop.id, {
        rating: revRating,
        body: revBody.trim(),
      });
      setReviews((prev) => [res.review, ...prev]);
      setShop(res.shop);
      setRevBody('');
      setShowAddReview(false);
      showToast('Verified Visit review added!');
    } catch (err) {
      showToast((err as Error).message || 'Failed to add review');
    }
  };

  if (!shop) {
    return (
      <div className="nearby-card rounded-2xl p-8 text-center text-sm opacity-80">
        Loading storefront details...
      </div>
    );
  }

  const visibleProducts = products.filter((p) => p.is_listed === 1 && p.stock_qty > 0);
  const isOwner = session?.user.id === shop.owner_id;
  const etaMins = Math.max(2, Math.round(shop.distanceKm * 6));
  const latestNote = smart?.notes?.[0];

  const busyLabel =
    smart?.busy_level === 'very_busy'
      ? `Very Busy · ~${smart.wait_mins} min wait`
      : smart?.busy_level === 'moderate_rush'
        ? `Moderate Rush · ~${smart.wait_mins} min wait`
        : smart?.busy_level === 'fully_booked'
          ? 'Fully Booked Right Now'
          : `Less Busy · ~${smart?.wait_mins || 5} min wait`;

  return (
    <div className="flex flex-col gap-4">
      {/* Cover + Shop Identity Card */}
      <section className="nearby-card rounded-2xl overflow-hidden shadow-lg">
        <div className="relative h-44 sm:h-52">
          <SafeImage src={shop.cover_url} alt={shop.shop_name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

          <span
            className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1.5 shadow ${
              shop.status === 'OPEN'
                ? 'bg-emerald-600 text-white'
                : shop.status === 'BUSY'
                  ? 'bg-amber-500 text-black'
                  : 'bg-rose-600 text-white'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-current opacity-85" />
            <span>
              {smart?.manual_status && smart.manual_status !== 'auto'
                ? smart.manual_status.replace(/_/g, ' ').toUpperCase()
                : shop.status}
            </span>
          </span>

          <div className="absolute top-3 right-3 flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                if (!session) return navigate('login');
                const res = await PinReelAPI.toggleSaveShop(shop.id);
                setSmart((s) => (s ? { ...s, saved: res.saved } : s));
                showToast(res.saved ? 'Saved shop to bookmarks' : 'Removed from saved shops');
              }}
              aria-label="Save shop"
              className={`w-9 h-9 rounded-full backdrop-blur-md flex items-center justify-center cursor-pointer ${
                smart?.saved ? 'bg-verified-teal text-white' : 'bg-black/60 text-white'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${smart?.saved ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setShowNotifModal(true)}
              aria-label="Shop alert preferences"
              className="w-9 h-9 rounded-full bg-black/60 backdrop-blur-md text-white flex items-center justify-center cursor-pointer"
            >
              <Bell className="w-4 h-4" />
            </button>
            {(isOwner || session?.user.role === 'merchant') && (
              <button
                type="button"
                onClick={() => navigate('shop-manager', { shopId: shop.id })}
                className="px-3 py-1.5 rounded-xl bg-black/65 backdrop-blur-md text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:bg-black/80"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Manage</span>
              </button>
            )}
          </div>
        </div>

        <div className="p-4 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative -mt-10 shrink-0">
                <SafeImage
                  src={shop.logo_url}
                  alt={shop.shop_name}
                  className="w-16 h-16 rounded-2xl object-cover border-4 border-light-surface-container-lowest dark:border-dark-surface shadow-md"
                />
                <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full nearby-gradient flex items-center justify-center border-2 border-white">
                  <Briefcase className="w-3 h-3" />
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="font-headline text-lg font-bold truncate">{shop.shop_name}</h2>
                  {shop.is_verified && (
                    <CheckCircle2 className="w-4 h-4 text-verified-teal dark:text-dark-primary shrink-0" />
                  )}
                </div>
                <p className="text-xs opacity-75 truncate">
                  {shop.category} · {shop.address}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleFollow}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition ${
                shop.following
                  ? 'bg-offer-surface text-on-offer-surface'
                  : 'nearby-gradient shadow-sm'
              }`}
            >
              {shop.following ? 'Following ✓' : 'Follow'}
            </button>
          </div>

          <p className="text-xs opacity-85 leading-relaxed">{shop.description}</p>

          {/* Metrics & Live Crowd Status */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-tabular opacity-85 pt-0.5">
            <span className="flex items-center gap-1 font-semibold">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {shop.avg_rating.toFixed(1)} ({shop.review_count})
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {shop.opening_hours}
            </span>
            <span className="flex items-center gap-1 font-semibold text-verified-teal dark:text-dark-primary">
              <Users className="w-3.5 h-3.5" />
              {busyLabel}
            </span>
          </div>

          {/* Primary Actions Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            <button
              type="button"
              onClick={() => navigate('route', { shopId: shop.id })}
              className="nearby-gradient min-h-[44px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer font-tabular"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Route · {etaMins} min</span>
            </button>
            <button
              type="button"
              onClick={() => setShowBookModal(true)}
              className="bg-offer-surface text-on-offer-surface min-h-[44px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Book Visit</span>
            </button>
            <a
              href={`tel:${shop.phone.replace(/\s+/g, '')}`}
              onClick={() => showToast(`Calling ${shop.shop_name} (${shop.phone})`)}
              className="bg-black/5 dark:bg-white/10 hover:bg-black/10 min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call</span>
            </a>
            <button
              type="button"
              onClick={() => handleQuickAsk('Hi! Checking live item availability.')}
              className="bg-black/5 dark:bg-white/10 hover:bg-black/10 min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Message</span>
            </button>
          </div>
        </div>
      </section>

      {/* Today's Shop Note & Expandable Daily Info */}
      {(latestNote || smart) && (
        <section className="nearby-card rounded-2xl p-3.5 flex flex-col gap-2.5">
          {latestNote && (
            <div className="p-3 rounded-xl bg-offer-surface text-on-offer-surface flex items-start gap-2.5">
              <span className="text-lg leading-none">{latestNote.emoji}</span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold">{latestNote.text}</p>
                <p className="text-[10px] opacity-75 mt-0.5">
                  Pinned Shop Note · {latestNote.created_at}
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowDailyInfo((s) => !s)}
            className="flex items-center justify-between text-xs font-bold px-1 py-1 cursor-pointer"
          >
            <span>Daily Shop Info · Lunch Break, Delivery, Parking &amp; Returns</span>
            <ChevronDown className={`w-4 h-4 transition-transform ${showDailyInfo ? 'rotate-180' : ''}`} />
          </button>

          {showDailyInfo && smart && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
              <div className="p-2.5 rounded-xl bg-black/5 dark:bg-white/5">
                <span className="font-bold block">Lunch Break</span>
                <span className="opacity-80">{smart.daily_info.lunch_break}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-black/5 dark:bg-white/5">
                <span className="font-bold block">Delivery &amp; Pickup</span>
                <span className="opacity-80">{smart.daily_info.delivery_area}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-black/5 dark:bg-white/5">
                <span className="font-bold block">Accepted Payments</span>
                <span className="opacity-80">{smart.daily_info.payments}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-black/5 dark:bg-white/5">
                <span className="font-bold block">Parking &amp; Returns</span>
                <span className="opacity-80">{smart.daily_info.parking} · {smart.daily_info.return_policy}</span>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Quick Ask 1-Tap Chips */}
      <section className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        <span className="text-[11px] font-bold text-white/80 shrink-0 pl-1">Quick Ask:</span>
        {QUICK_ASK_CHIPS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => handleQuickAsk(q)}
            className="min-h-[34px] px-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold shrink-0 cursor-pointer whitespace-nowrap"
          >
            {q}
          </button>
        ))}
      </section>

      {/* Active Offer Banner */}
      {shop.liveOffer && (
        <section className="rounded-2xl bg-offer-surface text-on-offer-surface p-4 flex items-center justify-between gap-3 shadow-sm border border-verified-teal/20">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-verified-teal text-white flex items-center justify-center shrink-0">
              <Tag className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-verified-teal block">
                LIVE NEIGHBORHOOD OFFER · {shop.liveOffer.discount_text}
              </span>
              <p className="font-headline text-sm font-bold truncate">{shop.liveOffer.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('loyalty')}
            className="px-3 py-2 rounded-xl bg-verified-teal text-white text-xs font-semibold shrink-0 cursor-pointer flex items-center gap-1"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Pass</span>
          </button>
        </section>
      )}

      {/* 7 Scrollable Shop Tabs */}
      <div className="nearby-card rounded-2xl p-1.5 flex items-center gap-1 overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'catalog', label: `Catalog (${visibleProducts.length})` },
            { id: 'updates', label: `Updates (${smart?.updates.length || 0})` },
            { id: 'services', label: `Services (${smart?.services.length || 0})` },
            { id: 'photos', label: `Photos (${smart?.photos.length || 0})` },
            { id: 'videos', label: `Videos (${reels.length})` },
            { id: 'reviews', label: `Reviews (${reviews.length})` },
            { id: 'about', label: 'About' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[40px] px-3 rounded-xl text-xs font-bold shrink-0 cursor-pointer font-tabular whitespace-nowrap ${
              tab === t.id ? 'nearby-gradient shadow-sm' : 'opacity-75'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* CATALOG TAB */}
      {tab === 'catalog' && (
        <section className="flex flex-col gap-3">
          {shop.delivery_enabled && (
            <div className="nearby-card rounded-xl px-4 py-2.5 flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-semibold text-verified-teal dark:text-dark-primary">
                <Truck className="w-4 h-4" />
                <span>Home Delivery Available · {shop.delivery_eta}</span>
              </span>
              <span className="opacity-70">2h Shop Hold Free</span>
            </div>
          )}

          {visibleProducts.length === 0 ? (
            <div className="nearby-card rounded-2xl p-6 text-center text-xs opacity-75">
              No products currently listed. Message the business for live stock availability.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {visibleProducts.map((item) => {
                const priceRupees = Math.round(item.price_paise / 100).toLocaleString('en-IN');
                return (
                  <article
                    key={item.id}
                    className="nearby-card rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between"
                  >
                    <SafeImage
                      src={item.image_url}
                      alt={item.title}
                      className="w-full h-32 object-cover"
                    />
                    <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                      <div>
                        <h3 className="font-headline text-xs sm:text-sm font-bold line-clamp-2">
                          {item.title}
                        </h3>
                        {item.show_price ? (
                          <p className="font-mono text-xs font-bold text-light-primary dark:text-dark-primary font-tabular mt-1">
                            ₹{priceRupees} · {item.stock_qty} left
                          </p>
                        ) : (
                          <p className="text-[11px] opacity-75 mt-1 font-medium">
                            Price on Request
                          </p>
                        )}
                      </div>

                      {shop.delivery_enabled ? (
                        <button
                          type="button"
                          onClick={() =>
                            navigate('reserve', { shopId: shop.id, productId: item.id })
                          }
                          className="w-full nearby-gradient py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Buy Now</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => navigate('chat', { shopId: shop.id })}
                          className="w-full bg-black/5 dark:bg-white/10 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Inquire</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* UPDATES TAB */}
      {tab === 'updates' && (
        <section className="flex flex-col gap-3">
          {(smart?.updates || []).map((upd) => (
            <article key={upd.id} className="nearby-card rounded-2xl p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded bg-offer-surface text-on-offer-surface text-[10px] font-bold">
                  {upd.badge}
                </span>
                <span className="text-[11px] opacity-65">{upd.created_at}</span>
              </div>
              <h3 className="font-headline text-sm font-bold">{upd.title}</h3>
              <p className="text-xs opacity-85">{upd.body}</p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={async () => {
                    if (!session) return navigate('login');
                    const res = await PinReelAPI.likeShopUpdate(upd.id);
                    setSmart((s) =>
                      s
                        ? {
                            ...s,
                            updates: s.updates.map((x) =>
                              x.id === upd.id
                                ? { ...x, liked: res.liked, likes_count: res.likes_count }
                                : x,
                            ),
                          }
                        : s,
                    );
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                    upd.liked ? 'text-rose-600 bg-rose-500/10' : 'bg-black/5 dark:bg-white/10'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${upd.liked ? 'fill-current' : ''}`} />
                  <span className="font-tabular">{upd.likes_count}</span>
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* SERVICES TAB */}
      {tab === 'services' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(smart?.services || []).map((srv) => (
            <div key={srv.id} className="nearby-card rounded-2xl p-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-headline text-sm font-bold">{srv.name}</h3>
                <p className="text-xs opacity-75 font-tabular mt-0.5">
                  {srv.duration_label} ·{' '}
                  {srv.price_paise === 0 ? 'Complimentary' : `₹${Math.round(srv.price_paise / 100)}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setBookServiceName(srv.name);
                  setShowBookModal(true);
                }}
                className="min-h-[40px] px-3.5 rounded-xl nearby-gradient text-xs font-bold shrink-0 cursor-pointer"
              >
                Book Slot
              </button>
            </div>
          ))}
        </section>
      )}

      {/* PHOTOS TAB */}
      {tab === 'photos' && (
        <section className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {(smart?.photos || []).map((src, i) => (
            <div key={i} className="nearby-card rounded-2xl overflow-hidden aspect-square">
              <SafeImage src={src} alt={`${shop.shop_name} photo ${i + 1}`} className="w-full h-full object-cover" />
            </div>
          ))}
        </section>
      )}

      {/* VIDEOS TAB */}
      {tab === 'videos' && (
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {reels.map((r) => (
            <div key={r.id} className="nearby-card rounded-2xl overflow-hidden">
              <div className="relative h-40">
                <SafeImage src={r.media_url} alt={r.title} className="w-full h-full object-cover" />
                <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-mono">
                  {r.duration_label}
                </span>
              </div>
              <div className="p-3">
                <h3 className="text-xs font-bold">{r.title}</h3>
                <p className="text-[11px] opacity-75 mt-0.5 font-tabular">
                  {r.views_count} views · {r.likes_count} likes
                </p>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* REVIEWS TAB */}
      {tab === 'reviews' && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-headline text-sm font-bold text-white">Verified Visitor Reviews</h3>
            <button
              type="button"
              onClick={() => setShowAddReview((s) => !s)}
              className="px-3 py-1.5 rounded-xl bg-offer-surface text-on-offer-surface text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Review</span>
            </button>
          </div>

          {showAddReview && (
            <form onSubmit={handleAddReview} className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRevRating(n)}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        n <= revRating ? 'fill-amber-400 text-amber-400' : 'opacity-30'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={revBody}
                onChange={(e) => setRevBody(e.target.value)}
                placeholder="Write your verified visit experience..."
                className="bg-black/5 dark:bg-white/10 rounded-xl p-2.5 text-xs outline-none resize-none"
              />
              <button
                type="submit"
                className="nearby-gradient py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                Publish Review
              </button>
            </form>
          )}

          {reviews.map((rev) => (
            <article key={rev.id} className="nearby-card rounded-2xl p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-headline text-sm font-bold">{rev.author_name}</span>
                    {rev.verified_visit && (
                      <span className="px-2 py-0.5 rounded-md bg-offer-surface text-on-offer-surface text-[10px] font-bold">
                        Verified Visit
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] opacity-65">{rev.created_at}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-amber-500 font-tabular">
                    {rev.rating}.0 ★
                  </span>
                  <button
                    type="button"
                    onClick={() => showToast('Review flagged for moderation check')}
                    aria-label="Flag review"
                    className="opacity-50 hover:opacity-100 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-xs opacity-90 leading-relaxed">{rev.body}</p>
              {rev.owner_reply && (
                <div className="bg-black/5 dark:bg-white/5 rounded-xl p-2.5 text-xs">
                  <span className="font-bold text-verified-teal dark:text-dark-primary">
                    Owner Reply:{' '}
                  </span>
                  <span className="opacity-85">{rev.owner_reply}</span>
                </div>
              )}
            </article>
          ))}
        </section>
      )}

      {/* ABOUT & ACCESSIBILITY TAB */}
      {tab === 'about' && smart && (
        <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3 text-xs">
          <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-400">
            <Accessibility className="w-4 h-4" />
            <span>
              {smart.entrance_info.wheelchair_accessible
                ? 'Wheelchair Accessible Step-Free Entrance'
                : 'Steps at Entrance (Call for kerbside assistance)'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3 rounded-xl bg-black/5 dark:bg-white/5">
              <span className="font-bold block">Building &amp; Shop No.</span>
              <span className="opacity-80">
                {smart.entrance_info.shop_no} · {smart.entrance_info.building}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-black/5 dark:bg-white/5">
              <span className="font-bold block">Floor &amp; Landmark</span>
              <span className="opacity-80">{smart.entrance_info.floor_landmark}</span>
            </div>
            <div className="p-3 rounded-xl bg-black/5 dark:bg-white/5">
              <span className="font-bold block">Entrance Directions</span>
              <span className="opacity-80">{smart.entrance_info.entrance_note}</span>
            </div>
            <div className="p-3 rounded-xl bg-black/5 dark:bg-white/5">
              <span className="font-bold block">Exchange &amp; Warranty Policy</span>
              <span className="opacity-80">{smart.entrance_info.exchange_policy}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 pt-1">
            <span className="flex items-center gap-1 font-semibold text-verified-teal">
              <ExternalLink className="w-3.5 h-3.5" />
              {smart.entrance_info.instagram}
            </span>
            <span className="opacity-70 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              {shop.city}, {shop.state}
            </span>
          </div>
        </section>
      )}

      {/* Alert Preferences Modal */}
      {showNotifModal && smart && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="nearby-card rounded-3xl w-full max-w-sm p-5 flex flex-col gap-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-sm font-bold flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-verified-teal" />
                <span>Shop Alert Preferences</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowNotifModal(false)}
                className="w-8 h-8 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {(
              [
                { key: 'offers', label: 'Flash Sales & Offer Drops' },
                { key: 'updates', label: 'New Stock & Catalog Updates' },
                { key: 'live_status', label: 'Re-open & Less Busy Alerts' },
              ] as const
            ).map((item) => {
              const on = smart.notification_prefs[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={async () => {
                    const res = await PinReelAPI.updateShopNotificationPrefs(shop.id, {
                      [item.key]: !on,
                    });
                    setSmart((s) => (s ? { ...s, notification_prefs: res.notification_prefs } : s));
                  }}
                  className="p-3 rounded-xl bg-black/5 dark:bg-white/5 flex items-center justify-between text-xs font-semibold cursor-pointer"
                >
                  <span>{item.label}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      on ? 'nearby-gradient' : 'bg-black/15 dark:bg-white/15'
                    }`}
                  >
                    {on ? 'ON' : 'OFF'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Book Visit / Service Slot Modal */}
      {showBookModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="nearby-card rounded-3xl w-full max-w-sm p-5 flex flex-col gap-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-sm font-bold">Book Visit at {shop.shop_name}</h3>
              <button
                type="button"
                onClick={() => setShowBookModal(false)}
                className="w-8 h-8 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleBookAppointment} className="flex flex-col gap-2.5">
              <input
                type="text"
                value={bookServiceName}
                onChange={(e) => setBookServiceName(e.target.value)}
                placeholder="Service or purpose of visit"
                className="min-h-[40px] rounded-xl bg-black/5 dark:bg-white/10 px-3 text-xs outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={bookDate}
                  onChange={(e) => setBookDate(e.target.value)}
                  className="min-h-[40px] rounded-xl bg-black/5 dark:bg-white/10 px-3 text-xs outline-none"
                >
                  <option value="Today">Today</option>
                  <option value="Tomorrow">Tomorrow</option>
                  <option value="This Weekend">This Weekend</option>
                </select>
                <select
                  value={bookSlot}
                  onChange={(e) => setBookSlot(e.target.value)}
                  className="min-h-[40px] rounded-xl bg-black/5 dark:bg-white/10 px-3 text-xs outline-none"
                >
                  <option value="11:30 AM">11:30 AM</option>
                  <option value="3:30 PM">3:30 PM</option>
                  <option value="5:30 PM">5:30 PM</option>
                  <option value="7:00 PM">7:00 PM</option>
                </select>
              </div>
              <textarea
                rows={2}
                value={bookNotes}
                onChange={(e) => setBookNotes(e.target.value)}
                placeholder="Optional note (e.g., item to keep aside)"
                className="rounded-xl bg-black/5 dark:bg-white/10 p-2.5 text-xs outline-none resize-none"
              />
              <button
                type="submit"
                className="min-h-[44px] rounded-xl nearby-gradient text-xs font-bold cursor-pointer"
              >
                Confirm Appointment Slot
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
