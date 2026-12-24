'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, type Variants } from 'motion/react';
import { usePathname } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { BrandLogo } from '@/components/BrandMark';

export const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Route content renders immediately once Next.js commits the new page.
 * Previously this wrapper remounted on every pathname change and started at
 * opacity 0 with a 380ms fade, which made already-loaded pages look slow.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return <div className="min-h-full">{children}</div>;
}

export function RouteProgress() {
  const pathname = usePathname();
  const [isNavigating, setIsNavigating] = useState(false);
  const fallbackRef = useRef<number | null>(null);
  const previousPathnameRef = useRef(pathname);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;
      const href = anchor.getAttribute('href') || '';
      if (!href.startsWith('/') || href.startsWith('//')) return;
      const url = new URL(anchor.href, window.location.href);
      const current = window.location.pathname + window.location.search;
      if (url.pathname + url.search === current) return;
      if (url.pathname === window.location.pathname && url.search !== window.location.search) {
        return;
      }
      setIsNavigating(true);
      if (fallbackRef.current) window.clearTimeout(fallbackRef.current);
      fallbackRef.current = window.setTimeout(() => setIsNavigating(false), 5000);
    };

    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('click', onClick);
      if (fallbackRef.current) window.clearTimeout(fallbackRef.current);
    };
  }, []);

  // Hide the loader as soon as the new route has been committed. The old
  // 420ms linger kept a "Loading" indicator on screen after the page arrived.
  useEffect(() => {
    if (previousPathnameRef.current === pathname) return;
    previousPathnameRef.current = pathname;
    setIsNavigating(false);
    if (fallbackRef.current) {
      window.clearTimeout(fallbackRef.current);
      fallbackRef.current = null;
    }
  }, [pathname]);

  if (!isNavigating) return null;
  return (
    <div className="nathlee-route-progress" role="status" aria-label="Loading page">
      <BrandLogo variant="icon" sizes="56px" className="-mx-2 h-7 w-auto shrink-0" />
      <span className="nathlee-route-progress-label" aria-hidden="true">
        Loading
      </span>
      <span className="sr-only">Loading page</span>
    </div>
  );
}

export function Spinner({ className = 'w-4 h-4' }: { className?: string }) {
  return <Loader2 className={`${className} animate-spin`} aria-hidden="true" />;
}

export function SectionReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      // Use "some" rather than a percentage of the element: tall grids (for
      // example the full creator directory on mobile) can be much taller than
      // the viewport, so an 8% threshold may never be reachable and the
      // section would stay at opacity 0.
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.56, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const STAGGER_PARENT: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.075, delayChildren: 0.05 },
  },
};

const STAGGER_CHILD: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: EDITORIAL_EASE },
  },
};

export function Stagger({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={STAGGER_PARENT}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.06 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div variants={STAGGER_CHILD} className={className}>
      {children}
    </motion.div>
  );
}

