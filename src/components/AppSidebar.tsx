'use client';

import React, {
  Suspense,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useReadily } from '@/context/ReadilyContext';
import { MaterialIcon } from './MaterialIcon';
import { SettingsModal } from './SettingsModal';
import { UploadFlyerModal } from './UploadFlyerModal';
import { UserAvatar } from './UserAvatar';

function shortMajorLabel(major: string): string {
  const lower = major.toLowerCase();
  if (lower.includes('informatics') || lower.includes('computer')) return 'CS';
  if (lower.includes('industrial') || lower.includes('visual')) return 'Design';
  if (lower.includes('information')) return 'IE';
  if (lower.includes('symbolic')) return 'SymSys';
  return major.split(' ')[0] ?? major;
}

function SearchViewWatcher({ onView }: { onView: (view: string) => void }) {
  const searchParams = useSearchParams();
  const view = searchParams?.get('view') ?? 'open';
  useEffect(() => {
    onView(view);
  }, [view, onView]);
  return null;
}

export function AppSidebar() {
  const pathname = usePathname();
  const [activeView, setActiveView] = useState('open');

  const { state, currentUser, isAuthenticated, notice, dismissNotice } =
    useReadily();

  const [flyerOpen, setFlyerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [drawerExpanded, setDrawerExpanded] = useState(false);

  const drawerRef = useRef<HTMLDialogElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const drawerId = useId();

  const myPodsBadgeCount = useMemo(() => {
    const hostedPodIds = new Set(
      state.pods
        .filter((p) => p.hostId === currentUser.id && p.status === 'RECRUITING')
        .map((p) => p.id)
    );
    const pendingReviews = state.applications.filter(
      (a) => hostedPodIds.has(a.podId) && a.status === 'PENDING'
    ).length;

    const unconfirmedVerifying = state.slots.filter((s) => {
      if (
        s.status !== 'LOCKED' ||
        s.lockedUserId !== currentUser.id ||
        s.launchConfirmed
      ) {
        return false;
      }
      const pod = state.pods.find((p) => p.id === s.podId);
      return pod?.status === 'VERIFYING';
    }).length;

    return pendingReviews + unconfirmedVerifying;
  }, [state.pods, state.applications, state.slots, currentUser.id]);

  const openMobileDrawer = useCallback(async () => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!drawer || !scroller) return;
    if (!drawer.open) {
      drawer.showModal();
    }
    if (
      typeof CSS !== 'undefined' &&
      !CSS.supports('scroll-initial-target', 'nearest')
    ) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' });
      await new Promise<void>((r) =>
        requestAnimationFrame(() => requestAnimationFrame(() => r()))
      );
    }
    scroller.scrollTo({ left: 0, behavior: 'auto' });
    setDrawerExpanded(true);
  }, []);

  const closeMobileDrawer = useCallback(() => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!drawer || !drawer.open) return;
    if (scroller && scroller.offsetWidth > 0) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
      setTimeout(() => {
        if (drawer.open) drawer.close();
        setDrawerExpanded(false);
      }, 220);
    } else {
      drawer.close();
      setDrawerExpanded(false);
    }
  }, []);

  useEffect(() => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!drawer || !scroller || !sheet) return;

    const visibleThreshold = 1 / Math.max(window.innerWidth, 320);
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold && drawer.open) {
          drawer.close();
          setDrawerExpanded(false);
        } else if (entry.intersectionRatio === 1) {
          setDrawerExpanded(true);
        }
      },
      { root: drawer, threshold: [visibleThreshold, 1] }
    );
    observer.observe(sheet);

    let onScrollFallback: (() => void) | undefined;
    if (
      typeof CSS !== 'undefined' &&
      !CSS.supports('animation-timeline: scroll()')
    ) {
      onScrollFallback = () => {
        if (sheet.offsetWidth <= 0) return;
        const ratio = Math.max(
          0,
          Math.min(1, 1 - scroller.scrollLeft / sheet.offsetWidth)
        );
        drawer.style.setProperty('--drawer-backdrop', String(ratio));
      };
      scroller.addEventListener('scroll', onScrollFallback, { passive: true });
    }

    const onCancel = (e: Event) => {
      if (e.cancelable) {
        e.preventDefault();
        closeMobileDrawer();
      }
    };

    const onBackdropClick = (e: MouseEvent) => {
      if (e.target instanceof Node && !sheet.contains(e.target)) {
        closeMobileDrawer();
      }
    };

    const onClose = () => setDrawerExpanded(false);

    drawer.addEventListener('cancel', onCancel);
    drawer.addEventListener('click', onBackdropClick);
    drawer.addEventListener('close', onClose);

    return () => {
      observer.disconnect();
      if (onScrollFallback) {
        scroller.removeEventListener('scroll', onScrollFallback);
      }
      drawer.removeEventListener('cancel', onCancel);
      drawer.removeEventListener('click', onBackdropClick);
      drawer.removeEventListener('close', onClose);
    };
  }, [closeMobileDrawer]);

  const navItems = [
    {
      href: '/?view=explore',
      label: 'Explore Opportunities',
      icon: 'grid_view',
      active: pathname === '/' && activeView === 'explore',
    },
    {
      href: '/',
      label: 'Open Pods',
      icon: 'chat_bubble',
      active:
        (pathname === '/' && activeView === 'open') ||
        pathname.startsWith('/pods/'),
    },
    {
      href: '/my-pods',
      label: 'My Pods',
      icon: 'group',
      active: pathname.startsWith('/my-pods'),
      badge: myPodsBadgeCount,
    },
    {
      href: '/?view=history',
      label: 'History',
      icon: 'history',
      active: pathname === '/' && activeView === 'history',
    },
    {
      href: '/?view=completed',
      label: 'Completed Pods',
      icon: 'check',
      active: pathname === '/' && activeView === 'completed',
    },
  ];

  const renderSidebarBody = (
    navAriaLabel: string,
    isMobileSheet: boolean
  ) => (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-5">
        <div className="flex items-center justify-between px-1">
          <Link
            href="/"
            onClick={isMobileSheet ? closeMobileDrawer : undefined}
            className="inline-flex items-center gap-2.5 text-lg font-semibold tracking-tight text-[var(--text)]"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-ink)]">
              <MaterialIcon name="hub" size={18} />
            </span>
            <span>Readily</span>
          </Link>

          {isMobileSheet ? (
            <button
              type="button"
              autoFocus
              onClick={closeMobileDrawer}
              aria-label="Close menu"
              className="g-btn-secondary h-8 w-8 p-0"
            >
              <MaterialIcon name="close" size={16} />
            </button>
          ) : null}
        </div>

        <div className="space-y-2">
          <Link
            href={isAuthenticated ? '/create' : '/login'}
            onClick={isMobileSheet ? closeMobileDrawer : undefined}
            className="g-btn-primary w-full px-4 py-2 text-sm"
          >
            <MaterialIcon name="add" size={18} />
            <span>New Pod</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              if (isMobileSheet) closeMobileDrawer();
              setFlyerOpen(true);
            }}
            className="g-btn-soft w-full px-4 py-2 text-sm"
          >
            <MaterialIcon name="upload" size={17} />
            <span>Upload Flyer</span>
          </button>
        </div>

        <nav aria-label={navAriaLabel}>
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  onClick={isMobileSheet ? closeMobileDrawer : undefined}
                  aria-current={item.active ? 'page' : undefined}
                  className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                    item.active
                      ? 'bg-[var(--accent-tint)] text-[var(--accent-tint-text)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <MaterialIcon name={item.icon} size={18} />
                    <span className="truncate">{item.label}</span>
                  </span>

                  {item.badge && item.badge > 0 ? (
                    <span className="font-mono-tabular inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent)] px-1.5 text-[11px] font-medium leading-none text-[var(--accent-ink)]">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3.5">
        {isAuthenticated ? (
          <Link
            href="/profile"
            onClick={isMobileSheet ? closeMobileDrawer : undefined}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1.5 py-1 hover:bg-[var(--surface-subtle)]"
          >
            <UserAvatar user={currentUser} size="sm" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-medium text-[var(--text)]">
                  {currentUser.name}
                </span>
                {currentUser.isCampusVerified ? (
                  <span
                    aria-hidden="true"
                    className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ok-text)]"
                  />
                ) : null}
              </div>
              <div className="font-mono-tabular truncate text-[11px] text-[var(--text-secondary)]">
                {shortMajorLabel(currentUser.major)} · Sem {currentUser.semester}
              </div>
            </div>
          </Link>
        ) : (
          <div className="flex flex-1 items-center gap-1.5">
            <Link
              href="/login"
              onClick={isMobileSheet ? closeMobileDrawer : undefined}
              className="g-btn-secondary flex-1 px-2.5 py-1 text-xs"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              onClick={isMobileSheet ? closeMobileDrawer : undefined}
              className="g-btn-primary flex-1 px-2.5 py-1 text-xs"
            >
              Apply
            </Link>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            if (isMobileSheet) closeMobileDrawer();
            setSettingsOpen(true);
          }}
          aria-label="Workspace settings"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
        >
          <MaterialIcon name="settings" size={18} />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <Suspense fallback={null}>
        <SearchViewWatcher onView={setActiveView} />
      </Suspense>

      <a href="#main-title" className="skip-link visually-hidden">
        Skip to content
      </a>

      <header className="lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:border-r lg:border-[var(--border)] lg:bg-[var(--surface)]">
        <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void openMobileDrawer()}
              aria-label="Menu"
              aria-expanded={drawerExpanded}
              aria-controls={drawerId}
              className="g-btn-secondary h-9 w-9 p-0"
            >
              <MaterialIcon name="menu" size={18} />
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-2 text-base font-semibold tracking-tight text-[var(--text)]"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-ink)]">
                <MaterialIcon name="hub" size={16} />
              </span>
              <span>Readily</span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/create" className="g-btn-primary px-3.5 py-1.5 text-xs">
              <MaterialIcon name="add" size={16} />
              <span>New Pod</span>
            </Link>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Workspace settings"
              className="g-btn-secondary h-9 w-9 p-0"
            >
              <MaterialIcon name="settings" size={17} />
            </button>
          </div>
        </div>

        <div className="hidden h-full lg:block">
          {renderSidebarBody('Primary', false)}
        </div>
      </header>

      <dialog
        ref={drawerRef}
        id={drawerId}
        aria-label="Navigation drawer"
        className="mobile-drawer lg:hidden"
      >
        <div ref={scrollerRef} className="mobile-drawer-scroller">
          <div ref={sheetRef} className="mobile-drawer-sheet">
            {renderSidebarBody('Mobile navigation', true)}
          </div>
        </div>
      </dialog>

      {notice ? (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium ${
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

      <UploadFlyerModal
        open={flyerOpen}
        onClose={() => setFlyerOpen(false)}
      />
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </>
  );
}
