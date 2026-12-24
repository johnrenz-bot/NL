'use client';

import { useEffect, useRef } from 'react';

/** A low-cost ambient pointer glow; never replaces or obscures the native cursor. */
export function AmbientCursor() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reducedMotion.matches) return;

    let frame = 0;
    let x = -100;
    let y = -100;
    const onMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        if (glowRef.current) {
          glowRef.current.style.setProperty('--cursor-x', `${x}px`);
          glowRef.current.style.setProperty('--cursor-y', `${y}px`);
          glowRef.current.dataset.visible = 'true';
        }
        frame = 0;
      });
    };
    const onLeave = () => {
      if (glowRef.current) glowRef.current.dataset.visible = 'false';
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return <div aria-hidden="true" ref={glowRef} className="nl-cursor-glow" />;
}
