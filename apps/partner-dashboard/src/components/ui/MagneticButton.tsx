'use client';

import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useEffect, useRef } from 'react';

// Max magnetic offset in px. Keep MAX_PULL_X + hover-scale growth below the
// gap between sibling buttons so neighbours never overlap.
const MAX_PULL_X = 6;
const MAX_PULL_Y = 4;

interface MagneticButtonProps {
  children: React.ReactNode;
  className?: string;
  href?: string;
  onClick?: () => void;
}

export function MagneticButton({ children, className = '', href, onClick }: MagneticButtonProps) {
  const buttonRef = useRef<HTMLAnchorElement | HTMLButtonElement>(null);
  const motionX = useMotionValue(0);
  const motionY = useMotionValue(0);
  const springX = useSpring(motionX, { stiffness: 150, damping: 15, mass: 0.1 });
  const springY = useSpring(motionY, { stiffness: 150, damping: 15, mass: 0.1 });

  useEffect(() => {
    const button = buttonRef.current;
    const supportsHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!button || !supportsHover || reduceMotion) return;

    const handleMouseMove = (e: Event) => {
      const me = e as MouseEvent;
      const rect = button.getBoundingClientRect();
      const halfW = rect.width / 2;
      const halfH = rect.height / 2;
      if (halfW === 0 || halfH === 0) return;

      // Normalise the cursor offset to -1..1 so wide buttons don't drift
      // further than narrow ones, then cap the pull. An uncapped pull
      // (30% of the raw offset) moved a ~260px button ~35px, which is far
      // more than the 12px gap between adjacent CTAs, so it overlapped them.
      const nx = Math.max(-1, Math.min(1, (me.clientX - rect.left - halfW) / halfW));
      const ny = Math.max(-1, Math.min(1, (me.clientY - rect.top - halfH) / halfH));
      motionX.set(nx * MAX_PULL_X);
      motionY.set(ny * MAX_PULL_Y);
    };

    const handleMouseLeave = () => {
      motionX.set(0);
      motionY.set(0);
    };

    button.addEventListener('mousemove', handleMouseMove);
    button.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      button.removeEventListener('mousemove', handleMouseMove);
      button.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [motionX, motionY]);

  // The union of motion.a | motion.button accepts different ref/attr shapes,
  // so declaring the intrinsic type keeps every attribute type-checked without
  // a forced cast.
  const Component: React.ElementType = href ? motion.a : motion.button;

  return (
    <Component
      ref={buttonRef}
      href={href}
      onClick={onClick}
      className={`cursor-pointer ${className}`}
      // eslint-disable-next-line no-restricted-syntax -- framer-motion transform deltas (x/y) are spring motion values, not CSS; they are not expressible as Tailwind utilities and must be applied via the style prop.
      style={{ x: springX, y: springY }}
    >
      {children}
    </Component>
  );
}
