import Link from 'next/link';
import { Compass, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 nathlee-grid-lines opacity-70 dark:opacity-40"
      />
      <div
        aria-hidden="true"
        className="nathlee-glow -left-24 top-0 h-72 w-72 bg-primary/20"
      />
      <div
        aria-hidden="true"
        className="nathlee-glow right-0 top-16 h-64 w-64 bg-accent/10 dark:bg-accent/[0.07]"
      />

      <section className="relative nathlee-shell flex min-h-[62vh] flex-col items-start justify-center gap-5 py-16 sm:py-24">
        <span className="nathlee-eyebrow">Error 404 — Off the map</span>
        <h1 className="nathlee-page-title max-w-3xl">
          This page has left the{' '}
          <span className="nathlee-editorial font-semibold normal-case text-light-accent-text dark:text-accent">
            Universe
          </span>
        </h1>
        <p className="nathlee-lede max-w-xl">
          The route you followed does not exist, may have been retired, or the link is out of date.
          Head back to the archive and keep exploring.
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2.5 sm:gap-3">
          <Link href="/" className="nathlee-btn-primary h-11 px-5 text-[11px]">
            <Home className="h-4 w-4" />
            Back Home
          </Link>
          <Link href="/discover" className="nathlee-btn-secondary h-11 px-5 text-[11px]">
            <Compass className="h-4 w-4" />
            Browse Archive
          </Link>
        </div>
      </section>
    </div>
  );
}
