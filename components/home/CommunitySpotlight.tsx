'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight, Flower2, HeartHandshake } from 'lucide-react';
import { PlatformMark } from '@/components/fancontent/PlatformMark';
import { SectionReveal, Stagger, StaggerItem } from '@/components/EditorialMotion';
import {
  COMMUNITY_SHOWCASE,
  type CommunityShowcaseEntry,
} from '@/lib/communityShowcase';

const SECTION_SUBTITLE =
  'Celebrating the fan communities, dedicated supporters, and creative spaces that keep the NathLee universe growing.';

const SECTION_INTRO =
  'Discover the communities building something special for Nath and Gehlee — from dedicated fan projects to spaces made for supporting their journey.';

function CommunityCard({ entry }: { entry: CommunityShowcaseEntry }) {
  const cardRef = useRef<HTMLElement>(null);
  const [revealed, setRevealed] = useState(false);

  const mint = entry.accent === 'mint';
  const AccentIcon = mint ? HeartHandshake : Flower2;

  const accentChip = mint
    ? 'border-[#5E9E6F]/60 bg-[#2F6B45]/45 text-[#E8F8ED]'
    : 'border-[#F472B6]/60 bg-[#F472B6]/25 text-[#FDE8F3]';
  const primaryButton = mint
    ? 'bg-[#2F6B45] text-white hover:bg-[#F472B6] hover:text-[#0D0D0D]'
    : 'bg-[#F472B6] text-[#0D0D0D] hover:bg-[#F9A8D4]';

  // Close touch-revealed state when tapping outside
  useEffect(() => {
    if (!revealed) return;
    const onPointerDown = (event: PointerEvent) => {
      if (cardRef.current && !cardRef.current.contains(event.target as Node)) {
        setRevealed(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [revealed]);

  const handleCardClick = (event: React.MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    // Allow interactive links once revealed
    if (revealed && target.closest('a')) return;
    // First tap on touch/click reveals content instead of navigating
    if (!revealed) {
      event.preventDefault();
      setRevealed(true);
    }
  };

  return (
    <StaggerItem className="h-full">
      <article
        ref={cardRef}
        data-revealed={revealed ? 'true' : 'false'}
        onClick={handleCardClick}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && revealed) {
            setRevealed(false);
          }
        }}
        className="group relative aspect-[4/3] w-full overflow-hidden rounded-[2rem] border border-light-outline-variant/80 bg-[#0D0D0D] shadow-[var(--shadow-card)] transition-shadow duration-[400ms] ease-out hover:shadow-[var(--shadow-card-hover)] focus-within:ring-2 focus-within:ring-[#5E9E6F] dark:border-white/10"
      >
        {/* Default state: ONLY the website preview image */}
        <Image
          src={entry.previewImage}
          alt={entry.previewAlt}
          fill
          data-no-lightbox="true"
          sizes="(max-width: 1023px) 94vw, 46vw"
          className={`object-cover object-top transition-[transform,filter] duration-[400ms] ease-out group-hover:scale-[1.05] group-hover:blur-[3px] group-focus-within:scale-[1.05] group-focus-within:blur-[3px] motion-reduce:transition-none ${
            revealed ? 'scale-[1.05] blur-[3px]' : ''
          }`}
        />

        {/* Hover / focus / touch dark gradient overlay */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0D0D]/95 via-[#0D0D0D]/76 to-[#0D0D0D]/45 transition-opacity duration-[400ms] ease-out group-hover:opacity-100 group-focus-within:opacity-100 motion-reduce:transition-none ${
            revealed ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Hidden overlay content revealed smoothly on hover / focus / first tap */}
        <div
          className={`absolute inset-0 flex flex-col justify-end p-5 text-white transition-[opacity,transform] duration-[400ms] ease-out group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100 motion-reduce:transition-none sm:p-7 ${
            revealed
              ? 'pointer-events-auto translate-y-0 opacity-100'
              : 'pointer-events-none translate-y-4 opacity-0'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-label text-[9px] font-semibold uppercase tracking-[0.11em] backdrop-blur-md ${accentChip}`}
            >
              <AccentIcon className="h-3 w-3" aria-hidden="true" />
              {entry.category}
            </span>
            <a
              href={entry.accountUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-label text-[10px] font-semibold uppercase tracking-[0.1em] text-white/85 underline-offset-4 transition-colors hover:text-[#F472B6] hover:underline"
            >
              <PlatformMark platform="x" className="h-3 w-3" />
              {entry.accountHandle}
            </a>
          </div>

          <h3 className="mt-3 font-display text-2xl font-bold uppercase leading-[0.96] tracking-tight text-white sm:text-[30px]">
            {entry.name}
          </h3>
          <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-white/80 sm:text-sm">
            {entry.description}
          </p>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <a
              href={entry.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`group/btn inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full px-4 font-label text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors duration-200 ${primaryButton}`}
            >
              <span>{entry.websiteCta}</span>
              <ArrowUpRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
            <a
              href={entry.accountUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-[#F472B6]/80 bg-[#0D0D0D]/80 px-4 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-white transition-colors duration-200 hover:bg-[#F472B6] hover:text-[#0D0D0D]"
            >
              <PlatformMark platform="x" className="h-3 w-3" />
              <span>Follow on X</span>
            </a>
          </div>

          <p className="mt-2.5 font-label text-[8px] font-semibold uppercase tracking-[0.13em] text-white/55">
            Independently run fan project · Featured community, not a NathLee-owned account
          </p>
        </div>
      </article>
    </StaggerItem>
  );
}

/**
 * Homepage community showcase. Both entries are independent fan-run projects;
 * their real public websites fill each card cleanly by default and reveal
 * full details + actions on hover, keyboard focus, or first tap on touch devices.
 */
export function CommunitySpotlight() {
  return (
    <section className="relative overflow-hidden border-b border-light-outline-variant py-16 dark:border-outline-variant sm:py-20 lg:py-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="nathlee-glow -left-28 top-16 h-72 w-72 bg-[#2F6B45]/10" />
        <div className="nathlee-glow -right-24 bottom-4 h-80 w-80 bg-[#F472B6]/10" />
        <div className="nathlee-grid-lines absolute inset-0 opacity-30" />
      </div>

      <div className="nathlee-shell relative">
        <SectionReveal>
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <span className="nathlee-eyebrow">03 · Community Spotlight</span>
              <h2 className="nathlee-section-title mt-3">
                Beyond the{' '}
                <span className="nathlee-editorial font-semibold normal-case text-light-accent-text dark:text-accent">
                  Universe
                </span>
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant sm:text-[15px]">
                {SECTION_SUBTITLE}
              </p>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant lg:col-span-5 lg:border-l lg:border-light-outline-variant lg:pl-6 dark:lg:border-outline-variant">
              {SECTION_INTRO}
            </p>
          </div>
        </SectionReveal>

        <Stagger className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-7">
          {COMMUNITY_SHOWCASE.map((entry) => (
            <CommunityCard key={entry.id} entry={entry} />
          ))}
        </Stagger>
      </div>
    </section>
  );
}
