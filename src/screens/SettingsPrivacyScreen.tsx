import React, { useEffect, useState } from 'react';
import {
  Bell,
  Download,
  Eye,
  Globe,
  HelpCircle,
  KeyRound,
  Laptop,
  LogOut,
  MapPin,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { PinReelAPI } from '../lib/api';
import { ASSETS } from '../lib/assets';
import { PWAInstallSettingsCard } from '../components/PWAInstallBanner';
import { SafeImage } from '../components/SafeImage';
import type { SecuritySession, UserPrivacySettings } from '../types';

const GLASS_PRESETS = [
  { label: 'Soft', alpha: 0.86, blur: 12 },
  { label: 'Liquid', alpha: 0.72, blur: 20 },
  { label: 'Ultra Clear', alpha: 0.52, blur: 28 },
];

const DEFAULT_PRIVACY: UserPrivacySettings = {
  show_phone: false,
  show_email: false,
  show_city: true,
  show_online_status: true,
  allow_profile_search: true,
  show_saved_collections: false,
  notif_orders: true,
  notif_offers: true,
  notif_events: true,
  notif_chat: true,
};

export function SettingsPrivacyScreen() {
  const { session, navigate, logout, showToast } = useApp();
  const { mode, glassEnabled, glassAlpha, glassBlur, setThemeMode, setGlassSettings } = useTheme();

  const [settingsSearch, setSettingsSearch] = useState('');
  const [language, setLanguage] = useState(session?.profile.language || 'English (India)');
  const [liveGps, setLiveGps] = useState(true);
  const [privateAccount, setPrivateAccount] = useState(false);
  const [privacy, setPrivacy] = useState<UserPrivacySettings>(DEFAULT_PRIVACY);
  const [sessions, setSessions] = useState<SecuritySession[]>([]);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    PinReelAPI.getPrivacySettings()
      .then((res) => setPrivacy(res.settings))
      .catch(() => {});
    PinReelAPI.listSecuritySessions()
      .then((res) => setSessions(res.sessions))
      .catch(() => {});
  }, []);

  const togglePrivacyField = async (key: keyof UserPrivacySettings, label: string) => {
    const nextVal = !privacy[key];
    setPrivacy((prev) => ({ ...prev, [key]: nextVal }));
    try {
      const res = await PinReelAPI.updatePrivacySettings({ [key]: nextVal });
      setPrivacy(res.settings);
      showToast(`${label} ${nextVal ? 'enabled' : 'disabled'}`);
    } catch (err) {
      setPrivacy((prev) => ({ ...prev, [key]: !nextVal }));
      showToast((err as Error).message || 'Could not update setting');
    }
  };

  const handleLogoutOthers = async () => {
    try {
      const res = await PinReelAPI.logoutAllSessions();
      setSessions(res.sessions);
      showToast('Signed out from all other devices');
    } catch (err) {
      showToast((err as Error).message || 'Could not revoke sessions');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.trim().length < 6) {
      showToast('Password must be at least 6 characters');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await PinReelAPI.changePassword(newPassword.trim());
      setNewPassword('');
      setShowPasswordForm(false);
      showToast(res.message || 'Password updated cleanly');
    } catch (err) {
      showToast((err as Error).message || 'Could not update password');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleExportData = async () => {
    setExportingData(true);
    try {
      const data = await PinReelAPI.exportMyData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `nearby-data-${session?.profile.handle || 'guest'}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Downloaded your personal JSON archive');
    } catch (err) {
      showToast((err as Error).message || 'Could not export data');
    } finally {
      setExportingData(false);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await PinReelAPI.deleteAccount();
    } catch {
      // ignore
    }
    await logout();
    showToast('Account removed.');
  };

  const q = settingsSearch.trim().toLowerCase();
  const matches = (keywords: string) => !q || keywords.toLowerCase().includes(q);

  return (
    <div className="flex flex-col gap-4">
      <PWAInstallSettingsCard />

      {/* Search Settings */}
      <div className="nearby-card rounded-2xl px-3.5 py-2 flex items-center gap-2.5">
        <Search className="w-4 h-4 opacity-65 shrink-0" />
        <input
          type="text"
          value={settingsSearch}
          onChange={(e) => setSettingsSearch(e.target.value)}
          placeholder="Search settings (theme, privacy, alerts, password, export)..."
          aria-label="Search settings"
          className="flex-1 min-h-[40px] bg-transparent text-xs outline-none"
        />
      </div>

      {/* User Identity Card */}
      {matches('profile identity account edit') && (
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
            className="px-3.5 min-h-[40px] rounded-xl nearby-gradient text-xs font-bold shrink-0 cursor-pointer"
          >
            Edit
          </button>
        </section>
      )}

      {/* Theme Preview Cards */}
      {matches('theme appearance green black dark light') && (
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
      )}

      {/* Liquid Glass Transparent Controls */}
      {matches('liquid glass transparent opacity blur') && (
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
                  className={`min-h-[40px] py-2 rounded-xl text-xs font-bold cursor-pointer ${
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
      )}

      {/* Language & Live GPS */}
      {matches('language gps location hindi tamil marathi') && (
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
              className="bg-black/5 dark:bg-white/10 rounded-lg px-2.5 py-2 text-xs font-semibold outline-none"
            >
              <option className="text-black">English (India)</option>
              <option className="text-black">हिन्दी (Hindi)</option>
              <option className="text-black">मराठी (Marathi)</option>
              <option className="text-black">தமிழ் (Tamil)</option>
            </select>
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
              aria-label="Live GPS Location"
              onClick={() => setLiveGps((v) => !v)}
              className={`w-11 h-6 rounded-full p-0.5 transition flex items-center cursor-pointer ${
                liveGps ? 'justify-end nearby-gradient' : 'justify-start bg-black/20 dark:bg-white/20'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow" />
            </button>
          </div>
        </section>
      )}

      {/* Profile Visibility & Privacy Controls */}
      {matches('privacy visibility phone email city online status search saved collections') && (
        <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-verified-teal dark:text-dark-primary" />
            <h3 className="font-headline text-sm font-bold">Profile Visibility &amp; Privacy</h3>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium">Private Account (approve follow requests)</span>
            <button
              type="button"
              role="switch"
              aria-checked={privateAccount}
              aria-label="Private Account"
              onClick={() => {
                const next = !privateAccount;
                setPrivateAccount(next);
                showToast(next ? 'Account set to Private' : 'Account set to Public');
              }}
              className={`w-11 h-6 rounded-full p-0.5 transition flex items-center shrink-0 cursor-pointer ${
                privateAccount
                  ? 'justify-end nearby-gradient'
                  : 'justify-start bg-black/20 dark:bg-white/20'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow" />
            </button>
          </div>

          {[
            { key: 'show_city', label: 'Show Neighbourhood & City' },
            { key: 'show_online_status', label: 'Show Online Activity Status' },
            { key: 'allow_profile_search', label: 'Allow People to Find Me by Handle' },
            { key: 'show_saved_collections', label: 'Public Saved Collections Tab' },
            { key: 'show_phone', label: 'Display Phone Number on Profile' },
            { key: 'show_email', label: 'Display Email on Profile' },
          ].map((item) => {
            const checked = privacy[item.key as keyof UserPrivacySettings];
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-3 pt-2.5 border-t border-black/10 dark:border-white/10"
              >
                <span className="text-xs font-medium">{item.label}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={checked}
                  aria-label={item.label}
                  onClick={() =>
                    togglePrivacyField(item.key as keyof UserPrivacySettings, item.label)
                  }
                  className={`w-11 h-6 rounded-full p-0.5 transition flex items-center shrink-0 cursor-pointer ${
                    checked
                      ? 'justify-end nearby-gradient'
                      : 'justify-start bg-black/20 dark:bg-white/20'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow" />
                </button>
              </div>
            );
          })}
        </section>
      )}

      {/* Persistent Notification Preferences */}
      {matches('notifications alerts orders offers events chat') && (
        <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-verified-teal dark:text-dark-primary" />
            <h3 className="font-headline text-sm font-bold">Notification Preferences</h3>
          </div>

          {[
            { key: 'notif_orders', label: 'Order & Pickup Status Updates' },
            { key: 'notif_offers', label: 'Nearby Flash Sales & Price Drops' },
            { key: 'notif_events', label: 'Local Event Reminders & Tickets' },
            { key: 'notif_chat', label: 'Direct Shop & Community Messages' },
          ].map((item, idx) => {
            const checked = privacy[item.key as keyof UserPrivacySettings];
            return (
              <div
                key={item.key}
                className={`flex items-center justify-between gap-3 ${
                  idx > 0 ? 'pt-2.5 border-t border-black/10 dark:border-white/10' : ''
                }`}
              >
                <span className="text-xs font-medium">{item.label}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={checked}
                  aria-label={item.label}
                  onClick={() =>
                    togglePrivacyField(item.key as keyof UserPrivacySettings, item.label)
                  }
                  className={`w-11 h-6 rounded-full p-0.5 transition flex items-center shrink-0 cursor-pointer ${
                    checked
                      ? 'justify-end nearby-gradient'
                      : 'justify-start bg-black/20 dark:bg-white/20'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow" />
                </button>
              </div>
            );
          })}
        </section>
      )}

      {/* Security, Sessions, Password & Data Export */}
      {matches('security sessions password download export data blocked help support') && (
        <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <h3 className="font-headline text-sm font-bold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-verified-teal dark:text-dark-primary" />
              <span>Security, Sessions &amp; Data</span>
            </h3>
            {sessions.length > 1 && (
              <button
                type="button"
                onClick={handleLogoutOthers}
                className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                Logout Other Devices
              </button>
            )}
          </div>

          <div className="flex flex-col gap-2">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="bg-black/5 dark:bg-white/5 rounded-xl px-3 py-2.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Laptop className="w-4 h-4 opacity-75 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{s.device}</p>
                    <p className="text-[11px] opacity-70 truncate">
                      {s.location} · {s.last_active}
                    </p>
                  </div>
                </div>
                {s.current && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold shrink-0">
                    This Device
                  </span>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setShowPasswordForm((p) => !p)}
              className="min-h-[44px] bg-black/5 dark:bg-white/10 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>{showPasswordForm ? 'Cancel Password Change' : 'Change Password'}</span>
            </button>

            <button
              type="button"
              disabled={exportingData}
              onClick={handleExportData}
              className="min-h-[44px] bg-black/5 dark:bg-white/10 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{exportingData ? 'Preparing JSON...' : 'Download My Data'}</span>
            </button>
          </div>

          {showPasswordForm && (
            <form onSubmit={handleChangePassword} className="flex items-center gap-2 pt-1">
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 6 chars)"
                aria-label="New password"
                className="flex-1 min-h-[44px] bg-black/5 dark:bg-white/10 rounded-xl px-3 text-xs outline-none"
              />
              <button
                type="submit"
                disabled={savingPassword}
                className="nearby-gradient min-h-[44px] px-4 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {savingPassword ? 'Saving...' : 'Update'}
              </button>
            </form>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/10 dark:border-white/10 text-xs">
            <button
              type="button"
              onClick={() => navigate('user-profile')}
              className="flex items-center gap-1.5 font-semibold opacity-80 hover:opacity-100 cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Manage Blocked / Restricted Profiles</span>
            </button>
            <button
              type="button"
              onClick={() => showToast('Support: support@nearby.local')}
              className="flex items-center gap-1.5 font-semibold opacity-80 hover:opacity-100 cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Help</span>
            </button>
          </div>
        </section>
      )}

      {/* Log Out & Delete Account */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={logout}
          className="nearby-card min-h-[48px] py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer hover:opacity-90"
        >
          <LogOut className="w-4 h-4" />
          <span>Log Out</span>
        </button>

        <button
          type="button"
          onClick={() => setConfirmDelete((c) => !c)}
          className="bg-rose-600 text-white min-h-[48px] py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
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
            className="px-3.5 min-h-[40px] rounded-xl bg-rose-600 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            Confirm Delete
          </button>
        </div>
      )}
    </div>
  );
}
