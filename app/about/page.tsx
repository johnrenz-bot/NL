import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowUpRight, Compass, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { ArtworkFrame } from '@/components/ArtworkFrame';
import { SectionReveal, SectionMarquee } from '@/components/EditorialMotion';
import { PageHero, SectionHeader } from '@/components/ui/PageHero';

export const metadata: Metadata = {
  title: 'About · NathLee Creative Universe',
  description:
    'Why NathLee exists: an independent, creator-credited archive for the writers, editors, artists, designers, and photographers behind the fandom.',
};

const PILLARS = [
  {
    index: '01',
    label: 'Our Story',
    title: 'Why NathLee Exists',
    body: 'Brilliant fan works vanish inside fast-moving social feeds every day. A 30-chapter AU on Wattpad, a 60fps comeback edit on TikTok, or a hand-drawn photocard set on X deserves more than a 24-hour algorithm window. NATHLEE was built as a permanent, curated home where every creative discipline lives side by side.',
    accent: 'border-primary dark:border-secondary',
    eyebrow: 'text-secondary',
  },
  {
    index: '02',
    label: 'Our Purpose',
    title: 'Built for Discovery',
    body: 'We give creators a centralized artist passport that links back to their original X, TikTok, Instagram, YouTube, Facebook, Pinterest, Tumblr, and Wattpad accounts — preserving full credit, transparent external statistics, and an organized portfolio that anyone can explore without logging in.',
    accent: 'border-light-accent-text dark:border-accent',
    eyebrow: 'text-light-accent-text dark:text-accent',
  },
];

const PRINCIPLES = [
  {
    icon: Sparkles,
    title: 'Creator-credited by default',
    body: 'Every archived piece names its original creator and links straight back to the source platform.',
  },
  {
    icon: ShieldCheck,
    title: 'Transparent verification',
    body: 'Platform verification and NATHLEE identity review are tracked separately — never merged silently.',
  },
  {
    icon: Compass,
    title: 'Open access, no login wall',
    body: 'The archive is public. Save works to your shelf and submit new pieces whenever you are ready.',
  },
];

