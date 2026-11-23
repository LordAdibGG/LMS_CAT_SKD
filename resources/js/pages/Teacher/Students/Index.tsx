import { Head, router } from '@inertiajs/react';
import { BookOpen, ClipboardCheck, Search, TrendingUp, Users } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { AnimatedProgressBar } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TeacherLayout } from '@/layouts/TeacherLayout';
import type { SharedPageProps } from '@/types';

interface StudentRow {
    id: number;
    name: string;
    email: string;
    phone: string;
    target_instansi: string;
    completed_materials: number;
    total_materials: number;
    progress_percent: number;
    submissions_count: number;
    total_assignments: number;
    avg_assignment_score: number | null;
    quiz_attempts_count: number;
    avg_quiz_score: number | null;
    last_login_at: string;
}

interface StudentsProgressProps extends SharedPageProps {
    students: StudentRow[];
    summary: {
        totalStudents: number;
        avgProgress: number;
        totalMaterials: number;
        totalAssignments: number;
    };
    filters: { search: string };
}

export default function TeacherStudentsIndex({ students, summary, filters }: StudentsProgressProps) {
    const [search, setSearch] = useState(filters.search);

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        router.get(route('teacher.students.index'), { search }, { preserveState: true, replace: true });
    };

    return (
        <TeacherLayout title="Daftar & Progres Siswa">
            <Head title="Progres Belajar Siswa" />

            <PageHeader
                title="Monitoring Daftar & Progres Siswa"
                description="Pantau penyelesaian materi, pengumpulan tugas, dan rata-rata skor kuis seluruh siswa bimbingan Anda."
                breadcrumbs={[{ label: 'Guru', href: route('teacher.dashboard') }, { label: 'Progres Siswa' }]}
            />

            <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard label="Siswa Diampu" value={summary.totalStudents} icon={Users} tone="emerald" />
                <StatCard label="Rata-rata Progres" value={summary.avgProgress} suffix="%" icon={TrendingUp} tone="primary" />
                <StatCard label="Materi Aktif Anda" value={summary.totalMaterials} icon={BookOpen} tone="gold" />
                <StatCard label="Tugas Aktif Anda" value={summary.totalAssignments} icon={ClipboardCheck} tone="accent" />
            </div>

            <Card className="mb-5">
                <CardContent className="pt-5">
                    <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama atau email siswa..."
                                className="pl-9"
                            />
                        </div>
                        <Button type="submit" variant="secondary">
                            Cari
                        </Button>
                    </form>
                </CardContent>
            </Card>

            <Card>
                <CardContent className="pt-5">
                    {students.length === 0 ? (
                        <EmptyState
                            icon={Users}
                            title="Belum ada siswa bimbingan"
                            description="Administrator dapat menugaskan daftar siswa bimbingan pada menu Manajemen Pengguna."
                        />
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Siswa</TableHead>
                                    <TableHead>Target Instansi</TableHead>
                                    <TableHead>Progres Materi</TableHead>
                                    <TableHead>Tugas</TableHead>
                                    <TableHead>Kuis LMS</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {students.map((s) => (
                                    <TableRow key={s.id}>
                                        <TableCell>
                                            <p className="font-semibold text-ink">{s.name}</p>
                                            <p className="text-xs text-ink-subtle">{s.email}</p>
                                            <p className="mt-0.5 font-mono text-[11px] text-ink-subtle">
                                                Login: {s.last_login_at}
                                            </p>
                                        </TableCell>
                                        <TableCell className="text-xs text-ink-muted">{s.target_instansi}</TableCell>
                                        <TableCell className="min-w-44">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="font-mono font-semibold text-primary">
                                                    {s.completed_materials}/{s.total_materials} materi
                                                </span>
                                                <span className="font-mono font-bold text-emerald">
                                                    {s.progress_percent}%
                                                </span>
                                            </div>
                                            <AnimatedProgressBar
                                                value={s.progress_percent}
                                                className="mt-1.5 h-2"
                                                barClassName="bg-emerald"
                                            />
                                        </TableCell>
                                        <TableCell className="font-mono text-xs">
                                            <p className="font-semibold text-ink">
                                                {s.submissions_count}/{s.total_assignments} kumpul
                                            </p>
                                            {s.avg_assignment_score !== null && (
                                                <Badge variant="secondary" className="mt-1">
                                                    Rata-rata: {s.avg_assignment_score}
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="font-mono text-xs">
                                            <p className="font-semibold text-ink">{s.quiz_attempts_count} attempt</p>
                                            {s.avg_quiz_score !== null && (
                                                <Badge variant="success" className="mt-1">
                                                    Rata-rata: {s.avg_quiz_score}
                                                </Badge>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </TeacherLayout>
    );
}
