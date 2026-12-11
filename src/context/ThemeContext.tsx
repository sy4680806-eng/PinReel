import React, { createContext, useContext, useEffect, useState } from 'react';
import type { ThemeMode } from '../types';

export interface ThemeSettings {
  mode: ThemeMode;
  customBg: string;
  customAccent: string;
  glassEnabled: boolean;
  glassAlpha: number;
  glassBlur: number;
}

interface ThemeContextValue extends ThemeSettings {
  setThemeMode: (mode: ThemeMode, bg?: string, accent?: string) => void;
  setGlassSettings: (enabled: boolean, alpha?: number, blur?: number) => void;
}

const DEFAULT_THEME: ThemeSettings = {
  mode: 'light',
  customBg: '#09321E',
  customAccent: '#145A32',
  glassEnabled: true,
  glassAlpha: 0.78,
  glassBlur: 20,
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<ThemeSettings>(() => {
    try {
      const savedTheme = JSON.parse(localStorage.getItem('nearby_theme') || 'null');
      const savedGlass = JSON.parse(localStorage.getItem('nearby_glass') || 'null');
      return {
        mode: savedTheme?.mode || 'light',
        customBg: savedTheme?.bg || '#09321E',
        customAccent: savedTheme?.accent || '#145A32',
        glassEnabled: savedGlass ? savedGlass.enabled !== false : true,
        glassAlpha: typeof savedGlass?.alpha === 'number' ? savedGlass.alpha : 0.78,
        glassBlur: typeof savedGlass?.blur === 'number' ? savedGlass.blur : 20,
      };
    } catch {
      return DEFAULT_THEME;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.mode === 'dark');
    root.classList.toggle('custom-theme', settings.mode === 'custom');
    root.classList.toggle('nearby-liquid-glass', settings.glassEnabled);

    root.style.setProperty('--glass-alpha', String(settings.glassAlpha));
    root.style.setProperty('--glass-blur', `${settings.glassBlur}px`);
    root.style.setProperty('--nearby-custom-bg', settings.mode === 'custom' ? settings.customBg : '');
    root.style.setProperty(
      '--nearby-custom-accent',
      settings.mode === 'custom' ? settings.customAccent : '',
    );

    try {
      localStorage.setItem(
        'nearby_theme',
        JSON.stringify({
          mode: settings.mode,
          bg: settings.customBg,
          accent: settings.customAccent,
        }),
      );
      localStorage.setItem(
        'nearby_glass',
        JSON.stringify({
          enabled: settings.glassEnabled,
          alpha: settings.glassAlpha,
          blur: settings.glassBlur,
        }),
      );
    } catch {
      // ignore storage quota
    }
  }, [settings]);

  const setThemeMode = (mode: ThemeMode, bg?: string, accent?: string) => {
    setSettings((prev) => ({
      ...prev,
      mode,
      customBg: bg ?? prev.customBg,
      customAccent: accent ?? prev.customAccent,
    }));
  };

  const setGlassSettings = (enabled: boolean, alpha?: number, blur?: number) => {
    setSettings((prev) => ({
      ...prev,
      glassEnabled: enabled,
      glassAlpha: alpha ?? prev.glassAlpha,
      glassBlur: blur ?? prev.glassBlur,
    }));
  };

  return (
    <ThemeContext.Provider value={{ ...settings, setThemeMode, setGlassSettings }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
