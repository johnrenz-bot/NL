'use client';

import React, { useRef } from 'react';
import Image from 'next/image';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';

interface ParallaxImageProps {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  objectPosition?: string;
  priority?: boolean;
}

/**
 * Subtle scroll parallax for editorial photography. Falls back to a plain
 * image when the visitor prefers reduced motion.
 */
export function ParallaxImage({
  src,
  alt,
  sizes,
  className = '',
  objectPosition,
  priority = false,
}: ParallaxImageProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], ['-4%', '4%']);

  return (
    <div ref={frameRef} className="absolute inset-0 overflow-hidden">
      <motion.div
        style={{ y: reduceMotion ? 0 : y }}
        className="absolute inset-x-0 -inset-y-[6%]"
      >
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          style={{ objectPosition }}
          className={className}
        />
      </motion.div>
    </div>
  );
}
