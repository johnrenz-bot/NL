'use client';

import React, { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { EDITORIAL_EASE } from '@/components/EditorialMotion';

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

let scrollLockCount = 0;

function useDialogA11y(
  open: boolean,
  onClose: () => void,
  panelRef: React.RefObject<HTMLElement | null>
) {
  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const body = document.body;
    const previousOverflow = body.style.overflow;
    const previousPaddingRight = body.style.paddingRight;

    scrollLockCount += 1;
    if (scrollLockCount === 1) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      body.style.overflow = 'hidden';
      if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const focusTimer = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const first = panel.querySelector<HTMLElement>(FOCUSABLE);
      (first || panel).focus({ preventScroll: true });
    }, 40);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const nodes = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (node) => node.offsetParent !== null || node === document.activeElement
      );
      if (nodes.length === 0) {
        event.preventDefault();
        panel.focus({ preventScroll: true });
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown);
      scrollLockCount = Math.max(0, scrollLockCount - 1);
      if (scrollLockCount === 0) {
        body.style.overflow = previousOverflow;
        body.style.paddingRight = previousPaddingRight;
      }
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [open, onClose, panelRef]);
}

const subscribeNoop = () => () => {};

/** True only after hydration, so portals never render during SSR. */
function useMounted() {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
}

const SIZE_CLASS: Record<string, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-2xl',
  '2xl': 'max-w-4xl',
};

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  label: string;
  children: React.ReactNode;
  size?: keyof typeof SIZE_CLASS;
  className?: string;
  eyebrow?: string;
  title?: string;
  description?: string;
  hideClose?: boolean;
  mobileSheet?: boolean;
}

export function Modal({
  open,
  onClose,
  label,
  children,
  size = 'lg',
  className = '',
  eyebrow,
  title,
  description,
  hideClose = false,
  mobileSheet = true,
}: ModalProps) {
  const mounted = useMounted();
  const panelRef = useRef<HTMLDivElement>(null);
  const handleClose = useCallback(() => onClose(), [onClose]);
  useDialogA11y(open, handleClose, panelRef);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[70] nathlee-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-5"
          onClick={handleClose}
        >
          <motion.div
            key="modal-panel"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            initial={{ opacity: 0, y: 28, scale: 0.975 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.32, ease: EDITORIAL_EASE }}
            onClick={(event) => event.stopPropagation()}
            className={`relative w-full ${SIZE_CLASS[size]} nathlee-modal-surface max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto overscroll-contain nathlee-modal-mobile-sheet ${className}`}
          >
            {(eyebrow || title || description || !hideClose) && (
              <div className="flex items-start justify-between gap-4 border-b border-light-outline-variant dark:border-outline-variant px-5 py-4 sm:px-7 sm:py-5">
                <div className="min-w-0">
                  {eyebrow && (
                    <span className="font-label text-[11px] font-semibold uppercase tracking-[0.16em] text-light-accent-text dark:text-accent">
                      {eyebrow}
                    </span>
                  )}
                  {title && (
                    <h2 className="mt-1 font-display text-2xl font-bold uppercase leading-none text-light-on-surface dark:text-on-surface sm:text-3xl">
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p className="mt-2 text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                      {description}
                    </p>
                  )}
                </div>
                {!hideClose && (
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Close dialog"
                    className="nathlee-btn-icon shrink-0 !h-9 !w-9"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  label: string;
  children: React.ReactNode;
  width?: string;
  className?: string;
}

export function Drawer({
  open,
  onClose,
  label,
  children,
  width = 'max-w-md',
  className = '',
}: DrawerProps) {
  const mounted = useMounted();
  const panelRef = useRef<HTMLElement>(null);
  const handleClose = useCallback(() => onClose(), [onClose]);
  useDialogA11y(open, handleClose, panelRef);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[70] nathlee-modal-backdrop flex justify-end"
          onClick={handleClose}
        >
          <motion.aside
            key="drawer-panel"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.34, ease: EDITORIAL_EASE }}
            onClick={(event) => event.stopPropagation()}
            className={`w-full ${width} h-full nathlee-drawer-surface flex flex-col ${className}`}
          >
            {children}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
