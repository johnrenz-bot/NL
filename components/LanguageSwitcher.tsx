'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useI18n } from '@/components/I18nContext';
import { EDITORIAL_EASE } from '@/components/EditorialMotion';

interface LanguageSwitcherProps {
  /** Compact icon/code pill for navbar, or full segmented row for mobile sheet. */
  variant?: 'dropdown' | 'segmented';
}

export function LanguageSwitcher({ variant = 'dropdown' }: LanguageSwitcherProps) {
  const { locale, localeOption, locales, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (variant === 'segmented') {
    return (
      <div
        role="group"
        aria-label={t('common.selectLanguage')}
        className="flex flex-wrap items-center gap-1.5"
      >
        {locales.map((item) => {
          const active = item.code === locale;
          return (
            <button
              key={item.code}
              type="button"
              onClick={() => setLocale(item.code)}
              aria-pressed={active}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-label text-[11px] font-semibold transition-colors cursor-pointer ${
                active
                  ? 'border-primary bg-primary text-on-primary dark:border-accent dark:bg-accent dark:text-on-accent'
                  : 'border-light-outline bg-light-surface/70 text-light-on-surface-variant hover:border-light-accent-text/40 hover:text-light-on-surface dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-on-surface-variant dark:hover:text-white'
              }`}
            >
              <span className="uppercase tracking-[0.08em]">{item.code}</span>
              <span>{item.nativeLabel}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`${t('common.selectLanguage')}: ${localeOption.nativeLabel}`}
        title={t('common.selectLanguage')}
        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-light-outline/80 bg-light-surface/60 px-2.5 text-light-on-surface-variant transition-colors hover:border-light-accent-text/40 hover:text-light-on-surface dark:border-white/[0.08] dark:bg-white/[0.035] dark:text-on-surface-variant dark:hover:border-accent/40 dark:hover:text-on-surface cursor-pointer"
      >
        <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="font-label text-[10px] font-semibold uppercase tracking-[0.1em]">
          {localeOption.code}
        </span>
        <ChevronDown
          className={`h-3 w-3 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="language-menu"
            role="listbox"
            aria-label={t('common.selectLanguage')}
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
            className="absolute right-0 top-full z-[60] mt-2 w-48 overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface/96 p-1.5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.35)] backdrop-blur-2xl dark:border-white/[0.09] dark:bg-[#141414]/96"
          >
            {locales.map((item) => {
              const active = item.code === locale;
              return (
                <button
                  key={item.code}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    setLocale(item.code);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-primary/10 text-primary dark:bg-accent/15 dark:text-accent'
                      : 'text-light-on-surface hover:bg-light-surface-container dark:text-on-surface dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="inline-flex min-w-9 items-center justify-center rounded-md border border-current/15 px-1.5 py-0.5 font-label text-[10px] font-semibold uppercase tracking-[0.08em]" aria-hidden="true">
                    {item.code}
                  </span>
                  <span className="flex-1 truncate text-sm font-medium">{item.nativeLabel}</span>
                  {active && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
