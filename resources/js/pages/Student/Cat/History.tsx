import { Head, Link } from '@inertiajs/react';
import { ArrowRight, CheckCircle2, History, XCircle } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination, type PaginationLink } from '@/components/common/Pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StudentLayout } from '@/layouts/StudentLayout';
import type { SharedPageProps } from '@/types';

interface HistoryItem {
    id: number;
    session_uuid: string | null;
    package_id: number;
    package_code: string;
    package_title: string;
    can_show_score: boolean;
    show_ranking: boolean;
    twk: number | null;
    tiu: number | null;
    tkp: number | null;
    total: number | null;
    is_passed: boolean | null;
    duration_minutes: number;
    calculated_at: string;
}

interface CatHistoryProps extends SharedPageProps {
    results: {
        data: HistoryItem[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
}

export default function StudentCatHistory({ results }: CatHistoryProps) {
    return (
        <StudentLayout title="Riwayat Ujian CAT">
            <Head title="Riwayat Ujian CAT" />

            <PageHeader
                title="Riwayat & Evaluasi Ujian CAT"
                description="Pantau perkembangan nilai TWK, TIU, TKP, serta status kelulusan ambang batas dari setiap simulasi Anda."
                breadcrumbs={[{ label: 'Siswa', href: route('student.dashboard') }, { label: 'Riwayat CAT' }]}
                actions={
                    <Button asChild>
                        <Link href={route('student.cat.index')}>
                            Ikuti Simulasi Baru
                            <ArrowRight className="size-4" />
                        </Link>
                    </Button>
                }
            />

            <Card>
                <CardContent className="pt-5">
                    {results.data.length === 0 ? (
                        <EmptyState
                            icon={History}
                            title="Belum ada riwayat ujian CAT"
                            description="Mulai simulasi CAT pertama Anda untuk mengukur kesiapan menghadapi SKD CPNS."
                            action={
                                <Button asChild>
                                    <Link href={route('student.cat.index')}>Lihat Paket CAT</Link>
                                </Button>
                            }
                        />
                    ) : (
                        <>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Paket Ujian</TableHead>
                                        <TableHead>TWK</TableHead>
                                        <TableHead>TIU</TableHead>
                                        <TableHead>TKP</TableHead>
                                        <TableHead>Total</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {results.data.map((r) => (
                                        <TableRow key={r.id}>
                                            <TableCell>
                                                <span className="font-mono text-xs font-bold text-accent">
                                                    {r.package_code}
                                                </span>
                                                <p className="font-semibold text-ink">{r.package_title}</p>
                                                <p className="font-mono text-[11px] text-ink-subtle">
                                                    {r.calculated_at} • {r.duration_minutes} mnt
                                                </p>
                                            </TableCell>
                                            <TableCell className="tabular-nums-strict font-mono">
                                                {r.can_show_score ? r.twk : '—'}
                                            </TableCell>
                                            <TableCell className="tabular-nums-strict font-mono">
                                                {r.can_show_score ? r.tiu : '—'}
                                            </TableCell>
                                            <TableCell className="tabular-nums-strict font-mono">
                                                {r.can_show_score ? r.tkp : '—'}
                                            </TableCell>
                                            <TableCell className="tabular-nums-strict font-mono font-bold text-primary">
                                                {r.can_show_score ? r.total : 'Menunggu'}
                                            </TableCell>
                                            <TableCell>
                                                {r.can_show_score ? (
                                                    <Badge variant={r.is_passed ? 'success' : 'destructive'}>
                                                        {r.is_passed ? (
                                                            <CheckCircle2 className="size-3" />
                                                        ) : (
                                                            <XCircle className="size-3" />
                                                        )}
                                                        {r.is_passed ? 'Lulus PG' : 'Belum Lulus'}
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="secondary">Menunggu Rilis</Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {r.session_uuid && (
                                                    <Button asChild size="sm" variant="outline">
                                                        <Link href={route('student.cat.result', r.session_uuid)}>
                                                            Detail
                                                        </Link>
                                                    </Button>
                                                )}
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
        </StudentLayout>
    );
}
