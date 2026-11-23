import { Head, Link } from '@inertiajs/react';
import {
    Activity,
    ArrowUpRight,
    Award,
    BookOpen,
    CalendarClock,
    CheckCircle2,
    Database,
    GraduationCap,
    Layers,
    Megaphone,
    Pin,
    Radio,
    Users,
    XCircle,
} from 'lucide-react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Legend,
    ResponsiveContainer,
    Tooltip as RechartsTooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { StaggerContainer, StaggerItem } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AdminLayout } from '@/layouts/AdminLayout';
import type { SharedPageProps } from '@/types';

interface AdminDashboardProps extends SharedPageProps {
    stats: {
        totalStudents: number;
        totalTeachers: number;
        totalMaterials: number;
        totalQuestions: number;
        totalExamPackages: number;
        totalSchedules: number;
        totalCompletedExams: number;
        passRatePercent: number;
    };
    sectionDistribution: Array<{
        section: 'TWK' | 'TIU' | 'TKP';
        soal: number;
        rataSkor: number;
        passingGrade: number;
    }>;
    activityTrend: Array<{
        label: string;
        aktivitas: number;
        ujian: number;
    }>;
    recentResults: Array<{
        id: number;
        studentName: string;
        packageCode: string;
        twk: number;
        tiu: number;
        tkp: number;
        total: number;
        isPassed: boolean;
        calculatedAt: string | null;
    }>;
    recentActivities: Array<{
        id: number;
        action: string;
        description: string;
        actor: string;
        createdAt: string | null;
    }>;
    announcements: Array<{
        id: number;
        title: string;
        scope: string;
        targetRole: string;
        isPinned: boolean;
        author: string;
        publishedAt: string | null;
    }>;
}

