import type { ReactNode } from 'react';
import { Breadcrumb, type BreadcrumbItem } from '@/components/common/Breadcrumb';

interface PageHeaderProps {
    title: string;
    description?: string;
    breadcrumbs?: BreadcrumbItem[];
    actions?: ReactNode;
}

export function PageHeader({ title, description, breadcrumbs = [], actions }: PageHeaderProps) {
    return (
        <div className="mb-6 flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
                {breadcrumbs.length > 0 && <Breadcrumb items={breadcrumbs} />}
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-primary sm:text-[1.65rem]">
                    {title}
                </h1>
                {description && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-muted">{description}</p>}
            </div>
            {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
        </div>
    );
}
