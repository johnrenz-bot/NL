'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Home, RotateCcw } from 'lucide-react';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Route error:', error);
  }, [error]);

  return (
    <div className="nathlee-shell flex min-h-[62vh] flex-col items-start justify-center gap-5 py-16 sm:py-24">
      <span className="nathlee-eyebrow">Something went wrong</span>
      <h1 className="nathlee-page-title max-w-3xl">
        A page slipped out of the{' '}
        <span className="nathlee-editorial font-semibold normal-case text-light-accent-text dark:text-accent">
          frame
        </span>
      </h1>
      <p className="nathlee-lede max-w-xl">
        We hit an unexpected problem while loading this page. You can try again, or head back to the
        archive and keep exploring.
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2.5 sm:gap-3">
        <button type="button" onClick={reset} className="nathlee-btn-primary h-11 px-5 text-[11px]">
          <RotateCcw className="h-4 w-4" />
          Try Again
        </button>
        <Link href="/" className="nathlee-btn-secondary h-11 px-5 text-[11px]">
          <Home className="h-4 w-4" />
          Back Home
        </Link>
      </div>
      {error.digest && (
        <p className="font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-light-on-surface-variant dark:text-on-surface-variant">
          Reference: {error.digest}
        </p>
      )}
    </div>
  );
}
