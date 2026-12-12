import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { PinReelAPI } from '../lib/api';
import { ASSETS } from '../lib/assets';
import type { AuthSessionResponse, ScreenId } from '../types';

export const APP_LOGO_SRC = ASSETS.logo;

interface NavParams {
  shopId?: string;
  productId?: string;
  storyId?: string;
  conversationId?: string;
  createFormat?: 'short' | 'long' | 'story' | 'post';
  eventsTab?: 'discover' | 'deals' | 'my-tickets' | 'organizer';
  userId?: string;
  initialMessage?: string;
}

interface AppContextValue {
  screen: ScreenId;
  navParams: NavParams;
  navigate: (next: ScreenId, params?: NavParams) => void;
  goBack: () => void;
  session: AuthSessionResponse | null;
  authLoading: boolean;
  refreshSession: () => Promise<AuthSessionResponse | null>;
  setSessionData: (data: AuthSessionResponse | null) => void;
  switchDemoRole: (role: 'personal' | 'merchant') => Promise<void>;
  logout: () => Promise<void>;
  activeShopId: string;
  setActiveShopId: (id: string) => void;
  locationLabel: string;
  setLocationLabel: (loc: string) => void;
  radiusKm: string;
  setRadiusKm: (r: string) => void;
  toast: string | null;
  showToast: (msg: string) => void;
  unreadCount: number;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [screen, setScreen] = useState<ScreenId>('home');
  const [history, setHistory] = useState<{ screen: ScreenId; params: NavParams }[]>([]);
  const [navParams, setNavParams] = useState<NavParams>({ shopId: 'biz_verma_electronics' });
  const [session, setSession] = useState<AuthSessionResponse | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeShopId, setActiveShopId] = useState('biz_verma_electronics');
  const [locationLabel, setLocationLabel] = useState('Lajpat Nagar, Delhi');
  const [radiusKm, setRadiusKm] = useState('5');
  const [toast, setToast] = useState<string | null>(null);
  const [unreadCount] = useState(3);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const refreshSession = useCallback(async () => {
    try {
      const me = await PinReelAPI.getMe();
      setSession(me);
      if (me.shops?.[0]?.id) {
        setActiveShopId(me.shops[0].id);
      }
      return me;
    } catch {
      setSession(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const loggedOut = localStorage.getItem('nearby_logged_out') === '1';
        if (loggedOut) {
          if (mounted) setScreen('login');
          return;
        }
        try {
          const me = await PinReelAPI.getMe();
          if (mounted) setSession(me);
        } catch {
          const demo = await PinReelAPI.demoLogin('personal');
          if (mounted) setSession(demo);
        }
      } catch {
        // remain guest
      } finally {
        if (mounted) setAuthLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const navigate = useCallback(
    (next: ScreenId, params: NavParams = {}) => {
      setHistory((prev) => [...prev.slice(-15), { screen, params: navParams }]);
      if (params.shopId) {
        setActiveShopId(params.shopId);
      }
      setNavParams((prev) => ({ ...prev, ...params }));
      setScreen(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [screen, navParams],
  );

  const goBack = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) {
        setScreen('explore');
        return prev;
      }
      const last = prev[prev.length - 1];
      setScreen(last.screen);
      setNavParams(last.params);
      return prev.slice(0, -1);
    });
  }, []);

  const switchDemoRole = useCallback(
    async (role: 'personal' | 'merchant') => {
      try {
        localStorage.removeItem('nearby_logged_out');
      } catch {
        // ignore
      }
      const res = await PinReelAPI.demoLogin(role);
      setSession(res);
      if (res.shops?.[0]?.id) {
        setActiveShopId(res.shops[0].id);
      }
      showToast(
        role === 'merchant'
          ? `Switched to Business: ${res.shops?.[0]?.shop_name || res.profile.full_name}`
          : `Switched to Personal: ${res.profile.full_name}`,
      );
    },
    [showToast],
  );

  const logout = useCallback(async () => {
    try {
      await PinReelAPI.logout();
    } catch {
      // ignore
    }
    try {
      localStorage.setItem('nearby_logged_out', '1');
    } catch {
      // ignore
    }
    setSession(null);
    setHistory([]);
    setScreen('login');
  }, []);

  return (
    <AppContext.Provider
      value={{
        screen,
        navParams,
        navigate,
        goBack,
        session,
        authLoading,
        refreshSession,
        setSessionData: setSession,
        switchDemoRole,
        logout,
        activeShopId,
        setActiveShopId,
        locationLabel,
        setLocationLabel,
        radiusKm,
        setRadiusKm,
        toast,
        showToast,
        unreadCount,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
