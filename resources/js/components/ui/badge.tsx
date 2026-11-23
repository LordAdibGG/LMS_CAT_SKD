import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
    {
        variants: {
            variant: {
                default: 'border-primary/15 bg-primary/10 text-primary',
                secondary: 'border-border bg-surface-subtle text-ink-muted',
                accent: 'border-accent/20 bg-accent/10 text-accent',
                gold: 'border-gold/25 bg-gold-soft text-[#8A5D12]',
                success: 'border-emerald/20 bg-emerald-soft text-emerald',
                destructive: 'border-danger/20 bg-danger-soft text-danger',
                outline: 'border-border-strong bg-surface text-ink',
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    },
);

export interface BadgeProps
    extends React.HTMLAttributes<HTMLDivElement>,
        VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
    return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
