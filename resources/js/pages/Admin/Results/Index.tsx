import { Head, router } from '@inertiajs/react';
import { Award, CheckCircle2, Download, Search, Trophy, Users, XCircle } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination, type PaginationLink } from '@/components/common/Pagination';
import { StatCard } from '@/components/common/StatCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AdminLayout } from '@/layouts/AdminLayout';
import type { SharedPageProps } from '@/types';

interface ResultRow {
    rank: number;
    id: number;
    studentName: string;
    studentEmail: string;
    targetInstansi: string;
    packageCode: string;
    packageTitle: string;
    twk: number;
    tiu: number;
    tkp: number;
    total: number;
    twkPassed: boolean;
    tiuPassed: boolean;
    tkpPassed: boolean;
    isPassed: boolean;
    durationMinutes: number;
    calculatedAt: string | null;
}

interface ResultsProps extends SharedPageProps {
    results: {
        data: ResultRow[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
    packages: Array<{ id: number; code: string; title: string }>;
    summary: { total: number; passed: number; avgTotal: number; maxTotal: number };
    filters: { package_id: string; status: string; search: string };
}

export default function AdminResultsIndex({ results, packages, summary, filters }: ResultsProps) {
    const [search, setSearch] = useState(filters.search);

    const applyFilters = (next: Partial<typeof filters>) => {
        router.get(
            route('admin.results.index'),
            {
                package_id: next.package_id ?? filters.package_id,
                status: next.status ?? filters.status,
                search: next.search ?? search,
            },
            { preserveState: true, replace: true },
        );
    };

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        applyFilters({ search });
    };

    const exportUrl = route('admin.results.export', {
        package_id: filters.package_id !== 'all' ? filters.package_id : undefined,
        status: filters.status !== 'all' ? filters.status : undefined,
    });

    return (
        <AdminLayout title="Hasil, Ranking & Laporan CAT">
            <Head title="Hasil & Ranking CAT" />

            <PageHeader
                title="Hasil Ujian, Peringkat & Laporan CAT"
                description="Pemeringkatan mengikuti aturan resmi SKD: Lulus Passing Grade → Total Skor → TKP → TIU → TWK → Durasi tercepat."
                breadcrumbs={[{ label: 'Admin', href: route('admin.dashboard') }, { label: 'Hasil & Ranking' }]}
                actions={
                    <Button asChild variant="outline">
                        <a href={exportUrl}>
                            <Download className="size-4" />
                            Ekspor Laporan CSV
                        </a>
                    </Button>
                }
            />

            <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard label="Total Hasil Tercatat" value={summary.total} icon={Users} tone="primary" />
                <StatCard label="Lulus Passing Grade" value={summary.passed} icon={CheckCircle2} tone="emerald" />
                <StatCard label="Rata-rata Skor Total" value={Math.round(summary.avgTotal)} icon={Award} tone="gold" />
                <StatCard label="Skor Tertinggi" value={summary.maxTotal} icon={Trophy} tone="accent" />
            </div>

            <Card className="mb-5">
                <CardContent className="pt-5">
                    <form onSubmit={handleSearch} className="flex flex-col gap-3 md:flex-row">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama atau email peserta..."
                                className="pl-9"
                            />
                        </div>
                        <Select value={filters.package_id} onValueChange={(v) => applyFilters({ package_id: v })}>
                            <SelectTrigger className="w-full md:w-64">
                                <SelectValue placeholder="Filter Paket" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Paket CAT</SelectItem>
                                {packages.map((p) => (
                                    <SelectItem key={p.id} value={String(p.id)}>
                                        {p.code} — {p.title}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select value={filters.status} onValueChange={(v) => applyFilters({ status: v })}>
                            <SelectTrigger className="w-full md:w-48">
                                <SelectValue placeholder="Kelulusan" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Status</SelectItem>
                                <SelectItem value="passed">Lulus Passing Grade</SelectItem>
                                <SelectItem value="failed">Belum Lulus PG</SelectItem>
                            </SelectContent>
                        </Select>
                        <Button type="submit" variant="secondary">
                            Terapkan
                        </Button>
                    </form>
                </CardContent>
            </Card>

            <Card>
                <CardContent className="pt-5">
                    {results.data.length === 0 ? (
                        <EmptyState
                            icon={Trophy}
                            title="Belum ada hasil ujian sesuai filter"
                            description="Data hasil ujian dan peringkat akan muncul setelah peserta menyelesaikan sesi CAT."
                        />
                    ) : (
                        <>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Rank</TableHead>
                                        <TableHead>Peserta</TableHead>
                                        <TableHead>Paket</TableHead>
                                        <TableHead>TWK</TableHead>
                                        <TableHead>TIU</TableHead>
                                        <TableHead>TKP</TableHead>
                                        <TableHead>Total</TableHead>
                                        <TableHead>Kelulusan</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {results.data.map((r) => (
                                        <TableRow key={r.id}>
                                            <TableCell>
                                                <span
                                                    className={`inline-flex size-7 items-center justify-center rounded-full font-mono text-xs font-bold ${
                                                        r.rank <= 3
                                                            ? 'bg-gold-soft text-[#8A5D12] ring-1 ring-gold/30'
                                                            : 'bg-surface-subtle text-ink-muted'
                                                    }`}
                                                >
                                                    #{r.rank}
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                <p className="font-semibold text-ink">{r.studentName}</p>
                                                <p className="text-xs text-ink-subtle">{r.targetInstansi}</p>
                                            </TableCell>
                                            <TableCell>
                                                <span className="font-mono text-xs font-bold text-primary">
                                                    {r.packageCode}
                                                </span>
                                                <p className="font-mono text-[11px] text-ink-subtle">
                                                    {r.durationMinutes} mnt • {r.calculatedAt}
                                                </p>
                                            </TableCell>
                                            <TableCell
                                                className={`tabular-nums-strict font-mono font-semibold ${
                                                    r.twkPassed ? 'text-emerald' : 'text-danger'
                                                }`}
                                            >
                                                {r.twk}
                                            </TableCell>
                                            <TableCell
                                                className={`tabular-nums-strict font-mono font-semibold ${
                                                    r.tiuPassed ? 'text-emerald' : 'text-danger'
                                                }`}
                                            >
                                                {r.tiu}
                                            </TableCell>
                                            <TableCell
                                                className={`tabular-nums-strict font-mono font-semibold ${
                                                    r.tkpPassed ? 'text-emerald' : 'text-danger'
                                                }`}
                                            >
                                                {r.tkp}
                                            </TableCell>
                                            <TableCell className="tabular-nums-strict font-mono text-base font-bold text-primary">
                                                {r.total}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={r.isPassed ? 'success' : 'destructive'}>
                                                    {r.isPassed ? (
                                                        <CheckCircle2 className="size-3" />
                                                    ) : (
                                                        <XCircle className="size-3" />
                                                    )}
                                                    {r.isPassed ? 'Lulus PG' : 'Belum Lulus'}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>

                            <Pagination
                                links={results.links}
                                from={results.from}
                                to={results.to}
                                total={results.total}
                            />
                        </>
                    )}
                </CardContent>
            </Card>
        </AdminLayout>
    );
}