export default function AboutPage() {
  return (
    <div>
      <PageHero
        eyebrow="About NathLee Creative Universe"
        title={
          <>
            More Than a Fandom.
            <br />
            A Creative{' '}
            <span className="nathlee-editorial font-semibold normal-case text-light-accent-text dark:text-accent">
              Universe.
            </span>
          </>
        }
        description="NATHLEE is an editorial creative platform built for the people behind the fandom — the writers, editors, artists, designers, and photographers who turn admiration into lasting craft."
        meta={
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
              Manila · Seoul · Global Archive
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Independent &amp; creator-led
            </span>
          </>
        }
        actions={
          <>
            <Link href="/creators" className="nathlee-btn-primary h-12 px-6 text-[12px]">
              <span>Explore Creator Directory</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link href="/discover" className="nathlee-btn-secondary h-12 px-6 text-[12px]">
              <span>Browse Archive</span>
            </Link>
          </>
        }
        visual={
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-light-surface-container dark:bg-surface-container-low">
            <ArtworkFrame
              src="/images/NathLee/nathleeb4.png"
              alt="Nathan Garcia and Gehlee Dangca seated together with scripts in hand"
              imgClassName="object-center"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/88 via-black/25 to-black/5" />
            <span className="absolute left-4 top-4 rounded-full border border-white/20 bg-black/40 px-3 py-1 font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
              The people behind the universe
            </span>
            <div className="absolute inset-x-4 bottom-4">
              <span className="block font-editorial text-2xl italic leading-none text-white sm:text-3xl">
                Nath &amp; Lee
              </span>
              <span className="mt-1.5 block font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                Manila · Seoul · Global Archive
              </span>
            </div>
          </div>
        }
      />

      <SectionMarquee
        items={[
          'Creator-credited',
          'Open access',
          'Independent archive',
          'Transparent statistics',
          'Six disciplines',
        ]}
      />

      <section className="border-b border-light-outline-variant py-16 dark:border-outline-variant sm:py-20">
        <SectionReveal className="nathlee-shell">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:gap-16">
            {PILLARS.map((pillar) => (
              <article
                key={pillar.index}
                className={`flex flex-col gap-4 border-t-2 pt-6 ${pillar.accent}`}
              >
                <span
                  className={`font-label text-[11px] font-semibold uppercase tracking-[0.16em] ${pillar.eyebrow}`}
                >
                  {pillar.index}. {pillar.label}
                </span>
                <h2 className="nathlee-section-title">{pillar.title}</h2>
                <p className="text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                  {pillar.body}
                </p>
              </article>
            ))}
          </div>
        </SectionReveal>
      </section>

      <section className="border-b border-light-outline-variant py-16 dark:border-outline-variant sm:py-20">
        <SectionReveal className="nathlee-shell flex flex-col gap-8">
          <SectionHeader
            index="03"
            eyebrow="Our Community"
            title="One Space Across Platforms"
            description="Writers, video editors, graphic designers, digital illustrators, photographers, and community organizers collaborate across borders — starting with the NATHLEE fandom and architected to welcome future creative communities."
          />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Link
              href="/creators"
              className="group nathlee-card nathlee-card-hover relative flex flex-col justify-between gap-8 overflow-hidden p-6 sm:p-7 lg:col-span-7"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary/10 blur-3xl dark:bg-primary/30"
              />
              <div className="relative flex items-center justify-between gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl border border-light-outline bg-light-background text-primary dark:border-outline dark:bg-surface-container-low dark:text-secondary">
                  <Users className="h-5 w-5" />
                </span>
                <span className="grid h-10 w-10 place-items-center rounded-full border border-light-outline-variant bg-light-surface/70 text-light-on-surface-variant transition-all duration-300 group-hover:rotate-45 group-hover:border-light-accent-text/50 group-hover:text-light-accent-text dark:border-white/10 dark:bg-white/[0.04] dark:text-on-surface-variant dark:group-hover:border-accent/50 dark:group-hover:text-accent">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
              <div className="relative">
                <span className="font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary">
                  Public Directory
                </span>
                <h3 className="mt-1 font-display text-3xl font-bold uppercase leading-none text-light-on-surface transition-colors group-hover:text-light-accent-text dark:text-on-surface dark:group-hover:text-accent sm:text-4xl">
                  Verified Creators
                </h3>
                <p className="mt-2.5 max-w-md text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                  Browse real profiles, connected social accounts, and sourced follower statistics
                  with exact update timestamps.
                </p>
              </div>
            </Link>

            <Link
              href="/admin"
              className="group nathlee-card nathlee-card-hover relative flex flex-col justify-between gap-8 overflow-hidden p-6 sm:p-7 lg:col-span-5"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-16 -right-12 h-48 w-48 rounded-full bg-accent/10 blur-3xl"
              />
              <div className="relative flex items-center justify-between gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl border border-light-outline bg-light-background text-light-accent-text dark:border-outline dark:bg-surface-container-low dark:text-accent">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <span className="grid h-10 w-10 place-items-center rounded-full border border-light-outline-variant bg-light-surface/70 text-light-on-surface-variant transition-all duration-300 group-hover:rotate-45 group-hover:border-light-accent-text/60 group-hover:text-light-accent-text dark:border-white/10 dark:bg-white/[0.04] dark:text-on-surface-variant dark:group-hover:border-accent/60 dark:group-hover:text-accent">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
              <div className="relative">
                <span className="font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-light-accent-text dark:text-accent">
                  Moderation
                </span>
                <h3 className="mt-1 font-display text-3xl font-bold uppercase leading-none text-light-on-surface transition-colors group-hover:text-light-accent-text dark:text-on-surface dark:group-hover:text-accent sm:text-4xl">
                  Verification Desk
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                  Separate platform and identity reviews, with a public submission queue and
                  transparent approval workflow.
                </p>
              </div>
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {PRINCIPLES.map((principle) => {
              const Icon = principle.icon;
              return (
                <div
                  key={principle.title}
                  className="nathlee-panel flex flex-col gap-3 p-5"
                >
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary dark:bg-accent/12 dark:text-accent">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <h3 className="font-title text-base font-semibold text-light-on-surface dark:text-on-surface">
                    {principle.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                    {principle.body}
                  </p>
                </div>
              );
            })}
          </div>
        </SectionReveal>
      </section>

      <section className="border-b border-light-outline-variant py-16 dark:border-outline-variant sm:py-20 lg:py-24">
        <SectionReveal className="nathlee-shell grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="order-2 lg:order-1 lg:col-span-5">
            <div className="nathlee-media-frame relative aspect-[16/10] shadow-[0_28px_70px_-36px_rgba(0,0,0,0.22)]">
              <ArtworkFrame
                src="/images/NathLee/nathleeb3.png"
                alt="Gehlee Dangca hugging a housemate while Nathan Garcia watches in the Pinoy Big Brother hallway"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
              <span className="absolute bottom-4 left-4 font-editorial text-2xl italic text-white">
                The people behind the universe
              </span>
            </div>
          </div>
          <div className="order-1 flex flex-col gap-4 lg:order-2 lg:col-span-7">
            <span className="nathlee-eyebrow">04 · Our Vision</span>
            <blockquote className="font-editorial text-3xl italic leading-[1.12] text-light-on-surface text-balance dark:text-on-surface sm:text-5xl">
              &ldquo;To build a creative space where every creator has a place to be discovered,
              appreciated, and remembered.&rdquo;
            </blockquote>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <Link href="/discover" className="nathlee-btn-primary h-11 px-5 text-[11px]">
                <span>Step Into the Archive</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link href="/community" className="nathlee-btn-secondary h-11 px-5 text-[11px]">
                Join the Community
              </Link>
            </div>
          </div>
        </SectionReveal>
      </section>
    </div>
  );
}
