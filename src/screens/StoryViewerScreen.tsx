import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Heart,
  MoreHorizontal,
  Music,
  Send,
  Share2,
  Sparkles,
  Store,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { APP_LOGO_SRC, useApp } from '../context/AppContext';
import { PinReelAPI } from '../lib/api';
import type { StoryGroup } from '../types';
import { SafeImage } from '../components/SafeImage';

export function StoryViewerScreen() {
  const { navParams, navigate, goBack, showToast } = useApp();
  const [groups, setGroups] = useState<StoryGroup[]>([]);
  const [groupIdx, setGroupIdx] = useState(0);
  const [segIdx, setSegIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [liked, setLiked] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [wheelAnim, setWheelAnim] = useState<'down' | 'up' | null>(null);
  const [showHints, setShowHints] = useState(() => {
    try {
      return localStorage.getItem('nearby_story_hints_v2_seen') !== '1';
    } catch {
      return true;
    }
  });

  const holdTimerRef = useRef<number | null>(null);
  const heldPauseRef = useRef(false);
  const touchStartXRef = useRef(0);
  const wheelStartYRef = useRef(0);
  const wheelLockRef = useRef(false);

  useEffect(() => {
    PinReelAPI.listStories()
      .then((res) => {
        const list = res.stories || [];
        setGroups(list);
        if (navParams.storyId) {
          const foundIdx = list.findIndex((s) => s.id === navParams.storyId);
          if (foundIdx >= 0) setGroupIdx(foundIdx);
        }
      })
      .catch(() => {});
  }, [navParams.storyId]);

  const currentGroup = groups[groupIdx];
  const currentSeg = currentGroup?.segments[segIdx];

  const triggerWheelAnim = useCallback((dir: 'down' | 'up') => {
    setWheelAnim(null);
    window.requestAnimationFrame(() => setWheelAnim(dir));
  }, []);

  const dismissHints = useCallback(() => {
    setShowHints(false);
    try {
      localStorage.setItem('nearby_story_hints_v2_seen', '1');
    } catch {
      // ignore
    }
  }, []);

  const jumpToGroup = useCallback(
    (targetIdx: number, dir: 'down' | 'up') => {
      if (!groups.length) return;
      const wrapped = (targetIdx + groups.length) % groups.length;
      setGroupIdx(wrapped);
      setSegIdx(0);
      setProgress(0);
      setMenuOpen(false);
      triggerWheelAnim(dir);
    },
    [groups.length, triggerWheelAnim],
  );

  const handleNext = useCallback(() => {
    if (!currentGroup) return;
    if (segIdx + 1 < currentGroup.segments.length) {
      setSegIdx((s) => s + 1);
      setProgress(0);
    } else if (groupIdx + 1 < groups.length) {
      jumpToGroup(groupIdx + 1, 'down');
    } else {
      goBack();
    }
  }, [currentGroup, goBack, groupIdx, groups.length, jumpToGroup, segIdx]);

  const handlePrev = useCallback(() => {
    if (!currentGroup) return;
    if (segIdx > 0) {
      setSegIdx((s) => s - 1);
      setProgress(0);
    } else if (groups.length > 1) {
      jumpToGroup(groupIdx - 1, 'up');
    }
  }, [currentGroup, groupIdx, groups.length, jumpToGroup, segIdx]);

  useEffect(() => {
    if (paused || menuOpen || !currentSeg) return;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          handleNext();
          return 0;
        }
        return prev + 2;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [paused, menuOpen, currentSeg, handleNext]);

  const handleReplySubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!currentGroup) return;
    const msg = replyText.trim();
    if (!msg) {
      showToast(`Shared ${currentGroup.shop_name} story`);
      return;
    }
    try {
      const { conversation } = await PinReelAPI.startConversation(currentGroup.business_id);
      await PinReelAPI.sendMessage(conversation.id, msg);
      showToast(`Reply sent to ${currentGroup.shop_handle}`);
      setReplyText('');
    } catch {
      showToast(`Reply sent to ${currentGroup.shop_handle}`);
      setReplyText('');
    }
  };

  const handleTouchPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.clientX;
    heldPauseRef.current = false;
    if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    holdTimerRef.current = window.setTimeout(() => {
      heldPauseRef.current = true;
      setPaused(true);
    }, 160);
  };

  const handleTouchPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (heldPauseRef.current) {
      heldPauseRef.current = false;
      setPaused(false);
      return;
    }
    dismissHints();
    const dx = e.clientX - touchStartXRef.current;
    if (Math.abs(dx) > 35) {
      if (dx < 0) handleNext();
      else handlePrev();
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    if (relX < rect.width * 0.45) {
      handlePrev();
    } else {
      handleNext();
    }
  };

  const handleWheelOnNames = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (wheelLockRef.current || Math.abs(e.deltaY) < 8 || groups.length <= 1) return;
    wheelLockRef.current = true;
    dismissHints();
    if (e.deltaY > 0) jumpToGroup(groupIdx + 1, 'down');
    else jumpToGroup(groupIdx - 1, 'up');
    window.setTimeout(() => {
      wheelLockRef.current = false;
    }, 260);
  };

  const handleWheelPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    wheelStartYRef.current = e.clientY;
  };

  const handleWheelPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const dy = e.clientY - wheelStartYRef.current;
    if (Math.abs(dy) > 22 && groups.length > 1) {
      dismissHints();
      if (dy > 0) jumpToGroup(groupIdx + 1, 'down');
      else jumpToGroup(groupIdx - 1, 'up');
    }
  };

  if (!currentGroup || !currentSeg) {
    return (
      <div className="min-h-screen bg-story-surface text-white flex items-center justify-center">
        <button
          type="button"
          onClick={goBack}
          className="px-4 py-2 rounded-xl bg-white/15 text-sm font-semibold cursor-pointer"
        >
          Back to Feed
        </button>
      </div>
    );
  }

  const totalGroups = groups.length;
  const next1Idx = totalGroups > 1 ? (groupIdx + 1) % totalGroups : -1;
  const next2Idx = totalGroups > 2 ? (groupIdx + 2) % totalGroups : -1;
  const prev1Idx = totalGroups > 1 ? (groupIdx - 1 + totalGroups) % totalGroups : -1;
  const extraUpcoming = Math.max(1, totalGroups - 1);
  const extraWatched = Math.max(1, totalGroups - 2);

  const showOfferBadge = currentSeg.badge_type === 'OFFER' || currentSeg.badge_type === 'CLOSED';
  const currentHandle = currentGroup.shop_handle || currentGroup.shop_name;
  const displayCaption = currentSeg.caption || currentSeg.title;
  const musicLabel = currentSeg.music_track || 'Kishore Kumar · Aate Jate Khoobsurat';

  return (
    <div className="min-h-screen bg-story-surface text-white flex flex-col items-center justify-center p-0 sm:p-4 select-none">
      <div className="relative w-full max-w-[410px] h-screen sm:h-[90vh] sm:max-h-[840px] sm:rounded-3xl overflow-hidden bg-story-surface shadow-2xl border border-white/10 flex flex-col justify-between">
        {/* Full-Screen Story Media */}
        <SafeImage
          src={currentSeg.media_url}
          alt={currentSeg.title}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/10 to-black/95 pointer-events-none" />

        {/* 1. Top Segmented Progress Bar & Controls ONLY (Mute, ..., Close X) */}
        <header className="relative z-20 px-3 pt-3 flex flex-col gap-2.5">
          <div className="flex gap-1.5">
            {currentGroup.segments.map((seg, i) => (
              <div
                key={seg.id}
                className="h-[3px] flex-1 rounded-full bg-white/25 overflow-hidden"
              >
                <div
                  className="h-full nearby-progress transition-all duration-100"
                  style={{
                    width: i < segIdx ? '100%' : i === segIdx ? `${progress}%` : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            {showOfferBadge ? (
              <div className="flex items-center gap-1.5 min-w-0">
                <SafeImage
                  src={APP_LOGO_SRC}
                  alt="Nearby"
                  className="w-7 h-7 rounded-md object-cover shadow-sm shrink-0"
                />
                <span
                  className={`px-2.5 py-1 rounded-full font-label text-[10px] font-bold tracking-wide shadow-sm shrink-0 ${
                    currentSeg.badge_type === 'CLOSED'
                      ? 'bg-rose-600 text-white'
                      : 'bg-light-primary-container text-white'
                  }`}
                >
                  {currentSeg.badge_type}
                </span>
                <span className="bg-story-surface/80 backdrop-blur-md border border-dark-primary/40 text-dark-primary px-2 py-0.5 rounded-full text-[10px] font-medium truncate">
                  {currentSeg.valid_till}
                </span>
              </div>
            ) : (
              <div />
            )}

            {/* Top-Right ONLY: Mute, ..., Close X */}
            <div className="relative flex items-center gap-2 ml-auto shrink-0">
              <button
                type="button"
                onClick={() => {
                  setMuted((m) => !m);
                  showToast(muted ? 'Story sound on' : 'Story muted');
                }}
                aria-label={muted ? 'Unmute story' : 'Mute story'}
                className="w-9 h-9 rounded-full bg-black/55 backdrop-blur-md text-white hover:bg-black/75 flex items-center justify-center cursor-pointer transition"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="More options"
                className="w-9 h-9 rounded-full bg-black/55 backdrop-blur-md text-white hover:bg-black/75 flex items-center justify-center cursor-pointer transition"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={goBack}
                aria-label="Close story viewer"
                className="w-9 h-9 rounded-full bg-black/55 backdrop-blur-md text-white hover:bg-black/75 flex items-center justify-center cursor-pointer transition"
              >
                <X className="w-4 h-4" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-11 w-48 rounded-2xl bg-[#181818]/95 backdrop-blur-xl border border-white/15 shadow-2xl p-1.5 flex flex-col gap-0.5 z-30">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('shop', { shopId: currentGroup.business_id });
                    }}
                    className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium hover:bg-white/10 flex items-center gap-2 cursor-pointer"
                  >
                    <Store className="w-3.5 h-3.5 text-dark-primary" />
                    <span>Visit Shop Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      showToast(`Shared ${currentGroup.shop_name} story`);
                    }}
                    className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium hover:bg-white/10 flex items-center gap-2 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5 text-dark-primary" />
                    <span>Share Story</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setShowHints((s) => !s);
                    }}
                    className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium hover:bg-white/10 flex items-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-dark-primary" />
                    <span>{showHints ? 'Hide Gesture Hints' : 'Show Gesture Hints'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* 2. Center Interactive Touch Layer + Ghost Gesture Hints */}
        <div
          onPointerDown={handleTouchPointerDown}
          onPointerUp={handleTouchPointerUp}
          className="relative z-10 flex-1 flex items-center justify-between px-3 cursor-pointer"
        >
          <div className="w-1/3 h-full flex items-center justify-start">
            {showHints && (
              <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md border border-white/15 rounded-xl px-2.5 py-2 shadow-lg pointer-events-none">
                <ChevronLeft className="w-4 h-4 text-white shrink-0" />
                <span className="text-[11px] leading-tight text-white/95 font-medium">
                  tap or swipe for back story
                </span>
              </div>
            )}
          </div>

          <div className="w-1/3 h-full flex items-center justify-center px-1">
            {showHints && (
              <div className="bg-black/60 backdrop-blur-md border border-white/15 rounded-xl px-3.5 py-3 text-center shadow-lg pointer-events-none">
                <span className="text-xs leading-snug text-white/95 font-medium block">
                  press and hold to
                </span>
                <span className="text-xs leading-snug text-white/95 font-medium block mt-1">
                  {paused ? 'paused' : 'pause'}
                </span>
              </div>
            )}
          </div>

          <div className="w-1/3 h-full flex items-center justify-end">
            {showHints && (
              <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md border border-white/15 rounded-xl px-2.5 py-2 text-right shadow-lg pointer-events-none">
                <span className="text-[11px] leading-tight text-white/95 font-medium">
                  tap or swipe for next story
                </span>
                <ChevronRight className="w-4 h-4 text-white shrink-0" />
              </div>
            )}
          </div>
        </div>

        {/* 3. Bottom Stack: Caption Pill -> Scrollable User Wheel -> Reply / Heart / Send */}
        <footer className="relative z-20 px-3.5 pb-4 pt-6 bg-gradient-to-t from-black via-black/85 to-transparent flex flex-col gap-2.5">
          {/* Frosted Glass Caption Pill */}
          <div className="bg-black/45 backdrop-blur-md border border-white/15 rounded-xl px-3.5 py-2.5 shadow-md">
            <p className="text-xs sm:text-[13px] text-white font-medium leading-snug line-clamp-2">
              {displayCaption}
            </p>
          </div>

          {/* Interactive Vertical Scrollable User Wheel */}
          <div
            onWheel={handleWheelOnNames}
            onPointerDown={handleWheelPointerDown}
            onPointerUp={handleWheelPointerUp}
            className={`flex flex-col gap-2 overflow-hidden touch-none cursor-ns-resize ${
              wheelAnim === 'down'
                ? 'anim-slide-down'
                : wheelAnim === 'up'
                ? 'anim-slide-up'
                : ''
            }`}
          >
            {/* Upcoming Stories (above current row) */}
            {(next2Idx >= 0 || next1Idx >= 0) && (
              <div aria-label="Upcoming stories" className="flex flex-col gap-1.5 pl-1">
                {next2Idx >= 0 && groups[next2Idx] && (
                  <button
                    type="button"
                    onClick={() => {
                      dismissHints();
                      jumpToGroup(next2Idx, 'down');
                    }}
                    className="flex items-center gap-1.5 opacity-85 hover:opacity-100 transition-opacity w-fit cursor-pointer"
                  >
                    <SafeImage
                      src={groups[next2Idx].avatar_url}
                      alt={groups[next2Idx].shop_handle}
                      className="w-4 h-4 rounded-full object-cover"
                    />
                    <span className="text-[11px] text-white/90">
                      {groups[next2Idx].shop_handle || groups[next2Idx].shop_name}
                    </span>
                    <span className="text-[10px] font-mono text-white/75">
                      +{extraUpcoming}
                    </span>
                  </button>
                )}

                {next1Idx >= 0 && groups[next1Idx] && (
                  <button
                    type="button"
                    onClick={() => {
                      dismissHints();
                      jumpToGroup(next1Idx, 'down');
                    }}
                    className="flex items-center gap-1.5 w-fit cursor-pointer hover:opacity-95"
                  >
                    <span className="rounded-full nearby-ring flex items-center justify-center p-[1.5px]">
                      <SafeImage
                        src={groups[next1Idx].avatar_url}
                        alt={groups[next1Idx].shop_handle}
                        className="w-4 h-4 rounded-full object-cover border border-story-surface"
                      />
                    </span>
                    <span className="text-xs font-semibold text-dark-primary">
                      {groups[next1Idx].shop_handle || groups[next1Idx].shop_name}
                    </span>
                  </button>
                )}
              </div>
            )}

            {/* Current Active User Row */}
            <div className="flex items-center gap-2.5 py-0.5">
              <button
                type="button"
                onClick={() => navigate('shop', { shopId: currentGroup.business_id })}
                className={`relative shrink-0 rounded-full p-0.5 cursor-pointer ${
                  showOfferBadge
                    ? 'border-2 border-dashed border-dark-primary'
                    : 'nearby-ring'
                }`}
              >
                <SafeImage
                  src={currentGroup.avatar_url}
                  alt={currentHandle}
                  className="w-9 h-9 rounded-full object-cover"
                />
                {currentGroup.is_business && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full nearby-gradient text-white flex items-center justify-center border border-story-surface">
                    <Briefcase className="w-2.5 h-2.5" />
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => navigate('shop', { shopId: currentGroup.business_id })}
                className="min-w-0 flex-1 text-left cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <span className="font-headline text-sm font-bold text-white truncate">
                    {currentHandle}
                  </span>
                  <BadgeCheck className="w-4 h-4 text-dark-primary fill-dark-primary/20 shrink-0" />
                  <span className="text-xs text-white/75 ml-0.5">
                    {currentGroup.distance_label.split(' ')[0] || '2h'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-white/85 mt-0.5">
                  <Music className="w-3.5 h-3.5 text-dark-primary shrink-0" />
                  <span className="truncate">{musicLabel}</span>
                </div>
              </button>
            </div>

            {/* Already-Watched / Previous Story Row */}
            {prev1Idx >= 0 && groups[prev1Idx] && (
              <div aria-label="Watched stories" className="flex flex-col gap-1 pl-1">
                <button
                  type="button"
                  onClick={() => {
                    dismissHints();
                    jumpToGroup(prev1Idx, 'up');
                  }}
                  className="flex items-center gap-1.5 opacity-80 hover:opacity-100 transition-opacity w-fit cursor-pointer"
                >
                  <SafeImage
                    src={groups[prev1Idx].avatar_url}
                    alt={groups[prev1Idx].shop_handle}
                    className="w-4 h-4 rounded-full object-cover"
                  />
                  <span className="text-[11px] text-white/85">
                    {groups[prev1Idx].shop_handle || groups[prev1Idx].shop_name}
                  </span>
                  <span className="text-[10px] font-mono text-white/70">+{extraWatched}</span>
                </button>
              </div>
            )}
          </div>

          {/* Reply Pill + Heart + Send */}
          <form onSubmit={handleReplySubmit} className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Reply to ${currentHandle}...`}
              aria-label={`Reply to ${currentHandle}`}
              className="flex-1 bg-black/30 backdrop-blur-md border border-white/25 rounded-full px-4 py-2.5 text-xs text-white placeholder:text-white/65 focus:border-dark-primary outline-none"
            />
            <button
              type="button"
              onClick={() => setLiked((l) => !l)}
              aria-label="Like story"
              className="w-10 h-10 rounded-full border border-white/20 bg-black/65 hover:bg-black/85 text-white flex items-center justify-center shrink-0 cursor-pointer transition"
            >
              <Heart
                className={`w-4 h-4 ${liked ? 'fill-dark-primary text-dark-primary' : 'text-white'}`}
              />
            </button>
            <button
              type="submit"
              aria-label={replyText.trim() ? 'Send reply' : 'Share story'}
              className="w-10 h-10 rounded-full border border-white/20 bg-black/65 hover:bg-black/85 text-white flex items-center justify-center shrink-0 cursor-pointer transition"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

          {/* Subtle Interaction Notes */}
          <p className="text-[10px] text-white/65 text-center leading-tight">
            Tap name for profile · Tap/swipe left/right = prev/next · Hold = pause
          </p>
        </footer>
      </div>
    </div>
  );
}
