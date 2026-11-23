import { Head, Link, router } from '@inertiajs/react';
import { ArrowRight, BookOpen, CheckCircle2, Clock, FileText, Search, Video } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination, type PaginationLink } from '@/components/common/Pagination';
import { AnimatedProgressBar } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StudentLayout } from '@/layouts/StudentLayout';
import type { SharedPageProps } from '@/types';

interface MaterialCard {
    id: number;
    slug: string;
    title: string;
    summary: string | null;
    category_name: string;
    teacher_name: string;
    estimated_minutes: number;
    has_meet: boolean;
    files_count: number;
    videos_count: number;
    assignments_count: number;
    quizzes_count: number;
    progress_status: 'not_started' | 'opened' | 'in_progress' | 'completed';
    progress_percent: number;
}

interface StudentMaterialsProps extends SharedPageProps {
    materials: {
        data: MaterialCard[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
    categories: Array<{ id: number; name: string }>;
    summary: {
        totalPublished: number;
        completedTotal: number;
        overallPercent: number;
    };
    filters: { search: string; category_id: string };
}

export default function StudentMaterialsIndex({ materials, categories, summary, filters }: StudentMaterialsProps) {
    const [search, setSearch] = useState(filters.search);

    const applyFilters = (next: Partial<typeof filters>) => {
        router.get(
            route('student.materials.index'),
            {
                search: next.search ?? search,
                category_id: next.category_id ?? filters.category_id,
            },
            { preserveState: true, replace: true },
        );
    };

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        applyFilters({ search });
    };

    return (
        <StudentLayout title="Katalog Materi Pembelajaran">
            <Head title="Katalog Materi" />

            <PageHeader
                title="Katalog Materi Persiapan CPNS"
                description="Pelajari materi TWK, TIU, TKP, dan strategi SKD secara bertahap dengan pelacakan progres otomatis."
                breadcrumbs={[{ label: 'Siswa', href: route('student.dashboard') }, { label: 'Materi' }]}
            />

            {/* Overall Progress Card */}
            <Card className="mb-5">
                <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
                            <span>Progres Penyelesaian Kurikulum LMS</span>
                            <span className="tabular-nums-strict font-mono text-primary">
                                {summary.completedTotal} / {summary.totalPublished} Materi ({summary.overallPercent}%)
                            </span>
                        </div>
                        <AnimatedProgressBar
                            value={summary.overallPercent}
                            className="mt-2"
                            barClassName="bg-emerald"
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Filter Bar */}
            <Card className="mb-5">
                <CardContent className="pt-5">
                    <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari topik materi TWK, TIU, atau TKP..."
                                className="pl-9"
                            />
                        </div>
                        <Select value={filters.category_id} onValueChange={(v) => applyFilters({ category_id: v })}>
                            <SelectTrigger className="w-full sm:w-60">
                                <SelectValue placeholder="Semua Kategori" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Kategori</SelectItem>
                                {categories.map((c) => (
                                    <SelectItem key={c.id} value={String(c.id)}>
                                        {c.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Button type="submit" variant="secondary">
                            Cari
                        </Button>
                    </form>
                </CardContent>
            </Card>

            {materials.data.length === 0 ? (
                <EmptyState
                    icon={BookOpen}
                    title="Materi tidak ditemukan"
                    description="Coba ubah kata kunci atau pilih kategori lain untuk menjelajahi materi ajar."
                />
            ) : (
                <>
                    <div className="grid gap-5 md:grid-cols-2">
                        {materials.data.map((m) => (
                            <Card
                                key={m.id}
                                className="flex flex-col justify-between transition-colors hover:border-primary/35"
                            >
                                <CardHeader>
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <Badge variant="secondary">{m.category_name}</Badge>
                                        {m.progress_status === 'completed' ? (
                                            <Badge variant="success">
                                                <CheckCircle2 className="size-3" />
                                                Selesai
                                            </Badge>
                                        ) : m.progress_status === 'in_progress' ? (
                                            <Badge variant="gold">Sedang Dipelajari</Badge>
                                        ) : (
                                            <Badge variant="outline">Belum Dibuka</Badge>
                                        )}
                                    </div>
                                    <CardTitle className="pt-1.5 text-lg">{m.title}</CardTitle>
                                    {m.summary && <CardDescription>{m.summary}</CardDescription>}
                                </CardHeader>

                                <CardContent className="space-y-4">
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-subtle">
                                        <span>Pengajar: {m.teacher_name}</span>
                                        <span className="inline-flex items-center gap-1 font-mono">
                                            <Clock className="size-3.5" />
                                            {m.estimated_minutes} mnt
                                        </span>
                                        {m.files_count > 0 && (
                                            <span className="inline-flex items-center gap-1">
                                                <FileText className="size-3.5" />
                                                {m.files_count} PDF
                                            </span>
                                        )}
                                        {m.videos_count > 0 && (
                                            <span className="inline-flex items-center gap-1">
                                                <Video className="size-3.5" />
                                                {m.videos_count} Video
                                            </span>
                                        )}
                                    </div>

                                    <AnimatedProgressBar value={m.progress_percent} className="h-1.5" />

                                    <Button asChild className="w-full">
                                        <Link href={route('student.materials.show', m.id)}>
                                            {m.progress_status === 'completed'
                                                ? 'Pelajari Ulang Materi'
                                                : m.progress_status === 'in_progress'
                                                  ? 'Lanjutkan Belajar'
                                                  : 'Mulai Pelajari Materi'}
                                            <ArrowRight className="size-4" />
                                        </Link>
                                    </Button>
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    <Pagination
                        links={materials.links}
                        from={materials.from}
                        to={materials.to}
                        total={materials.total}
                    />
                </>
            )}
        </StudentLayout>
    );
}
