import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface PaginationProps {
    links: PaginationLink[];
    from?: number | null;
    to?: number | null;
    total?: number;
}

function cleanLabel(label: string): string {
    return label
        .replace('pagination.previous', '← Sebelumnya')
        .replace('pagination.next', 'Berikutnya →')
        .replace('&laquo;', '←')
        .replace('&raquo;', '→')
        .replace('Previous', 'Sebelumnya')
        .replace('Next', 'Berikutnya');
}

export function Pagination({ links, from, to, total }: PaginationProps) {
    if (links.length <= 3) {
        return null;
    }

    return (
        <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-border pt-4 sm:flex-row">
            {typeof total === 'number' && (
                <p className="text-xs text-ink-muted">
                    Menampilkan <span className="font-semibold text-ink">{from ?? 0}</span>–
                    <span className="font-semibold text-ink">{to ?? 0}</span> dari{' '}
                    <span className="font-semibold text-ink">{total}</span> data
                </p>
            )}

            <nav aria-label="Navigasi halaman" className="flex flex-wrap items-center gap-1">
                {links.map((link, index) => {
                    const text = cleanLabel(link.label);
                    if (!link.url) {
                        return (
                            <span
                                key={`${text}-${index}`}
                                className="inline-flex h-8.5 min-w-8.5 items-center justify-center rounded-lg border border-transparent px-2.5 text-xs text-ink-subtle/60"
                            >
                                {text}
                            </span>
                        );
                    }

                    return (
                        <Link
                            key={`${text}-${index}`}
                            href={link.url}
                            preserveScroll
                            className={cn(
                                'inline-flex h-8.5 min-w-8.5 items-center justify-center rounded-lg border px-2.5 text-xs font-medium transition-colors',
                                link.active
                                    ? 'border-primary bg-primary text-white'
                                    : 'border-border bg-surface text-ink-muted hover:border-border-strong hover:text-primary',
                            )}
                        >
                            {text}
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
