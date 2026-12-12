import React from 'react';
import {
  Award,
  BarChart3,
  Bell,
  Calendar,
  ChevronLeft,
  Compass,
  Home,
  LogIn,
  MapPin,
  MessageCircle,
  Package,
  PlusSquare,
  Settings,
  Store,
  Ticket,
  User,
  Users,
} from 'lucide-react';
import { APP_LOGO_SRC, useApp } from '../context/AppContext';
import type { ScreenId } from '../types';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallBanner';
import { SafeImage } from './SafeImage';

const SUB_SCREEN_TITLES: Partial<Record<ScreenId, string>> = {
  shop: 'Business Profile',
  'top-rated': 'Top-Rated Stores',
  route: 'Live Route Navigation',
  reserve: 'Quick Reserve & Order',
  loyalty: 'Loyalty Pass & Coupons',
  chat: 'Messages & Offer Alerts',
  'shop-manager': 'Live Stock & Orders',
  analytics: 'Shop Analytics & Boost',
  settings: 'Settings & Privacy',
  'create-profile': 'Complete Your Profile',
  events: 'Events, Sales & Tickets',
  'user-profile': 'Community Profiles',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { screen, navigate, goBack, session, locationLabel, toast, unreadCount } = useApp();

  const isFullscreenAuth = screen === 'login' || screen === 'create-profile' || screen === 'story';
  const isPrimaryTab =
    screen === 'home' || screen === 'explore' || screen === 'create' || screen === 'profile';

  if (isFullscreenAuth) {
    return (
      <div className="min-h-screen w-full relative">
        {children}
        {toast && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl nearby-gradient shadow-xl text-sm font-semibold max-w-sm text-center animate-fade-in">
            {toast}
          </div>
        )}
      </div>
    );
  }

  const desktopNavItems: { id: ScreenId; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Home Feed', icon: <Home className="w-4 h-4" /> },
    { id: 'explore', label: 'Explore Map', icon: <Compass className="w-4 h-4" /> },
    { id: 'events', label: 'Events & Sales', icon: <Calendar className="w-4 h-4" /> },
    { id: 'top-rated', label: 'Top Rated', icon: <Award className="w-4 h-4" /> },
    { id: 'user-profile', label: 'Community', icon: <Users className="w-4 h-4" /> },
    { id: 'create', label: 'Create Post / Reel', icon: <PlusSquare className="w-4 h-4" /> },
    { id: 'chat', label: 'Shop Chat', icon: <MessageCircle className="w-4 h-4" /> },
    { id: 'loyalty', label: 'Loyalty Pass', icon: <Ticket className="w-4 h-4" /> },
    { id: 'shop-manager', label: 'Live Stock & Orders', icon: <Package className="w-4 h-4" /> },
    { id: 'analytics', label: 'Insights & Boost', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile & Switch', icon: <User className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings & Glass', icon: <Settings className="w-4 h-4" /> },
  ];

  const mobileTabs: { id: ScreenId; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-5 h-5" /> },
    { id: 'explore', label: 'Explore', icon: <Compass className="w-5 h-5" /> },
    { id: 'create', label: 'Add', icon: <PlusSquare className="w-5 h-5" /> },
    { id: 'profile', label: 'Profile', icon: <User className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:sticky lg:top-0 lg:h-screen border-r border-white/15 bg-black/15 backdrop-blur-xl px-4 py-5 justify-between z-30">
        <div className="flex flex-col gap-6">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-3 text-left group cursor-pointer"
          >
            <SafeImage
              src={APP_LOGO_SRC}
              alt="Nearby logo"
              className="w-10 h-10 rounded-xl object-cover shadow-md border border-white/25"
            />
            <div>
              <span className="font-display text-xl font-bold tracking-tight text-white block leading-tight">
                Nearby
              </span>
              <span className="text-[11px] text-white/75 flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {locationLabel}
              </span>
            </div>
          </button>

          <nav aria-label="Desktop workspace" className="flex flex-col gap-1">
            {desktopNavItems.map((item) => {
              const active = screen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer text-left ${
                    active
                      ? 'nearby-gradient shadow-md font-semibold'
                      : 'text-white/85 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-white/15 flex flex-col gap-2">
          <PWAInstallButton variant="sidebar" />
          {session ? (
            <button
              type="button"
              onClick={() => navigate('profile')}
              className="flex items-center gap-2.5 p-2 rounded-xl bg-white/10 hover:bg-white/15 transition text-left cursor-pointer"
            >
              <SafeImage
                src={session.profile.avatar_url}
                alt={session.profile.full_name}
                className="w-9 h-9 rounded-full object-cover border border-white/30"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">
                  {session.profile.full_name}
                </p>
                <p className="text-[11px] text-white/75 truncate">
                  {session.user.role === 'merchant' ? 'Business Mode' : 'Personal Mode'}
                </p>
              </div>
              <Store className="w-4 h-4 text-white/70 shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('login')}
              className="w-full nearby-gradient py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In / Register</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Responsive App Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 nearby-header-glass border-b px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {!isPrimaryTab ? (
              <button
                type="button"
                onClick={goBack}
                aria-label="Go back"
                className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('home')}
                className="flex items-center gap-2 lg:hidden cursor-pointer"
              >
                <SafeImage
                  src={APP_LOGO_SRC}
                  alt="Nearby"
                  className="w-8 h-8 rounded-lg object-cover border border-white/25"
                />
              </button>
            )}

            <div className="min-w-0">
              <h1 className="font-headline text-lg font-bold text-white tracking-tight truncate">
                {SUB_SCREEN_TITLES[screen] || 'Nearby'}
              </h1>
              {isPrimaryTab && (
                <button
                  type="button"
                  onClick={() => navigate('explore')}
                  className="flex items-center gap-1 text-xs text-white/80 hover:text-white truncate cursor-pointer"
                >
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="truncate">{locationLabel}</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="header" />
            <button
              type="button"
              onClick={() => navigate('events', { eventsTab: 'discover' })}
              aria-label="Events and Big Sales"
              className="w-10 h-10 sm:w-auto sm:px-3 sm:py-1.5 rounded-full sm:rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Calendar className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">Events</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('top-rated')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition cursor-pointer"
            >
              <Award className="w-3.5 h-3.5" />
              <span>Top Rated</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('chat')}
              aria-label="Notifications and Shop Chat"
              className="relative w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-dark-primary text-dark-on-primary text-[10px] font-bold font-mono flex items-center justify-center font-tabular">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('settings')}
              aria-label="Settings"
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Main Content Canvas */}
        <main className="flex-1 w-full max-w-4xl mx-auto px-3 sm:px-6 py-4 pb-28 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 nearby-nav-glass border-t px-4 pt-2 pb-2"
      >
        <div className="max-w-md mx-auto grid grid-cols-4 items-center">
          {mobileTabs.map((tab) => {
            const active = screen === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigate(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 min-h-[44px] rounded-xl transition cursor-pointer ${
                  active
                    ? 'text-light-primary dark:text-dark-primary font-semibold'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {tab.icon}
                <span className="text-[11px] font-label">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />

      {/* Global Feedback Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl nearby-gradient shadow-xl text-xs sm:text-sm font-semibold max-w-sm text-center"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
