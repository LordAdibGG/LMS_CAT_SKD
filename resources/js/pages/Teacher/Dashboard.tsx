import { Head, Link } from '@inertiajs/react';
import {
    ArrowUpRight,
    BookOpen,
    CalendarPlus,
    ClipboardCheck,
    ExternalLink,
    FileQuestion,
    FileText,
    Megaphone,
    Plus,
    Users,
    Video,
} from 'lucide-react';
import {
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
import { TeacherLayout } from '@/layouts/TeacherLayout';
import { buildGoogleCalendarUrl } from '@/lib/google-links';
import type { SharedPageProps } from '@/types';

interface TeacherDashboardProps extends SharedPageProps {
    stats: {
        assignedStudents: number;
        totalMaterials: number;
        totalVideos: number;
        totalModules: number;
        totalAssignments: number;
        totalQuizzes: number;
        pendingGrading: number;
        avgQuizScore: number;
    };
    materialProgressChart: Array<{
        name: string;
        selesai: number;
        dipelajari: number;
    }>;
    pendingSubmissions: Array<{
        id: number;
        assignmentId: number;
        assignmentTitle: string;
        studentName: string;
        status: string;
        statusLabel: string;
        submittedAt: string | null;
    }>;
    recentQuizAttempts: Array<{
        id: number;
        quizId: number;
        quizTitle: string;
        studentName: string;
        score: number;
        passed: boolean;
        submittedAt: string | null;
    }>;
    liveClasses: Array<{
        id: number;
        title: string;
        meetUrl: string;
        scheduledAt: string;
        startIso: string | null;
        endIso: string | null;
    }>;
    announcements: Array<{
        id: number;
        title: string;
        scope: string;
        publishedAt: string | null;
    }>;
}

export default function TeacherDashboard({
    auth,
    stats,
    materialProgressChart,
    pendingSubmissions,
    recentQuizAttempts,
    liveClasses,
    announcements,
}: TeacherDashboardProps) {
    return (
        <TeacherLayout title="Dashboard Pengajar">
            <Head title="Dashboard Guru" />

            <PageHeader
                title={`Selamat Bertugas, ${auth.user?.name}`}
                description="Kelola materi persiapan CPNS, periksa pengumpulan tugas, dan pantau progres belajar siswa bimbingan Anda."
                breadcrumbs={[{ label: 'Guru / Pengajar' }, { label: 'Dashboard' }]}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={stats.pendingGrading > 0 ? 'gold' : 'success'} className="px-3 py-1">
                            {stats.pendingGrading} Tugas Menunggu Penilaian
                        </Badge>
                        <Button asChild size="sm">
                            <Link href={route('teacher.materials.create')}>
                                <Plus className="size-3.5" />
                                Buat Materi
                            </Link>
                        </Button>
                    </div>
                }
            />

            <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StaggerItem>
                    <StatCard
                        label="Siswa Diampu"
                        value={stats.assignedStudents}
                        helperText="Peserta bimbingan aktif"
                        icon={Users}
                        tone="emerald"
                    />
                </StaggerItem>
                <StaggerItem>
                    <StatCard
                        label="Materi & Aset Ajar"
                        value={stats.totalMaterials}
                        helperText={`${stats.totalVideos} video • ${stats.totalModules} modul PDF`}
                        icon={BookOpen}
                        tone="primary"
                    />
                </StaggerItem>
                <StaggerItem>
                    <StatCard
                        label="Tugas Pembelajaran"
                        value={stats.totalAssignments}
                        helperText={`${stats.pendingGrading} menunggu pemeriksaan`}
                        icon={ClipboardCheck}
                        tone="gold"
                    />
                </StaggerItem>
                <StaggerItem>
                    <StatCard
                        label="Rata-rata Kuis LMS"
                        value={stats.avgQuizScore}
                        suffix="%"
                        helperText={`Dari ${stats.totalQuizzes} kuis / latihan aktif`}
                        icon={FileQuestion}
                        tone="accent"
                    />
                </StaggerItem>
            </StaggerContainer>

            {/* Progress Chart + Live Google Meet */}
            <div className="mt-6 grid gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-7">
                    <CardHeader>
                        <CardTitle>Capaian Belajar Siswa per Materi</CardTitle>
                        <CardDescription>
                            Jumlah siswa yang telah menuntaskan atau sedang mempelajari materi yang Anda kelola.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {materialProgressChart.length === 0 ? (
                            <EmptyState
                                icon={BookOpen}
                                title="Belum ada materi pembelajaran"
                                description="Materi yang Anda publikasikan akan menampilkan statistik penyelesaian siswa di sini."
                            />
                        ) : (
                            <div className="h-64 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart
                                        data={materialProgressChart}
                                        margin={{ top: 8, right: 10, left: -16, bottom: 0 }}
                                    >
                                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DC" />
                                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#525B6B' }} />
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
                                        <Bar dataKey="selesai" name="Selesai" fill="#157F56" radius={[6, 6, 0, 0]} />
                                        <Bar
                                            dataKey="dipelajari"
                                            name="Sedang Belajar"
                                            fill="#C58B2A"
                                            radius={[6, 6, 0, 0]}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card className="lg:col-span-5">
                    <CardHeader>
                        <CardTitle>Kelas Daring Google Meet</CardTitle>
                        <CardDescription>
                            Tautan sesi tatap muka online terjadwal yang terhubung dengan materi ajar Anda.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {liveClasses.length === 0 ? (
                            <EmptyState
                                icon={Video}
                                title="Belum ada jadwal Google Meet"
                                description="Tambahkan tautan Google Meet pada materi pembelajaran untuk menjadwalkan kelas daring."
                            />
                        ) : (
                            liveClasses.map((session) => (
                                <div
                                    key={session.id}
                                    className="rounded-xl border border-border bg-canvas p-4"
                                >
                                    <p className="font-display text-sm font-bold text-primary">{session.title}</p>
                                    <p className="mt-1 font-mono text-xs text-ink-muted">{session.scheduledAt}</p>
                                    <div className="mt-3 flex flex-wrap gap-2">
                                        <Button asChild size="sm" variant="default">
                                            <a href={session.meetUrl} target="_blank" rel="noopener noreferrer">
                                                Buka Google Meet
                                                <ExternalLink className="size-3.5" />
                                            </a>
                                        </Button>
                                        {session.startIso && session.endIso && (
                                            <Button asChild size="sm" variant="outline">
                                                <a
                                                    href={buildGoogleCalendarUrl({
                                                        title: `Kelas Daring: ${session.title}`,
                                                        description: `Tautan Google Meet: ${session.meetUrl}`,
                                                        startIso: session.startIso,
                                                        endIso: session.endIso,
                                                        location: session.meetUrl,
                                                    })}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                >
                                                    <CalendarPlus className="size-3.5" />
                                                    Google Calendar
                                                </a>
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Bottom Grid: Pending Grading & Quiz Summary */}
            <div className="mt-6 grid gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-6">
                    <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
                        <div>
                            <CardTitle>Tugas Perlu Diperiksa</CardTitle>
                            <CardDescription>
                                Pengumpulan tugas siswa yang menunggu penilaian dan umpan balik Anda.
                            </CardDescription>
                        </div>
                        <Button asChild size="sm" variant="ghost">
                            <Link href={route('teacher.assignments.index')}>
                                Semua Tugas
                                <ArrowUpRight className="size-3.5" />
                            </Link>
                        </Button>
                    </CardHeader>
                    <CardContent>
                        {pendingSubmissions.length === 0 ? (
                            <EmptyState
                                icon={ClipboardCheck}
                                title="Semua tugas telah dinilai"
                                description="Tidak ada antrean pengumpulan tugas yang belum diperiksa saat ini."
                            />
                        ) : (
                            <ul className="divide-y divide-border text-sm">
                                {pendingSubmissions.map((item) => (
                                    <li key={item.id} className="py-3 first:pt-0">
                                        <Link
                                            href={route('teacher.assignments.submissions', item.assignmentId)}
                                            className="flex items-start justify-between gap-3 rounded-lg px-1 py-0.5 transition-colors hover:bg-canvas"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate font-semibold text-ink">{item.studentName}</p>
                                                <p className="truncate text-xs text-ink-muted">
                                                    {item.assignmentTitle}
                                                </p>
                                                <p className="mt-0.5 font-mono text-[11px] text-ink-subtle">
                                                    Dikumpulkan {item.submittedAt}
                                                </p>
                                            </div>
                                            <Badge variant={item.status === 'late' ? 'destructive' : 'gold'}>
                                                {item.statusLabel}
                                            </Badge>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>

                <Card className="lg:col-span-6">
                    <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
                        <div>
                            <CardTitle>Hasil Kuis & Pengumuman</CardTitle>
                            <CardDescription>Ringkasan skor latihan kuis siswa dan informasi terbaru.</CardDescription>
                        </div>
                        <Button asChild size="sm" variant="ghost">
                            <Link href={route('teacher.quizzes.index')}>
                                Kelola Kuis
                                <ArrowUpRight className="size-3.5" />
                            </Link>
                        </Button>
                    </CardHeader>
                    <CardContent className="space-y-5">
                        {recentQuizAttempts.length === 0 ? (
                            <EmptyState
                                icon={FileText}
                                title="Belum ada percobaan kuis"
                                description="Hasil kuis latihan siswa akan tercatat otomatis setelah peserta mengumpulkan jawaban."
                            />
                        ) : (
                            <ul className="divide-y divide-border text-sm">
                                {recentQuizAttempts.map((item) => (
                                    <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
                                        <div className="min-w-0">
                                            <p className="truncate font-semibold text-ink">{item.studentName}</p>
                                            <p className="truncate text-xs text-ink-muted">{item.quizTitle}</p>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-2">
                                            <span className="tabular-nums-strict font-mono text-sm font-bold text-primary">
                                                {item.score}
                                            </span>
                                            <Badge variant={item.passed ? 'success' : 'secondary'}>
                                                {item.passed ? 'Tuntas' : 'Perlu Latihan'}
                                            </Badge>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}

                        {announcements.length > 0 && (
                            <div className="border-t border-border pt-4">
                                <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                                    <Megaphone className="size-3.5 text-emerald" />
                                    Pengumuman Terbaru
                                </p>
                                <ul className="space-y-2 text-xs">
                                    {announcements.map((a) => (
                                        <li
                                            key={a.id}
                                            className="flex items-center justify-between gap-2 rounded-lg bg-canvas px-3 py-2"
                                        >
                                            <span className="truncate font-medium text-ink">{a.title}</span>
                                            <span className="shrink-0 font-mono text-ink-subtle">{a.publishedAt}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </TeacherLayout>
    );
}
