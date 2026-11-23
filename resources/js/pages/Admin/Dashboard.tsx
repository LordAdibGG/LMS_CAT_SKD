import { Head, router } from '@inertiajs/react';
import { BookOpen, CalendarClock, FileText, GraduationCap, Layers, LogOut, ShieldCheck, Users } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { FlashBanner } from '@/components/common/FlashBanner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { SharedPageProps } from '@/types';

interface AdminDashboardProps extends SharedPageProps {
    stats: {
        totalStudents: number;
        totalTeachers: number;
        totalMaterials: number;
        totalQuestions: number;
        totalExamPackages: number;
        totalSchedules: number;
    };
    recentActivities: Array<{
        id: number;
        action: string;
        description: string;
        actor: string;
        created_at: string | null;
    }>;
}

export default function AdminDashboard({ auth, stats, recentActivities }: AdminDashboardProps) {
    const cards = [
        { label: 'Total Siswa', value: stats.totalStudents, icon: Users },
        { label: 'Total Guru', value: stats.totalTeachers, icon: GraduationCap },
        { label: 'Total Materi LMS', value: stats.totalMaterials, icon: BookOpen },
        { label: 'Bank Soal CAT', value: stats.totalQuestions, icon: FileText },
        { label: 'Paket Ujian CAT', value: stats.totalExamPackages, icon: Layers },
        { label: 'Jadwal Ujian', value: stats.totalSchedules, icon: CalendarClock },
    ];

    return (
        <div className="min-h-screen bg-canvas">
            <Head title="Dashboard Administrator" />

            <header className="border-b border-primary/15 bg-primary text-white">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
                    <div className="flex items-center gap-3">
                        <BrandLogo inverted />
                        <Badge variant="gold" className="hidden sm:inline-flex">
                            <ShieldCheck className="size-3.5" />
                            Administrator
                        </Badge>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="hidden text-sm text-white/80 sm:inline">{auth.user?.name}</span>
                        <Button
                            size="sm"
                            variant="outline"
                            className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                            onClick={() => router.post(route('logout'))}
                        >
                            <LogOut className="size-4" />
                            Keluar
                        </Button>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
                <FlashBanner />

                <div className="mb-6">
                    <h1 className="font-display text-2xl font-extrabold text-primary">Dashboard Administrator</h1>
                    <p className="mt-1 text-sm text-ink-muted">
                        Ringkasan data nyata dari database MySQL AbdiPraja. Layout penuh & grafik akan hadir di Fase 3.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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

                <Card className="mt-6">
                    <CardHeader>
                        <CardTitle>Aktivitas Audit Terbaru</CardTitle>
                        <CardDescription>Log autentikasi & operasi penting tercatat otomatis di MySQL.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {recentActivities.length === 0 ? (
                            <p className="text-sm text-ink-muted">Belum ada catatan aktivitas.</p>
                        ) : (
                            <ul className="divide-y divide-border text-sm">
                                {recentActivities.map((log) => (
                                    <li key={log.id} className="flex flex-col justify-between gap-1 py-2.5 sm:flex-row">
                                        <div>
                                            <span className="font-semibold text-ink">{log.actor}</span> —{' '}
                                            <span className="text-ink-muted">{log.description}</span>
                                        </div>
                                        <span className="tabular-nums-strict font-mono text-xs text-ink-subtle">
                                            {log.created_at}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
