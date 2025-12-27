/**
 * Motion Components
 * 
 * Animated components using Framer Motion with accessibility support
 */

import { motion, HTMLMotionProps, Variants } from 'framer-motion';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/**
 * Fade in animation
 */
export function FadeIn({
  children,
  delay = 0,
  duration = 0.5,
  ...props
}: HTMLMotionProps<'div'> & { delay?: number; duration?: number }) {
  const shouldReduceMotion = useReducedMotion();

  const variants: Variants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
  };

  if (shouldReduceMotion) {
    return <div {...props}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={variants}
      transition={{ duration, delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

/**
 * Slide in animation
 */
export function SlideIn({
  children,
  direction = 'up',
  delay = 0,
  duration = 0.5,
  ...props
}: HTMLMotionProps<'div'> & {
  direction?: 'up' | 'down' | 'left' | 'right';
  delay?: number;
  duration?: number;
}) {
  const shouldReduceMotion = useReducedMotion();

  const directionOffset = {
    up: { y: 40 },
    down: { y: -40 },
    left: { x: 40 },
    right: { x: -40 },
  };

  const variants: Variants = {
    hidden: { opacity: 0, ...directionOffset[direction] },
    visible: { opacity: 1, x: 0, y: 0 },
  };

  if (shouldReduceMotion) {
    return <div {...props}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={variants}
      transition={{ duration, delay, type: 'spring', stiffness: 100 }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

/**
 * Scale animation
 */
export function ScaleIn({
  children,
  delay = 0,
  duration = 0.5,
  ...props
}: HTMLMotionProps<'div'> & { delay?: number; duration?: number }) {
  const shouldReduceMotion = useReducedMotion();

  const variants: Variants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: { opacity: 1, scale: 1 },
  };

  if (shouldReduceMotion) {
    return <div {...props}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={variants}
      transition={{ duration, delay, type: 'spring', stiffness: 200 }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

/**
 * Stagger children animation
 */
export function StaggerContainer({
  children,
  staggerDelay = 0.1,
  ...props
}: HTMLMotionProps<'div'> & { staggerDelay?: number }) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div {...props}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        visible: {
          transition: {
            staggerChildren: staggerDelay,
          },
        },
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

/**
 * 3D Card tilt effect
 */
export function TiltCard({
  children,
  ...props
}: HTMLMotionProps<'div'>) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div {...props}>{children}</div>;
  }

  return (
    <motion.div
      whileHover={{
        scale: 1.02,
        rotateX: 5,
        rotateY: 5,
        transition: { duration: 0.2 },
      }}
      style={{
        transformStyle: 'preserve-3d',
        transformPerspective: 1000,
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

/**
 * Bounce animation for buttons
 */
export function BounceButton({
  children,
  ...props
}: HTMLMotionProps<'button'>) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <button {...props}>{children}</button>;
  }

  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 17 }}
      {...props}
    >
      {children}
    </motion.button>
  );
}

/**
 * Smooth presence animation for list items
 */
export function ListItem({
  children,
  ...props
}: HTMLMotionProps<'div'>) {
  const shouldReduceMotion = useReducedMotion();

  const variants: Variants = {
    hidden: { opacity: 0, height: 0, marginBottom: 0 },
    visible: { opacity: 1, height: 'auto', marginBottom: '1rem' },
    exit: { opacity: 0, height: 0, marginBottom: 0 },
  };

  if (shouldReduceMotion) {
    return <div {...props}>{children}</div>;
  }

  return (
    <motion.div
      variants={variants}
      initial="hidden"
      animate="visible"
      exit="exit"
      transition={{ duration: 0.3 }}
      {...props}
    >
      {children}
    </motion.div>
  );
}
