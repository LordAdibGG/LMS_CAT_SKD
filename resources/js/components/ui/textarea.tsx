import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    error?: boolean;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
    ({ className, error = false, ...props }, ref) => {
        return (
            <textarea
                className={cn(
                    'flex min-h-24 w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-ink shadow-[0_1px_2px_rgba(15,41,66,0.03)] transition-colors duration-150 placeholder:text-ink-subtle/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-50',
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
Textarea.displayName = 'Textarea';

export { Textarea };
