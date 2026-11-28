'use client';

import React, { useEffect, useState } from 'react';
import { MaterialIcon } from './MaterialIcon';

const THEME_STORAGE_KEY = 'readily_theme';

export function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const current =
      document.documentElement.getAttribute('data-theme') === 'dark'
        ? 'dark'
        : 'light';
    setTheme(current);
  }, []);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
      className="g-btn-secondary h-9 w-9 p-0 text-[var(--text-secondary)]"
    >
      <MaterialIcon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} size={18} />
    </button>
  );
}

