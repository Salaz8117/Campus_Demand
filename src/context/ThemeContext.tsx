import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export type EditorialTheme = 'dark' | 'light';

interface WipeState {
  id: number;
  x: number;
  y: number;
  color: string;
}

interface ThemeContextValue {
  theme: EditorialTheme;
  toggleTheme: (origin?: { x: number; y: number }) => void;
}

const THEME_STORAGE_KEY = 'cml_editorial_theme_v1';

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readInitialTheme(): EditorialTheme {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage failures
  }
  return 'dark';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<EditorialTheme>(readInitialTheme);
  const [wipe, setWipe] = useState<WipeState | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  const toggleTheme = useCallback(
    (origin?: { x: number; y: number }) => {
      const next: EditorialTheme = theme === 'dark' ? 'light' : 'dark';
      const x = origin?.x ?? window.innerWidth - 96;
      const y = origin?.y ?? 32;
      const color = next === 'light' ? '#FAF8F3' : '#0B0A09';
      const id = Date.now();

      // Radial ink-spread wipe expanding directly from the clicked toggle coordinates
      setWipe({ id, x, y, color });
      window.setTimeout(() => {
        setTheme(next);
      }, 240);
      window.setTimeout(() => {
        setWipe((prev) => (prev?.id === id ? null : prev));
      }, 700);
    },
    [theme]
  );

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
      <AnimatePresence>
        {wipe && (
          <motion.div
            key={wipe.id}
            aria-hidden="true"
            initial={{ clipPath: `circle(0px at ${wipe.x}px ${wipe.y}px)`, opacity: 0.96 }}
            animate={{ clipPath: `circle(165vmax at ${wipe.x}px ${wipe.y}px)`, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              clipPath: { duration: 0.52, ease: [0.22, 1, 0.36, 1] },
              opacity: { duration: 0.24, ease: 'easeOut' },
            }}
            style={{ backgroundColor: wipe.color }}
            className="pointer-events-none fixed inset-0 z-[100]"
          />
        )}
      </AnimatePresence>
    </ThemeContext.Provider>
  );
}

export function useEditorialTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useEditorialTheme must be used inside ThemeProvider');
  return ctx;
}
