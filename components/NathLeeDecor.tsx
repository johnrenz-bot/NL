import React from 'react';

/**
 * Lightweight decorative elements for the landing page: flowing ribbon
 * lines and a sparse spark field. Everything is pure SVG/CSS, aria-hidden,
 * and animated by classes that respect prefers-reduced-motion.
 */

export function Ribbon({
  className = '',
  greenColor = '#A5F3C4',
}: {
  className?: string;
  greenColor?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 600 600"
      fill="none"
      className={`nl-ribbon ${className}`}
    >
      <path
        className="nl-ribbon-path"
        d="M-40 430C80 340 150 470 268 384C376 306 342 196 452 168C522 150 564 216 640 262"
        stroke={greenColor}
        strokeOpacity="0.65"
        strokeWidth="1.4"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        className="nl-ribbon-path nl-ribbon-path-slow"
        d="M-50 452C74 366 156 492 276 402C388 318 354 214 468 186C538 170 580 230 650 282"
        stroke="#F4A7D7"
        strokeOpacity="0.6"
        strokeWidth="1"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        className="nl-ribbon-path nl-ribbon-path-fast"
        d="M-30 408C90 320 140 444 258 360C368 282 330 174 440 142C512 122 552 196 636 238"
        stroke="#FFFFFF"
        strokeOpacity="0.28"
        strokeWidth="0.8"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />

      <circle cx="268" cy="384" r="2" fill={greenColor} fillOpacity="0.8" />
      <circle cx="452" cy="168" r="1.6" fill="#F4A7D7" fillOpacity="0.9" />
      <circle cx="140" cy="452" r="1.2" fill="#FFFFFF" fillOpacity="0.6" />
    </svg>
  );
}

export function RibbonDivider({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative flex items-center justify-center overflow-hidden ${className}`}
    >
      <svg
        viewBox="0 0 1200 64"
        fill="none"
        preserveAspectRatio="none"
        className="nl-divider-svg h-14 w-full max-w-5xl"
      >
        <path
          d="M0 34C180 8 340 56 560 32C760 10 980 54 1200 30"
          stroke="#A5F3C4"
          strokeOpacity="0.6"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M0 42C200 18 360 64 580 40C780 18 1000 62 1200 38"
          stroke="#F4A7D7"
          strokeOpacity="0.55"
          strokeWidth="0.8"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="absolute h-1 w-1 rotate-45 bg-nath-mint/80" />
      <span className="absolute h-1 w-1 -translate-x-6 rotate-45 bg-nath-pink/80" />
    </div>
  );
}

const SPARKS = [
  { left: '8%', top: '22%', size: 3, delay: '0s', duration: '9s', tone: 'mint' },
  { left: '16%', top: '64%', size: 2, delay: '2.4s', duration: '11s', tone: 'pink' },
  { left: '27%', top: '12%', size: 2, delay: '5.1s', duration: '10s', tone: 'white' },
  { left: '38%', top: '78%', size: 3, delay: '1.2s', duration: '12s', tone: 'mint' },
  { left: '46%', top: '34%', size: 2, delay: '6.8s', duration: '9.5s', tone: 'pink' },
  { left: '57%', top: '18%', size: 2, delay: '3.6s', duration: '10.5s', tone: 'white' },
  { left: '63%', top: '58%', size: 3, delay: '0.8s', duration: '13s', tone: 'mint' },
  { left: '72%', top: '30%', size: 2, delay: '4.4s', duration: '9s', tone: 'pink' },
  { left: '81%', top: '72%', size: 2, delay: '7.2s', duration: '11.5s', tone: 'white' },
  { left: '88%', top: '16%', size: 3, delay: '2s', duration: '10s', tone: 'mint' },
  { left: '93%', top: '48%', size: 2, delay: '5.8s', duration: '12.5s', tone: 'pink' },
  { left: '52%', top: '86%', size: 2, delay: '8.4s', duration: '10s', tone: 'white' },
] as const;

export function SparkField({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none ${className}`}>
      {SPARKS.map((spark, index) => (
        <span
          key={index}
          className={`nl-spark nl-spark-${spark.tone}`}
          style={{
            left: spark.left,
            top: spark.top,
            width: `${spark.size}px`,
            height: `${spark.size}px`,
            animationDelay: spark.delay,
            animationDuration: spark.duration,
          }}
        />
      ))}
    </div>
  );
}
