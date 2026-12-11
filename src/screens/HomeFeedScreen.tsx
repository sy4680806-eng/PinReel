import React, { useEffect, useState } from 'react';
import {
  Award,
  Bookmark,
  Briefcase,
  CheckCircle2,
  Eye,
  Heart,
  MapPin,
  MessageCircle,
  Play,
  Send,
  Share2,
  ShoppingBag,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PinReelAPI } from '../lib/api';
import type { Reel, ReelComment, StoryGroup } from '../types';
import { SafeImage } from '../components/SafeImage';

const CATEGORIES = ['All', 'Food & Chai', 'Electronics', 'Kirana', 'Clothes'];

export function HomeFeedScreen() {
  const { navigate, showToast, session } = useApp();
  const [stories, setStories] = useState<StoryGroup[]>([]);
  const [reels, setReels] = useState<Reel[]>([]);
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  const [activeReelPlayer, setActiveReelPlayer] = useState<Reel | null>(null);
  const [commentsReel, setCommentsReel] = useState<Reel | null>(null);
  const [comments, setComments] = useState<ReelComment[]>([]);
  const [commentText, setCommentText] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([PinReelAPI.listStories(), PinReelAPI.listReels(category)])
      .then(([stRes, rlRes]) => {
        if (!active) return;
        setStories(stRes.stories || []);
        setReels(rlRes.reels || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category]);

  const shorts = reels.filter((r) => r.format === 'short');
  const feedVideos = reels;

  const handleToggleLike = async (reel: Reel) => {
    if (!session) {
      navigate('login');
      return;
    }
    try {
      const res = await PinReelAPI.toggleLike(reel.id);
      setReels((prev) =>
        prev.map((r) =>
          r.id === reel.id ? { ...r, liked: res.liked, likes_count: res.likes_count } : r,
        ),
      );
      if (activeReelPlayer?.id === reel.id) {
        setActiveReelPlayer((p) => (p ? { ...p, liked: res.liked, likes_count: res.likes_count } : p));
      }
    } catch (err) {
      showToast((err as Error).message || 'Please sign in first');
    }
  };

  const handleToggleSave = async (reel: Reel) => {
    if (!session) {
      navigate('login');
      return;
    }
    try {
      const res = await PinReelAPI.toggleSave(reel.id);
      setReels((prev) =>
        prev.map((r) => (r.id === reel.id ? { ...r, saved: res.saved } : r)),
      );
      showToast(res.saved ? 'Saved to your Shopping & Watchlist' : 'Removed from saved');
    } catch (err) {
      showToast((err as Error).message || 'Could not save');
    }
  };

  const openComments = async (reel: Reel) => {
    setCommentsReel(reel);
    try {
      const res = await PinReelAPI.getComments(reel.id);
      setComments(res.comments || []);
    } catch {
      setComments([]);
    }
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentsReel || !commentText.trim()) return;
    if (!session) {
      navigate('login');
      return;
    }
    try {
      const res = await PinReelAPI.addComment(commentsReel.id, commentText.trim());
      setComments((prev) => [res.comment, ...prev]);
      setReels((prev) =>
        prev.map((r) =>
          r.id === commentsReel.id ? { ...r, comments_count: res.comments_count } : r,
        ),
      );
      setCommentText('');
    } catch (err) {
      showToast((err as Error).message || 'Could not post comment');
    }
  };

  const handleShare = (reel: Reel) => {
    showToast(`Copied Nearby link for ${reel.shop_name}`);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* 24h & Offer Stories Ring Strip */}
      <section aria-label="Neighborhood Stories" className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <h2 className="font-headline text-sm font-bold text-white uppercase tracking-wide">
              24h &amp; Offer Stories
            </h2>
            <span className="text-[11px] font-mono font-tabular px-2 py-0.5 rounded-full bg-white/15 text-white">
              {stories.length} Live
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate('create', { createFormat: 'story' })}
            className="text-xs font-semibold text-white/90 hover:text-white underline underline-offset-4 cursor-pointer"
          >
            + Post Offer
          </button>
        </div>

        <div className="flex items-start gap-3.5 overflow-x-auto no-scrollbar pb-1">
          {stories.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => navigate('story', { storyId: st.id })}
              className="flex flex-col items-center gap-1.5 shrink-0 w-[68px] group cursor-pointer"
            >
              <div className="relative">
                <div className="w-[56px] h-[56px] rounded-full nearby-ring shadow-md group-hover:scale-105 transition-transform">
                  <SafeImage
                    src={st.avatar_url}
                    alt={st.shop_name}
                    className="w-full h-full rounded-full object-cover border-2 border-light-surface-container-lowest dark:border-dark-surface"
                  />
                </div>
                {st.is_business && (
                  <span
                    title="Verified Business"
                    className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-light-primary-container dark:bg-dark-primary text-white dark:text-dark-on-primary flex items-center justify-center border-2 border-white dark:border-dark-surface shadow-sm"
                  >
                    <Briefcase className="w-2.5 h-2.5" />
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium text-white text-center truncate w-full">
                {st.shop_name.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Quick Action Strip & Category Filters */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold shrink-0 transition cursor-pointer min-h-[36px] ${
                  active
                    ? 'bg-white text-brand-navy shadow-md dark:bg-dark-primary dark:text-dark-on-primary'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                {cat}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => navigate('top-rated')}
            className="px-3.5 py-2 rounded-full text-xs font-semibold shrink-0 bg-offer-surface text-on-offer-surface flex items-center gap-1.5 cursor-pointer min-h-[36px]"
          >
            <Award className="w-3.5 h-3.5" />
            <span>Top Rated</span>
          </button>
        </div>
      </section>

      {/* 9:16 Vertical Shorts Rail */}
      <section aria-label="Nearby Shorts" className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-headline text-base font-bold text-white flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-dark-primary" />
            <span>Local Shorts</span>
          </h2>
          <button
            type="button"
            onClick={() => navigate('explore')}
            className="text-xs font-semibold text-white/85 hover:text-white cursor-pointer"
          >
            See on Map →
          </button>
        </div>

        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 snap-x">
          {(shorts.length > 0 ? shorts : reels.slice(0, 3)).map((short) => (
            <div
              key={short.id}
              className="relative w-[156px] sm:w-[176px] aspect-[9/16] rounded-2xl overflow-hidden shrink-0 snap-start border border-white/20 shadow-lg group bg-black/40"
            >
              <button
                type="button"
                onClick={() => {
                  setActiveReelPlayer(short);
                  PinReelAPI.trackEvent(short.business_id, 'reel_view');
                }}
                className="w-full h-full text-left cursor-pointer block"
              >
                <SafeImage
                  src={short.media_url}
                  alt={short.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                {short.offer_tag && (
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-offer-surface text-on-offer-surface text-[10px] font-bold tracking-wide flex items-center gap-1 shadow">
                    <Tag className="w-2.5 h-2.5" />
                    {short.offer_tag}
                  </span>
                )}
                <span className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-black/50 backdrop-blur-sm text-white flex items-center justify-center">
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                </span>
                <div className="absolute bottom-2.5 inset-x-2.5 text-white">
                  <p className="text-xs font-bold leading-snug line-clamp-2">{short.title}</p>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-white/85 font-tabular">
                    <span className="truncate max-w-[95px]">{short.shop_name}</span>
                    <span className="flex items-center gap-0.5 shrink-0">
                      <Eye className="w-3 h-3" />
                      {(short.views_count / 1000).toFixed(1)}k
                    </span>
                  </div>
                </div>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Main Feed Cards */}
      <section aria-label="Neighborhood Feed" className="flex flex-col gap-4">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-headline text-base font-bold text-white">
            Nearby Video Feed
          </h2>
          <span className="text-xs text-white/80 font-tabular">
            {loading ? 'Loading...' : `${feedVideos.length} local posts`}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {feedVideos.map((reel) => (
            <article
              key={reel.id}
              className="nearby-card rounded-2xl overflow-hidden shadow-md flex flex-col justify-between"
            >
              {/* Card Header */}
              <div className="px-4 py-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => navigate('shop', { shopId: reel.business_id })}
                  className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                >
                  <SafeImage
                    src={reel.shop_avatar}
                    alt={reel.shop_name}
                    className="w-10 h-10 rounded-full object-cover border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="font-headline text-sm font-bold truncate group-hover:underline">
                        {reel.shop_name}
                      </span>
                      {reel.shop_verified && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-verified-teal dark:text-dark-primary shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] opacity-75 flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span>{reel.shop_locality}</span>
                      <span>·</span>
                      <span>{reel.created_at}</span>
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('route', { shopId: reel.business_id })}
                  className="px-2.5 py-1.5 rounded-lg bg-offer-surface text-on-offer-surface text-[11px] font-semibold shrink-0 hover:opacity-90 cursor-pointer"
                >
                  Route
                </button>
              </div>

              {/* Media Thumbnail */}
              <div className="relative aspect-[16/10] bg-black/15 overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    setActiveReelPlayer(reel);
                    PinReelAPI.trackEvent(reel.business_id, 'reel_view');
                  }}
                  className="w-full h-full block cursor-pointer group"
                >
                  <SafeImage
                    src={reel.media_url}
                    alt={reel.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="w-12 h-12 rounded-full bg-black/55 backdrop-blur-md text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </span>
                  </div>
                  {reel.offer_tag && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-offer-surface text-on-offer-surface text-[11px] font-bold shadow-sm">
                      {reel.offer_tag}
                    </span>
                  )}
                  <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded-md bg-black/70 text-white font-mono text-[11px] font-tabular">
                    {reel.duration_label}
                  </span>
                </button>
              </div>

              {/* Body & Actions */}
              <div className="p-4 flex flex-col gap-3">
                <div>
                  <h3 className="font-headline text-base font-bold leading-snug">{reel.title}</h3>
                  <p className="text-xs opacity-80 mt-1 line-clamp-2">{reel.caption}</p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(reel)}
                      className={`flex items-center gap-1 text-xs font-semibold font-tabular min-h-[36px] px-2 rounded-lg transition cursor-pointer ${
                        reel.liked
                          ? 'text-rose-600 dark:text-rose-400 bg-rose-500/10'
                          : 'hover:bg-black/5 dark:hover:bg-white/10'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${reel.liked ? 'fill-current' : ''}`} />
                      <span>{reel.likes_count}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openComments(reel)}
                      className="flex items-center gap-1 text-xs font-semibold font-tabular min-h-[36px] px-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>{reel.comments_count}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleSave(reel)}
                      aria-label="Save reel"
                      className={`flex items-center gap-1 text-xs font-semibold min-h-[36px] px-2 rounded-lg transition cursor-pointer ${
                        reel.saved
                          ? 'text-light-primary dark:text-dark-primary bg-offer-surface/60'
                          : 'hover:bg-black/5 dark:hover:bg-white/10'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${reel.saved ? 'fill-current' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShare(reel)}
                      aria-label="Share reel"
                      className="flex items-center gap-1 text-xs min-h-[36px] px-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      reel.product_id
                        ? navigate('reserve', {
                            shopId: reel.business_id,
                            productId: reel.product_id,
                          })
                        : navigate('shop', { shopId: reel.business_id })
                    }
                    className="nearby-gradient px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>{reel.product_id ? 'Reserve' : 'Visit Shop'}</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Inline Reel / Video Player Modal */}
      {activeReelPlayer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeReelPlayer.title}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-story-surface text-white rounded-2xl overflow-hidden border border-white/15 shadow-2xl">
            <div className="px-4 py-3 flex items-center justify-between border-b border-white/10">
              <button
                type="button"
                onClick={() => {
                  const sid = activeReelPlayer.business_id;
                  setActiveReelPlayer(null);
                  navigate('shop', { shopId: sid });
                }}
                className="flex items-center gap-2.5 text-left cursor-pointer"
              >
                <SafeImage
                  src={activeReelPlayer.shop_avatar}
                  alt={activeReelPlayer.shop_name}
                  className="w-9 h-9 rounded-full object-cover"
                />
                <div>
                  <p className="text-sm font-bold">{activeReelPlayer.shop_name}</p>
                  <p className="text-[11px] text-white/70">{activeReelPlayer.shop_locality}</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setActiveReelPlayer(null)}
                aria-label="Close player"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative aspect-[4/5] bg-black">
              <SafeImage
                src={activeReelPlayer.media_url}
                alt={activeReelPlayer.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/20" />
              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/60 text-xs font-mono flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-dark-primary" />
                <span>Playing Neighborhood Reel · {activeReelPlayer.duration_label}</span>
              </div>
              <div className="absolute bottom-4 inset-x-4 flex flex-col gap-2">
                <h3 className="font-headline text-lg font-bold">{activeReelPlayer.title}</h3>
                <p className="text-xs text-white/85">{activeReelPlayer.caption}</p>
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleToggleLike(activeReelPlayer)}
                    className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Heart
                      className={`w-4 h-4 ${activeReelPlayer.liked ? 'fill-rose-500 text-rose-500' : ''}`}
                    />
                    <span className="font-tabular">{activeReelPlayer.likes_count}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const bid = activeReelPlayer.business_id;
                      const pid = activeReelPlayer.product_id;
                      setActiveReelPlayer(null);
                      if (pid) navigate('reserve', { shopId: bid, productId: pid });
                      else navigate('shop', { shopId: bid });
                    }}
                    className="flex-1 nearby-gradient py-2 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{activeReelPlayer.product_id ? 'Quick Reserve Now' : 'Visit Storefront'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Comments Drawer Modal */}
      {commentsReel && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reel Comments"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full max-w-md nearby-card rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl max-h-[80vh] flex flex-col">
            <div className="px-4 py-3 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
              <h3 className="font-headline text-sm font-bold">
                Comments · {commentsReel.shop_name}
              </h3>
              <button
                type="button"
                onClick={() => setCommentsReel(null)}
                aria-label="Close comments"
                className="w-8 h-8 rounded-full hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
              {comments.length === 0 ? (
                <p className="text-xs opacity-70 text-center py-6">
                  No comments yet. Ask about stock, pricing, or timings!
                </p>
              ) : (
                comments.map((c) => (
                  <div
                    key={c.id}
                    className="bg-black/5 dark:bg-white/5 rounded-xl p-3 flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">{c.author_name}</span>
                      <span className="opacity-60 text-[11px]">{c.created_at}</span>
                    </div>
                    <p className="text-xs opacity-90">{c.body}</p>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={submitComment}
              className="p-3 border-t border-black/10 dark:border-white/10 flex items-center gap-2"
            >
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Ask the shop or share a tip..."
                className="flex-1 bg-black/5 dark:bg-white/10 rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-light-primary"
              />
              <button
                type="submit"
                className="nearby-gradient px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Post</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
