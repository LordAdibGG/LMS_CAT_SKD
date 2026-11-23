import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    CalendarClock,
    CalendarPlus,
    Clock,
    ExternalLink,
    KeyRound,
    Layers,
    Play,
    Video,
} from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StudentLayout } from '@/layouts/StudentLayout';
import { buildGoogleCalendarUrl } from '@/lib/google-links';
import type { SharedPageProps } from '@/types';

interface ScheduleCard {
    id: number;
    title: string;
    description: string | null;
    package_id: number;
    package_code: string | null;
    package_title: string | null;
    duration_minutes: number;
    total_questions: number;
    passing_grades: { TWK: number; TIU: number; TKP: number };
    status: string;
    is_open_now: boolean;
    requires_token: boolean;
    start_label: string;
    end_label: string;
    start_iso: string | null;
    end_iso: string | null;
    meet_url: string | null;
    active_session_uuid: string | null;
}

interface PackageCard {
    id: number;
    code: string;
    title: string;
    description: string | null;
    duration_minutes: number;
    questions_count: number;
    twk_count: number;
    tiu_count: number;
    tkp_count: number;
    twk_passing_grade: number;
    tiu_passing_grade: number;
    tkp_passing_grade: number;
    show_ranking: boolean;
    active_session_uuid: string | null;
}

interface CatCatalogProps extends SharedPageProps {
    schedules: ScheduleCard[];
    packages: PackageCard[];
    activeSessions: Array<{
        uuid: string;
        packageCode: string | null;
        packageTitle: string | null;
        remainingSeconds: number;
    }>;
}

