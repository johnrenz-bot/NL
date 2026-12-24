import React from 'react';
import { ArrowUpRight, BookOpen, Instagram } from 'lucide-react';
import { SectionHeader } from '@/components/ui/PageHero';
import { ARTIST_ACCOUNTS, EDITORIAL_REFERENCES, type NathLeeId } from '@/lib/nathlee';

interface ReferencesSectionProps {
  /** Limit the list to specific artists. Omit for the full series list. */
  people?: NathLeeId[];
  index?: string;
  className?: string;
}

export function ReferencesSection({
  people,
  index = '06',
  className = '',
}: ReferencesSectionProps) {
  const references = people
    ? EDITORIAL_REFERENCES.filter((reference) =>
        reference.people.some((person) => people.includes(person))
      )
    : EDITORIAL_REFERENCES;
  const accounts = people
    ? ARTIST_ACCOUNTS.filter((account) => people.includes(account.person))
    : ARTIST_ACCOUNTS;

  return (
    <section
      id="references"
      className={`border-b border-light-outline-variant py-16 dark:border-outline-variant sm:py-20 lg:py-24 ${className}`}
    >
      <div className="nathlee-shell">
        <SectionHeader
          index={index}
          eyebrow="References & Credits"
          title="Sources behind the stories"
          description="Every biographical claim on this page is drawn from the independent coverage below. No article text is reproduced."
        />

        <ol className="mt-10 grid gap-3 sm:grid-cols-2">
          {references.map((reference) => (
            <li key={reference.id}>
              <a
                href={reference.url}
                target="_blank"
                rel="noreferrer noopener"
                className="nathlee-card nathlee-card-hover group flex h-full flex-col gap-2 p-5"
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-light-accent-text dark:text-accent">
                    {reference.publication}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-light-on-surface-variant transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 dark:text-on-surface-variant" />
                </span>
                <span className="font-title text-[15px] font-semibold leading-snug text-light-on-surface dark:text-on-surface">
                  {reference.title}
                </span>
                <span className="mt-auto flex items-center gap-2 pt-2 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
                  {reference.date}
                  <span className="h-1 w-1 rounded-full bg-current opacity-40" />
                  <span
                    className={
                      reference.people.includes('nath') ? 'text-[#2F6B45] dark:text-nath-mint' : 'text-[#BE185D] dark:text-nath-pink'
                    }
                  >
                    {reference.people.includes('nath') ? 'Nath' : 'Lee'}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ol>

        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <div className="nathlee-panel p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-light-accent-text dark:text-accent">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Editorial sources
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              GMA Network, ABS-CBN, Cebu Daily News, Preview, PEP.ph and their contributors. These
              publications are independent of NathLee Creative Universe; each link opens the original
              article.
            </p>
          </div>

          <div className="nathlee-panel p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-light-accent-text dark:text-accent">
              <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
              Official &amp; artist accounts
            </h2>
            <ul className="mt-2.5 flex flex-col gap-3">
              {accounts.map((account) => (
                <li key={`${account.platform}-${account.handle}`}>
                  <a
                    href={account.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="group inline-flex items-center gap-1.5 text-sm font-semibold text-light-on-surface dark:text-on-surface"
                  >
                    {account.platform} · {account.handle}
                    <ArrowUpRight className="h-3 w-3 text-light-on-surface-variant transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 dark:text-on-surface-variant" />
                  </a>
                  <p className="mt-0.5 text-xs leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                    {account.note}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              These accounts belong to the artists and their teams, not to this archive.
            </p>
          </div>
        </div>

        <p className="mt-8 max-w-4xl font-label text-[10px] font-semibold uppercase leading-relaxed tracking-[0.1em] text-light-on-surface-variant/80 dark:text-on-surface-variant/80">
          NathLee Creative Universe is an independent, fan-driven archive. This page is not
          affiliated with or endorsed by the artists, Star Magic, ABS-CBN, GMA Network, Universal
          Records Philippines, or F&amp;F Entertainment.
        </p>
      </div>
    </section>
  );
}
