import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { SectionReveal } from '@/components/EditorialMotion';
import { SectionHeader } from '@/components/ui/PageHero';
import { ParallaxImage } from '@/components/nathlee/ParallaxImage';
import { PROFILES, galleryImage } from '@/lib/nathlee';
import { NathLeeNameText } from '@/components/NathLeeNameText';

export function MeetTheTwo() {
  return (
    <section className="border-b border-light-outline-variant py-16 dark:border-outline-variant sm:py-20 lg:py-24">
      <div className="nathlee-shell">
        <SectionHeader
          index="02 / 03"
          eyebrow="The Artists"
          title={
            <>
              Two names. Two worlds.
              <br />
              One{' '}
              <span className="nathlee-editorial font-semibold normal-case text-primary">
                creative universe.
              </span>
            </>
          }
          description="Separate journeys, separate stages—the two artists behind NathLee, documented from independent entertainment coverage."
        />

        <div className="mt-12 flex flex-col gap-16 sm:mt-16 sm:gap-24">
          {PROFILES.map((profile, index) => {
            const hero = galleryImage(profile.heroImageId);
            const second = galleryImage(profile.galleryIds[1] ?? profile.heroImageId);
            const flip = index % 2 === 1;
            const isNath = profile.id === 'nath';
            return (
              <SectionReveal key={profile.id}>
                <article className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
                  <div className={`relative lg:col-span-7 ${flip ? 'lg:order-2' : ''}`}>
                    <div className="group relative aspect-[4/3] overflow-hidden rounded-[1.5rem] border border-light-outline-variant bg-light-surface-container dark:border-white/10 dark:bg-surface-container-low sm:aspect-[16/10]">
                      <ParallaxImage
                        src={hero.src}
                        alt={hero.alt}
                        sizes="(max-width: 1024px) 100vw, 58vw"
                        objectPosition={profile.heroPosition}
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                      <span
                        className={`pointer-events-none absolute left-5 top-5 font-label text-[9px] font-semibold uppercase tracking-[0.22em] ${
                          isNath ? 'text-nath-mint' : 'text-nath-pink'
                        }`}
                      >
                        {profile.city}
                      </span>
                      <span className="pointer-events-none absolute bottom-4 right-5 font-display text-6xl font-extrabold uppercase leading-none text-white/95 sm:text-7xl">
                        {profile.mononym}
                      </span>
                      <span className="pointer-events-none absolute bottom-6 left-5 font-editorial text-xl italic text-white/75">
                        {isNath ? 'Hip-hop · Streetwear' : 'K-pop · Performance'}
                      </span>
                    </div>
                    <div
                      className={`absolute -bottom-8 hidden aspect-[4/5] w-28 overflow-hidden rounded-2xl border-4 border-light-background shadow-[0_24px_50px_-24px_rgba(0,0,0,0.5)] dark:border-[#0A0A0A] sm:block sm:w-36 ${
                        flip ? 'right-6' : 'left-6'
                      }`}
                    >
                      <Image
                        src={second.src}
                        alt={second.alt}
                        fill
                        sizes="150px"
                        className="object-cover"
                      />
                    </div>
                  </div>

                  <div className={`flex flex-col lg:col-span-5 ${flip ? 'lg:order-1' : ''}`}>
                    <span className="nathlee-eyebrow">
                      Profile 0{index + 1} · {isNath ? 'Hip-hop' : 'K-pop'}
                    </span>
                    <h2 className="mt-3 font-display text-4xl font-extrabold uppercase leading-[0.95] tracking-tight text-light-on-surface dark:text-on-surface sm:text-5xl">
                      <NathLeeNameText>{profile.name}</NathLeeNameText>
                    </h2>
                    <p
                      className={`mt-2 font-editorial text-xl italic ${
                        isNath
                          ? 'text-[#2F6B45] dark:text-nath-mint'
                          : 'text-[#BE185D] dark:text-nath-pink'
                      }`}
                    >
                      <NathLeeNameText>{profile.alias}</NathLeeNameText>
                    </p>
                    <p className="mt-4 text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant sm:text-base">
                      {profile.lead}
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      {profile.disciplines.slice(0, 4).map((discipline) => (
                        <span key={discipline} className="nathlee-chip">
                          {discipline}
                        </span>
                      ))}
                    </div>
                    <div className="mt-6">
                      <Link
                        href={profile.route}
                        className={`group inline-flex h-11 items-center gap-2 rounded-full px-5 font-label text-[10px] font-semibold uppercase tracking-[0.14em] transition-transform duration-200 hover:scale-[1.02] active:scale-95 motion-reduce:transition-none ${
                          isNath
                            ? 'bg-primary text-on-primary'
                            : 'bg-accent text-on-accent'
                        }`}
                      >
                        Explore {profile.mononym}&apos;s profile
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              </SectionReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
