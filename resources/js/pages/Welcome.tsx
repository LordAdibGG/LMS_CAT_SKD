import { Head, Link } from '@inertiajs/react';
import {
    ArrowUpRight,
    BookOpen,
    CalendarClock,
    CheckCircle2,
    Clock,
    Database,
    FileText,
    GraduationCap,
    LayoutGrid,
    MonitorCheck,
    ShieldCheck,
    Users,
    Video,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { FadeIn, StaggerContainer, StaggerItem } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { SharedPageProps } from '@/types';

interface ExamBlueprintSection {
    code: 'TWK' | 'TIU' | 'TKP';
    name: string;
    questionCount: number;
    maxScore: number;
    scoringRule: string;
}

interface WelcomeProps extends SharedPageProps {
    system: {
        laravelVersion: string;
        phpVersion: string;
        timezone: string;
        dbDriver: string;
        dbName: string;
        dbConnected: boolean;
        serverTime: string;
    };
    platformStats?: {
        questionsCount: number;
        packagesCount: number;
        materialsCount: number;
        activeSchedulesCount: number;
    };
    examBlueprint: ExamBlueprintSection[];
}

const actorRoles = [
    {
        role: 'Administrator',
        badge: 'Kendali Penuh & CAT Resmi',
        icon: ShieldCheck,
        tone: 'text-primary bg-primary/8 border-primary/15',
        responsibilities: [
            'Manajemen akun Guru, Siswa, dan hak akses berbasis RBAC',
            'Bank soal CAT resmi (TWK, TIU, TKP bobot 1–5) & paket ujian',
            'Jadwal sesi, passing grade dinamis, live monitoring & audit log',
        ],
    },
    {
        role: 'Guru / Pengajar',
        badge: 'Kurikulum & Bimbingan LMS',
        icon: GraduationCap,
        tone: 'text-emerald bg-emerald-soft border-emerald/20',
        responsibilities: [
            'Publikasi materi ajar, video pembelajaran, dan modul PDF/Google Drive',
            'Penugasan, pemeriksaan jawaban, penilaian, dan feedback terarah',
            'Kuis latihan LMS, pembahasan soal, dan pemantauan progres siswa',
        ],
    },
    {
        role: 'Siswa / Peserta',
        badge: 'Pembelajaran & Simulasi SKD',
        icon: Users,
        tone: 'text-accent bg-accent/10 border-accent/20',
        responsibilities: [
            'Belajar terstruktur dengan pelacakan progres, tugas, dan kuis latihan',
            'Ujian CAT berdurasi server dengan autosave & penanda ragu-ragu',
            'Analisis nilai per subtes (TWK/TIU/TKP), riwayat, dan pemeringkatan',
        ],
    },
];

const googleServices = [
    {
        name: 'Google OAuth',
        purpose: 'Masuk cepat menggunakan akun Google terverifikasi via Laravel Socialite.',
    },
    {
        name: 'Google Drive',
        purpose: 'Distribusi modul PDF besar dan referensi bacaan terintegrasi.',
    },
    {
        name: 'Google Meet',
        purpose: 'Sesi tatap muka daring terjadwal antara Guru dan Siswa.',
    },
    {
        name: 'Google Forms',
        purpose: 'Tautan evaluasi pendukung dan umpan balik sesi pembelajaran.',
    },
    {
        name: 'Google Calendar',
        purpose: 'Pengingat otomatis jadwal sesi ujian CAT dan kelas bimbingan (WIB).',
    },
];

export default function Welcome({ auth, system, platformStats, examBlueprint, features }: WelcomeProps) {
    const totalQuestions = examBlueprint.reduce((sum, item) => sum + item.questionCount, 0);
    const totalMaxScore = examBlueprint.reduce((sum, item) => sum + item.maxScore, 0);

    return (
        <>
            <Head title="Platform LMS & CAT CPNS Terpadu" />

            <div className="min-h-screen bg-canvas text-ink">
                <a
                    href="#beranda"
                    className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
                >
                    Lewati ke konten utama
                </a>

                {/* Top Navigation */}
                <header className="sticky top-0 z-30 border-b border-border/90 bg-canvas/90 backdrop-blur-md">
                    <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
                        <a href="#beranda" className="min-w-0 shrink focus-visible:outline-none">
                            <BrandLogo showTagline />
                        </a>

                        <nav className="hidden items-center gap-6 text-sm font-medium text-ink-muted md:flex">
                            <a href="#struktur-cat" className="transition-colors hover:text-primary">
                                Struktur SKD CAT
                            </a>
                            <a href="#aktor" className="transition-colors hover:text-primary">
                                Tiga Peran Aktor
                            </a>
                            <a href="#ekosistem" className="transition-colors hover:text-primary">
                                LMS & Google
                            </a>
                        </nav>

                        <div className="flex items-center gap-2.5">
                            {auth.user ? (
                                <Button asChild size="sm">
                                    <Link href={auth.user.dashboard_url || route('home')}>
                                        Dashboard {auth.user.role_label?.split(' ')[0]}
                                        <ArrowUpRight className="size-4" />
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button asChild size="sm" variant="ghost" className="px-2.5 sm:px-3">
                                        <Link href={route('login')}>Masuk</Link>
                                    </Button>
                                    {features.studentRegistration !== false && (
                                        <Button asChild size="sm" className="px-2.5 sm:px-3.5">
                                            <Link href={route('register')}>
                                                <span className="sm:hidden">Daftar</span>
                                                <span className="hidden sm:inline">Daftar Siswa</span>
                                            </Link>
                                        </Button>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </header>

                <main id="beranda">
                    {/* Hero Section — Editorial Institutional Aesthetic */}
                    <section className="relative overflow-hidden border-b border-border bg-institutional-grid">
                        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
                            <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
                                <div className="lg:col-span-7">
                                    <FadeIn delay={0.02}>
                                        <div className="mb-5 flex flex-wrap items-center gap-2">
                                            <Badge variant="default">Platform LMS & CAT CPNS Terintegrasi</Badge>
                                            <Badge variant="gold">Zona Waktu {system.timezone}</Badge>
                                        </div>
                                    </FadeIn>

                                    <FadeIn delay={0.08}>
                                        <h1 className="font-display text-3xl font-extrabold tracking-tight text-primary sm:text-5xl sm:leading-[1.12]">
                                            Persiapan Seleksi CPNS Terstruktur dalam Satu Platform{' '}
                                            <span className="text-accent">LMS & CAT Online.</span>
                                        </h1>
                                    </FadeIn>

                                    <FadeIn delay={0.14}>
                                        <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
                                            AbdiPraja menyatukan manajemen pembelajaran (materi, video, modul PDF,
                                            tugas, dan kuis) dengan mesin simulasi Computer Assisted Test berstandar
                                            SKD CPNS — timer berbasis server, penyimpanan jawaban otomatis, dan
                                            penilaian transparan.
                                        </p>
                                    </FadeIn>

                                    <FadeIn delay={0.2}>
                                        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                                            {auth.user ? (
                                                <Button asChild size="lg">
                                                    <Link href={auth.user.dashboard_url || route('home')}>
                                                        Buka Dashboard Saya
                                                        <ArrowUpRight className="size-4" />
                                                    </Link>
                                                </Button>
                                            ) : (
                                                <>
                                                    {features.studentRegistration !== false && (
                                                        <Button asChild size="lg">
                                                            <Link href={route('register')}>
                                                                Daftar Akun Peserta
                                                                <ArrowUpRight className="size-4" />
                                                            </Link>
                                                        </Button>
                                                    )}
                                                    <Button asChild size="lg" variant="outline">
                                                        <Link href={route('login')}>Masuk ke Platform</Link>
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </FadeIn>
                                </div>

                                {/* Right Live Institutional Readiness Panel */}
                                <FadeIn delay={0.18} className="lg:col-span-5">
                                    <div
                                        id="status-sistem"
                                        className="rounded-2xl border border-border-strong bg-surface p-5 shadow-[0_12px_32px_-16px_rgba(15,41,66,0.16)] sm:p-6"
                                    >
                                        <div className="flex items-center justify-between border-b border-border pb-4">
                                            <div>
                                                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                                                    Kesiapan Platform Terkini
                                                </p>
                                                <h2 className="mt-1 font-display text-base font-bold text-primary">
                                                    Ekosistem LMS & CAT SKD CPNS
                                                </h2>
                                            </div>
                                            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/8 text-primary">
                                                <MonitorCheck className="size-5" />
                                            </span>
                                        </div>

                                        <dl className="mt-4 divide-y divide-border text-sm">
                                            <div className="flex items-center justify-between py-2.5">
                                                <dt className="text-ink-muted">Bank Soal CAT Aktif</dt>
                                                <dd className="tabular-nums-strict font-mono text-xs font-bold text-primary">
                                                    {platformStats?.questionsCount ?? 0} butir (TWK/TIU/TKP)
                                                </dd>
                                            </div>
                                            <div className="flex items-center justify-between py-2.5">
                                                <dt className="text-ink-muted">Paket & Jadwal Tryout</dt>
                                                <dd className="tabular-nums-strict font-mono text-xs font-semibold text-ink">
                                                    {platformStats?.packagesCount ?? 0} paket •{' '}
                                                    {platformStats?.activeSchedulesCount ?? 0} jadwal aktif
                                                </dd>
                                            </div>
                                            <div className="flex items-center justify-between py-2.5">
                                                <dt className="text-ink-muted">Kurikulum Materi LMS</dt>
                                                <dd className="tabular-nums-strict font-mono text-xs font-semibold text-ink">
                                                    {platformStats?.materialsCount ?? 0} materi terpublikasi
                                                </dd>
                                            </div>
                                            <div className="flex items-center justify-between py-2.5">
                                                <dt className="text-ink-muted">Jam Server Resmi</dt>
                                                <dd className="tabular-nums-strict font-mono text-xs font-semibold text-emerald">
                                                    <span className="inline-flex items-center gap-1.5">
                                                        <Database className="size-3.5" />
                                                        {system.serverTime}
                                                    </span>
                                                </dd>
                                            </div>
                                            <div className="flex items-center justify-between py-2.5">
                                                <dt className="text-ink-muted">Autentikasi Google OAuth</dt>
                                                <dd className="font-mono text-xs font-semibold text-ink-muted">
                                                    {features.googleOAuth
                                                        ? 'Aktif (Socialite OAuth)'
                                                        : 'Siap diaktifkan (.env)'}
                                                </dd>
                                            </div>
                                        </dl>

                                        <div className="mt-4 rounded-xl border border-emerald/20 bg-emerald-soft/70 px-3.5 py-2.5 text-xs leading-relaxed text-emerald">
                                            <span className="font-semibold">Layanan Operasional:</span> Timer ujian
                                            tersinkronisasi jam server WIB, autosave jawaban otomatis, dan pemeringkatan
                                            passing grade standar BKN.
                                        </div>
                                    </div>
                                </FadeIn>
                            </div>
                        </div>
                    </section>

                    {/* CAT SKD Structure Section */}
                    <section id="struktur-cat" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                                    Standar Simulasi CAT CPNS
                                </p>
                                <h2 className="mt-1.5 font-display text-2xl font-bold text-primary sm:text-3xl">
                                    Struktur & Bobot Penilaian SKD
                                </h2>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-ink-muted">
                                <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-primary tabular-nums-strict">
                                    <FileText className="size-4 text-accent" />
                                    {totalQuestions} Soal Total
                                </span>
                                <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-primary tabular-nums-strict">
                                    <Clock className="size-4 text-gold" />
                                    Skor Maks. {totalMaxScore}
                                </span>
                            </div>
                        </div>

                        <StaggerContainer className="mt-8 grid gap-5 md:grid-cols-3">
                            {examBlueprint.map((section) => (
                                <StaggerItem key={section.code}>
                                    <Card className="h-full transition-colors duration-200 hover:border-primary/30">
                                        <CardHeader className="pb-3">
                                            <div className="flex items-center justify-between">
                                                <span className="font-mono text-xs font-bold tracking-wider text-primary">
                                                    SUBTES {section.code}
                                                </span>
                                                <Badge variant="secondary" className="tabular-nums-strict font-mono">
                                                    {section.questionCount} soal
                                                </Badge>
                                            </div>
                                            <CardTitle className="pt-1 text-lg">{section.name}</CardTitle>
                                            <CardDescription>{section.scoringRule}</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="flex items-baseline justify-between rounded-lg bg-surface-subtle px-3.5 py-2.5">
                                                <span className="text-xs font-medium text-ink-muted">
                                                    Nilai Maksimal
                                                </span>
                                                <span className="tabular-nums-strict font-mono text-xl font-bold text-primary">
                                                    {section.maxScore}
                                                </span>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </StaggerItem>
                            ))}
                        </StaggerContainer>
                    </section>

                    {/* Three Actors Section */}
                    <section id="aktor" className="border-y border-border bg-surface py-14">
                        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                            <div className="max-w-2xl">
                                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                                    Role-Based Access Control (RBAC)
                                </p>
                                <h2 className="mt-1.5 font-display text-2xl font-bold text-primary sm:text-3xl">
                                    Pemisahan Ruang Kerja Tiga Aktor Utama
                                </h2>
                                <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
                                    Setiap hak akses diverifikasi di sisi server menggunakan Middleware dan Laravel
                                    Policies untuk menjaga integritas soal CAT, jadwal resmi, dan nilai peserta.
                                </p>
                            </div>

                            <StaggerContainer className="mt-8 grid gap-6 lg:grid-cols-3">
                                {actorRoles.map((actor) => {
                                    const Icon = actor.icon;
                                    return (
                                        <StaggerItem key={actor.role}>
                                            <div className="flex h-full flex-col rounded-xl border border-border bg-canvas p-6">
                                                <div className="flex items-center gap-3">
                                                    <span
                                                        className={`flex size-10 items-center justify-center rounded-lg border ${actor.tone}`}
                                                    >
                                                        <Icon className="size-5" />
                                                    </span>
                                                    <div>
                                                        <h3 className="font-display text-base font-bold text-ink">
                                                            {actor.role}
                                                        </h3>
                                                        <p className="text-xs font-medium text-ink-subtle">
                                                            {actor.badge}
                                                        </p>
                                                    </div>
                                                </div>

                                                <ul className="mt-5 space-y-2.5 text-sm text-ink-muted">
                                                    {actor.responsibilities.map((item) => (
                                                        <li key={item} className="flex items-start gap-2.5">
                                                            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald" />
                                                            <span>{item}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        </StaggerItem>
                                    );
                                })}
                            </StaggerContainer>
                        </div>
                    </section>

                    {/* LMS + Google Workspace Integration */}
                    <section id="ekosistem" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
                        <div className="grid gap-10 lg:grid-cols-12">
                            <div className="lg:col-span-5">
                                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                                    Modul Pembelajaran & Kolaborasi
                                </p>
                                <h2 className="mt-1.5 font-display text-2xl font-bold text-primary sm:text-3xl">
                                    LMS Lengkap yang Terintegrasi dengan Layanan Google
                                </h2>
                                <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
                                    Siswa belajar dari materi terkurasi, video, dan modul PDF, sementara Guru memantau
                                    kemajuan dan memberi umpan balik langsung pada setiap tugas serta kuis.
                                </p>

                                <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
                                    <div className="flex items-center gap-2.5 rounded-lg border border-border bg-surface px-3.5 py-2.5">
                                        <BookOpen className="size-4 text-primary" />
                                        <span className="font-medium">Materi & Modul PDF</span>
                                    </div>
                                    <div className="flex items-center gap-2.5 rounded-lg border border-border bg-surface px-3.5 py-2.5">
                                        <Video className="size-4 text-primary" />
                                        <span className="font-medium">Video Pembelajaran</span>
                                    </div>
                                    <div className="flex items-center gap-2.5 rounded-lg border border-border bg-surface px-3.5 py-2.5">
                                        <LayoutGrid className="size-4 text-primary" />
                                        <span className="font-medium">Tugas & Kuis LMS</span>
                                    </div>
                                    <div className="flex items-center gap-2.5 rounded-lg border border-border bg-surface px-3.5 py-2.5">
                                        <CalendarClock className="size-4 text-primary" />
                                        <span className="font-medium">Jadwal & Pengingat</span>
                                    </div>
                                </div>
                            </div>

                            <div className="lg:col-span-7">
                                <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
                                    {googleServices.map((service) => (
                                        <div
                                            key={service.name}
                                            className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
                                        >
                                            <span className="font-display text-sm font-bold text-primary">
                                                {service.name}
                                            </span>
                                            <span className="text-sm text-ink-muted sm:text-right">
                                                {service.purpose}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </section>
                </main>

                <footer className="border-t border-border bg-surface py-8">
                    <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-xs text-ink-subtle sm:flex-row sm:items-center sm:px-6 lg:px-8">
                        <BrandLogo />
                        <p>
                            Platform LMS & CAT CPNS Online — Laravel 13, React, TypeScript, Inertia.js, Tailwind CSS,
                            MySQL.
                        </p>
                    </div>
                </footer>
            </div>
        </>
    );
}
