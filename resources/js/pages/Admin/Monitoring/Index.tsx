import { Head, router } from '@inertiajs/react';
import { CheckCircle2, Clock, MonitorPlay, RefreshCw, StopCircle } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination, type PaginationLink } from '@/components/common/Pagination';
import { StatCard } from '@/components/common/StatCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AdminLayout } from '@/layouts/AdminLayout';
import type { SharedPageProps } from '@/types';

interface SessionRow {
    id: number;
    uuid: string;
    studentName: string;
    studentEmail: string;
    packageCode: string;
    packageTitle: string;
    scheduleTitle: string;
    status: string;
    statusLabel: string;
    isFinished: boolean;
    startedAt: string | null;
    endsAt: string;
    remainingSeconds: number;
    answeredCount: number;
    doubtfulCount: number;
    totalQuestions: number;
    lastHeartbeat: string;
    totalScore: number | null;
    isPassed: boolean | null;
}

interface MonitoringProps extends SharedPageProps {
    sessions: {
        data: SessionRow[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
    packages: Array<{ id: number; code: string; title: string }>;
    summary: { inProgress: number; submitted: number; disqualified: number };
    filters: { status: string; package_id: string };
}

function formatRemaining(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function AdminMonitoringIndex({ sessions, packages, summary, filters }: MonitoringProps) {
    const [forcing, setForcing] = useState<SessionRow | null>(null);

    const applyFilter = (next: Partial<typeof filters>) => {
        router.get(
            route('admin.monitoring.index'),
            {
                status: next.status ?? filters.status,
                package_id: next.package_id ?? filters.package_id,
            },
            { preserveState: true, replace: true },
        );
    };

    return (
        <AdminLayout title="Monitoring Ujian CAT Live">
            <Head title="Monitoring Ujian CAT" />

            <PageHeader
                title="Monitoring Pelaksanaan Ujian CAT"
                description="Awasi peserta yang sedang mengerjakan ujian, progres jawaban, sisa waktu server, dan status pengumpulan."
                breadcrumbs={[{ label: 'Admin', href: route('admin.dashboard') }, { label: 'Monitoring Live' }]}
                actions={
                    <Button variant="outline" onClick={() => router.reload({ only: ['sessions', 'summary'] })}>
                        <RefreshCw className="size-4" />
                        Segarkan Data
                    </Button>
                }
            />

            <div className="mb-5 grid gap-4 sm:grid-cols-3">
                <StatCard label="Sedang Ujian" value={summary.inProgress} icon={MonitorPlay} tone="gold" />
                <StatCard label="Sudah Selesai" value={summary.submitted} icon={CheckCircle2} tone="emerald" />
                <StatCard label="Didiskualifikasi" value={summary.disqualified} icon={StopCircle} tone="accent" />
            </div>

            <Card className="mb-5">
                <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row">
                    <Select value={filters.status} onValueChange={(v) => applyFilter({ status: v })}>
                        <SelectTrigger className="w-full sm:w-52">
                            <SelectValue placeholder="Status Sesi" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Semua Status</SelectItem>
                            <SelectItem value="in_progress">Sedang Mengerjakan</SelectItem>
                            <SelectItem value="submitted">Selesai Dikumpulkan</SelectItem>
                            <SelectItem value="auto_submitted">Selesai Otomatis</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select value={filters.package_id} onValueChange={(v) => applyFilter({ package_id: v })}>
                        <SelectTrigger className="w-full sm:w-72">
                            <SelectValue placeholder="Paket Ujian" />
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
                </CardContent>
            </Card>

            <Card>
                <CardContent className="pt-5">
                    {sessions.data.length === 0 ? (
                        <EmptyState
                            icon={MonitorPlay}
                            title="Belum ada sesi ujian terekam"
                            description="Data pemantauan peserta akan muncul saat peserta memulai ujian CAT."
                        />
                    ) : (
                        <>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Peserta</TableHead>
                                        <TableHead>Paket & Jadwal</TableHead>
                                        <TableHead>Progres</TableHead>
                                        <TableHead>Waktu / Skor</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {sessions.data.map((s) => (
                                        <TableRow key={s.id}>
                                            <TableCell>
                                                <p className="font-semibold text-ink">{s.studentName}</p>
                                                <p className="text-xs text-ink-subtle">{s.studentEmail}</p>
                                            </TableCell>
                                            <TableCell>
                                                <span className="font-mono text-xs font-bold text-primary">
                                                    {s.packageCode}
                                                </span>
                                                <p className="text-xs text-ink-muted">{s.scheduleTitle}</p>
                                            </TableCell>
                                            <TableCell className="tabular-nums-strict font-mono text-xs">
                                                <p className="font-bold text-ink">
                                                    {s.answeredCount}/{s.totalQuestions} dijawab
                                                </p>
                                                <p className="text-ink-subtle">Heartbeat: {s.lastHeartbeat}</p>
                                            </TableCell>
                                            <TableCell className="tabular-nums-strict font-mono text-xs">
                                                {s.isFinished ? (
                                                    <span className="font-bold text-primary">
                                                        Skor: {s.totalScore ?? 0}
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 font-bold text-accent">
                                                        <Clock className="size-3.5" />
                                                        Sisa {formatRemaining(s.remainingSeconds)}
                                                    </span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant={
                                                        !s.isFinished
                                                            ? 'gold'
                                                            : s.isPassed
                                                              ? 'success'
                                                              : 'secondary'
                                                    }
                                                >
                                                    {s.statusLabel}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {!s.isFinished ? (
                                                    <Button
                                                        size="sm"
                                                        variant="destructive"
                                                        onClick={() => setForcing(s)}
                                                    >
                                                        Selesaikan Paksa
                                                    </Button>
                                                ) : (
                                                    <span className="text-xs text-ink-subtle">Tuntas</span>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>

                            <Pagination
                                links={sessions.links}
                                from={sessions.from}
                                to={sessions.to}
                                total={sessions.total}
                            />
                        </>
                    )}
                </CardContent>
            </Card>

            <ConfirmDialog
                open={Boolean(forcing)}
                onOpenChange={(open) => !open && setForcing(null)}
                title="Selesaikan Paksa Sesi Ujian?"
                description={`Sesi ujian milik "${forcing?.studentName}" akan ditutup sekarang dan seluruh jawaban yang tersimpan akan langsung dihitung oleh server.`}
                confirmLabel="Selesaikan & Hitung Nilai"
                destructive
                onConfirm={() => {
                    if (!forcing) return;
                    router.post(
                        route('admin.monitoring.force-finish', forcing.uuid),
                        {},
                        {
                            preserveScroll: true,
                            onFinish: () => setForcing(null),
                        },
                    );
                }}
            />
        </AdminLayout>
    );
}
