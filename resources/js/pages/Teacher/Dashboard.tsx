import { Head, router } from '@inertiajs/react';
import { BookOpen, ClipboardCheck, FileQuestion, GraduationCap, LogOut, Users } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { FlashBanner } from '@/components/common/FlashBanner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import type { SharedPageProps } from '@/types';

interface TeacherDashboardProps extends SharedPageProps {
    stats: {
        assignedStudents: number;
        totalMaterials: number;
        totalAssignments: number;
        totalQuizzes: number;
        pendingGrading: number;
    };
}

export default function TeacherDashboard({ auth, stats }: TeacherDashboardProps) {
    const cards = [
        { label: 'Siswa Diampu', value: stats.assignedStudents, icon: Users },
        { label: 'Materi Dikelola', value: stats.totalMaterials, icon: BookOpen },
        { label: 'Tugas Dibuat', value: stats.totalAssignments, icon: ClipboardCheck },
        { label: 'Kuis & Latihan LMS', value: stats.totalQuizzes, icon: FileQuestion },
        { label: 'Perlu Dinilai', value: stats.pendingGrading, icon: GraduationCap },
    ];

    return (
        <div className="min-h-screen bg-canvas">
            <Head title="Dashboard Guru" />

            <header className="border-b border-emerald/20 bg-[#163832] text-white">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
                    <div className="flex items-center gap-3">
                        <BrandLogo inverted />
                        <Badge variant="success" className="hidden sm:inline-flex">
                            Guru / Pengajar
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
                    <h1 className="font-display text-2xl font-extrabold text-primary">Dashboard Guru</h1>
                    <p className="mt-1 text-sm text-ink-muted">
                        Selamat datang, {auth.user?.name}. Ruang manajemen pembelajaran LMS Anda siap digunakan.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    {cards.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Card key={item.label}>
                                <CardHeader className="flex flex-row items-center justify-between pb-2">
                                    <CardDescription>{item.label}</CardDescription>
                                    <Icon className="size-4 text-emerald" />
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
