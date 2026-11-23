import { Head, Link, router } from '@inertiajs/react';
import { BookOpen, Clock, Edit3, ExternalLink, FileText, Plus, Search, Trash2, Users, Video } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination, type PaginationLink } from '@/components/common/Pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TeacherLayout } from '@/layouts/TeacherLayout';
import type { SharedPageProps } from '@/types';

interface MaterialRow {
    id: number;
    title: string;
    slug: string;
    summary: string | null;
    category_name: string;
    status: 'draft' | 'published' | 'archived';
    estimated_minutes: number;
    meet_url: string | null;
    scheduled_label: string;
    files_count: number;
    videos_count: number;
    completed_count: number;
    updated_at: string | null;
}

interface MaterialsIndexProps extends SharedPageProps {
    materials: {
        data: MaterialRow[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
    categories: Array<{ id: number; name: string }>;
    filters: { search: string; status: string; category_id: string };
}

export default function TeacherMaterialsIndex({ materials, categories, filters }: MaterialsIndexProps) {
    const [search, setSearch] = useState(filters.search);
    const [deleting, setDeleting] = useState<MaterialRow | null>(null);

    const applyFilters = (next: Partial<typeof filters>) => {
        router.get(
            route('teacher.materials.index'),
            {
                search: next.search ?? search,
                status: next.status ?? filters.status,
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
        <TeacherLayout title="Materi Pembelajaran">
            <Head title="Materi Pembelajaran" />

            <PageHeader
                title="Manajemen Materi Pembelajaran"
                description="Susun kurikulum terstruktur, lampirkan modul PDF, dan tautkan sesi tatap muka Google Meet."
                breadcrumbs={[{ label: 'Guru', href: route('teacher.dashboard') }, { label: 'Materi' }]}
                actions={
                    <Button asChild>
                        <Link href={route('teacher.materials.create')}>
                            <Plus className="size-4" />
                            Tambah Materi
                        </Link>
                    </Button>
                }
            />

            <Card className="mb-5">
                <CardContent className="pt-5">
                    <form onSubmit={handleSearch} className="flex flex-col gap-3 md:flex-row">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari judul materi..."
                                className="pl-9"
                            />
                        </div>
                        <Select value={filters.category_id} onValueChange={(v) => applyFilters({ category_id: v })}>
                            <SelectTrigger className="w-full md:w-56">
                                <SelectValue placeholder="Kategori" />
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
                        <Select value={filters.status} onValueChange={(v) => applyFilters({ status: v })}>
                            <SelectTrigger className="w-full md:w-44">
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Status</SelectItem>
                                <SelectItem value="published">Dipublikasikan</SelectItem>
                                <SelectItem value="draft">Draft</SelectItem>
                                <SelectItem value="archived">Diarsipkan</SelectItem>
                            </SelectContent>
                        </Select>
                        <Button type="submit" variant="secondary">
                            Saring
                        </Button>
                    </form>
                </CardContent>
            </Card>

            {materials.data.length === 0 ? (
                <EmptyState
                    icon={BookOpen}
                    title="Belum ada materi pembelajaran"
                    description="Buat materi pertama Anda untuk mulai membimbing persiapan SKD siswa."
                    action={
                        <Button asChild>
                            <Link href={route('teacher.materials.create')}>
                                <Plus className="size-4" />
                                Tambah Materi Baru
                            </Link>
                        </Button>
                    }
                />
            ) : (
                <div className="space-y-3.5">
                    {materials.data.map((m) => (
                        <Card key={m.id}>
                            <CardContent className="p-5">
                                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Badge variant="secondary">{m.category_name}</Badge>
                                            <Badge
                                                variant={
                                                    m.status === 'published'
                                                        ? 'success'
                                                        : m.status === 'draft'
                                                          ? 'gold'
                                                          : 'outline'
                                                }
                                            >
                                                {m.status}
                                            </Badge>
                                            <span className="inline-flex items-center gap-1 font-mono text-xs text-ink-subtle">
                                                <Clock className="size-3.5" />
                                                {m.estimated_minutes} mnt
                                            </span>
                                        </div>
                                        <h3 className="font-display text-base font-bold text-primary">{m.title}</h3>
                                        {m.summary && <p className="text-sm text-ink-muted">{m.summary}</p>}
                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-ink-subtle">
                                            <span className="inline-flex items-center gap-1">
                                                <FileText className="size-3.5" />
                                                {m.files_count} PDF
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <Video className="size-3.5" />
                                                {m.videos_count} video
                                            </span>
                                            <span className="inline-flex items-center gap-1 text-emerald font-medium">
                                                <Users className="size-3.5" />
                                                {m.completed_count} siswa selesai
                                            </span>
                                            {m.scheduled_label && <span>Kelas Daring: {m.scheduled_label}</span>}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        {m.meet_url && (
                                            <Button asChild size="sm" variant="outline">
                                                <a href={m.meet_url} target="_blank" rel="noopener noreferrer">
                                                    Google Meet
                                                    <ExternalLink className="size-3.5" />
                                                </a>
                                            </Button>
                                        )}
                                        <Button asChild size="sm" variant="outline">
                                            <Link href={route('teacher.materials.edit', m.id)}>
                                                <Edit3 className="size-3.5" />
                                                Edit
                                            </Link>
                                        </Button>
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            className="text-danger hover:bg-danger-soft hover:text-danger"
                                            onClick={() => setDeleting(m)}
                                        >
                                            <Trash2 className="size-4" />
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}

                    <Pagination
                        links={materials.links}
                        from={materials.from}
                        to={materials.to}
                        total={materials.total}
                    />
                </div>
            )}

            <ConfirmDialog
                open={Boolean(deleting)}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="Hapus Materi Pembelajaran?"
                description={`Materi "${deleting?.title}" akan dihapus dari daftar aktif siswa.`}
                confirmLabel="Hapus Materi"
                destructive
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(route('teacher.materials.destroy', deleting.id), {
                        preserveScroll: true,
                        onFinish: () => setDeleting(null),
                    });
                }}
            />
        </TeacherLayout>
    );
}
