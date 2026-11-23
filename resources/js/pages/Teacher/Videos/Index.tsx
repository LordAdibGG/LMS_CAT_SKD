import { Head, router, useForm } from '@inertiajs/react';
import { Clock, Edit3, ExternalLink, Loader2, Plus, Trash2, Video } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination, type PaginationLink } from '@/components/common/Pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { TeacherLayout } from '@/layouts/TeacherLayout';
import type { SharedPageProps } from '@/types';

interface VideoRow {
    id: number;
    title: string;
    description: string | null;
    video_url: string;
    provider: string;
    duration_minutes: number;
    category_id: number;
    category_name: string;
    material_id: number | null;
    material_title: string | null;
    is_published: boolean;
}

interface VideosProps extends SharedPageProps {
    videos: {
        data: VideoRow[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
    categories: Array<{ id: number; name: string }>;
    materials: Array<{ id: number; title: string }>;
}

export default function TeacherVideosIndex({ videos, categories, materials }: VideosProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<VideoRow | null>(null);
    const [deleting, setDeleting] = useState<VideoRow | null>(null);

    const form = useForm({
        category_id: String(categories[0]?.id ?? ''),
        material_id: 'none',
        title: '',
        description: '',
        video_url: '',
        duration_minutes: 20,
        is_published: true,
    });

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            category_id: String(categories[0]?.id ?? ''),
            material_id: 'none',
            title: '',
            description: '',
            video_url: '',
            duration_minutes: 20,
            is_published: true,
        });
        setModalOpen(true);
    };

    const openEdit = (v: VideoRow) => {
        setEditing(v);
        form.clearErrors();
        form.setData({
            category_id: String(v.category_id),
            material_id: v.material_id ? String(v.material_id) : 'none',
            title: v.title,
            description: v.description ?? '',
            video_url: v.video_url,
            duration_minutes: v.duration_minutes || 15,
            is_published: v.is_published,
        });
        setModalOpen(true);
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        const payload = {
            ...form.data,
            material_id: form.data.material_id === 'none' ? null : form.data.material_id,
        };
        if (editing) {
            router.put(route('teacher.videos.update', editing.id), payload, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
                onError: (errors) => form.setError(errors as never),
            });
        } else {
            router.post(route('teacher.videos.store'), payload, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
                onError: (errors) => form.setError(errors as never),
            });
        }
    };

    return (
        <TeacherLayout title="Video Pembelajaran">
            <Head title="Video Pembelajaran" />

            <PageHeader
                title="Manajemen Video Pembelajaran"
                description="Tambahkan rekaman kelas atau pembahasan soal dari YouTube, Google Drive, atau Vimeo."
                breadcrumbs={[{ label: 'Guru', href: route('teacher.dashboard') }, { label: 'Video' }]}
                actions={
                    <Button onClick={openCreate}>
                        <Plus className="size-4" />
                        Tambah Video
                    </Button>
                }
            />

            {videos.data.length === 0 ? (
                <EmptyState
                    icon={Video}
                    title="Belum ada video pembelajaran"
                    description="Unggah tautan video pembahasan materi TWK, TIU, atau TKP untuk siswa Anda."
                    action={
                        <Button onClick={openCreate}>
                            <Plus className="size-4" />
                            Tambah Video Pertama
                        </Button>
                    }
                />
            ) : (
                <>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {videos.data.map((v) => (
                            <Card key={v.id} className="flex flex-col justify-between">
                                <CardHeader>
                                    <div className="flex items-center justify-between gap-2">
                                        <Badge variant="secondary">{v.category_name}</Badge>
                                        <Badge variant="outline" className="uppercase">
                                            {v.provider}
                                        </Badge>
                                    </div>
                                    <CardTitle className="pt-1">{v.title}</CardTitle>
                                    {v.description && <CardDescription>{v.description}</CardDescription>}
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <div className="flex items-center justify-between text-xs text-ink-muted">
                                        <span className="inline-flex items-center gap-1 font-mono">
                                            <Clock className="size-3.5" />
                                            {v.duration_minutes} menit
                                        </span>
                                        <Badge variant={v.is_published ? 'success' : 'secondary'}>
                                            {v.is_published ? 'Tayang' : 'Draft'}
                                        </Badge>
                                    </div>
                                    <div className="flex items-center gap-2 border-t border-border pt-3">
                                        <Button asChild size="sm" variant="outline">
                                            <a href={v.video_url} target="_blank" rel="noopener noreferrer">
                                                Tonton
                                                <ExternalLink className="size-3.5" />
                                            </a>
                                        </Button>
                                        <Button size="sm" variant="outline" onClick={() => openEdit(v)}>
                                            <Edit3 className="size-3.5" />
                                            Edit
                                        </Button>
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            className="ml-auto text-danger hover:bg-danger-soft hover:text-danger"
                                            onClick={() => setDeleting(v)}
                                        >
                                            <Trash2 className="size-4" />
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    <Pagination links={videos.links} from={videos.from} to={videos.to} total={videos.total} />
                </>
            )}

            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>{editing ? 'Edit Video Pembelajaran' : 'Tambah Video Pembelajaran'}</DialogTitle>
                        <DialogDescription>Mendukung tautan YouTube, Google Drive, dan Vimeo.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="v-title">Judul Video</Label>
                            <Input
                                id="v-title"
                                value={form.data.title}
                                error={Boolean(form.errors.title)}
                                onChange={(e) => form.setData('title', e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="v-url">URL Video</Label>
                            <Input
                                id="v-url"
                                type="url"
                                placeholder="https://www.youtube.com/watch?v=..."
                                value={form.data.video_url}
                                error={Boolean(form.errors.video_url)}
                                onChange={(e) => form.setData('video_url', e.target.value)}
                                required
                            />
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label>Kategori</Label>
                                <Select
                                    value={form.data.category_id}
                                    onValueChange={(v) => form.setData('category_id', v)}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {categories.map((c) => (
                                            <SelectItem key={c.id} value={String(c.id)}>
                                                {c.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="v-dur">Durasi (Menit)</Label>
                                <Input
                                    id="v-dur"
                                    type="number"
                                    min={1}
                                    value={form.data.duration_minutes}
                                    onChange={(e) => form.setData('duration_minutes', Number(e.target.value))}
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label>Tautkan ke Materi (opsional)</Label>
                            <Select
                                value={form.data.material_id}
                                onValueChange={(v) => form.setData('material_id', v)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Pilih materi" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">Tidak ditautkan</SelectItem>
                                    {materials.map((m) => (
                                        <SelectItem key={m.id} value={String(m.id)}>
                                            {m.title}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="v-desc">Deskripsi</Label>
                            <Textarea
                                id="v-desc"
                                rows={2}
                                value={form.data.description}
                                onChange={(e) => form.setData('description', e.target.value)}
                            />
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border bg-canvas px-4 py-3">
                            <Label>Tampilkan ke Siswa</Label>
                            <Switch
                                checked={form.data.is_published}
                                onCheckedChange={(v) => form.setData('is_published', v)}
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing && <Loader2 className="size-4 animate-spin" />}
                                Simpan Video
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={Boolean(deleting)}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="Hapus Video Pembelajaran?"
                description={`Video "${deleting?.title}" akan dihapus permanen.`}
                confirmLabel="Hapus Video"
                destructive
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(route('teacher.videos.destroy', deleting.id), {
                        preserveScroll: true,
                        onFinish: () => setDeleting(null),
                    });
                }}
            />
        </TeacherLayout>
    );
}
