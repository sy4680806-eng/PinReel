import React, { useState } from 'react';
import {
  Bell,
  ChevronRight,
  Globe,
  HelpCircle,
  Lock,
  LogOut,
  MapPin,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { PinReelAPI } from '../lib/api';
import { ASSETS } from '../lib/assets';
import { PWAInstallSettingsCard } from '../components/PWAInstallBanner';
import { SafeImage } from '../components/SafeImage';

const GLASS_PRESETS = [
  { label: 'Soft', alpha: 0.86, blur: 12 },
  { label: 'Liquid', alpha: 0.72, blur: 20 },
  { label: 'Ultra Clear', alpha: 0.52, blur: 28 },
];

export function SettingsPrivacyScreen() {
  const { session, navigate, logout, showToast } = useApp();
  const { mode, glassEnabled, glassAlpha, glassBlur, setThemeMode, setGlassSettings } = useTheme();

  const [language, setLanguage] = useState(session?.profile.language || 'English (India)');
  const [offerAlerts, setOfferAlerts] = useState(true);
  const [liveGps, setLiveGps] = useState(true);
  const [privateAccount, setPrivateAccount] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleDeleteAccount = async () => {
    try {
      await PinReelAPI.deleteAccount();
    } catch {
      // ignore
    }
    await logout();
    showToast('Account removed.');
  };

  return (
    <div className="flex flex-col gap-4">
      <PWAInstallSettingsCard />

      {/* User Identity Card */}
      <section className="nearby-card rounded-2xl p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <SafeImage
            src={session?.profile.avatar_url || ASSETS.logo}
            alt="User avatar"
            className="w-12 h-12 rounded-full object-cover shrink-0"
          />
          <div className="min-w-0">
            <h2 className="font-headline text-sm font-bold truncate">
              {session?.profile.full_name || 'Guest Explorer'}
            </h2>
            <p className="text-xs opacity-75 truncate">
              @{session?.profile.handle || 'guest'} ·{' '}
              {session?.user.role === 'merchant' ? 'Business Account' : 'Personal Account'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('profile')}
          className="px-3.5 py-2 rounded-xl nearby-gradient text-xs font-bold shrink-0 cursor-pointer"
        >
          Edit
        </button>
      </section>

      {/* Theme Preview Cards */}
      <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-headline text-sm font-bold">App Theme</h3>
            <p className="text-[11px] opacity-75">Switch between Green Forest &amp; Black Dark</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={mode === 'dark'}
            aria-label="Toggle Black Theme"
            onClick={() => setThemeMode(mode === 'dark' ? 'light' : 'dark')}
            className={`w-12 h-7 rounded-full p-1 transition flex items-center cursor-pointer ${
              mode === 'dark'
                ? 'justify-end nearby-gradient'
                : 'justify-start bg-black/20 dark:bg-white/20'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setThemeMode('light')}
            className={`p-3 rounded-xl text-left border-2 cursor-pointer transition ${
              mode === 'light'
                ? 'border-light-primary bg-emerald-900 text-white'
                : 'border-transparent bg-emerald-950/90 text-white/85'
            }`}
          >
            <div className="h-8 rounded-lg bg-[#F2F5F2] mb-2 border border-white/20" />
            <p className="text-xs font-bold">Green Theme</p>
            <p className="text-[10px] opacity-80">Forest canvas + ivory cards</p>
          </button>

          <button
            type="button"
            onClick={() => setThemeMode('dark')}
            className={`p-3 rounded-xl text-left border-2 cursor-pointer transition ${
              mode === 'dark'
                ? 'border-dark-primary bg-[#141414] text-white'
                : 'border-transparent bg-[#141414]/90 text-white/85'
            }`}
          >
            <div className="h-8 rounded-lg bg-[#2A2A2A] mb-2 border border-white/10" />
            <p className="text-xs font-bold">Black Theme</p>
            <p className="text-[10px] opacity-80">True dark + mint neon</p>
          </button>
        </div>
      </section>

      {/* Liquid Glass Transparent Controls */}
      <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-headline text-sm font-bold flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-verified-teal dark:text-dark-primary" />
              <span>Liquid Glass Transparent</span>
            </h3>
            <p className="text-[11px] opacity-75 font-tabular">
              {glassEnabled
                ? `Active · ${Math.round(glassAlpha * 100)}% opacity · ${glassBlur}px blur`
                : 'Solid surface cards'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={glassEnabled}
            aria-label="Toggle Liquid Glass"
            onClick={() => setGlassSettings(!glassEnabled, glassAlpha, glassBlur)}
            className={`w-12 h-7 rounded-full p-1 transition flex items-center cursor-pointer ${
              glassEnabled
                ? 'justify-end nearby-gradient'
                : 'justify-start bg-black/20 dark:bg-white/20'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {GLASS_PRESETS.map((pr) => {
            const active = glassEnabled && Math.abs(glassAlpha - pr.alpha) < 0.05;
            return (
              <button
                key={pr.label}
                type="button"
                onClick={() => setGlassSettings(true, pr.alpha, pr.blur)}
                className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  active ? 'nearby-gradient shadow-sm' : 'bg-black/5 dark:bg-white/10'
                }`}
              >
                {pr.label}
              </button>
            );
          })}
        </div>

        <label className="flex flex-col gap-1.5">
          <div className="flex justify-between text-xs font-medium font-tabular">
            <span>Glass Opacity</span>
            <span className="font-mono font-bold">{Math.round(glassAlpha * 100)}%</span>
          </div>
          <input
            type="range"
            min={35}
            max={95}
            value={Math.round(glassAlpha * 100)}
            onChange={(e) => setGlassSettings(true, Number(e.target.value) / 100, glassBlur)}
            className="w-full accent-light-primary dark:accent-dark-primary cursor-pointer"
          />
        </label>

        {/* Live Glass Preview */}
        <div className="relative h-16 rounded-xl overflow-hidden bg-gradient-to-r from-emerald-800 via-teal-600 to-lime-500 p-2.5 flex items-center justify-center">
          <div
            style={{
              backgroundColor: `rgba(242, 245, 242, ${glassEnabled ? glassAlpha : 0.96})`,
              backdropFilter: glassEnabled ? `blur(${glassBlur}px)` : 'none',
            }}
            className="w-full h-full rounded-lg px-3 flex items-center justify-between text-light-on-surface border border-white/40"
          >
            <span className="text-xs font-bold">Live Glass Card Preview</span>
            <span className="font-mono text-[11px] font-bold font-tabular">
              {Math.round(glassAlpha * 100)}%
            </span>
          </div>
        </div>
      </section>

      {/* Language, Alerts & Location */}
      <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold flex items-center gap-2">
            <Globe className="w-4 h-4 opacity-75" />
            <span>App Language</span>
          </span>
          <select
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              showToast(`Language set to ${e.target.value}`);
            }}
            className="bg-black/5 dark:bg-white/10 rounded-lg px-2.5 py-1.5 text-xs font-semibold outline-none"
          >
            <option className="text-black">English (India)</option>
            <option className="text-black">हिन्दी (Hindi)</option>
            <option className="text-black">मराठी (Marathi)</option>
            <option className="text-black">தமிழ் (Tamil)</option>
          </select>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10">
          <span className="text-xs font-semibold flex items-center gap-2">
            <Bell className="w-4 h-4 opacity-75" />
            <span>Nearby Offer Alerts</span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={offerAlerts}
            onClick={() => setOfferAlerts((v) => !v)}
            className={`w-11 h-6 rounded-full p-0.5 transition flex items-center cursor-pointer ${
              offerAlerts ? 'justify-end nearby-gradient' : 'justify-start bg-black/20 dark:bg-white/20'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow" />
          </button>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10">
          <span className="text-xs font-semibold flex items-center gap-2">
            <MapPin className="w-4 h-4 opacity-75" />
            <span>Live GPS Location</span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={liveGps}
            onClick={() => setLiveGps((v) => !v)}
            className={`w-11 h-6 rounded-full p-0.5 transition flex items-center cursor-pointer ${
              liveGps ? 'justify-end nearby-gradient' : 'justify-start bg-black/20 dark:bg-white/20'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow" />
          </button>
        </div>
      </section>

      {/* Privacy & Safety */}
      <section className="nearby-card rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => {
            setPrivateAccount((p) => !p);
            showToast(privateAccount ? 'Account set to Public' : 'Account set to Private');
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 opacity-75" />
            <span>Account Privacy ({privateAccount ? 'Private' : 'Public'})</span>
          </span>
          <ChevronRight className="w-4 h-4 opacity-50" />
        </button>

        <button
          type="button"
          onClick={() => showToast('0 blocked accounts')}
          className="w-full px-4 py-3.5 border-t border-black/10 dark:border-white/10 flex items-center justify-between text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 opacity-75" />
            <span>Blocked Accounts</span>
          </span>
          <ChevronRight className="w-4 h-4 opacity-50" />
        </button>

        <button
          type="button"
          onClick={() => showToast('Nearby Support: support@nearby.local')}
          className="w-full px-4 py-3.5 border-t border-black/10 dark:border-white/10 flex items-center justify-between text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <HelpCircle className="w-4 h-4 opacity-75" />
            <span>Help &amp; Support</span>
          </span>
          <ChevronRight className="w-4 h-4 opacity-50" />
        </button>
      </section>

      {/* Log Out & Delete Account */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={logout}
          className="nearby-card py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer hover:opacity-90"
        >
          <LogOut className="w-4 h-4" />
          <span>Log Out</span>
        </button>

        <button
          type="button"
          onClick={() => setConfirmDelete((c) => !c)}
          className="bg-rose-600 text-white py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          <span>Delete Account</span>
        </button>
      </div>

      {confirmDelete && (
        <div className="nearby-card rounded-2xl p-4 border border-rose-500/40 flex items-center justify-between gap-3">
          <p className="text-xs font-medium">Permanently delete your Nearby session and profile?</p>
          <button
            type="button"
            onClick={handleDeleteAccount}
            className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            Confirm Delete
          </button>
        </div>
      )}
    </div>
  );
}
