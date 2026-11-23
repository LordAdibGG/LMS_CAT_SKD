import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    error?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
    ({ className, type, error = false, ...props }, ref) => {
        return (
            <input
                type={type}
                className={cn(
                    'flex h-10.5 w-full rounded-lg border bg-surface px-3.5 py-2 text-sm text-ink shadow-[0_1px_2px_rgba(15,41,66,0.03)] transition-colors duration-150 file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-ink-subtle/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-50',
                    error
                        ? 'border-danger focus-visible:border-danger focus-visible:ring-danger/20'
                        : 'border-input focus-visible:border-primary',
                    className,
                )}
                ref={ref}
                {...props}
            />
        );
    },
);
Input.displayName = 'Input';

export { Input };
