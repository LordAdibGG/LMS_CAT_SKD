import { Head, Link } from '@inertiajs/react';
import {
    ArrowUpRight,
    BookOpen,
    CalendarClock,
    CalendarPlus,
    CheckCircle2,
    ClipboardList,
    Clock,
    ExternalLink,
    Megaphone,
    Play,
    Target,
    Trophy,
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
import { StatCard } from '@/components/common/StatCard';
import { AnimatedProgressBar, StaggerContainer, StaggerItem } from '@/components/motion/MotionPrimitives';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StudentLayout } from '@/layouts/StudentLayout';
import { buildGoogleCalendarUrl } from '@/lib/google-links';
import type { SharedPageProps } from '@/types';

interface StudentDashboardProps extends SharedPageProps {
    profile: {
        targetInstansi: string;
    };
    stats: {
        totalMaterials: number;
        completedMaterials: number;
        progressPercent: number;
        pendingAssignments: number;
        upcomingSchedules: number;
        bestCatScore: number;
    };
    latestResult: {
        sessionUuid: string | null;
        packageTitle: string;
        twk: number;
        tiu: number;
        tkp: number;
        total: number;
        isPassed: boolean;
        calculatedAt: string | null;
    } | null;
    scoreComparison: Array<{
        subtes: 'TWK' | 'TIU' | 'TKP';
        skor: number;
        passingGrade: number;
        maksimal: number;
    }>;
    recommendations: Array<{
        id: number;
        title: string;
        category: string;
        estimatedMinutes: number;
        status: string;
        progressPercent: number;
        meetUrl: string | null;
    }>;
    pendingAssignmentsList: Array<{
        id: number;
        title: string;
        dueAt: string;
        maxScore: number;
    }>;
    upcomingSchedulesList: Array<{
        id: number;
        packageId: number;
        title: string;
        packageTitle: string;
        packageCode: string;
        durationMinutes: number;
        totalQuestions: number;
        status: string;
        startLabel: string;
        endLabel: string;
        startIso: string | null;
        endIso: string | null;
        meetUrl: string | null;
    }>;
    recentQuizzes: Array<{
        id: number;
        quizId: number;
        title: string;
        score: number;
        passed: boolean;
        submittedAt: string | null;
    }>;
    announcements: Array<{
        id: number;
        title: string;
        content: string;
        author: string;
        isPinned: boolean;
        publishedAt: string | null;
    }>;
}

