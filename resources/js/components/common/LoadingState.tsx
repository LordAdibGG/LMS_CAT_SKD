import { Skeleton } from '@/components/ui/skeleton';

export function DashboardSkeleton() {
    return (
        <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="rounded-xl border border-border bg-surface p-5">
                        <Skeleton className="h-3.5 w-24" />
                        <Skeleton className="mt-4 h-8 w-20" />
                        <Skeleton className="mt-2 h-3 w-32" />
                    </div>
                ))}
            </div>
            <div className="grid gap-6 lg:grid-cols-12">
                <Skeleton className="h-72 rounded-xl lg:col-span-7" />
                <Skeleton className="h-72 rounded-xl lg:col-span-5" />
            </div>
        </div>
    );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
    return (
        <div className="space-y-2.5 rounded-xl border border-border bg-surface p-4">
            <Skeleton className="h-9 w-full" />
            {Array.from({ length: rows }).map((_, idx) => (
                <Skeleton key={idx} className="h-12 w-full" />
            ))}
        </div>
    );
}
