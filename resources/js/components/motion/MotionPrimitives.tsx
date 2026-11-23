import { motion, type HTMLMotionProps } from 'framer-motion';
import type { ReactNode } from 'react';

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
            transition={{ duration: 0.42, delay, ease: smoothEase }}
            className={className}
            {...props}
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
    staggerDelay = 0.07,
    className,
    ...props
}: StaggerContainerProps) {
    return (
        <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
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
                hidden: { opacity: 0, y: 14 },
                visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.38, ease: smoothEase },
                },
            }}
            className={className}
            {...props}
        >
            {children}
        </motion.div>
    );
}