export default function StudentDashboard({
    auth,
    profile,
    stats,
    latestResult,
    scoreComparison,
    recommendations,
    pendingAssignmentsList,
    upcomingSchedulesList,
    recentQuizzes,
    announcements,
}: StudentDashboardProps) {
    return (
        <StudentLayout title="Beranda Belajar Peserta">
            <Head title="Dashboard Siswa" />

            {/* Personal Readiness Banner — Distinct Student Editorial Identity */}
            <section className="mb-6 rounded-2xl border border-primary/15 bg-primary p-5 text-white shadow-[0_12px_32px_-16px_rgba(15,41,66,0.45)] sm:p-7">
                <div className="grid items-center gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-8">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-0.5 text-xs font-medium text-[#F4C774]">
                                <Target className="size-3.5" />
                                Target: {profile.targetInstansi}
                            </span>
                            {latestResult && (
                                <span
                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                        latestResult.isPassed
                                            ? 'bg-emerald/25 text-[#A7F3D0]'
                                            : 'bg-accent/35 text-white'
                                    }`}
                                >
                                    Tryout Terakhir: {latestResult.isPassed ? 'Lulus Passing Grade' : 'Perlu Ditingkatkan'}
                                </span>
                            )}
                        </div>
                        <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                            Halo, {auth.user?.name}
                        </h1>
                        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-white/75">
                            Konsistensi latihan harian adalah kunci menembus ambang batas SKD CPNS. Lanjutkan materi
                            yang tersisa dan jadwalkan simulasi CAT Anda minggu ini.
                        </p>
                        <div className="mt-4 flex flex-wrap gap-2.5">
                            <Button
                                asChild
                                size="sm"
                                className="bg-accent text-white hover:bg-accent/90"
                            >
                                <Link href={route('student.cat.index')}>
                                    <Play className="size-3.5" />
                                    Mulai Simulasi CAT
                                </Link>
                            </Button>
                            <Button
                                asChild
                                size="sm"
                                variant="outline"
                                className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                            >
                                <Link href={route('student.materials.index')}>
                                    <BookOpen className="size-3.5" />
                                    Lanjutkan Materi LMS
                                </Link>
                            </Button>
                        </div>
                    </div>

                    <div className="rounded-xl border border-white/15 bg-white/8 p-4 lg:col-span-4">
                        <div className="flex items-center justify-between text-xs font-medium text-white/80">
                            <span>Progres Kurikulum LMS</span>
                            <span className="tabular-nums-strict font-mono text-sm font-bold text-[#F4C774]">
                                {stats.progressPercent}%
                            </span>
                        </div>
                        <AnimatedProgressBar
                            value={stats.progressPercent}
                            className="mt-2.5 bg-white/15"
                            barClassName="bg-[#F4C774]"
                        />
                        <p className="mt-2 text-xs text-white/70">
                            {stats.completedMaterials} dari {stats.totalMaterials} materi pokok telah diselesaikan.
                        </p>
                    </div>
                </div>
            </section>

            {/* Student KPI Grid */}
            <StaggerContainer className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StaggerItem>
                    <StatCard
                        label="Materi Selesai"
                        value={stats.completedMaterials}
                        suffix={` / ${stats.totalMaterials}`}
                        helperText="Kurikulum persiapan SKD"
                        icon={BookOpen}
                        tone="primary"
                    />
                </StaggerItem>
                <StaggerItem>
                    <StatCard
                        label="Tugas Belum Selesai"
                        value={stats.pendingAssignments}
                        helperText="Periksa tenggat waktu pengumpulan"
                        icon={ClipboardList}
                        tone={stats.pendingAssignments > 0 ? 'gold' : 'emerald'}
                    />
                </StaggerItem>
                <StaggerItem>
                    <StatCard
                        label="Jadwal CAT Aktif"
                        value={stats.upcomingSchedules}
                        helperText="Sesi tryout siap diikuti"
                        icon={CalendarClock}
                        tone="accent"
                    />
                </StaggerItem>
                <StaggerItem>
                    <StatCard
                        label="Skor CAT Terbaik"
                        value={stats.bestCatScore}
                        suffix=" / 575"
                        helperText={latestResult ? `Terakhir: ${latestResult.total} poin` : 'Belum mengikuti tryout'}
                        icon={Trophy}
                        tone="emerald"
                    />
                </StaggerItem>
            </StaggerContainer>

            {/* SKD Readiness Chart + Exam Schedules */}
            <div className="mt-6 grid gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-7">
                    <CardHeader>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                                <CardTitle>Profil Skor SKD vs Passing Grade</CardTitle>
                                <CardDescription>
                                    {latestResult
                                        ? `${latestResult.packageTitle} (${latestResult.calculatedAt})`
                                        : 'Ikuti simulasi CAT pertama Anda untuk memetakan kekuatan TWK, TIU, dan TKP.'}
                                </CardDescription>
                            </div>
                            {latestResult && (
                                <div className="flex items-center gap-2">
                                    <Badge variant={latestResult.isPassed ? 'success' : 'destructive'}>
                                        Total {latestResult.total}
                                    </Badge>
                                    {latestResult.sessionUuid && (
                                        <Button asChild size="sm" variant="ghost">
                                            <Link href={route('student.cat.result', latestResult.sessionUuid)}>
                                                Rapor
                                                <ArrowUpRight className="size-3.5" />
                                            </Link>
                                        </Button>
                                    )}
                                </div>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={scoreComparison} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DC" />
                                    <XAxis dataKey="subtes" tick={{ fontSize: 12, fill: '#141923', fontWeight: 700 }} />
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
                                    <Bar dataKey="skor" name="Skor Anda" fill="#0F2942" radius={[6, 6, 0, 0]} />
                                    <Bar
                                        dataKey="passingGrade"
                                        name="Ambang Batas (PG)"
                                        fill="#B83B2A"
                                        radius={[6, 6, 0, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-5">
                    <CardHeader>
                        <CardTitle>Jadwal Ujian CAT Terdekat</CardTitle>
                        <CardDescription>
                            Simpan pengingat jadwal langsung ke Google Calendar (WIB).
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {upcomingSchedulesList.length === 0 ? (
                            <EmptyState
                                icon={CalendarClock}
                                title="Belum ada jadwal ujian terbuka"
                                description="Jadwal sesi CAT CPNS yang dibuka oleh Administrator akan tampil di sini."
                            />
                        ) : (
                            upcomingSchedulesList.map((schedule) => (
                                <div
                                    key={schedule.id}
                                    className="rounded-xl border border-border bg-canvas p-4"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <span className="font-mono text-[11px] font-semibold text-accent">
                                                {schedule.packageCode}
                                            </span>
                                            <h3 className="font-display text-sm font-bold text-primary">
                                                {schedule.title}
                                            </h3>
                                        </div>
                                        <Badge variant={schedule.status === 'ongoing' ? 'success' : 'gold'}>
                                            {schedule.status === 'ongoing' ? 'Dibuka' : 'Terjadwal'}
                                        </Badge>
                                    </div>
                                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
                                        <span className="inline-flex items-center gap-1">
                                            <Clock className="size-3.5" />
                                            {schedule.durationMinutes} menit • {schedule.totalQuestions} soal
                                        </span>
                                        <span className="font-mono text-[11px]">Batas: {schedule.endLabel}</span>
                                    </div>
                                    <div className="mt-3 flex flex-wrap gap-2">
                                        <Button asChild size="sm">
                                            <Link
                                                href={route('student.cat.instructions', {
                                                    examPackage: schedule.packageId,
                                                    schedule: schedule.id,
                                                })}
                                            >
                                                <Play className="size-3.5" />
                                                Instruksi & Mulai
                                            </Link>
                                        </Button>
                                        {schedule.startIso && schedule.endIso && (
                                            <Button asChild size="sm" variant="outline">
                                                <a
                                                    href={buildGoogleCalendarUrl({
                                                        title: `CAT CPNS: ${schedule.title}`,
                                                        description: `Paket ${schedule.packageTitle} (${schedule.totalQuestions} soal, ${schedule.durationMinutes} menit).`,
                                                        startIso: schedule.startIso,
                                                        endIso: schedule.endIso,
                                                    })}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                >
                                                    <CalendarPlus className="size-3.5" />
                                                    Google Calendar
                                                </a>
                                            </Button>
                                        )}
                                        {schedule.meetUrl && (
                                            <Button asChild size="sm" variant="ghost">
                                                <a href={schedule.meetUrl} target="_blank" rel="noopener noreferrer">
                                                    <Video className="size-3.5" />
                                                    Briefing Meet
                                                    <ExternalLink className="size-3" />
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

            {/* Bottom Row: Recommendations + Pending Assignments + Announcements */}
            <div className="mt-6 grid gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-7">
                    <CardHeader>
                        <CardTitle>Rekomendasi Materi Berikutnya</CardTitle>
                        <CardDescription>
                            Lanjutkan pembelajaran terstruktur untuk meningkatkan penguasaan materi SKD.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {recommendations.length === 0 ? (
                            <EmptyState
                                icon={CheckCircle2}
                                title="Seluruh materi telah tuntas!"
                                description="Anda telah menyelesaikan seluruh materi aktif. Fokuskan waktu Anda pada kuis dan simulasi CAT."
                            />
                        ) : (
                            recommendations.map((item) => (
                                <div
                                    key={item.id}
                                    className="rounded-xl border border-border bg-canvas p-4 transition-colors hover:border-primary/30"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <Badge variant="secondary" className="mb-1.5">
                                                {item.category}
                                            </Badge>
                                            <h3 className="font-display text-sm font-bold text-ink">{item.title}</h3>
                                        </div>
                                        <span className="inline-flex items-center gap-1 font-mono text-xs text-ink-subtle">
                                            <Clock className="size-3.5" />
                                            {item.estimatedMinutes} mnt
                                        </span>
                                    </div>
                                    <div className="mt-3 flex items-center gap-3">
                                        <AnimatedProgressBar value={item.progressPercent} className="h-2 flex-1" />
                                        <span className="tabular-nums-strict font-mono text-xs font-semibold text-ink-muted">
                                            {item.progressPercent}%
                                        </span>
                                    </div>
                                    <div className="mt-3 flex flex-wrap items-center gap-2">
                                        <Button asChild size="sm" variant="default">
                                            <Link href={route('student.materials.show', item.id)}>
                                                Buka Materi
                                                <ArrowUpRight className="size-3.5" />
                                            </Link>
                                        </Button>
                                        {item.meetUrl && (
                                            <Button asChild size="sm" variant="outline">
                                                <a href={item.meetUrl} target="_blank" rel="noopener noreferrer">
                                                    <Video className="size-3.5" />
                                                    Kelas Google Meet
                                                    <ExternalLink className="size-3" />
                                                </a>
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}

                        {pendingAssignmentsList.length > 0 && (
                            <div className="border-t border-border pt-4">
                                <div className="mb-2.5 flex items-center justify-between">
                                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                                        Tugas Menunggu Pengumpulan
                                    </p>
                                    <Link
                                        href={route('student.assignments.index')}
                                        className="text-xs font-semibold text-primary hover:underline"
                                    >
                                        Lihat semua
                                    </Link>
                                </div>
                                <ul className="space-y-2 text-sm">
                                    {pendingAssignmentsList.map((task) => (
                                        <li key={task.id}>
                                            <Link
                                                href={route('student.assignments.show', task.id)}
                                                className="flex items-center justify-between gap-2 rounded-lg border border-gold/25 bg-gold-soft/50 px-3.5 py-2.5 transition-colors hover:border-gold/60"
                                            >
                                                <span className="font-medium text-ink">{task.title}</span>
                                                <span className="shrink-0 font-mono text-xs text-[#8A5D12]">
                                                    Tenggat: {task.dueAt}
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card className="lg:col-span-5">
                    <CardHeader>
                        <CardTitle>Pengumuman & Riwayat Kuis</CardTitle>
                        <CardDescription>Informasi resmi dari Administrator dan Guru pembimbing.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-5">
                        {announcements.length === 0 ? (
                            <EmptyState
                                icon={Megaphone}
                                title="Belum ada pengumuman"
                                description="Pengumuman terbaru mengenai pembelajaran dan ujian CAT akan muncul di sini."
                            />
                        ) : (
                            <Accordion type="single" collapsible defaultValue={`ann-${announcements[0].id}`}>
                                {announcements.map((ann) => (
                                    <AccordionItem key={ann.id} value={`ann-${ann.id}`}>
                                        <AccordionTrigger>
                                            <span className="flex items-center gap-2 pr-2">
                                                {ann.isPinned && <Badge variant="accent">Penting</Badge>}
                                                <span>{ann.title}</span>
                                            </span>
                                        </AccordionTrigger>
                                        <AccordionContent>
                                            <p className="leading-relaxed text-ink-muted">{ann.content}</p>
                                            <p className="mt-2 font-mono text-[11px] text-ink-subtle">
                                                {ann.author} • {ann.publishedAt}
                                            </p>
                                        </AccordionContent>
                                    </AccordionItem>
                                ))}
                            </Accordion>
                        )}

                        {recentQuizzes.length > 0 && (
                            <div className="border-t border-border pt-4">
                                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                                    Riwayat Kuis Terakhir
                                </p>
                                <ul className="space-y-2 text-sm">
                                    {recentQuizzes.map((q) => (
                                        <li key={q.id}>
                                            <Link
                                                href={route('student.quizzes.result', [q.quizId, q.id])}
                                                className="flex items-center justify-between gap-2 rounded-lg bg-canvas px-3 py-2 transition-colors hover:bg-surface-subtle"
                                            >
                                                <span className="truncate font-medium text-ink">{q.title}</span>
                                                <Badge variant={q.passed ? 'success' : 'secondary'}>
                                                    Skor {q.score}
                                                </Badge>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </StudentLayout>
    );
}
