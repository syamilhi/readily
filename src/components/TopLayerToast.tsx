'use client';

import React, { useEffect, useRef } from 'react';
import { useReadily } from '@/context/ReadilyContext';
import { MaterialIcon } from './MaterialIcon';

/**
 * Renders transient feedback via `popover="manual"` so notices promote into the
 * browser top layer above open `<dialog>` modals (with fixed-position fallback).
 */
export function TopLayerToast() {
  const { notice, dismissNotice } = useReadily();
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const supportsPopover =
      typeof el.showPopover === 'function' &&
      typeof el.hidePopover === 'function';
    if (!supportsPopover) return;

    if (notice) {
      try {
        if (!el.matches(':popover-open')) {
          el.showPopover();
        }
      } catch {
        // Ignore if already open or detached
      }
    } else {
      try {
        if (el.matches(':popover-open')) {
          el.hidePopover();
        }
      } catch {
        // Ignore if already closed
      }
    }
  }, [notice]);

  return (
    <div
      ref={ref}
      popover="manual"
      role="status"
      aria-live="polite"
      className="top-layer-toast"
    >
      {notice ? (
        <div
          className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium ${
            notice.tone === 'error'
              ? 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]'
              : 'border-[var(--ok-border)] bg-[var(--ok-bg)] text-[var(--ok-text)]'
          }`}
        >
          <MaterialIcon
            name={notice.tone === 'error' ? 'error' : 'check_circle'}
            size={16}
          />
          <span>{notice.message}</span>
          <button
            type="button"
            onClick={dismissNotice}
            aria-label="Dismiss notification"
            className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:opacity-75"
          >
            <MaterialIcon name="close" size={13} />
          </button>
        </div>
      ) : null}
    </div>
  );
}

