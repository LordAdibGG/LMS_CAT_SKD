import { cn } from '@/lib/utils';

interface BrandLogoProps {
    className?: string;
    inverted?: boolean;
    showTagline?: boolean;
}

export function BrandLogo({ className, inverted = false, showTagline = false }: BrandLogoProps) {
    return (
        <div className={cn('inline-flex items-center gap-2.5', className)}>
            <span
                className={cn(
                    'flex size-9 items-center justify-center rounded-lg border shadow-xs',
                    inverted
                        ? 'border-white/15 bg-white/10 text-white'
                        : 'border-primary/15 bg-primary text-white',
                )}
                aria-hidden="true"
            >
                <svg viewBox="0 0 28 28" fill="none" className="size-5">
                    <path
                        d="M14 2.75L4.5 6.8V13.4C4.5 19.35 8.55 24.45 14 25.75C19.45 24.45 23.5 19.35 23.5 13.4V6.8L14 2.75Z"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinejoin="round"
                    />
                    <path
                        d="M10.25 18.25L14 9.25L17.75 18.25"
                        stroke="#F4C774"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                    <path
                        d="M11.6 15.4H16.4"
                        stroke="#F4C774"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                    />
                </svg>
            </span>
            <div className="flex flex-col leading-none">
                <span
                    className={cn(
                        'font-display text-base font-extrabold tracking-tight',
                        inverted ? 'text-white' : 'text-primary',
                    )}
                >
                    AbdiPraja
                </span>
                {showTagline && (
                    <span
                        className={cn(
                            'mt-0.5 text-[10px] font-medium uppercase tracking-[0.12em]',
                            inverted ? 'text-white/70' : 'text-ink-subtle',
                        )}
                    >
                        LMS & CAT CPNS
                    </span>
                )}
            </div>
        </div>
    );
}