export function SectionMarquee({ items }: { items: string[] }) {
  const repeated = [...items, ...items, ...items, ...items];
  return (
    <div
      aria-hidden="true"
      className="editorial-marquee overflow-hidden border-y border-light-outline-variant dark:border-outline-variant py-3.5 bg-light-surface/45 dark:bg-surface/40 backdrop-blur-sm select-none"
    >
      <div className="editorial-marquee-track gap-8 pr-8">
        {repeated.map((label, idx) => (
          <span
            key={`${label}-${idx}`}
            className="inline-flex items-center gap-8 font-label text-[11px] font-semibold uppercase tracking-[0.22em] text-light-on-surface-variant dark:text-on-surface-variant whitespace-nowrap"
          >
            <span>{label}</span>
            <span className="text-light-accent-text dark:text-accent">·</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function SkeletonCardGrid({
  count = 6,
  columns = 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  aspect = 'aspect-[16/10]',
}: {
  count?: number;
  columns?: string;
  aspect?: string;
}) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading content"
      className={`grid ${columns} gap-6`}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="nathlee-card overflow-hidden">
          <div
            className={`${aspect} bg-light-surface-container dark:bg-surface-container-low skeleton-shimmer`}
          />
          <div className="p-5 flex flex-col gap-3">
            <div className="h-3 w-28 rounded-full bg-light-surface-container dark:bg-surface-container-high skeleton-shimmer" />
            <div className="h-6 w-3/4 rounded-md bg-light-surface-container dark:bg-surface-container-high skeleton-shimmer" />
            <div className="h-3.5 w-full rounded-full bg-light-surface-container dark:bg-surface-container-low skeleton-shimmer" />
            <div className="pt-3 mt-1 border-t border-light-outline-variant dark:border-outline-variant flex items-center justify-between">
              <div className="h-3 w-20 rounded-full bg-light-surface-container dark:bg-surface-container-high skeleton-shimmer" />
              <div className="h-7 w-16 rounded-full bg-light-surface-container dark:bg-surface-container-high skeleton-shimmer" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonCreatorGrid({ count = 4 }: { count?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading creators"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="nathlee-card p-3.5 flex flex-col gap-4">
          <div className="aspect-[3/4] rounded-xl bg-light-surface-container dark:bg-surface-container-low skeleton-shimmer" />
          <div className="flex flex-col gap-2 px-0.5">
            <div className="h-6 w-2/3 rounded-md bg-light-surface-container dark:bg-surface-container-high skeleton-shimmer" />
            <div className="h-3 w-1/2 rounded-full bg-light-surface-container dark:bg-surface-container-low skeleton-shimmer" />
          </div>
          <div className="pt-3 border-t border-light-outline-variant dark:border-outline-variant flex items-center justify-between px-0.5">
            <div className="h-3 w-24 rounded-full bg-light-surface-container dark:bg-surface-container-high skeleton-shimmer" />
            <div className="h-7 w-20 rounded-full bg-light-surface-container dark:bg-surface-container-high skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonProfileView() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading creator profile"
      className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-8"
    >
      <div className="h-56 sm:h-72 rounded-2xl bg-light-surface-container dark:bg-surface-container-low skeleton-shimmer border border-light-outline-variant dark:border-outline-variant" />
      <div className="-mt-20 px-4 sm:px-8 flex flex-col sm:flex-row sm:items-end gap-5">
        <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl border-4 border-light-background dark:border-background bg-light-surface-container dark:bg-surface-container-high skeleton-shimmer shrink-0 shadow-xl" />
        <div className="flex flex-col gap-2.5 flex-1">
          <div className="h-10 w-64 max-w-full rounded-md bg-light-surface-container dark:bg-surface-container-high skeleton-shimmer" />
          <div className="h-4 w-44 rounded-full bg-light-surface-container dark:bg-surface-container-low skeleton-shimmer" />
        </div>
      </div>
      <SkeletonCardGrid count={4} columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" aspect="aspect-[4/2]" />
    </div>
  );
}

export function SkeletonAdminDashboard() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading admin dashboard"
      className="max-w-[1280px] mx-auto w-full px-4 sm:px-6 py-12 flex flex-col gap-8"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="nathlee-card p-5 flex flex-col gap-3">
            <div className="h-3 w-24 rounded-full bg-light-surface-container dark:bg-surface-container-low skeleton-shimmer" />
            <div className="h-10 w-16 rounded-md bg-light-surface-container dark:bg-surface-container-high skeleton-shimmer" />
          </div>
        ))}
      </div>
      <div className="nathlee-card p-6 flex flex-col gap-4">
        <div className="h-7 w-64 rounded-md bg-light-surface-container dark:bg-surface-container-high skeleton-shimmer" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 rounded-xl bg-light-surface-container dark:bg-surface-container-low skeleton-shimmer" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function EditorialEmptyState({
  eyebrow,
  title,
  description,
  icon,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="nathlee-card relative overflow-hidden px-6 py-16 text-center flex flex-col items-center gap-3.5 sm:px-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 nathlee-grid-lines opacity-50"
      />
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-48 rounded-full bg-primary/12 dark:bg-primary/30 blur-3xl" />
      {icon && (
        <div className="relative z-10 mb-1 flex h-14 w-14 items-center justify-center rounded-2xl border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low text-primary dark:text-secondary shadow-sm">
          {icon}
        </div>
      )}
      {eyebrow && (
        <span className="relative z-10 font-label text-[11px] font-semibold tracking-[0.16em] uppercase text-light-accent-text dark:text-accent">
          {eyebrow}
        </span>
      )}
      <h2 className="relative z-10 font-display text-3xl sm:text-4xl font-bold uppercase text-light-on-surface dark:text-on-surface text-balance">
        {title}
      </h2>
      <p className="relative z-10 text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant max-w-md">
        {description}
      </p>
      {actions && (
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 pt-2">
          {actions}
        </div>
      )}
    </div>
  );
}