export default function AdminDashboard({
    stats,
    sectionDistribution,
    activityTrend,
    recentResults,
    recentActivities,
    announcements,
}: AdminDashboardProps) {
    return (
        <AdminLayout title="Dashboard Administrator">
            <Head title="Dashboard Administrator" />

            <PageHeader
                title="Pusat Kendali Platform AbdiPraja"
                description="Pantau pengguna, bank soal CAT resmi, tren aktivitas, dan capaian kelulusan passing grade secara real-time."
                breadcrumbs={[{ label: 'Administrator' }, { label: 'Dashboard' }]}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="success" className="px-3 py-1 text-xs">
                            Kelulusan PG Global: {stats.passRatePercent}%
                        </Badge>
                        <Button asChild size="sm" variant="outline">
                            <Link href={route('admin.monitoring.index')}>
                                <Radio className="size-3.5 text-accent" />
                                Monitoring Live
                            </Link>
                        </Button>
                    </div>
                }
            />

            {/* Primary KPI Grid */}
            <StaggerContainer className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StaggerItem>
                    <StatCard
                        label="Total Siswa"
                        value={stats.totalStudents}
                        helperText="Peserta terdaftar aktif"
                        icon={Users}
                        tone="primary"
                    />
                </StaggerItem>
                <StaggerItem>
                    <StatCard
                        label="Total Guru"
                        value={stats.totalTeachers}
                        helperText="Pengajar & pembimbing LMS"
                        icon={GraduationCap}
                        tone="emerald"
                    />
                </StaggerItem>
                <StaggerItem>
                    <StatCard
                        label="Bank Soal CAT"
                        value={stats.totalQuestions}
                        helperText={sectionDistribution.map((s) => `${s.section} ${s.soal}`).join(' • ')}
                        icon={Database}
                        tone="gold"
                    />
                </StaggerItem>
                <StaggerItem>
                    <StatCard
                        label="Ujian CAT Selesai"
                        value={stats.totalCompletedExams}
                        helperText={`${stats.totalExamPackages} paket • ${stats.totalSchedules} jadwal aktif`}
                        icon={Award}
                        tone="accent"
                    />
                </StaggerItem>
            </StaggerContainer>

            {/* Secondary Platform Strip */}
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <Link
                    href={route('admin.categories.index')}
                    className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 transition-colors hover:border-primary/40"
                >
                    <span className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                        <BookOpen className="size-4 text-primary" />
                        Materi LMS Dipublikasikan
                    </span>
                    <span className="tabular-nums-strict font-mono text-sm font-bold text-primary">
                        {stats.totalMaterials}
                    </span>
                </Link>
                <Link
                    href={route('admin.exam-packages.index')}
                    className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 transition-colors hover:border-primary/40"
                >
                    <span className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                        <Layers className="size-4 text-emerald" />
                        Paket CAT Tersedia
                    </span>
                    <span className="tabular-nums-strict font-mono text-sm font-bold text-primary">
                        {stats.totalExamPackages}
                    </span>
                </Link>
                <Link
                    href={route('admin.exam-schedules.index')}
                    className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 transition-colors hover:border-primary/40"
                >
                    <span className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                        <CalendarClock className="size-4 text-gold" />
                        Sesi & Jadwal Ujian
                    </span>
                    <span className="tabular-nums-strict font-mono text-sm font-bold text-primary">
                        {stats.totalSchedules}
                    </span>
                </Link>
            </div>

            {/* Data Visualizations Row */}
            <div className="mt-6 grid gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-7">
                    <CardHeader>
                        <CardTitle>Tren Aktivitas & Penyelesaian Ujian (7 Hari)</CardTitle>
                        <CardDescription>
                            Rekap harian catatan audit sistem dan sesi ujian CAT yang diselesaikan peserta.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={activityTrend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="adminActivityGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#0F2942" stopOpacity={0.22} />
                                            <stop offset="95%" stopColor="#0F2942" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DC" />
                                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#525B6B' }} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#525B6B' }} />
                                    <RechartsTooltip
                                        contentStyle={{
                                            backgroundColor: '#FFFFFF',
                                            borderColor: '#D3CFC5',
                                            borderRadius: 10,
                                            fontSize: 12,
                                        }}
                                    />
                                    <Legend wrapperStyle={{ fontSize: 12 }} />
                                    <Area
                                        type="monotone"
                                        dataKey="aktivitas"
                                        name="Log Aktivitas"
                                        stroke="#0F2942"
                                        strokeWidth={2}
                                        fill="url(#adminActivityGrad)"
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="ujian"
                                        name="Ujian Selesai"
                                        stroke="#B83B2A"
                                        strokeWidth={2}
                                        fill="transparent"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-5">
                    <CardHeader>
                        <CardTitle>Rata-rata Skor vs Passing Grade</CardTitle>
                        <CardDescription>
                            Perbandingan rata-rata capaian peserta terhadap ambang batas standar SKD.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={sectionDistribution} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DC" />
                                    <XAxis dataKey="section" tick={{ fontSize: 12, fill: '#141923', fontWeight: 600 }} />
                                    <YAxis tick={{ fontSize: 11, fill: '#525B6B' }} />
                                    <RechartsTooltip
                                        contentStyle={{
                                            backgroundColor: '#FFFFFF',
                                            borderColor: '#D3CFC5',
                                            borderRadius: 10,
                                            fontSize: 12,
                                        }}
                                    />
                                    <Legend wrapperStyle={{ fontSize: 12 }} />
                                    <Bar dataKey="rataSkor" name="Rata-rata Skor" fill="#0F2942" radius={[6, 6, 0, 0]} />
                                    <Bar
                                        dataKey="passingGrade"
                                        name="Passing Grade"
                                        fill="#C58B2A"
                                        radius={[6, 6, 0, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Bottom Operational Panels */}
            <div className="mt-6 grid gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-7">
                    <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
                        <div>
                            <CardTitle>Ringkasan Hasil Ujian CAT Terbaru</CardTitle>
                            <CardDescription>
                                Skor dihitung di sisi server berdasarkan bobot TWK, TIU, dan TKP tiap paket.
                            </CardDescription>
                        </div>
                        <Button asChild size="sm" variant="ghost">
                            <Link href={route('admin.results.index')}>
                                Semua Hasil
                                <ArrowUpRight className="size-3.5" />
                            </Link>
                        </Button>
                    </CardHeader>
                    <CardContent>
                        {recentResults.length === 0 ? (
                            <EmptyState
                                icon={Award}
                                title="Belum ada hasil ujian CAT"
                                description="Hasil ujian akan muncul otomatis setelah peserta menyelesaikan sesi CAT."
                            />
                        ) : (
                            <>
                                {/* Mobile Card Layout */}
                                <div className="space-y-3 sm:hidden">
                                    {recentResults.map((row) => (
                                        <div
                                            key={row.id}
                                            className="rounded-xl border border-border bg-canvas p-3.5 text-sm"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <p className="font-semibold text-ink">{row.studentName}</p>
                                                    <p className="font-mono text-xs text-ink-subtle">{row.packageCode}</p>
                                                </div>
                                                <Badge variant={row.isPassed ? 'success' : 'destructive'}>
                                                    {row.isPassed ? 'Lulus PG' : 'Belum Lulus'}
                                                </Badge>
                                            </div>
                                            <div className="mt-3 grid grid-cols-4 gap-2 rounded-lg bg-surface p-2 text-center font-mono text-xs">
                                                <div>
                                                    <span className="block text-[10px] text-ink-subtle">TWK</span>
                                                    <span className="font-bold text-ink">{row.twk}</span>
                                                </div>
                                                <div>
                                                    <span className="block text-[10px] text-ink-subtle">TIU</span>
                                                    <span className="font-bold text-ink">{row.tiu}</span>
                                                </div>
                                                <div>
                                                    <span className="block text-[10px] text-ink-subtle">TKP</span>
                                                    <span className="font-bold text-ink">{row.tkp}</span>
                                                </div>
                                                <div>
                                                    <span className="block text-[10px] text-ink-subtle">Total</span>
                                                    <span className="font-bold text-primary">{row.total}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Desktop Table */}
                                <div className="hidden sm:block">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Peserta</TableHead>
                                                <TableHead>TWK</TableHead>
                                                <TableHead>TIU</TableHead>
                                                <TableHead>TKP</TableHead>
                                                <TableHead>Total</TableHead>
                                                <TableHead>Status</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {recentResults.map((row) => (
                                                <TableRow key={row.id}>
                                                    <TableCell>
                                                        <p className="font-semibold text-ink">{row.studentName}</p>
                                                        <p className="font-mono text-xs text-ink-subtle">
                                                            {row.packageCode} • {row.calculatedAt}
                                                        </p>
                                                    </TableCell>
                                                    <TableCell className="tabular-nums-strict font-mono">{row.twk}</TableCell>
                                                    <TableCell className="tabular-nums-strict font-mono">{row.tiu}</TableCell>
                                                    <TableCell className="tabular-nums-strict font-mono">{row.tkp}</TableCell>
                                                    <TableCell className="tabular-nums-strict font-mono font-bold text-primary">
                                                        {row.total}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant={row.isPassed ? 'success' : 'destructive'}>
                                                            {row.isPassed ? (
                                                                <CheckCircle2 className="size-3" />
                                                            ) : (
                                                                <XCircle className="size-3" />
                                                            )}
                                                            {row.isPassed ? 'Lulus PG' : 'Belum Lulus'}
                                                        </Badge>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>

                <Card className="lg:col-span-5">
                    <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 pb-3">
                        <div>
                            <CardTitle>Aktivitas & Pengumuman</CardTitle>
                            <CardDescription>
                                Audit log keamanan terbaru serta informasi yang sedang tayang.
                            </CardDescription>
                        </div>
                        <div className="flex items-center gap-1">
                            <Button asChild size="sm" variant="ghost">
                                <Link href={route('admin.activity-logs.index')}>Log</Link>
                            </Button>
                            <Button asChild size="sm" variant="ghost">
                                <Link href={route('admin.announcements.index')}>Kelola</Link>
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Tabs defaultValue="logs">
                            <TabsList className="w-full">
                                <TabsTrigger value="logs" className="flex-1">
                                    <Activity className="size-3.5" />
                                    Activity Logs
                                </TabsTrigger>
                                <TabsTrigger value="announcements" className="flex-1">
                                    <Megaphone className="size-3.5" />
                                    Pengumuman
                                </TabsTrigger>
                            </TabsList>

                            <TabsContent value="logs">
                                {recentActivities.length === 0 ? (
                                    <EmptyState
                                        icon={Activity}
                                        title="Belum ada log aktivitas"
                                        description="Aktivitas autentikasi dan perubahan sistem akan tercatat otomatis di sini."
                                    />
                                ) : (
                                    <ul className="divide-y divide-border text-sm">
                                        {recentActivities.map((log) => (
                                            <li key={log.id} className="py-2.5 first:pt-0 last:pb-0">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="font-semibold text-ink">{log.actor}</span>
                                                    <span className="tabular-nums-strict font-mono text-[11px] text-ink-subtle">
                                                        {log.createdAt}
                                                    </span>
                                                </div>
                                                <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                                                    {log.description}
                                                </p>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </TabsContent>

                            <TabsContent value="announcements">
                                {announcements.length === 0 ? (
                                    <EmptyState
                                        icon={Megaphone}
                                        title="Belum ada pengumuman"
                                        description="Pengumuman resmi untuk guru dan siswa akan tampil di panel ini."
                                    />
                                ) : (
                                    <ul className="space-y-2.5">
                                        {announcements.map((item) => (
                                            <li
                                                key={item.id}
                                                className="rounded-xl border border-border bg-canvas p-3 text-sm"
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <p className="font-semibold text-ink">{item.title}</p>
                                                    {item.isPinned && <Pin className="size-3.5 shrink-0 text-accent" />}
                                                </div>
                                                <div className="mt-1.5 flex items-center gap-2 text-xs text-ink-subtle">
                                                    <Badge variant="secondary">{item.scope}</Badge>
                                                    <span>{item.author}</span>
                                                    <span>•</span>
                                                    <span>{item.publishedAt}</span>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </TabsContent>
                        </Tabs>
                    </CardContent>
                </Card>
            </div>
        </AdminLayout>
    );
}
