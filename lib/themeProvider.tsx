'use client';

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';

type Theme = 'dark' | 'light' | 'colorblind';

interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'light',
  setTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('algos-theme') as Theme | null;
    if (saved && ['dark', 'light', 'colorblind'].includes(saved)) {
      setThemeState(saved);
    }
    setMounted(true);
  }, []);

  const setTheme = useCallback((t: Theme) => {
    const root = document.documentElement;
    root.setAttribute('data-theme-switching', '');
    requestAnimationFrame(() => {
      root.setAttribute('data-theme', t);
      localStorage.setItem('algos-theme', t);
      setThemeState(t);
      setTimeout(() => {
        root.removeAttribute('data-theme-switching');
      }, 300);
    });
  }, []);

  if (!mounted) {
    return <>{children}</>;
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export type { Theme };
