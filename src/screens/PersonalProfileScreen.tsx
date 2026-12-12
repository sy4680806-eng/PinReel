import React, { useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Calendar,
  Check,
  Edit3,
  Film,
  Flame,
  MapPin,
  Moon,
  Package,
  Palette,
  Plus,
  Settings,
  ShoppingBag,
  StickyNote,
  Store,
  Sun,
  Ticket,
  User,
  Users,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { PinReelAPI } from '../lib/api';
import { ASSETS } from '../lib/assets';
import { SafeImage } from '../components/SafeImage';

const BANNER_PRESETS = [
  { label: 'Photo', url: ASSETS.verma },
  { label: 'Video', url: ASSETS.chai },
  { label: 'Map', url: ASSETS.mapBg },
];

export function PersonalProfileScreen() {
  const { session, navigate, switchDemoRole, refreshSession, showToast } = useApp();
  const { mode, customBg, customAccent, setThemeMode } = useTheme();

  const [stickyNote, setStickyNote] = useState(
    () =>
      session?.profile.sticky_note ||
      'Pick up 750W Mixer at Verma Electronics before 7 PM · Chai stop at Sharma!',
  );
  const [editingSticky, setEditingSticky] = useState(false);
  const [stickyDraft, setStickyDraft] = useState(stickyNote);

  const [activeTab, setActiveTab] = useState<'map' | 'shorts' | 'longvideo' | 'shopping' | 'notes'>(
    'map',
  );
  const [notes, setNotes] = useState([
    { id: 'n1', body: 'Verma Electronics giving 20% off BLDC fans till Sunday.', time: 'Today' },
    { id: 'n2', body: 'Check Fresh Mart organic mango crate prices before 6 PM.', time: 'Yesterday' },
  ]);
  const [newNoteText, setNewNoteText] = useState('');

  const [showBannerStudio, setShowBannerStudio] = useState(false);
  const [bannerPreview, setBannerPreview] = useState(
    session?.profile.banner_url || BANNER_PRESETS[0].url,
  );
  const [showPinBiz, setShowPinBiz] = useState(false);
  const [bizName, setBizName] = useState('');
  const [bizCat, setBizCat] = useState('Electronics');
  const [bizArea, setBizArea] = useState('Lajpat Nagar, Delhi');
  const [pinSaving, setPinSaving] = useState(false);

  const isBusinessMode = session?.user.role === 'merchant';
  const ownedShop = session?.shops?.[0];

  const handleSaveSticky = async () => {
    if (!stickyDraft.trim()) return;
    setStickyNote(stickyDraft.trim());
    setEditingSticky(false);
    if (session) {
      await PinReelAPI.updateProfile({ sticky_note: stickyDraft.trim() }).catch(() => {});
    }
    showToast('Sticky note updated');
  };

  const handlePinBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      navigate('login');
      return;
    }
    if (!bizName.trim()) {
      showToast('Enter a business name first');
      return;
    }
    setPinSaving(true);
    try {
      const res = await PinReelAPI.createShop({
        shop_name: bizName.trim(),
        category: bizCat,
        address: bizArea.trim(),
        locality: bizArea.split(',')[0].trim(),
      });
      await refreshSession();
      setBizName('');
      setShowPinBiz(false);
      showToast(`${res.shop.shop_name} is now live on Nearby!`);
      navigate('shop', { shopId: res.shop.id });
    } catch (err) {
      showToast((err as Error).message || 'Could not pin business');
    } finally {
      setPinSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Account Mode Switcher */}
      <section className="nearby-card rounded-2xl p-3 flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => switchDemoRole('personal')}
            className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
              !isBusinessMode ? 'nearby-gradient shadow-sm' : 'bg-black/5 dark:bg-white/10'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Personal</span>
          </button>
          <button
            type="button"
            onClick={() => switchDemoRole('merchant')}
            className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
              isBusinessMode ? 'nearby-gradient shadow-sm' : 'bg-black/5 dark:bg-white/10'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Business</span>
          </button>
        </div>
        <p className="text-[11px] opacity-75 text-center">
          {isBusinessMode
            ? `Active: Business — Managing ${ownedShop?.shop_name || 'Your Storefront'}`
            : 'Active: Personal — Explore local videos, stories, and verified reviews.'}
        </p>
      </section>

      {/* Profile Header Card */}
      <section className="nearby-card rounded-2xl overflow-hidden shadow-md">
        <div className="h-24 relative">
          <SafeImage
            src={bannerPreview}
            alt="Profile banner"
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={() => setShowBannerStudio((s) => !s)}
            className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-black/60 text-white text-[11px] font-semibold cursor-pointer"
          >
            Edit Banner
          </button>
        </div>

        <div className="p-4 flex flex-col gap-3">
          <div className="flex items-center gap-3.5 -mt-10">
            <div className="relative shrink-0">
              <SafeImage
                src={
                  isBusinessMode && ownedShop
                    ? ownedShop.logo_url
                    : session?.profile.avatar_url || BANNER_PRESETS[0].url
                }
                alt="Active avatar"
                className="w-16 h-16 rounded-full object-cover border-4 border-light-surface-container-lowest dark:border-dark-surface shadow"
              />
              {isBusinessMode && (
                <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full nearby-gradient flex items-center justify-center border-2 border-white">
                  <Briefcase className="w-3 h-3" />
                </span>
              )}
            </div>
            <div className="pt-6 min-w-0">
              <h2 className="font-headline text-lg font-bold truncate">
                {isBusinessMode && ownedShop
                  ? ownedShop.shop_name
                  : session?.profile.full_name || 'Guest Explorer'}
              </h2>
              <p className="text-xs opacity-75 truncate">
                @
                {isBusinessMode && ownedShop
                  ? ownedShop.handle
                  : session?.profile.handle || 'guest'}{' '}
                · {isBusinessMode ? 'Business Account' : 'Personal Account'}
              </p>
            </div>
          </div>

          <p className="text-xs opacity-85">
            {isBusinessMode && ownedShop
              ? ownedShop.description
              : session?.profile.bio || 'Exploring local shops and reels.'}
          </p>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-black/10 dark:border-white/10 text-center font-tabular">
            <div>
              <p className="font-mono text-sm font-bold">14</p>
              <p className="text-[11px] opacity-70">Videos</p>
            </div>
            <div>
              <p className="font-mono text-sm font-bold">
                {isBusinessMode && ownedShop ? ownedShop.follower_count.toLocaleString('en-IN') : '428'}
              </p>
              <p className="text-[11px] opacity-70">Followers</p>
            </div>
            <div>
              <p className="font-mono text-sm font-bold">64</p>
              <p className="text-[11px] opacity-70">Following</p>
            </div>
          </div>
        </div>
      </section>

      {/* Always-Visible Important Sticky Note */}
      <section className="rounded-2xl bg-amber-100 text-amber-950 dark:bg-amber-900/35 dark:text-amber-100 p-4 border border-amber-300/60 shadow-sm flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold flex items-center gap-1.5">
            <StickyNote className="w-4 h-4" />
            <span>Important Sticky Note</span>
          </span>
          <button
            type="button"
            onClick={() => {
              setStickyDraft(stickyNote);
              setEditingSticky((e) => !e);
            }}
            className="text-xs font-bold flex items-center gap-1 cursor-pointer hover:underline"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{editingSticky ? 'Cancel' : 'Edit'}</span>
          </button>
        </div>

        {editingSticky ? (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={stickyDraft}
              onChange={(e) => setStickyDraft(e.target.value)}
              className="flex-1 bg-white/80 dark:bg-black/30 rounded-lg px-3 py-1.5 text-xs outline-none"
            />
            <button
              type="button"
              onClick={handleSaveSticky}
              className="px-3 py-1.5 rounded-lg bg-amber-900 text-white text-xs font-bold cursor-pointer"
            >
              Save
            </button>
          </div>
        ) : (
          <p className="text-xs font-medium leading-relaxed">{stickyNote}</p>
        )}
      </section>

      {/* 3-Icon Theme Switcher */}
      <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-headline text-sm font-bold">Appearance &amp; Theme</h3>
            <p className="text-[11px] opacity-75">
              {mode === 'dark' ? 'Black Dark theme' : mode === 'custom' ? 'Custom palette' : 'Green Light theme'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setThemeMode('light')}
              aria-label="Light green theme"
              className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${
                mode === 'light' ? 'nearby-gradient shadow' : 'bg-black/5 dark:bg-white/10'
              }`}
            >
              <Sun className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setThemeMode('dark')}
              aria-label="Dark black theme"
              className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${
                mode === 'dark' ? 'nearby-gradient shadow' : 'bg-black/5 dark:bg-white/10'
              }`}
            >
              <Moon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setThemeMode('custom', customBg, customAccent)}
              aria-label="Custom color theme"
              className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${
                mode === 'custom' ? 'nearby-gradient shadow' : 'bg-black/5 dark:bg-white/10'
              }`}
            >
              <Palette className="w-4 h-4" />
            </button>
          </div>
        </div>

        {mode === 'custom' && (
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-black/10 dark:border-white/10">
            <label className="flex items-center justify-between bg-black/5 dark:bg-white/10 px-3 py-2 rounded-xl text-xs font-medium">
              <span>Canvas</span>
              <input
                type="color"
                value={customBg}
                onChange={(e) => setThemeMode('custom', e.target.value, customAccent)}
                className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
              />
            </label>
            <label className="flex items-center justify-between bg-black/5 dark:bg-white/10 px-3 py-2 rounded-xl text-xs font-medium">
              <span>Accent</span>
              <input
                type="color"
                value={customAccent}
                onChange={(e) => setThemeMode('custom', customBg, e.target.value)}
                className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
              />
            </label>
          </div>
        )}
      </section>

      {/* Quick Workspace Links */}
      <section className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => navigate('shop', { shopId: ownedShop?.id || 'biz_verma_electronics' })}
          className="nearby-card p-3 rounded-2xl flex items-center gap-2.5 text-left cursor-pointer hover:opacity-95"
        >
          <Store className="w-4 h-4 text-verified-teal dark:text-dark-primary shrink-0" />
          <span className="text-xs font-bold">Business Page</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('shop-manager')}
          className="nearby-card p-3 rounded-2xl flex items-center gap-2.5 text-left cursor-pointer hover:opacity-95"
        >
          <Package className="w-4 h-4 text-verified-teal dark:text-dark-primary shrink-0" />
          <span className="text-xs font-bold">Live Stock &amp; Orders</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('analytics')}
          className="nearby-card p-3 rounded-2xl flex items-center gap-2.5 text-left cursor-pointer hover:opacity-95"
        >
          <BarChart3 className="w-4 h-4 text-verified-teal dark:text-dark-primary shrink-0" />
          <span className="text-xs font-bold">Insights &amp; Boost</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('loyalty')}
          className="nearby-card p-3 rounded-2xl flex items-center gap-2.5 text-left cursor-pointer hover:opacity-95"
        >
          <Ticket className="w-4 h-4 text-verified-teal dark:text-dark-primary shrink-0" />
          <span className="text-xs font-bold">Loyalty Pass</span>
        </button>

        <button
          type="button"
          onClick={() => setShowPinBiz((s) => !s)}
          className="nearby-card p-3 rounded-2xl flex items-center gap-2.5 text-left cursor-pointer hover:opacity-95"
        >
          <MapPin className="w-4 h-4 text-verified-teal dark:text-dark-primary shrink-0" />
          <span className="text-xs font-bold">Pin Business</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('settings')}
          className="nearby-card p-3 rounded-2xl flex items-center gap-2.5 text-left cursor-pointer hover:opacity-95"
        >
          <Settings className="w-4 h-4 text-verified-teal dark:text-dark-primary shrink-0" />
          <span className="text-xs font-bold">Settings &amp; Glass</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('events', { eventsTab: 'discover' })}
          className="nearby-card p-3 rounded-2xl flex items-center gap-2.5 text-left cursor-pointer hover:opacity-95"
        >
          <Calendar className="w-4 h-4 text-verified-teal dark:text-dark-primary shrink-0" />
          <span className="text-xs font-bold">Events &amp; Sales</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('events', { eventsTab: 'my-tickets' })}
          className="nearby-card p-3 rounded-2xl flex items-center gap-2.5 text-left cursor-pointer hover:opacity-95"
        >
          <Flame className="w-4 h-4 text-verified-teal dark:text-dark-primary shrink-0" />
          <span className="text-xs font-bold">My Tickets</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('user-profile')}
          className="nearby-card p-3 rounded-2xl flex items-center gap-2.5 text-left cursor-pointer hover:opacity-95"
        >
          <Users className="w-4 h-4 text-verified-teal dark:text-dark-primary shrink-0" />
          <span className="text-xs font-bold">Community People</span>
        </button>
      </section>

      {/* Expandable Banner Studio */}
      {showBannerStudio && (
        <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3 shadow-md">
          <h3 className="font-headline text-sm font-bold">Banner &amp; DP Studio</h3>
          <div className="grid grid-cols-3 gap-2">
            {BANNER_PRESETS.map((b) => (
              <button
                key={b.url}
                type="button"
                onClick={() => {
                  setBannerPreview(b.url);
                  if (session) PinReelAPI.updateProfile({ banner_url: b.url }).catch(() => {});
                  showToast(`Updated profile banner (${b.label})`);
                }}
                className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  bannerPreview === b.url ? 'nearby-gradient' : 'bg-black/5 dark:bg-white/10'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Expandable Pin Business on Map */}
      {showPinBiz && (
        <form
          onSubmit={handlePinBusiness}
          className="nearby-card rounded-2xl p-4 flex flex-col gap-3 shadow-md"
        >
          <h3 className="font-headline text-sm font-bold">Pin Your Business on Nearby Map</h3>
          <input
            type="text"
            value={bizName}
            onChange={(e) => setBizName(e.target.value)}
            placeholder="Business Name (e.g. Gupta Bakery)"
            className="bg-black/5 dark:bg-white/10 rounded-xl px-3 py-2.5 text-xs outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={bizCat}
              onChange={(e) => setBizCat(e.target.value)}
              className="bg-black/5 dark:bg-white/10 rounded-xl px-3 py-2.5 text-xs outline-none"
            >
              {['Food & Chai', 'Electronics', 'Kirana', 'Clothes', 'Medical', 'Salon'].map((c) => (
                <option key={c} value={c} className="text-black">
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={bizArea}
              onChange={(e) => setBizArea(e.target.value)}
              placeholder="Area / City"
              className="bg-black/5 dark:bg-white/10 rounded-xl px-3 py-2.5 text-xs outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={pinSaving}
            className="nearby-gradient py-2.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            {pinSaving ? 'Listing...' : 'Save & List on Map'}
          </button>
        </form>
      )}

      {/* 5 Profile Category Tabs */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'map', label: 'Map', icon: <MapPin className="w-3.5 h-3.5" /> },
            { id: 'shorts', label: 'Shorts', icon: <Film className="w-3.5 h-3.5" /> },
            { id: 'longvideo', label: 'Long Video', icon: <Video className="w-3.5 h-3.5" /> },
            { id: 'shopping', label: 'Shopping', icon: <ShoppingBag className="w-3.5 h-3.5" /> },
            { id: 'notes', label: 'Notes', icon: <StickyNote className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                activeTab === t.id
                  ? 'bg-white text-brand-navy shadow dark:bg-dark-primary dark:text-dark-on-primary'
                  : 'bg-white/15 text-white'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="nearby-card rounded-2xl p-4">
          {activeTab === 'notes' ? (
            <div className="flex flex-col gap-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  placeholder="Save a quick neighborhood shopping note..."
                  className="flex-1 bg-black/5 dark:bg-white/10 rounded-xl px-3 py-2 text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newNoteText.trim()) return;
                    setNotes((prev) => [
                      { id: String(Date.now()), body: newNoteText.trim(), time: 'Just now' },
                      ...prev,
                    ]);
                    setNewNoteText('');
                  }}
                  className="nearby-gradient px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
              {notes.map((n) => (
                <div key={n.id} className="bg-black/5 dark:bg-white/5 rounded-xl p-3">
                  <p className="text-xs font-medium">{n.body}</p>
                  <span className="font-mono text-[10px] opacity-65 mt-1 block">{n.time}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-headline text-sm font-bold capitalize">
                  {activeTab === 'longvideo' ? 'Long Videos' : activeTab} Collection
                </p>
                <p className="text-xs opacity-75 mt-0.5">
                  Jump directly to live neighborhood content in this category.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  navigate(activeTab === 'map' ? 'explore' : activeTab === 'shopping' ? 'reserve' : 'home')
                }
                className="nearby-gradient px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Open</span>
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
