import React from 'react';
import { NathLeeNameText } from '@/components/NathLeeNameText';

export interface PageHeroProps {
  eyebrow: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
  visual?: React.ReactNode;
  index?: string;
  className?: string;
}

export function PageHero({
  eyebrow,
  title,
  description,
  actions,
  meta,
  visual,
  index = 'NATHLEE · CREATIVE UNIVERSE',
  className = '',
}: PageHeroProps) {
  return (
    <section
      className={`relative overflow-hidden border-b border-light-outline-variant dark:border-outline-variant ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 nathlee-grid-lines opacity-60 dark:opacity-40"
      />
      <div
        aria-hidden="true"
        className="nathlee-glow -left-24 top-0 h-72 w-72 bg-primary/20 dark:bg-primary/20"
      />
      <div
        aria-hidden="true"
        className="nathlee-glow right-0 top-10 h-64 w-64 bg-accent/10 dark:bg-accent/[0.07]"
      />

      <div className="relative nathlee-shell py-12 sm:py-16 lg:py-20">
        <div className="flex flex-col gap-8 lg:gap-10">
          <div className="flex items-center justify-between gap-4 font-label text-[10px] font-semibold uppercase tracking-[0.2em] text-light-on-surface-variant/80 dark:text-on-surface-variant/70">
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-light-accent-text dark:bg-accent" />
            <NathLeeNameText>{index}</NathLeeNameText>
            </span>
            <span className="hidden sm:inline tabular-nums">Vol. 04 — 2026</span>
          </div>

          <div className={`grid grid-cols-1 gap-9 ${visual ? 'lg:grid-cols-12 lg:items-end' : ''}`}>
            <div className={visual ? 'lg:col-span-7' : 'max-w-3xl'}>
              <span className="nathlee-eyebrow"><NathLeeNameText>{eyebrow}</NathLeeNameText></span>
              <h1 className="nathlee-page-title nl-heading-enter mt-4"><NathLeeNameText>{title}</NathLeeNameText></h1>
              {description && <p className="nathlee-lede mt-4"><NathLeeNameText>{description}</NathLeeNameText></p>}
              {meta && (
                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
                  <NathLeeNameText>{meta}</NathLeeNameText>
                </div>
              )}
              {actions && (
                <div className="mt-6 flex flex-wrap items-center gap-2.5 sm:gap-3">
                  {actions}
                </div>
              )}
            </div>

            {visual && (
              <div className="relative lg:col-span-5">
                <div className="nathlee-panel relative overflow-hidden p-2.5 sm:p-3">
                  <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-accent/15 blur-2xl" />
                  {visual}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export interface SectionHeaderProps {
  index?: string;
  eyebrow: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function SectionHeader({
  index,
  eyebrow,
  title,
  description,
  action,
  className = '',
}: SectionHeaderProps) {
  return (
    <div
      className={`flex flex-col gap-4 border-b border-light-outline-variant pb-5 dark:border-outline-variant sm:flex-row sm:items-end sm:justify-between ${className}`}
    >
      <div className="max-w-2xl">
        <span className="nathlee-eyebrow">
          {index && <span className="tabular-nums">{index}</span>}
          {index && <span aria-hidden="true" className="opacity-50">/</span>}
          <NathLeeNameText>{eyebrow}</NathLeeNameText>
        </span>
        <h2 className="nathlee-section-title nl-heading-enter mt-3"><NathLeeNameText>{title}</NathLeeNameText></h2>
        {description && (
          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
            <NathLeeNameText>{description}</NathLeeNameText>
          </p>
        )}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{action}</div>}
    </div>
  );
}
