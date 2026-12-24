'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useUniverse } from '@/components/UniverseContext';
import { EDITORIAL_EASE } from '@/components/EditorialMotion';
import { BrandLogo } from '@/components/BrandMark';

/**
 * Branded first-paint loader. It only appears when real archive data is still
 * loading after a short grace period, so fast loads never flash an overlay.
 */
export function BrandBoot() {
  const { loadingData } = useUniverse();
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (dismissed || !loadingData) return;
    const timer = window.setTimeout(() => setVisible(true), 420);
    return () => window.clearTimeout(timer);
  }, [loadingData, dismissed]);

  // Safety net: never trap the UI behind the boot screen if a network request stalls.
  useEffect(() => {
    if (dismissed) return;
    const maxTimer = window.setTimeout(() => setDismissed(true), 8000);
    return () => window.clearTimeout(maxTimer);
  }, [dismissed]);

  useEffect(() => {
    if (!loadingData && visible) {
      const timer = window.setTimeout(() => setDismissed(true), 520);
      return () => window.clearTimeout(timer);
    }
  }, [loadingData, visible]);

  const show = visible && loadingData && !dismissed;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="nathlee-boot"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.42, ease: EDITORIAL_EASE } }}
          transition={{ duration: 0.28 }}
          role="status"
          aria-live="polite"
          aria-label="Loading NATHLEE Creative Universe"
          className="nathlee-boot fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#0A0A0A] text-white"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'radial-gradient(ellipse 54% 44% at 40% 36%, rgba(94,158,111,0.17) 0%, transparent 70%), radial-gradient(ellipse 46% 40% at 64% 66%, rgba(244,114,182,0.15) 0%, transparent 70%)',
            }}
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 nathlee-grid-lines opacity-50" />

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EDITORIAL_EASE, delay: 0.04 }}
            className="relative flex w-full max-w-[460px] flex-col items-center gap-4 px-6 text-center sm:gap-5"
          >
            <div className="nathlee-boot-logo-float relative flex items-center justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-2 top-1 h-36 w-56 rounded-full bg-[#5E9E6F]/20 blur-3xl sm:h-44 sm:w-72"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-2 bottom-0 h-32 w-48 rounded-full bg-[#F472B6]/20 blur-3xl sm:h-40 sm:w-64"
              />
              <BrandLogo
                variant="icon"
                priority
                sizes="(max-width: 640px) 280px, 360px"
                className="nathlee-boot-logo-glow relative h-auto w-[280px] sm:w-[360px]"
              />
            </div>

            <BrandLogo
              variant="wordmark"
              priority
              sizes="(max-width: 640px) 236px, 300px"
              className="-mt-1 h-auto w-[236px] sm:w-[300px]"
            />

            <div className="mt-1 flex items-end gap-1.5" aria-hidden="true">
              {[0, 1, 2, 3, 4, 5, 6].map((bar) => (
                <span
                  key={bar}
                  className={`nathlee-boot-bar block h-5 w-1 rounded-full ${
                    bar % 2 === 0 ? 'bg-[#5E9E6F]' : 'bg-[#F472B6]'
                  }`}
                  style={{ animationDelay: `${bar * 90}ms` }}
                />
              ))}
            </div>

            <div className="flex flex-col items-center gap-1.5">
              <span className="font-label text-[11px] font-semibold uppercase tracking-[0.18em] text-white/80">
                Assembling the archive
              </span>
              <span className="font-editorial text-base italic text-white/50">
                Reels, AUs, fan art &amp; the people behind them
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
