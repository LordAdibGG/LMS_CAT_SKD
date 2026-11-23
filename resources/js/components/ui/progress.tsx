import * as ProgressPrimitive from '@radix-ui/react-progress';
import * as React from 'react';
import { cn } from '@/lib/utils';

interface ProgressProps extends React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> {
    indicatorClassName?: string;
}

const Progress = React.forwardRef<React.ComponentRef<typeof ProgressPrimitive.Root>, ProgressProps>(
    ({ className, value = 0, indicatorClassName, ...props }, ref) => {
        const clamped = Math.min(100, Math.max(0, value ?? 0));

        return (
            <ProgressPrimitive.Root
                ref={ref}
                className={cn('relative h-2.5 w-full overflow-hidden rounded-full bg-surface-subtle', className)}
                {...props}
            >
                <ProgressPrimitive.Indicator
                    className={cn(
                        'h-full w-full flex-1 rounded-full bg-primary transition-transform duration-500 ease-out',
                        indicatorClassName,
                    )}
                    style={{ transform: `translateX(-${100 - clamped}%)` }}
                />
            </ProgressPrimitive.Root>
        );
    },
);
Progress.displayName = ProgressPrimitive.Root.displayName;

export { Progress };
