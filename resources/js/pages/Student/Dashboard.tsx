import { Head, router } from '@inertiajs/react';
import { BookOpen, CalendarClock, CheckCircle2, ClipboardList, LogOut, TrendingUp } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { FlashBanner } from '@/components/common/FlashBanner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import type { SharedPageProps } from '@/types';

interface StudentDashboardProps extends SharedPageProps {
    stats: {
        totalMaterials: number;
        completedMaterials: number;
        progressPercent: number;
        pendingAssignments: number;
        upcomingSchedules: number;
    };
}

export default function StudentDashboard({ auth, stats }: StudentDashboardProps) {
    const cards = [
        { label: 'Progres Belajar', value: `${stats.progressPercent}%`, icon: TrendingUp },
        { label: 'Materi Selesai', value: `${stats.completedMaterials}/${stats.totalMaterials}`, icon: CheckCircle2 },
        { label: 'Tugas Belum Selesai', value: stats.pendingAssignments, icon: ClipboardList },
        { label: 'Jadwal Ujian CAT', value: stats.upcomingSchedules, icon: CalendarClock },
    ];

    return (
        <div className="min-h-screen bg-canvas">
            <Head title="Dashboard Siswa" />

            <header className="border-b border-border bg-surface">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
                    <div className="flex items-center gap-3">
                        <BrandLogo />
                        <Badge variant="default" className="hidden sm:inline-flex">
                            <BookOpen className="size-3.5" />
                            Siswa / Peserta
                        </Badge>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="hidden text-sm font-medium text-ink-muted sm:inline">{auth.user?.name}</span>
                        <Button size="sm" variant="outline" onClick={() => router.post(route('logout'))}>
                            <LogOut className="size-4" />
                            Keluar
                        </Button>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
                <FlashBanner />

                <div className="mb-6">
                    <h1 className="font-display text-2xl font-extrabold text-primary">
                        Halo, {auth.user?.name}
                    </h1>
                    <p className="mt-1 text-sm text-ink-muted">
                        Pantau ringkasan belajar LMS dan jadwal simulasi CAT CPNS Anda dari satu tempat.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {cards.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Card key={item.label}>
                                <CardHeader className="flex flex-row items-center justify-between pb-2">
                                    <CardDescription>{item.label}</CardDescription>
                                    <Icon className="size-4 text-primary" />
                                </CardHeader>
                                <CardContent>
                                    <p className="tabular-nums-strict font-mono text-2xl font-bold text-primary">
                                        {item.value}
                                    </p>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            </main>
        </div>
    );
}
