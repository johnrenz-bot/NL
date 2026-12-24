'use client';

import React, { useId, useRef } from 'react';
import { motion } from 'motion/react';
import { EDITORIAL_EASE } from '@/components/EditorialMotion';
import { NathLeeNameText } from '@/components/NathLeeNameText';

export interface FilterTab<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface FilterTabsProps<T extends string> {
  tabs: ReadonlyArray<FilterTab<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
  tone?: 'default' | 'onDark';
}

export function FilterTabs<T extends string>({
  tabs,
  value,
  onChange,
  ariaLabel,
  className = '',
  tone = 'default',
}: FilterTabsProps<T>) {
  const layoutId = useId();
  const listRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    const index = tabs.findIndex((tab) => tab.id === value);
    if (index < 0) return;
    event.preventDefault();
    const nextIndex =
      event.key === 'ArrowRight'
        ? (index + 1) % tabs.length
        : (index - 1 + tabs.length) % tabs.length;
    const next = tabs[nextIndex];
    onChange(next.id);
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    buttons?.[nextIndex]?.focus();
  };

  const activeOnDark = tone === 'onDark';

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={`inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border p-1 no-scrollbar ${
        activeOnDark
          ? 'border-white/12 bg-black/25 backdrop-blur-md'
          : 'border-light-outline-variant bg-light-surface/70 dark:border-outline-variant dark:bg-surface-container-low/70'
      } ${className}`}
    >
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 font-label text-[11px] font-semibold uppercase tracking-[0.08em] transition-colors duration-200 cursor-pointer sm:px-4 ${
              active
                ? activeOnDark
                  ? 'text-on-accent'
                  : 'text-on-primary'
                : activeOnDark
                  ? 'text-white/70 hover:text-white'
                  : 'text-light-on-surface-variant hover:text-light-on-surface dark:text-on-surface-variant dark:hover:text-on-surface'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`filter-tab-${layoutId}`}
                transition={{ duration: 0.26, ease: EDITORIAL_EASE }}
                className={`absolute inset-0 rounded-full ${
                  activeOnDark ? 'bg-accent shadow-sm' : 'bg-primary shadow-sm'
                }`}
              />
            )}
            <span className="relative z-10"><NathLeeNameText>{tab.label}</NathLeeNameText></span>
            {typeof tab.count === 'number' && (
              <span
                className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] tabular-nums leading-none ${
                  active
                    ? activeOnDark
                      ? 'bg-on-accent/15 text-on-accent'
                      : 'bg-white/18 text-on-primary'
                    : activeOnDark
                      ? 'bg-white/10 text-white/70'
                      : 'bg-light-surface-container text-light-on-surface-variant dark:bg-surface-charcoal dark:text-on-surface-variant'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
