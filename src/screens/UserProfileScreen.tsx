import React, { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  Bell,
  BellOff,
  Bookmark,
  Check,
  Copy,
  Film,
  Flag,
  Lock,
  MapPin,
  MessageCircle,
  Search,
  Share2,
  ShieldAlert,
  ShieldBan,
  Star,
  UserPlus,
  VolumeX,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PinReelAPI } from '../lib/api';
import { SafeImage } from '../components/SafeImage';
import type { PublicProfile } from '../types';

export function UserProfileScreen() {
  const { navParams, navigate, showToast, session } = useApp();
  const [directory, setDirectory] = useState<PublicProfile[]>([]);
  const [searchQ, setSearchQ] = useState('');
  const [activeId, setActiveId] = useState(navParams.userId || 'usr_verma');
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [tab, setTab] = useState<'shorts' | 'long' | 'reviews' | 'collections'>('shorts');
  const [showSafety, setShowSafety] = useState(false);

  useEffect(() => {
    if (navParams.userId) setActiveId(navParams.userId);
  }, [navParams.userId]);

  const loadDirectory = useCallback(async () => {
    try {
      const res = await PinReelAPI.listPublicProfiles(searchQ);
      setDirectory(res.profiles || []);
    } catch {
      // ignore
    }
  }, [searchQ]);

  const loadProfile = useCallback(async (id: string) => {
    try {
      const res = await PinReelAPI.getPublicProfile(id);
      setProfile(res.profile);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  useEffect(() => {
    loadProfile(activeId);
  }, [activeId, loadProfile]);

  const handleFollow = async () => {
    if (!profile) return;
    if (!session) return navigate('login');
    try {
      const res = await PinReelAPI.toggleFollowPublicProfile(profile.id);
      setProfile(res.profile);
      showToast(
        res.profile.is_private && res.profile.follow_requested
          ? 'Follow request sent'
          : res.profile.following
            ? `Following ${res.profile.full_name}`
            : `Unfollowed ${res.profile.full_name}`,
      );
    } catch (err) {
      showToast((err as Error).message || 'Could not update follow');
    }
  };

  const handleSafety = async (action: 'mute' | 'restrict' | 'block' | 'favorite' | 'alerts') => {
    if (!profile) return;
    if (!session) return navigate('login');
    try {
      const res = await PinReelAPI.safetyActionPublicProfile(profile.id, action);
      setProfile(res.profile);
      showToast(`Updated ${action} preference`);
    } catch (err) {
      showToast((err as Error).message || 'Action failed');
    }
  };

  const shortReels = profile?.reels.filter((r) => r.format === 'short') || [];
  const longReels = profile?.reels.filter((r) => r.format === 'long') || [];
  const isLocked = Boolean(profile?.is_private && !profile?.following);

  return (
    <div className="flex flex-col gap-4">
      {/* Discoverable Community Directory Switcher */}
      <section className="nearby-card rounded-2xl p-3 flex flex-col gap-2.5">
        <div className="flex items-center gap-2 bg-black/5 dark:bg-white/10 rounded-xl px-3 min-h-[42px]">
          <Search className="w-4 h-4 opacity-60 shrink-0" />
          <input
            type="text"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="Find local creators, guides & verified merchants..."
            className="flex-1 bg-transparent text-xs outline-none"
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {directory.map((u) => {
            const active = activeId === u.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => setActiveId(u.id)}
                className={`min-h-[42px] px-3 py-1.5 rounded-xl flex items-center gap-2 shrink-0 cursor-pointer ${
                  active ? 'nearby-gradient shadow-sm' : 'bg-black/5 dark:bg-white/10'
                }`}
              >
                <SafeImage
                  src={u.avatar_url}
                  alt={u.full_name}
                  className="w-6 h-6 rounded-full object-cover"
                />
                <span className="text-xs font-bold whitespace-nowrap">{u.full_name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {profile && (
        <>
          {/* Profile Hero Card */}
          <section className="nearby-card rounded-3xl overflow-hidden shadow-lg">
            <div className="relative h-36">
              <SafeImage
                src={profile.banner_url}
                alt={profile.full_name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <div className="absolute top-3 right-3 flex items-center gap-2">
                {profile.is_online && (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500 text-white text-[10px] font-bold">
                    Online Now
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setShowSafety((s) => !s)}
                  aria-label="Safety and moderation controls"
                  className="w-9 h-9 rounded-full bg-black/55 text-white flex items-center justify-center backdrop-blur-sm cursor-pointer"
                >
                  <ShieldAlert className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-4 pb-4 -mt-10 relative">
              <div className="flex items-end justify-between gap-3">
                <SafeImage
                  src={profile.avatar_url}
                  alt={profile.full_name}
                  className="w-20 h-20 rounded-2xl object-cover border-4 border-white dark:border-slate-900 shadow-md"
                />
                <div className="flex items-center gap-2 pb-1">
                  <button
                    type="button"
                    onClick={() => handleSafety('favorite')}
                    aria-label="Favorite user"
                    className={`w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer ${
                      profile.favorited
                        ? 'bg-amber-500 text-white'
                        : 'bg-black/5 dark:bg-white/10'
                    }`}
                  >
                    <Star className={`w-4 h-4 ${profile.favorited ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSafety('alerts')}
                    aria-label="Toggle post alerts"
                    className={`w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer ${
                      profile.alerts_enabled
                        ? 'nearby-gradient'
                        : 'bg-black/5 dark:bg-white/10'
                    }`}
                  >
                    {profile.alerts_enabled ? (
                      <Bell className="w-4 h-4" />
                    ) : (
                      <BellOff className="w-4 h-4 opacity-70" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard
                        ?.writeText(`${window.location.origin}/?user=${profile.handle}`)
                        .catch(() => {});
                      showToast(`Copied profile link for @${profile.handle}`);
                    }}
                    aria-label="Copy profile link"
                    className="w-10 h-10 rounded-xl bg-black/5 dark:bg-white/10 flex items-center justify-center cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mt-2.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h1 className="font-headline text-lg font-extrabold">{profile.full_name}</h1>
                  {profile.is_verified && (
                    <BadgeCheck className="w-4 h-4 text-verified-teal shrink-0" />
                  )}
                  <span className="text-[11px] font-semibold opacity-70">@{profile.handle}</span>
                </div>
                <p className="text-xs opacity-80 mt-1 leading-relaxed">{profile.bio}</p>
                <p className="text-[11px] opacity-65 mt-1.5 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  <span>
                    {profile.locality}, {profile.city} · {profile.badge_label}
                  </span>
                </p>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-3 gap-2 my-3.5 p-2.5 rounded-2xl bg-black/5 dark:bg-white/5 text-center font-tabular">
                <div>
                  <p className="font-headline text-base font-extrabold">{profile.posts_count}</p>
                  <p className="text-[11px] opacity-70">Posts</p>
                </div>
                <div>
                  <p className="font-headline text-base font-extrabold">
                    {profile.followers_count}
                  </p>
                  <p className="text-[11px] opacity-70">Followers</p>
                </div>
                <div>
                  <p className="font-headline text-base font-extrabold">
                    {profile.following_count}
                  </p>
                  <p className="text-[11px] opacity-70">Following</p>
                </div>
              </div>

              {/* Primary Action Row */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleFollow}
                  className={`min-h-[44px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    profile.following || profile.follow_requested
                      ? 'bg-black/10 dark:bg-white/15'
                      : 'nearby-gradient shadow-sm'
                  }`}
                >
                  {profile.following ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Following</span>
                    </>
                  ) : profile.follow_requested ? (
                    <span>Requested</span>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>{profile.is_private ? 'Request Follow' : 'Follow'}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!session) return navigate('login');
                    try {
                      const res = await PinReelAPI.startConversation('biz_verma_electronics');
                      navigate('chat', { conversationId: res.conversation.id });
                    } catch {
                      navigate('chat');
                    }
                  }}
                  className="min-h-[44px] rounded-xl bg-offer-surface text-on-offer-surface text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Message</span>
                </button>
              </div>

              {/* Safety & Moderation Panel */}
              {showSafety && (
                <div className="mt-3 p-3 rounded-2xl bg-black/5 dark:bg-white/5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleSafety('mute')}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      profile.muted ? 'bg-amber-500 text-white' : 'bg-white/70 dark:bg-black/30'
                    }`}
                  >
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>{profile.muted ? 'Muted' : 'Mute Posts'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSafety('restrict')}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      profile.restricted ? 'bg-amber-600 text-white' : 'bg-white/70 dark:bg-black/30'
                    }`}
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>{profile.restricted ? 'Restricted' : 'Restrict'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSafety('block')}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      profile.blocked ? 'bg-rose-600 text-white' : 'bg-white/70 dark:bg-black/30 text-rose-600'
                    }`}
                  >
                    <ShieldBan className="w-3.5 h-3.5" />
                    <span>{profile.blocked ? 'Unblock Account' : 'Block Account'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => showToast(`Reported @${profile.handle} to local trust team`)}
                    className="min-h-[38px] px-3 rounded-xl bg-white/70 dark:bg-black/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Report</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(`@${profile.handle}`).catch(() => {});
                      showToast(`Copied @${profile.handle}`);
                    }}
                    className="min-h-[38px] px-3 rounded-xl bg-white/70 dark:bg-black/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Handle</span>
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Private Account Gate or Tabs */}
          {profile.blocked ? (
            <div className="nearby-card rounded-2xl p-6 text-center">
              <ShieldBan className="w-8 h-8 mx-auto text-rose-500 mb-2" />
              <p className="font-headline text-sm font-bold">You blocked @{profile.handle}</p>
              <button
                type="button"
                onClick={() => handleSafety('block')}
                className="mt-3 px-4 py-2 rounded-xl nearby-gradient text-xs font-bold cursor-pointer"
              >
                Unblock Account
              </button>
            </div>
          ) : isLocked ? (
            <div className="nearby-card rounded-2xl p-8 text-center">
              <Lock className="w-8 h-8 mx-auto opacity-60 mb-2" />
              <p className="font-headline text-sm font-bold">This Account is Private</p>
              <p className="text-xs opacity-70 mt-1">
                Send a follow request to see {profile.full_name}’s local reels, reviews & collections.
              </p>
            </div>
          ) : (
            <>
              <div className="nearby-card rounded-2xl p-1.5 grid grid-cols-4 gap-1">
                {(
                  [
                    { id: 'shorts', label: `Shorts (${shortReels.length})` },
                    { id: 'long', label: `Videos (${longReels.length})` },
                    { id: 'reviews', label: `Reviews (${profile.reviews.length})` },
                    { id: 'collections', label: `Saved (${profile.collections.length})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`min-h-[40px] px-1.5 rounded-xl text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                      tab === t.id ? 'nearby-gradient shadow-sm' : 'opacity-75'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {(tab === 'shorts' || tab === 'long') && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(tab === 'shorts' ? shortReels : longReels).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => navigate('shop', { shopId: r.business_id })}
                      className="nearby-card rounded-2xl overflow-hidden text-left shadow-sm cursor-pointer"
                    >
                      <div className="relative h-40">
                        <SafeImage
                          src={r.media_url}
                          alt={r.title}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-mono">
                          {r.duration_label}
                        </span>
                      </div>
                      <div className="p-3">
                        <h3 className="text-xs font-bold line-clamp-1">{r.title}</h3>
                        <p className="text-[11px] opacity-70 mt-0.5 font-tabular">
                          {r.views_count} views · {r.likes_count} likes
                        </p>
                      </div>
                    </button>
                  ))}
                  {(tab === 'shorts' ? shortReels : longReels).length === 0 && (
                    <div className="col-span-full nearby-card rounded-2xl p-6 text-center text-xs opacity-70">
                      <Film className="w-6 h-6 mx-auto mb-1 opacity-50" />
                      No videos in this tab yet.
                    </div>
                  )}
                </div>
              )}

              {tab === 'reviews' && (
                <div className="flex flex-col gap-3">
                  {profile.reviews.map((rv) => (
                    <div key={rv.id} className="nearby-card rounded-2xl p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold">{rv.author_name}</span>
                        <span className="text-xs font-bold text-amber-500">★ {rv.rating}.0</span>
                      </div>
                      <p className="text-xs opacity-85 mt-1.5">{rv.body}</p>
                      <span className="text-[10px] opacity-60 mt-1 block">{rv.created_at}</span>
                    </div>
                  ))}
                  {profile.reviews.length === 0 && (
                    <div className="nearby-card rounded-2xl p-6 text-center text-xs opacity-70">
                      No local reviews posted yet.
                    </div>
                  )}
                </div>
              )}

              {tab === 'collections' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {profile.collections.map((col) => (
                    <div
                      key={col.id}
                      className="nearby-card rounded-2xl overflow-hidden flex items-center gap-3 p-3"
                    >
                      <SafeImage
                        src={col.cover_url}
                        alt={col.title}
                        className="w-16 h-16 rounded-xl object-cover shrink-0"
                      />
                      <div>
                        <h3 className="text-xs font-bold flex items-center gap-1">
                          <Bookmark className="w-3.5 h-3.5 text-verified-teal" />
                          <span>{col.title}</span>
                        </h3>
                        <p className="text-[11px] opacity-70 font-tabular mt-0.5">
                          {col.count} saved local spots
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
