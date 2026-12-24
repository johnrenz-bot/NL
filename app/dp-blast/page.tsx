import type { Metadata } from 'next';
import { DpBlastCreator } from '@/components/dp-blast/DpBlastCreator';

export const metadata: Metadata = {
  title: 'DP Blast Creator | NathLee Creative Universe',
  description:
    'Create your own NathLee profile picture: add a photo, choose a Circle or Star frame in the Gehlee, Nathan or NathLee colourway, and download your DP as a PNG.',
};

export default function DpBlastPage() {
  return (
    <div className="relative overflow-hidden border-b border-light-outline-variant dark:border-outline-variant">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 55% 45% at 15% 10%, rgba(244,114,182,0.14) 0%, transparent 62%), radial-gradient(ellipse 45% 40% at 85% 20%, rgba(163,230,53,0.12) 0%, transparent 60%), radial-gradient(ellipse 60% 50% at 50% 100%, rgba(244,114,182,0.08) 0%, transparent 68%)',
        }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 nathlee-grid-lines opacity-20 dark:opacity-25" />

      <div className="nathlee-shell relative py-10 sm:py-14 lg:py-16">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-end lg:gap-10">
          <header className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface/70 px-3 py-1.5 font-label text-[10px] font-semibold uppercase tracking-[0.18em] text-light-on-surface-variant backdrop-blur-sm dark:border-white/10 dark:bg-white/[0.04] dark:text-on-surface-variant">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F472B6]" aria-hidden="true" />
              DP Blast · Universe 2026
            </span>
            <h1 className="mt-5 font-display text-[clamp(2.6rem,7vw,5.2rem)] font-extrabold uppercase leading-[0.88] tracking-[-0.04em] text-light-on-surface dark:text-on-surface">
              Make your
              <span className="mt-1 block">
                <span className="nathlee-editorial bg-gradient-to-r from-[#F472B6] via-light-on-surface to-[#A3E635] bg-clip-text font-semibold normal-case text-transparent dark:via-white">
                  NathLee DP
                </span>
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant sm:text-base">
              Pick a frame, drop in your photo, and join the blast. Your image stays on your device — download a ready-to-post PNG in seconds.
            </p>
          </header>

          <div className="grid gap-3 sm:grid-cols-3 lg:pb-2">
            {[
              { value: '06', label: 'Frames', note: 'Circle & Star styles' },
              { value: '01', label: 'Your photo', note: 'Private, in-browser' },
              { value: 'PNG', label: 'Export', note: 'Ready to share' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-[1.25rem] border border-light-outline-variant/80 bg-light-surface/55 px-4 py-4 backdrop-blur-sm dark:border-white/[0.08] dark:bg-white/[0.03]"
              >
                <p className="font-display text-2xl font-extrabold uppercase leading-none tracking-tight text-light-on-surface dark:text-on-surface">
                  {item.value}
                </p>
                <p className="mt-2 font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C85E96] dark:text-[#F9A8D4]">
                  {item.label}
                </p>
                <p className="mt-1 text-xs text-light-on-surface-variant dark:text-on-surface-variant">
                  {item.note}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 sm:mt-12">
          <DpBlastCreator />
        </div>
      </div>
    </div>
  );
}
