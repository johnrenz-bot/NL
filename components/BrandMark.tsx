import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

/** Official brand assets — kept at their original paths so they stay the single source of truth. */
export const BRAND_ICON_SRC = '/images/Logo/Abstract.png';
export const BRAND_WORDMARK_SRC = '/images/Logo/Nathlee_logotext.png';
export const BRAND_ICON_DIMENSIONS = { width: 1672, height: 941 } as const;
export const BRAND_WORDMARK_DIMENSIONS = { width: 2172, height: 724 } as const;

interface BrandLogoProps {
  /** `icon` = Abstract mark (1672×941), `wordmark` = full NathLee text logo (2172×724). */
  variant?: 'icon' | 'wordmark';
  alt?: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}

/**
 * Renders an official NathLee logo with its intrinsic proportions preserved.
 * The artwork files themselves are never cropped, stretched, or recolored;
 * callers only control the rendered height/width through `className`.
 */
export function BrandLogo({
  variant = 'icon',
  alt = '',
  className = '',
  sizes,
  priority = false,
}: BrandLogoProps) {
  const isIcon = variant === 'icon';
  return (
    <Image
      src={isIcon ? BRAND_ICON_SRC : BRAND_WORDMARK_SRC}
      alt={alt}
      width={isIcon ? BRAND_ICON_DIMENSIONS.width : BRAND_WORDMARK_DIMENSIONS.width}
      height={isIcon ? BRAND_ICON_DIMENSIONS.height : BRAND_WORDMARK_DIMENSIONS.height}
      sizes={sizes ?? (isIcon ? '96px' : '320px')}
      priority={priority}
      draggable={false}
      className={`nathlee-logo-img select-none object-contain ${className}`}
    />
  );
}

interface BrandMarkProps {
  href?: string;
  compact?: boolean;
  inverted?: boolean;
  /**
   * `lockup` = Abstract mark + NATHLEE identity text (navbar, admin header, mobile menu).
   * `full` = official NathLee text logo (footer branding).
   */
  variant?: 'lockup' | 'full';
  priority?: boolean;
  className?: string;
}

export function BrandMark({
  href = '/',
  compact = false,
  inverted = false,
  variant = 'lockup',
  priority = false,
  className = '',
}: BrandMarkProps) {
  const content =
    variant === 'full' ? (
      <span className={`inline-flex items-center ${className}`}>
        <BrandLogo
          variant="wordmark"
          alt="NathLee Creative Universe"
          priority={priority}
          sizes="(max-width: 640px) 236px, 320px"
          className="h-auto w-[236px] max-w-full drop-shadow-[0_0_26px_rgba(94,158,111,0.16)] sm:w-[320px]"
        />
      </span>
    ) : (
      <span className={`inline-flex items-center gap-1.5 ${className}`}>
        <BrandLogo
          variant="icon"
          priority={priority}
          sizes={compact ? '72px' : '92px'}
          className={`w-auto shrink-0 ${compact ? '-mx-2.5 h-10' : '-mx-3 h-11 sm:h-12'}`}
        />
        <span className="flex min-w-0 flex-col leading-none">
          <span
            className={`font-display font-extrabold uppercase tracking-[0.06em] ${
              compact ? 'text-[21px] sm:text-[22px]' : 'text-[23px] sm:text-[24px]'
            } ${inverted ? 'text-white' : 'text-light-on-surface dark:text-on-surface'}`}
          >
            NATHLEE
          </span>
          {!compact && (
            <span
              className={`mt-1 hidden font-label text-[9px] font-semibold uppercase tracking-[0.26em] sm:block ${
                inverted ? 'text-white/55' : 'text-light-on-surface-variant dark:text-on-surface-variant'
              }`}
            >
              Creative Universe
            </span>
          )}
        </span>
      </span>
    );

  if (!href) return content;
  return (
    <Link
      href={href}
      className="group inline-flex w-fit shrink-0 items-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-light-accent-text dark:focus-visible:ring-accent"
    >
      {content}
      <span className="sr-only">Home</span>
    </Link>
  );
}
