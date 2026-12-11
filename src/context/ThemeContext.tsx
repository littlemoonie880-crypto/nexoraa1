import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AccentTheme, ThemeMode } from '../types/models.ts';

interface ThemeContextValue {
  themeMode: ThemeMode;
  resolvedTheme: 'dark' | 'light';
  accentTheme: AccentTheme;
  compactMode: boolean;
  reducedMotion: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  setAccentTheme: (accent: AccentTheme) => void;
  setCompactMode: (compact: boolean) => void;
  setReducedMotion: (reduced: boolean) => void;
  applyAppearance: (prefs: {
    themeMode?: ThemeMode;
    accentTheme?: AccentTheme;
    compactMode?: boolean;
    reducedMotion?: boolean;
  }) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const readStored = <T extends string>(key: string, valid: readonly T[], fallback: T): T => {
  if (typeof window === 'undefined') return fallback;
  const val = window.localStorage.getItem(key) as T | null;
  return val && valid.includes(val) ? val : fallback;
};

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() =>
    readStored('nexora_theme_mode', ['dark', 'light', 'system'] as const, 'dark'),
  );
  const [accentTheme, setAccentThemeState] = useState<AccentTheme>(() =>
    readStored('nexora_accent_theme', ['purple', 'blue', 'pink', 'emerald'] as const, 'purple'),
  );
  const [compactMode, setCompactModeState] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.localStorage.getItem('nexora_compact') === 'true' : false,
  );
  const [reducedMotion, setReducedMotionState] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.localStorage.getItem('nexora_reduced_motion') === 'true' : false,
  );
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true,
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemDark(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: 'dark' | 'light' =
    themeMode === 'system' ? (systemDark ? 'dark' : 'light') : themeMode;

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', resolvedTheme);
    root.setAttribute('data-accent', accentTheme);
    root.setAttribute('data-compact', compactMode ? 'true' : 'false');
    root.setAttribute('data-reduced-motion', reducedMotion ? 'true' : 'false');

    if (typeof window !== 'undefined') {
      window.localStorage.setItem('nexora_theme_mode', themeMode);
      window.localStorage.setItem('nexora_accent_theme', accentTheme);
      window.localStorage.setItem('nexora_compact', String(compactMode));
      window.localStorage.setItem('nexora_reduced_motion', String(reducedMotion));
    }
  }, [themeMode, resolvedTheme, accentTheme, compactMode, reducedMotion]);

  const applyAppearance = useCallback(
    (prefs: {
      themeMode?: ThemeMode;
      accentTheme?: AccentTheme;
      compactMode?: boolean;
      reducedMotion?: boolean;
    }) => {
      if (prefs.themeMode) setThemeModeState(prefs.themeMode);
      if (prefs.accentTheme) setAccentThemeState(prefs.accentTheme);
      if (typeof prefs.compactMode === 'boolean') setCompactModeState(prefs.compactMode);
      if (typeof prefs.reducedMotion === 'boolean') setReducedMotionState(prefs.reducedMotion);
    },
    [],
  );

  return (
    <ThemeContext.Provider
      value={{
        themeMode,
        resolvedTheme,
        accentTheme,
        compactMode,
        reducedMotion,
        setThemeMode: setThemeModeState,
        setAccentTheme: setAccentThemeState,
        setCompactMode: setCompactModeState,
        setReducedMotion: setReducedMotionState,
        applyAppearance,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
