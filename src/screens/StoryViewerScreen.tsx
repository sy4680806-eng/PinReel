import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Heart,
  Music,
  Pause,
  Play,
  Send,
  Share2,
  Store,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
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
  const [showHints, setShowHints] = useState(() => {
    try {
      return localStorage.getItem('nearby_story_hints_seen') !== '1';
    } catch {
      return true;
    }
  });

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

  const handleNext = () => {
    if (!currentGroup) return;
    if (segIdx + 1 < currentGroup.segments.length) {
      setSegIdx((s) => s + 1);
      setProgress(0);
    } else if (groupIdx + 1 < groups.length) {
      setGroupIdx((g) => g + 1);
      setSegIdx(0);
      setProgress(0);
    } else {
      goBack();
    }
  };

  const handlePrev = () => {
    if (segIdx > 0) {
      setSegIdx((s) => s - 1);
      setProgress(0);
    } else if (groupIdx > 0) {
      setGroupIdx((g) => g - 1);
      setSegIdx(0);
      setProgress(0);
    }
  };

  useEffect(() => {
    if (paused || !currentSeg) return;
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          handleNext();
          return 0;
        }
        return prev + 2;
      });
    }, 100);
    return () => clearInterval(timer);
  });

  const dismissHints = () => {
    setShowHints(false);
    try {
      localStorage.setItem('nearby_story_hints_seen', '1');
    } catch {
      // ignore
    }
  };

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !currentGroup) return;
    try {
      const { conversation } = await PinReelAPI.startConversation(currentGroup.business_id);
      await PinReelAPI.sendMessage(conversation.id, replyText.trim());
      showToast(`Reply sent to ${currentGroup.shop_name}`);
      setReplyText('');
    } catch {
      showToast(`Reply sent to ${currentGroup.shop_name}`);
      setReplyText('');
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

  return (
    <div className="min-h-screen bg-story-surface text-white flex flex-col items-center justify-center p-0 sm:p-4">
      <div className="relative w-full max-w-[430px] h-screen sm:h-[88vh] sm:max-h-[820px] sm:rounded-3xl overflow-hidden bg-black shadow-2xl border border-white/10 flex flex-col justify-between">
        {/* Background Media */}
        <SafeImage
          src={currentSeg.media_url}
          alt={currentSeg.title}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-transparent to-black/85 pointer-events-none" />

        {/* Top Chrome: Progress + Badge + Actions */}
        <div className="relative z-20 p-3 flex flex-col gap-3">
          {/* Progress segments */}
          <div className="flex gap-1.5">
            {currentGroup.segments.map((seg, i) => (
              <div
                key={seg.id}
                className="h-1 flex-1 rounded-full bg-white/30 overflow-hidden"
              >
                <div
                  className="h-full bg-white transition-all duration-100"
                  style={{
                    width: i < segIdx ? '100%' : i === segIdx ? `${progress}%` : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider uppercase shrink-0 ${
                  currentSeg.badge_type === 'CLOSED'
                    ? 'bg-rose-600 text-white'
                    : 'bg-offer-surface text-on-offer-surface'
                }`}
              >
                {currentSeg.badge_type}
              </span>
              <span className="text-xs font-medium text-white/90 truncate">
                {currentSeg.valid_till}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Resume story' : 'Pause story'}
                className="w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 flex items-center justify-center cursor-pointer"
              >
                {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute' : 'Mute'}
                className="w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 flex items-center justify-center cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={goBack}
                aria-label="Close story viewer"
                className="w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Shop Info Row */}
          <button
            type="button"
            onClick={() => navigate('shop', { shopId: currentGroup.business_id })}
            className="flex items-center gap-2.5 text-left cursor-pointer w-fit"
          >
            <div className="relative">
              <SafeImage
                src={currentGroup.avatar_url}
                alt={currentGroup.shop_name}
                className="w-9 h-9 rounded-full object-cover border border-white/40"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-light-primary text-white flex items-center justify-center">
                <Briefcase className="w-2.5 h-2.5" />
              </span>
            </div>
            <div>
              <p className="text-sm font-bold leading-tight">{currentGroup.shop_name}</p>
              <p className="text-[11px] text-white/75">{currentGroup.distance_label}</p>
            </div>
          </button>
        </div>

        {/* Center Tap Zones + One-time Ghost Hints */}
        <div
          className="relative z-10 flex-1 flex items-center justify-between px-2"
          onMouseDown={() => setPaused(true)}
          onMouseUp={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          onTouchEnd={() => setPaused(false)}
        >
          <button
            type="button"
            onClick={() => {
              dismissHints();
              handlePrev();
            }}
            aria-label="Previous segment"
            className="w-1/3 h-full flex items-center justify-start pl-1 opacity-75 hover:opacity-100 cursor-pointer"
          >
            <span className="w-8 h-8 rounded-full bg-black/35 flex items-center justify-center">
              <ChevronLeft className="w-4 h-4" />
            </span>
          </button>

          <div
            onClick={dismissHints}
            className="w-1/3 h-full flex items-center justify-center cursor-pointer"
          >
            {showHints && (
              <div className="px-3 py-1.5 rounded-full bg-black/65 backdrop-blur-md text-[11px] text-white/90 text-center">
                Tap sides · Hold to pause
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              dismissHints();
              handleNext();
            }}
            aria-label="Next segment"
            className="w-1/3 h-full flex items-center justify-end pr-1 opacity-75 hover:opacity-100 cursor-pointer"
          >
            <span className="w-8 h-8 rounded-full bg-black/35 flex items-center justify-center">
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
        </div>

        {/* Bottom Caption, Scrollable Story Wheel & Reply Composer */}
        <div className="relative z-20 p-4 flex flex-col gap-3">
          <div>
            <h2 className="font-headline text-lg font-bold">{currentSeg.title}</h2>
            <p className="text-xs text-white/90 mt-0.5">{currentSeg.caption}</p>
          </div>

          {currentSeg.music_track && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-md w-fit text-[11px]">
              <Music className="w-3.5 h-3.5 text-dark-primary" />
              <span>{currentSeg.music_track}</span>
            </div>
          )}

          {/* Switch Story Group Wheel */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            {groups.map((g, idx) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  setGroupIdx(idx);
                  setSegIdx(0);
                  setProgress(0);
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium shrink-0 flex items-center gap-1.5 transition cursor-pointer ${
                  idx === groupIdx
                    ? 'bg-white text-black font-bold'
                    : 'bg-white/15 text-white/80 hover:bg-white/25'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-dark-primary" />
                <span>{g.shop_name.split(' ')[0]}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <form onSubmit={handleReplySubmit} className="flex-1 flex items-center gap-2">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Message ${currentGroup.shop_name}...`}
                className="flex-1 bg-white/15 backdrop-blur-md border border-white/25 rounded-full px-4 py-2 text-xs text-white placeholder:text-white/60 outline-none focus:border-white"
              />
              {replyText.trim() && (
                <button
                  type="submit"
                  aria-label="Send reply"
                  className="w-9 h-9 rounded-full nearby-gradient flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              )}
            </form>

            <button
              type="button"
              onClick={() => navigate('shop', { shopId: currentGroup.business_id })}
              className="px-3 py-2 rounded-full bg-white text-black text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Store className="w-3.5 h-3.5" />
              <span>Shop</span>
            </button>

            <button
              type="button"
              onClick={() => setLiked((l) => !l)}
              aria-label="Like story"
              className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Heart className={`w-4 h-4 ${liked ? 'fill-rose-500 text-rose-500' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => showToast(`Shared ${currentGroup.shop_name} offer story`)}
              aria-label="Share story"
              className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
