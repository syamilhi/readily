'use client';

import React, { useEffect, useRef } from 'react';

/**
 * Synchronizes native CSS `:user-invalid` with `aria-invalid`, dynamically attaches
 * `data-error` IDs to `aria-describedby` only while invalid, provides a `WeakMap`
 * fallback when `:user-invalid` is absent, and announces field-exit errors via a
 * single polite live region.
 */
export function FormValidationBridge() {
  const announcerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const supportsUserInvalid =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('selector(:user-invalid)');

    const dirtyState = new WeakMap<
      Element,
      { hasInteracted: boolean; hasBlurred: boolean }
    >();
    const flagged = new WeakSet<Element>();
    const announced = new WeakSet<Element>();
    let announceTimer: ReturnType<typeof setTimeout> | undefined;
    let announcedField: Element | null = null;

    const linkError = (el: HTMLElement, shown: boolean) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length > 0) {
        el.setAttribute('aria-describedby', ids.join(' '));
      } else {
        el.removeAttribute('aria-describedby');
      }
    };

    const spokenText = (node: Element): string => {
      const clone = node.cloneNode(true) as Element;
      clone.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
      return (clone.textContent || '').replace(/\s+/g, ' ').trim();
    };

    const announceError = (el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) => {
      const errorId = el.dataset.error;
      if (!errorId || !announcerRef.current) return;
      const errorEl = document.getElementById(errorId);
      if (!errorEl) return;
      const firstLabel = el.labels?.[0];
      const prefix = firstLabel ? `${spokenText(firstLabel)}: ` : '';
      if (announceTimer) clearTimeout(announceTimer);
      announcerRef.current.textContent = '';
      announcedField = el;
      announceTimer = setTimeout(() => {
        if (announcerRef.current) {
          announcerRef.current.textContent = `${prefix}${spokenText(errorEl)}`;
        }
      }, 500);
    };

    const isFieldControl = (
      target: EventTarget | null
    ): target is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement => {
      return (
        target instanceof HTMLElement &&
        target.matches('input, select, textarea')
      );
    };

    const syncAria = (
      el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
      shouldAnnounce = false
    ) => {
      let invalid = false;
      if (supportsUserInvalid) {
        invalid = el.matches(':user-invalid');
      } else {
        const st = dirtyState.get(el);
        invalid = Boolean(st?.hasInteracted && st?.hasBlurred && !el.validity.valid);
        el.classList.toggle('user-invalid-fallback', invalid);
      }

      if (invalid) {
        if (shouldAnnounce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (announcedField === el && announcerRef.current) {
          if (announceTimer) clearTimeout(announceTimer);
          announcerRef.current.textContent = '';
        }
      }
    };

    document
      .querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
        'input, select, textarea'
      )
      .forEach((el) => syncAria(el, false));

    const onBlur = (e: Event) => {
      if (!isFieldControl(e.target)) return;
      const st = dirtyState.get(e.target) || {
        hasInteracted: false,
        hasBlurred: false,
      };
      st.hasBlurred = true;
      dirtyState.set(e.target, st);
      syncAria(e.target, true);
    };

    const onInput = (e: Event) => {
      if (!isFieldControl(e.target)) return;
      const st = dirtyState.get(e.target) || {
        hasInteracted: false,
        hasBlurred: false,
      };
      st.hasInteracted = true;
      dirtyState.set(e.target, st);
      syncAria(e.target, false);
    };

    const onChange = (e: Event) => {
      if (!isFieldControl(e.target)) return;
      const st = dirtyState.get(e.target) || {
        hasInteracted: true,
        hasBlurred: true,
      };
      st.hasInteracted = true;
      dirtyState.set(e.target, st);
      syncAria(e.target, true);
    };

    const onInvalid = (e: Event) => {
      if (!isFieldControl(e.target)) return;
      dirtyState.set(e.target, { hasInteracted: true, hasBlurred: true });
      announced.add(e.target);
      syncAria(e.target, false);
    };

    const onReset = (e: Event) => {
      if (!(e.target instanceof HTMLFormElement)) return;
      const form = e.target;
      setTimeout(() => {
        Array.from(form.elements).forEach((ctrl) => {
          if (isFieldControl(ctrl)) {
            dirtyState.delete(ctrl);
            ctrl.classList.remove('user-invalid-fallback');
            syncAria(ctrl, false);
          }
        });
      }, 0);
    };

    document.addEventListener('blur', onBlur, true);
    document.addEventListener('input', onInput);
    document.addEventListener('change', onChange, true);
    document.addEventListener('invalid', onInvalid, true);
    document.addEventListener('reset', onReset, true);

    return () => {
      if (announceTimer) clearTimeout(announceTimer);
      document.removeEventListener('blur', onBlur, true);
      document.removeEventListener('input', onInput);
      document.removeEventListener('change', onChange, true);
      document.removeEventListener('invalid', onInvalid, true);
      document.removeEventListener('reset', onReset, true);
    };
  }, []);

  return <div ref={announcerRef} aria-live="polite" className="visually-hidden" />;
}