export default function StudentCatCatalog({ schedules, packages, activeSessions }: CatCatalogProps) {
    return (
        <StudentLayout title="Simulasi CAT CPNS">
            <Head title="Paket & Jadwal CAT CPNS" />

            <PageHeader
                title="Simulasi Ujian CAT CPNS Online"
                description="Ikuti sesi tryout terjadwal atau latihan paket CAT dengan timer server (WIB), autosave otomatis, dan standar penilaian SKD."
                breadcrumbs={[{ label: 'Siswa', href: route('student.dashboard') }, { label: 'CAT CPNS' }]}
                actions={
                    <div className="flex flex-wrap gap-2">
                        <Button asChild variant="outline" size="sm">
                            <Link href={route('student.cat.history')}>Riwayat Ujian</Link>
                        </Button>
                        <Button asChild variant="outline" size="sm">
                            <Link href={route('student.cat.ranking')}>Peringkat</Link>
                        </Button>
                    </div>
                }
            />

            {/* Banner Sesi Aktif yang Sedang Berjalan */}
            {activeSessions.length > 0 && (
                <div className="mb-6 space-y-2.5">
                    {activeSessions.map((ses) => (
                        <div
                            key={ses.uuid}
                            className="flex flex-col justify-between gap-4 rounded-xl border border-gold/40 bg-gold-soft p-4 sm:flex-row sm:items-center"
                        >
                            <div className="flex items-start gap-3">
                                <AlertTriangle className="mt-0.5 size-5 shrink-0 text-[#8A5D12]" />
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-[#8A5D12]">
                                        Sesi Ujian Sedang Berjalan
                                    </p>
                                    <p className="font-display text-sm font-bold text-ink">
                                        {ses.packageCode} — {ses.packageTitle}
                                    </p>
                                    <p className="font-mono text-xs text-ink-muted">
                                        Sisa waktu server: {Math.floor(ses.remainingSeconds / 60)} menit{' '}
                                        {ses.remainingSeconds % 60} detik
                                    </p>
                                </div>
                            </div>
                            <Button asChild variant="accent">
                                <Link href={route('student.cat.exam', ses.uuid)}>
                                    <Play className="size-4" />
                                    Lanjutkan Ujian
                                </Link>
                            </Button>
                        </div>
                    ))}
                </div>
            )}

            <Tabs defaultValue="schedules">
                <TabsList className="mb-5">
                    <TabsTrigger value="schedules">
                        <CalendarClock className="size-3.5" />
                        Jadwal Sesi Resmi ({schedules.length})
                    </TabsTrigger>
                    <TabsTrigger value="packages">
                        <Layers className="size-3.5" />
                        Semua Paket CAT ({packages.length})
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="schedules">
                    {schedules.length === 0 ? (
                        <EmptyState
                            icon={CalendarClock}
                            title="Belum ada jadwal ujian terbuka"
                            description="Anda tetap dapat mencoba simulasi melalui tab Semua Paket CAT."
                        />
                    ) : (
                        <div className="grid gap-5 lg:grid-cols-2">
                            {schedules.map((s) => (
                                <Card key={s.id} className="flex flex-col justify-between">
                                    <CardHeader>
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="font-mono text-xs font-bold text-accent">
                                                {s.package_code}
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                {s.requires_token && (
                                                    <Badge variant="gold">
                                                        <KeyRound className="size-3" />
                                                        Token
                                                    </Badge>
                                                )}
                                                <Badge variant={s.is_open_now ? 'success' : 'secondary'}>
                                                    {s.is_open_now ? 'Sedang Dibuka' : 'Akan Datang'}
                                                </Badge>
                                            </div>
                                        </div>
                                        <CardTitle className="pt-1 text-lg">{s.title}</CardTitle>
                                        <CardDescription>{s.package_title}</CardDescription>
                                    </CardHeader>

                                    <CardContent className="space-y-4">
                                        <div className="grid grid-cols-3 gap-2 rounded-xl bg-canvas p-3 text-center font-mono text-xs">
                                            <div>
                                                <span className="block text-[10px] text-ink-subtle">Soal</span>
                                                <span className="font-bold text-primary">{s.total_questions}</span>
                                            </div>
                                            <div>
                                                <span className="block text-[10px] text-ink-subtle">Durasi</span>
                                                <span className="font-bold text-primary">{s.duration_minutes} mnt</span>
                                            </div>
                                            <div>
                                                <span className="block text-[10px] text-ink-subtle">PG TWK/TIU/TKP</span>
                                                <span className="font-bold text-primary">
                                                    {s.passing_grades.TWK}/{s.passing_grades.TIU}/{s.passing_grades.TKP}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="space-y-0.5 font-mono text-xs text-ink-subtle">
                                            <p>Dibuka: {s.start_label}</p>
                                            <p>Ditutup: {s.end_label}</p>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3.5">
                                            {s.active_session_uuid ? (
                                                <Button asChild className="flex-1" variant="accent">
                                                    <Link href={route('student.cat.exam', s.active_session_uuid)}>
                                                        <Play className="size-4" />
                                                        Lanjutkan Sesi
                                                    </Link>
                                                </Button>
                                            ) : s.is_open_now ? (
                                                <Button asChild className="flex-1">
                                                    <Link
                                                        href={route('student.cat.instructions', {
                                                            examPackage: s.package_id,
                                                            schedule: s.id,
                                                        })}
                                                    >
                                                        Baca Instruksi & Mulai
                                                        <ArrowRight className="size-4" />
                                                    </Link>
                                                </Button>
                                            ) : (
                                                <Button disabled className="flex-1" variant="secondary">
                                                    Menunggu Jadwal Dibuka
                                                </Button>
                                            )}

                                            {s.start_iso && s.end_iso && (
                                                <Button asChild size="sm" variant="outline">
                                                    <a
                                                        href={buildGoogleCalendarUrl({
                                                            title: `CAT CPNS: ${s.title}`,
                                                            description: `${s.package_title} (${s.total_questions} soal, ${s.duration_minutes} menit)`,
                                                            startIso: s.start_iso,
                                                            endIso: s.end_iso,
                                                        })}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        aria-label={`Simpan jadwal ${s.title} ke Google Calendar`}
                                                        title="Simpan ke Google Calendar"
                                                    >
                                                        <CalendarPlus className="size-3.5" />
                                                    </a>
                                                </Button>
                                            )}

                                            {s.meet_url && (
                                                <Button asChild size="sm" variant="outline">
                                                    <a
                                                        href={s.meet_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        aria-label={`Buka tautan briefing Google Meet ${s.title}`}
                                                        title="Buka Google Meet Briefing"
                                                    >
                                                        <Video className="size-3.5" />
                                                        <ExternalLink className="size-3" />
                                                    </a>
                                                </Button>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="packages">
                    {packages.length === 0 ? (
                        <EmptyState
                            icon={Layers}
                            title="Belum ada paket CAT dipublikasikan"
                            description="Paket simulasi CAT yang disiapkan Administrator akan tampil di sini."
                        />
                    ) : (
                        <div className="grid gap-5 lg:grid-cols-2">
                            {packages.map((pkg) => (
                                <Card key={pkg.id} className="flex flex-col justify-between">
                                    <CardHeader>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-mono text-xs font-bold text-accent">{pkg.code}</span>
                                            <span className="inline-flex items-center gap-1 font-mono text-xs text-ink-subtle">
                                                <Clock className="size-3.5" />
                                                {pkg.duration_minutes} menit
                                            </span>
                                        </div>
                                        <CardTitle className="pt-1 text-lg">{pkg.title}</CardTitle>
                                        {pkg.description && <CardDescription>{pkg.description}</CardDescription>}
                                    </CardHeader>

                                    <CardContent className="space-y-4">
                                        <div className="grid grid-cols-3 gap-2 rounded-xl bg-canvas p-3 text-center text-xs">
                                            <div>
                                                <span className="block font-semibold text-ink-subtle">TWK</span>
                                                <span className="font-mono font-bold text-primary">
                                                    {pkg.twk_count} soal (PG {pkg.twk_passing_grade})
                                                </span>
                                            </div>
                                            <div>
                                                <span className="block font-semibold text-ink-subtle">TIU</span>
                                                <span className="font-mono font-bold text-primary">
                                                    {pkg.tiu_count} soal (PG {pkg.tiu_passing_grade})
                                                </span>
                                            </div>
                                            <div>
                                                <span className="block font-semibold text-ink-subtle">TKP</span>
                                                <span className="font-mono font-bold text-primary">
                                                    {pkg.tkp_count} soal (PG {pkg.tkp_passing_grade})
                                                </span>
                                            </div>
                                        </div>

                                        {pkg.active_session_uuid ? (
                                            <Button asChild className="w-full" variant="accent">
                                                <Link href={route('student.cat.exam', pkg.active_session_uuid)}>
                                                    <Play className="size-4" />
                                                    Lanjutkan Ujian Aktif
                                                </Link>
                                            </Button>
                                        ) : (
                                            <Button asChild className="w-full">
                                                <Link href={route('student.cat.instructions', pkg.id)}>
                                                    Baca Petunjuk & Mulai Simulasi
                                                    <ArrowRight className="size-4" />
                                                </Link>
                                            </Button>
                                        )}
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </TabsContent>
            </Tabs>
        </StudentLayout>
    );
}
