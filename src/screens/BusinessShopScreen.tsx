import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  Flag,
  MessageCircle,
  Navigation,
  Phone,
  Plus,
  Share2,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Tag,
  Truck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PinReelAPI } from '../lib/api';
import type { Product, Review, Shop } from '../types';
import { SafeImage } from '../components/SafeImage';

export function BusinessShopScreen() {
  const { navParams, activeShopId, navigate, showToast, session } = useApp();
  const targetShopId = navParams.shopId || activeShopId || 'biz_verma_electronics';

  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [tab, setTab] = useState<'catalog' | 'reviews'>('catalog');
  const [showAddReview, setShowAddReview] = useState(false);
  const [revRating, setRevRating] = useState(5);
  const [revBody, setRevBody] = useState('');

  const loadShop = () => {
    PinReelAPI.getShop(targetShopId)
      .then((res) => {
        setShop(res.shop);
        setProducts(res.products || []);
        setReviews(res.reviews || []);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadShop();
  }, [targetShopId]);

  const handleFollow = async () => {
    if (!shop) return;
    if (!session) {
      navigate('login');
      return;
    }
    try {
      const res = await PinReelAPI.followShop(shop.id);
      setShop((prev) =>
        prev
          ? { ...prev, following: res.following, follower_count: res.follower_count }
          : prev,
      );
      showToast(res.following ? `Following ${shop.shop_name}` : `Unfollowed ${shop.shop_name}`);
    } catch (err) {
      showToast((err as Error).message || 'Could not update follow');
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop || !revBody.trim()) return;
    if (!session) {
      navigate('login');
      return;
    }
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

  return (
    <div className="flex flex-col gap-4">
      {/* Cover + Shop Identity Card */}
      <section className="nearby-card rounded-2xl overflow-hidden shadow-lg">
        <div className="relative h-44 sm:h-52">
          <SafeImage
            src={shop.cover_url}
            alt={shop.shop_name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

          {/* Live Status Badge */}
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
            <span>{shop.status}</span>
          </span>

          {(isOwner || session?.user.role === 'merchant') && (
            <button
              type="button"
              onClick={() => navigate('shop-manager', { shopId: shop.id })}
              className="absolute top-3 right-3 px-3 py-1.5 rounded-xl bg-black/65 backdrop-blur-md text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:bg-black/80"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Manage</span>
            </button>
          )}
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

          {/* Metrics & Timings */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-tabular opacity-85 pt-1">
            <span className="flex items-center gap-1 font-semibold">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {shop.avg_rating.toFixed(1)} ({shop.review_count})
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {shop.opening_hours} · {shop.weekly_off}
            </span>
            <span>{shop.follower_count.toLocaleString('en-IN')} followers</span>
          </div>

          {/* Primary Actions Row */}
          <div className="grid grid-cols-4 gap-2 pt-1">
            <button
              type="button"
              onClick={() => navigate('route', { shopId: shop.id })}
              className="col-span-2 nearby-gradient py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer font-tabular"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Get directions · {etaMins} min</span>
            </button>
            <a
              href={`tel:${shop.phone.replace(/\s+/g, '')}`}
              onClick={() => showToast(`Calling ${shop.shop_name} (${shop.phone})`)}
              className="bg-black/5 dark:bg-white/10 hover:bg-black/10 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call</span>
            </a>
            <button
              type="button"
              onClick={async () => {
                try {
                  const res = await PinReelAPI.startConversation(shop.id);
                  navigate('chat', {
                    shopId: shop.id,
                    conversationId: res.conversation.id,
                  });
                } catch {
                  navigate('chat', { shopId: shop.id });
                }
              }}
              className="bg-black/5 dark:bg-white/10 hover:bg-black/10 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Message</span>
            </button>
          </div>
        </div>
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

      {/* Catalog vs Reviews Tabs */}
      <div className="nearby-card rounded-2xl p-1.5 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setTab('catalog')}
          className={`py-2.5 rounded-xl text-xs font-bold cursor-pointer font-tabular ${
            tab === 'catalog' ? 'nearby-gradient shadow-sm' : 'opacity-75'
          }`}
        >
          Catalog ({visibleProducts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('reviews')}
          className={`py-2.5 rounded-xl text-xs font-bold cursor-pointer font-tabular ${
            tab === 'reviews' ? 'nearby-gradient shadow-sm' : 'opacity-75'
          }`}
        >
          Reviews ({reviews.length})
        </button>
      </div>

      {tab === 'catalog' ? (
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
      ) : (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-headline text-sm font-bold text-white">
              Verified Visitor Reviews
            </h3>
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
            <form
              onSubmit={handleAddReview}
              className="nearby-card rounded-2xl p-4 flex flex-col gap-3"
            >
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
    </div>
  );
}
