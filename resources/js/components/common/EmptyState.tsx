import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
    icon: LucideIcon;
    title: string;
    description: string;
    action?: ReactNode;
    className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
    return (
        <div
            className={cn(
                'flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-surface-subtle/40 px-6 py-10 text-center',
                className,
            )}
        >
            <span className="flex size-12 items-center justify-center rounded-xl border border-border bg-surface text-primary shadow-xs">
                <Icon className="size-5" />
            </span>
            <h3 className="mt-4 font-display text-base font-bold text-ink">{title}</h3>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-muted">{description}</p>
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}
