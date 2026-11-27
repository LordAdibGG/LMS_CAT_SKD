import { motion, useReducedMotion, type HTMLMotionProps } from 'framer-motion';
import { type ReactNode, useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

const smoothEase = [0.22, 1, 0.36, 1] as const;

interface FadeInProps extends HTMLMotionProps<'div'> {
    children: ReactNode;
    delay?: number;
    y?: number;
}

export function FadeIn({ children, delay = 0, y = 14, className, ...props }: FadeInProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay, ease: smoothEase }}
            className={className}
            {...props}
        >
            {children}
        </motion.div>
    );
}

export function PageTransition({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: smoothEase }}
            className={cn('min-w-0', className)}
        >
            {children}
        </motion.div>
    );
}

interface StaggerContainerProps extends HTMLMotionProps<'div'> {
    children: ReactNode;
    staggerDelay?: number;
}

export function StaggerContainer({
    children,
    staggerDelay = 0.06,
    className,
    ...props
}: StaggerContainerProps) {
    return (
        <motion.div
            initial="hidden"
            animate="visible"
            variants={{
                hidden: {},
                visible: {
                    transition: {
                        staggerChildren: staggerDelay,
                    },
                },
            }}
            className={className}
            {...props}
        >
            {children}
        </motion.div>
    );
}

export function StaggerItem({ children, className, ...props }: HTMLMotionProps<'div'>) {
    return (
        <motion.div
            variants={{
                hidden: { opacity: 0, y: 12 },
                visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.34, ease: smoothEase },
                },
            }}
            className={cn('min-w-0', className)}
            {...props}
        >
            {children}
        </motion.div>
    );
}

export function HoverCardMotion({ children, className }: { children: ReactNode; className?: string }) {
    const prefersReduced = useReducedMotion();

    return (
        <motion.div
            whileHover={prefersReduced ? undefined : { y: -2 }}
            transition={{ duration: 0.18, ease: smoothEase }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

interface AnimatedCounterProps {
    value: number;
    suffix?: string;
    prefix?: string;
    durationMs?: number;
    className?: string;
}

export function AnimatedCounter({
    value,
    suffix = '',
    prefix = '',
    durationMs = 650,
    className,
}: AnimatedCounterProps) {
    const prefersReduced = useReducedMotion();
    const [display, setDisplay] = useState(prefersReduced ? value : 0);

    useEffect(() => {
        if (prefersReduced) {
            setDisplay(value);
            return;
        }

        let rafId = 0;
        const start = performance.now();
        const from = 0;

        const tick = (now: number) => {
            const elapsed = now - start;
            const ratio = Math.min(1, elapsed / durationMs);
            const eased = 1 - (1 - ratio) ** 3;
            setDisplay(Math.round(from + (value - from) * eased));

            if (ratio < 1) {
                rafId = requestAnimationFrame(tick);
            }
        };

        rafId = requestAnimationFrame(tick);

        return () => cancelAnimationFrame(rafId);
    }, [value, durationMs, prefersReduced]);

    return (
        <span className={cn('tabular-nums-strict', className)}>
            {prefix}
            {new Intl.NumberFormat('id-ID').format(display)}
            {suffix}
        </span>
    );
}

interface AnimatedProgressBarProps {
    value: number;
    className?: string;
    barClassName?: string;
}

export function AnimatedProgressBar({ value, className, barClassName }: AnimatedProgressBarProps) {
    const clamped = Math.min(100, Math.max(0, value));

    return (
        <div className={cn('h-2.5 w-full overflow-hidden rounded-full bg-surface-subtle', className)}>
            <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${clamped}%` }}
                transition={{ duration: 0.7, ease: smoothEase }}
                className={cn('h-full rounded-full bg-primary', barClassName)}
            />
        </div>
    );
}
