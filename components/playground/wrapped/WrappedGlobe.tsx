'use client';

import React, { useId } from 'react';
import {
  WRAPPED_GLOBE_GEOMETRY,
  WRAPPED_GLOBE_LAND_PATHS,
} from './posterKit';
import styles from './wrapped.module.css';

export { WRAPPED_GLOBE_GEOMETRY, WRAPPED_GLOBE_LAND_PATHS };

export interface WrappedGlobeProps {
  className?: string;
  label?: string | null;
  compact?: boolean;
  /** Rim gradient, left → mid → right. Defaults to the NathLee lime/teal/pink. */
  accentLeft?: string;
  accentMid?: string;
  accentRight?: string;
  glowLeft?: string;
  glowRight?: string;
  landFill?: string;
}

/**
 * Glowing horizon globe echoing the bottom of welcome.png. Every measurement
 * is expressed in cqw inside an inline-size container, so one component works
 * in the compact entry preview, both poster editions and the 1080×1920 export.
 */
export function WrappedGlobe({
  className = '',
  label = 'NATHLEE UNIVERSE',
  compact = false,
  accentLeft = '#A3E635',
  accentMid = '#A5F3C4',
  accentRight = '#F472B6',
  glowLeft = 'rgba(163, 230, 53, 0.58)',
  glowRight = 'rgba(244, 114, 180, 0.54)',
  landFill = 'rgba(163, 230, 53, 0.07)',
}: WrappedGlobeProps) {
  const gradientId = `nl-globe-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <div
      className={`${styles.globe} ${compact ? styles.globeCompact : ''} pointer-events-none w-full overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <div className="absolute inset-0" style={{ containerType: 'inline-size' }}>
        {/* Wide, soft atmospheric bloom rising above the horizon */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '5.2cqw',
            width: '144cqw',
            height: '168cqw',
            transform: 'translateX(-50%)',
            borderRadius: '9999px',
            background: `linear-gradient(90deg, ${glowLeft} 0%, ${accentMid}66 50%, ${glowRight} 100%)`,
            filter: 'blur(4.8cqw)',
            opacity: 0.9,
          }}
        />
        {/* Tighter rim bloom right above the dome */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '7.3cqw',
            width: '134cqw',
            height: '162cqw',
            transform: 'translateX(-50%)',
            borderRadius: '9999px',
            background: `linear-gradient(90deg, ${glowLeft} 0%, ${accentMid}55 50%, ${glowRight} 100%)`,
            filter: 'blur(1.5cqw)',
            opacity: 0.8,
          }}
        />

        {/* Dark globe dome */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: `${WRAPPED_GLOBE_GEOMETRY.domeTopCqw}cqw`,
            width: `${WRAPPED_GLOBE_GEOMETRY.domeWidthCqw}cqw`,
            height: `${WRAPPED_GLOBE_GEOMETRY.domeHeightCqw}cqw`,
            transform: 'translateX(-50%)',
            borderRadius: '9999px',
            background:
              'linear-gradient(180deg, #151b18 0%, #0b0f0e 26%, #060808 62%)',
            boxShadow: `inset 0 0.42cqw 0.5cqw -0.25cqw rgba(255, 255, 255, 0.32), -3.4cqw -0.9cqw 4.8cqw -1cqw ${glowLeft}, 3.4cqw -0.9cqw 4.8cqw -1cqw ${glowRight}`,
            overflow: 'hidden',
          }}
        >
          <svg
            viewBox={`0 0 ${WRAPPED_GLOBE_GEOMETRY.landViewBoxWidth} ${WRAPPED_GLOBE_GEOMETRY.landViewBoxHeight}`}
            preserveAspectRatio="xMidYMin meet"
            style={{
              position: 'absolute',
              left: '50%',
              top: `${WRAPPED_GLOBE_GEOMETRY.landTopCqw}cqw`,
              width: `${WRAPPED_GLOBE_GEOMETRY.landWidthCqw}cqw`,
              height: `${WRAPPED_GLOBE_GEOMETRY.landHeightCqw}cqw`,
              transform: 'translateX(-50%)',
              overflow: 'visible',
              filter: `drop-shadow(0 0 0.5cqw ${glowLeft})`,
            }}
          >
            <defs>
              <linearGradient
                id={gradientId}
                gradientUnits="userSpaceOnUse"
                x1={WRAPPED_GLOBE_GEOMETRY.landGradientFrom}
                y1="0"
                x2={WRAPPED_GLOBE_GEOMETRY.landGradientTo}
                y2="0"
              >
                <stop offset="0%" stopColor={accentLeft} />
                <stop offset="50%" stopColor={accentMid} />
                <stop offset="100%" stopColor={accentRight} />
              </linearGradient>
            </defs>
            <g
              fill={landFill}
              stroke={`url(#${gradientId})`}
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              {WRAPPED_GLOBE_LAND_PATHS.map((d) => (
                <path key={d} d={d} />
              ))}
            </g>
          </svg>
        </div>

        {/* Horizon brand label */}
        {label ? (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: `${WRAPPED_GLOBE_GEOMETRY.labelBottomCqw}cqw`,
              textAlign: 'center',
              fontFamily: 'var(--font-commissioner), "Commissioner", sans-serif',
              fontWeight: 600,
              fontSize: `${WRAPPED_GLOBE_GEOMETRY.labelFontCqw}cqw`,
              letterSpacing: `${WRAPPED_GLOBE_GEOMETRY.labelTrackingEm}em`,
              textTransform: 'uppercase',
              lineHeight: 1,
              color: 'rgba(255, 255, 255, 0.95)',
              textShadow: '0 0.2cqw 0.8cqw rgba(0, 0, 0, 0.78)',
              whiteSpace: 'nowrap',
            }}
          >
            {label}
          </div>
        ) : null}
      </div>
    </div>
  );
}
