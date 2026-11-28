'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { MaterialIcon } from './MaterialIcon';

type Scheme = 'light' | 'dark';

const STORAGE_KEY = 'color-scheme';

function getSystemScheme(): Scheme {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function getRenderedScheme(): Scheme {
  if (typeof window === 'undefined') return 'light';
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // Ignore storage block
  }
  return getSystemScheme();
}

function applyScheme(storedOverride: Scheme | null) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', storedOverride ?? 'light dark');
  }
  if (storedOverride) {
    document.documentElement.setAttribute('data-theme', storedOverride);
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
}

export function ThemeToggle() {
  const [rendered, setRendered] = useState<Scheme>('light');

  useEffect(() => {
    setRendered(getRenderedScheme());

    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = () => {
      // Never delete a stored override when OS switches; only update icon if following system
      setRendered(getRenderedScheme());
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        const next =
          e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : null;
        applyScheme(next);
        setRendered(getRenderedScheme());
      }
    };

    mql.addEventListener('change', onSystemChange);
    window.addEventListener('storage', onStorage);
    return () => {
      mql.removeEventListener('change', onSystemChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const handleToggle = useCallback(() => {
    const currentRendered = getRenderedScheme();
    const target: Scheme = currentRendered === 'dark' ? 'light' : 'dark';
    const system = getSystemScheme();

    try {
      if (target === system) {
        window.localStorage.removeItem(STORAGE_KEY);
        applyScheme(null);
      } else {
        window.localStorage.setItem(STORAGE_KEY, target);
        applyScheme(target);
      }
    } catch {
      applyScheme(target);
    }
    setRendered(target);
  }, []);

  const nextLabel =
    rendered === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={nextLabel}
      className="g-btn-secondary h-9 w-9 p-0"
    >
      <MaterialIcon
        name={rendered === 'dark' ? 'light_mode' : 'dark_mode'}
        size={18}
      />
    </button>
  );
}
