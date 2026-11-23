import { Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { Fragment } from 'react';

export interface BreadcrumbItem {
    label: string;
    href?: string;
}

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
    if (items.length === 0) {
        return null;
    }

    return (
        <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap items-center gap-1 text-xs text-ink-subtle">
            {items.map((item, idx) => {
                const isLast = idx === items.length - 1;
                return (
                    <Fragment key={`${item.label}-${idx}`}>
                        {idx > 0 && <ChevronRight className="size-3.5 text-border-strong" />}
                        {item.href && !isLast ? (
                            <Link href={item.href} className="transition-colors hover:text-primary">
                                {item.label}
                            </Link>
                        ) : (
                            <span className={isLast ? 'font-medium text-ink-muted' : undefined}>{item.label}</span>
                        )}
                    </Fragment>
                );
            })}
        </nav>
    );
}
