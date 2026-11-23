import type { LucideIcon } from 'lucide-react';
import { AnimatedCounter, HoverCardMotion } from '@/components/motion/MotionPrimitives';
import { cn } from '@/lib/utils';

type StatTone = 'primary' | 'emerald' | 'accent' | 'gold' | 'neutral';

const toneMap: Record<StatTone, string> = {
    primary: 'bg-primary/8 text-primary border-primary/15',
    emerald: 'bg-emerald-soft text-emerald border-emerald/20',
    accent: 'bg-accent/10 text-accent border-accent/20',
    gold: 'bg-gold-soft text-[#8A5D12] border-gold/25',
    neutral: 'bg-surface-subtle text-ink-muted border-border',
};

interface StatCardProps {
    label: string;
    value: number;
    suffix?: string;
    prefix?: string;
    helperText?: string;
    icon: LucideIcon;
    tone?: StatTone;
    className?: string;
}

export function StatCard({
    label,
    value,
    suffix,
    prefix,
    helperText,
    icon: Icon,
    tone = 'primary',
    className,
}: StatCardProps) {
    return (
        <HoverCardMotion>
            <div
                className={cn(
                    'flex h-full flex-col justify-between rounded-xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(15,41,66,0.04)] transition-colors hover:border-border-strong',
                    className,
                )}
            >
                <div className="flex items-start justify-between gap-3">
                    <span className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-subtle">{label}</span>
                    <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg border', toneMap[tone])}>
                        <Icon className="size-4.5" />
                    </span>
                </div>

                <div className="mt-3">
                    <p className="font-mono text-2xl font-bold tracking-tight text-primary sm:text-[1.75rem]">
                        <AnimatedCounter value={value} prefix={prefix} suffix={suffix} />
                    </p>
                    {helperText && <p className="mt-1 text-xs text-ink-muted">{helperText}</p>}
                </div>
            </div>
        </HoverCardMotion>
    );
}
