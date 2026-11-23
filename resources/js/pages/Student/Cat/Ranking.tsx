import { Head, router } from '@inertiajs/react';
import { CheckCircle2, Trophy, XCircle } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StudentLayout } from '@/layouts/StudentLayout';
import type { SharedPageProps } from '@/types';

interface RankingRow {
    rank: number;
    id: number;
    student_name: string;
    target_instansi: string;
    twk: number;
    tiu: number;
    tkp: number;
    total: number;
    is_passed: boolean;
    duration_minutes: number;
    is_me: boolean;
}

interface CatRankingProps extends SharedPageProps {
    packages: Array<{ id: number; code: string; title: string }>;
    selectedPackageId: string;
    rankings: RankingRow[];
    myRank: number | null;
}

export default function StudentCatRanking({ packages, selectedPackageId, rankings, myRank }: CatRankingProps) {
    return (
        <StudentLayout title="Peringkat Peserta CAT">
            <Head title="Peringkat Peserta CAT" />

            <PageHeader
                title="Papan Peringkat Simulasi CAT"
                description="Pemeringkatan standar SKD: Lulus Passing Grade → Skor Total → TKP → TIU → TWK → Durasi tercepat."
                breadcrumbs={[{ label: 'Siswa', href: route('student.dashboard') }, { label: 'Peringkat CAT' }]}
                actions={
                    packages.length > 0 ? (
                        <Select
                            value={selectedPackageId}
                            onValueChange={(val) =>
                                router.get(
                                    route('student.cat.ranking'),
                                    { package_id: val },
                                    { preserveState: true, replace: true },
                                )
                            }
                        >
                            <SelectTrigger className="w-72">
                                <SelectValue placeholder="Pilih Paket CAT" />
                            </SelectTrigger>
                            <SelectContent>
                                {packages.map((p) => (
                                    <SelectItem key={p.id} value={String(p.id)}>
                                        {p.code} — {p.title}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    ) : undefined
                }
            />

            {myRank !== null && (
                <div className="mb-5 flex items-center justify-between rounded-xl border border-primary/20 bg-primary/8 px-5 py-3.5 text-sm">
                    <span className="font-medium text-primary">Peringkat terbaik Anda pada paket ini:</span>
                    <Badge variant="default" className="font-mono text-sm">
                        Peringkat #{myRank}
                    </Badge>
                </div>
            )}

            <Card>
                <CardContent className="pt-5">
                    {rankings.length === 0 ? (
                        <EmptyState
                            icon={Trophy}
                            title="Belum ada data peringkat"
                            description="Peringkat peserta akan tampil untuk paket ujian yang mengaktifkan fitur ranking."
                        />
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Rank</TableHead>
                                    <TableHead>Peserta</TableHead>
                                    <TableHead>TWK</TableHead>
                                    <TableHead>TIU</TableHead>
                                    <TableHead>TKP</TableHead>
                                    <TableHead>Total</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rankings.map((row) => (
                                    <TableRow key={row.id} className={row.is_me ? 'bg-primary/6 font-semibold' : undefined}>
                                        <TableCell>
                                            <span
                                                className={`inline-flex size-7 items-center justify-center rounded-full font-mono text-xs font-bold ${
                                                    row.rank <= 3
                                                        ? 'bg-gold-soft text-[#8A5D12] ring-1 ring-gold/30'
                                                        : 'bg-surface-subtle text-ink-muted'
                                                }`}
                                            >
                                                #{row.rank}
                                            </span>
                                        </TableCell>
                                        <TableCell>
                                            <p className="flex items-center gap-2 text-ink">
                                                <span>{row.student_name}</span>
                                                {row.is_me && <Badge variant="default">Anda</Badge>}
                                            </p>
                                            <p className="text-xs font-normal text-ink-subtle">{row.target_instansi}</p>
                                        </TableCell>
                                        <TableCell className="tabular-nums-strict font-mono">{row.twk}</TableCell>
                                        <TableCell className="tabular-nums-strict font-mono">{row.tiu}</TableCell>
                                        <TableCell className="tabular-nums-strict font-mono">{row.tkp}</TableCell>
                                        <TableCell className="tabular-nums-strict font-mono text-base font-bold text-primary">
                                            {row.total}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={row.is_passed ? 'success' : 'destructive'}>
                                                {row.is_passed ? (
                                                    <CheckCircle2 className="size-3" />
                                                ) : (
                                                    <XCircle className="size-3" />
                                                )}
                                                {row.is_passed ? 'Lulus PG' : 'Belum Lulus'}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </StudentLayout>
    );
}
