import { Head, Link, router, useForm } from '@inertiajs/react';
import { ClipboardCheck, Clock, Edit3, ExternalLink, Loader2, Plus, Trash2, Users } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination, type PaginationLink } from '@/components/common/Pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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

interface AssignmentRow {
    id: number;
    title: string;
    description: string;
    category_id: number;
    category_name: string;
    material_id: number | null;
    material_title: string | null;
    google_form_url: string | null;
    attachment_name: string | null;
    due_at: string | null;
    due_label: string;
    max_score: number;
    is_published: boolean;
    submissions_count: number;
    pending_count: number;
    graded_count: number;
}

interface AssignmentsProps extends SharedPageProps {
    assignments: {
        data: AssignmentRow[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
    categories: Array<{ id: number; name: string }>;
    materials: Array<{ id: number; title: string }>;
}

export default function TeacherAssignmentsIndex({ assignments, categories, materials }: AssignmentsProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<AssignmentRow | null>(null);
    const [deleting, setDeleting] = useState<AssignmentRow | null>(null);

    const form = useForm({
        category_id: String(categories[0]?.id ?? ''),
        material_id: 'none',
        title: '',
        description: '',
        google_form_url: '',
        due_at: '',
        max_score: 100,
        is_published: true,
        attachment: null as File | null,
    });

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            category_id: String(categories[0]?.id ?? ''),
            material_id: 'none',
            title: '',
            description: '',
            google_form_url: '',
            due_at: '',
            max_score: 100,
            is_published: true,
            attachment: null,
        });
        setModalOpen(true);
    };

    const openEdit = (item: AssignmentRow) => {
        setEditing(item);
        form.clearErrors();
        form.setData({
            category_id: String(item.category_id),
            material_id: item.material_id ? String(item.material_id) : 'none',
            title: item.title,
            description: item.description,
            google_form_url: item.google_form_url ?? '',
            due_at: item.due_at ?? '',
            max_score: item.max_score,
            is_published: item.is_published,
            attachment: null,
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
            router.post(
                route('teacher.assignments.update', editing.id),
                { _method: 'put', ...payload },
                {
                    forceFormData: true,
                    preserveScroll: true,
                    onSuccess: () => setModalOpen(false),
                    onError: (errors) => form.setError(errors as never),
                },
            );
        } else {
            router.post(route('teacher.assignments.store'), payload, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
                onError: (errors) => form.setError(errors as never),
            });
        }
    };

    return (
        <TeacherLayout title="Tugas & Penilaian">
            <Head title="Manajemen Tugas" />

            <PageHeader
                title="Manajemen Tugas & Penilaian"
                description="Buat penugasan analisis CPNS, pantau pengumpulan siswa, dan berikan nilai beserta umpan balik."
                breadcrumbs={[{ label: 'Guru', href: route('teacher.dashboard') }, { label: 'Tugas' }]}
                actions={
                    <Button onClick={openCreate}>
                        <Plus className="size-4" />
                        Buat Tugas Baru
                    </Button>
                }
            />

            {assignments.data.length === 0 ? (
                <EmptyState
                    icon={ClipboardCheck}
                    title="Belum ada tugas pembelajaran"
                    description="Buat tugas studi kasus TWK, latihan esai integritas, atau lembar kerja TIU untuk siswa."
                    action={
                        <Button onClick={openCreate}>
                            <Plus className="size-4" />
                            Buat Tugas Pertama
                        </Button>
                    }
                />
            ) : (
                <div className="space-y-3.5">
                    {assignments.data.map((a) => (
                        <Card key={a.id}>
                            <CardContent className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
                                <div className="min-w-0 flex-1 space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Badge variant="secondary">{a.category_name}</Badge>
                                        <Badge variant={a.is_published ? 'success' : 'outline'}>
                                            {a.is_published ? 'Aktif' : 'Draft'}
                                        </Badge>
                                        {a.pending_count > 0 && (
                                            <Badge variant="gold">{a.pending_count} Perlu Dinilai</Badge>
                                        )}
                                    </div>
                                    <h3 className="font-display text-base font-bold text-primary">{a.title}</h3>
                                    <p className="line-clamp-2 text-sm text-ink-muted">{a.description}</p>
                                    <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 font-mono text-xs text-ink-subtle">
                                        <span className="inline-flex items-center gap-1">
                                            <Clock className="size-3.5" />
                                            Tenggat: {a.due_label}
                                        </span>
                                        <span className="inline-flex items-center gap-1 text-ink">
                                            <Users className="size-3.5" />
                                            {a.submissions_count} dikumpulkan ({a.graded_count} dinilai)
                                        </span>
                                        <span>Maks. Skor: {a.max_score}</span>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <Button asChild size="sm">
                                        <Link href={route('teacher.assignments.submissions', a.id)}>
                                            <ClipboardCheck className="size-3.5" />
                                            Periksa & Nilai
                                        </Link>
                                    </Button>
                                    {a.google_form_url && (
                                        <Button asChild size="sm" variant="outline">
                                            <a href={a.google_form_url} target="_blank" rel="noopener noreferrer">
                                                Forms
                                                <ExternalLink className="size-3" />
                                            </a>
                                        </Button>
                                    )}
                                    <Button size="sm" variant="outline" onClick={() => openEdit(a)}>
                                        <Edit3 className="size-3.5" />
                                        Edit
                                    </Button>
                                    <Button
                                        size="icon"
                                        variant="ghost"
                                        className="text-danger hover:bg-danger-soft hover:text-danger"
                                        onClick={() => setDeleting(a)}
                                    >
                                        <Trash2 className="size-4" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))}

                    <Pagination
                        links={assignments.links}
                        from={assignments.from}
                        to={assignments.to}
                        total={assignments.total}
                    />
                </div>
            )}

            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-xl">
                    <DialogHeader>
                        <DialogTitle>{editing ? 'Edit Tugas' : 'Buat Tugas Pembelajaran Baru'}</DialogTitle>
                        <DialogDescription>Atur instruksi, tenggat waktu WIB, dan lampiran soal jika perlu.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="a-title">Judul Tugas</Label>
                            <Input
                                id="a-title"
                                value={form.data.title}
                                error={Boolean(form.errors.title)}
                                onChange={(e) => form.setData('title', e.target.value)}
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
                                <Label>Tautkan Materi (opsional)</Label>
                                <Select
                                    value={form.data.material_id}
                                    onValueChange={(v) => form.setData('material_id', v)}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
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
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="a-desc">Instruksi Tugas</Label>
                            <Textarea
                                id="a-desc"
                                rows={4}
                                value={form.data.description}
                                error={Boolean(form.errors.description)}
                                onChange={(e) => form.setData('description', e.target.value)}
                                required
                            />
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="a-due">Tenggat Pengumpulan (WIB)</Label>
                                <Input
                                    id="a-due"
                                    type="datetime-local"
                                    value={form.data.due_at}
                                    error={Boolean(form.errors.due_at)}
                                    onChange={(e) => form.setData('due_at', e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="a-max">Nilai Maksimal</Label>
                                <Input
                                    id="a-max"
                                    type="number"
                                    min={10}
                                    max={1000}
                                    value={form.data.max_score}
                                    onChange={(e) => form.setData('max_score', Number(e.target.value))}
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="a-form">Tautan Google Forms (opsional)</Label>
                            <Input
                                id="a-form"
                                type="url"
                                placeholder="https://docs.google.com/forms/..."
                                value={form.data.google_form_url}
                                onChange={(e) => form.setData('google_form_url', e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="a-att">Lampiran Soal PDF/DOCX (opsional, maks 10MB)</Label>
                            <Input
                                id="a-att"
                                type="file"
                                accept=".pdf,.doc,.docx"
                                onChange={(e) => form.setData('attachment', e.target.files?.[0] ?? null)}
                            />
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border bg-canvas px-4 py-3">
                            <Label>Publikasikan ke Siswa</Label>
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
                                Simpan Tugas
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={Boolean(deleting)}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="Hapus Tugas?"
                description={`Tugas "${deleting?.title}" akan dihapus (soft delete).`}
                confirmLabel="Hapus"
                destructive
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(route('teacher.assignments.destroy', deleting.id), {
                        preserveScroll: true,
                        onFinish: () => setDeleting(null),
                    });
                }}
            />
        </TeacherLayout>
    );
}
