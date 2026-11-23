import { Head, Link, router, useForm } from '@inertiajs/react';
import { Clock, Edit3, ExternalLink, FileQuestion, ListChecks, Loader2, Plus, Trash2 } from 'lucide-react';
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

interface QuizRow {
    id: number;
    title: string;
    description: string | null;
    quiz_type: 'quiz' | 'practice';
    category_id: number;
    category_name: string;
    material_id: number | null;
    duration_minutes: number;
    max_attempts: number;
    passing_score: number;
    show_explanation: boolean;
    google_form_url: string | null;
    is_published: boolean;
    questions_count: number;
    attempts_count: number;
}

interface QuizzesProps extends SharedPageProps {
    quizzes: {
        data: QuizRow[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
    categories: Array<{ id: number; name: string }>;
    materials: Array<{ id: number; title: string }>;
    filters: { type: string };
}

export default function TeacherQuizzesIndex({ quizzes, categories, materials, filters }: QuizzesProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<QuizRow | null>(null);
    const [deleting, setDeleting] = useState<QuizRow | null>(null);

    const form = useForm({
        category_id: String(categories[0]?.id ?? ''),
        material_id: 'none',
        title: '',
        description: '',
        quiz_type: 'quiz' as 'quiz' | 'practice',
        duration_minutes: 20,
        max_attempts: 3,
        passing_score: 70,
        show_explanation: true,
        google_form_url: '',
        is_published: true,
    });

    const openCreate = (defaultType: 'quiz' | 'practice' = 'quiz') => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            category_id: String(categories[0]?.id ?? ''),
            material_id: 'none',
            title: '',
            description: '',
            quiz_type: defaultType,
            duration_minutes: 20,
            max_attempts: 3,
            passing_score: 70,
            show_explanation: true,
            google_form_url: '',
            is_published: true,
        });
        setModalOpen(true);
    };

    const openEdit = (q: QuizRow) => {
        setEditing(q);
        form.clearErrors();
        form.setData({
            category_id: String(q.category_id),
            material_id: q.material_id ? String(q.material_id) : 'none',
            title: q.title,
            description: q.description ?? '',
            quiz_type: q.quiz_type,
            duration_minutes: q.duration_minutes,
            max_attempts: q.max_attempts,
            passing_score: q.passing_score,
            show_explanation: q.show_explanation,
            google_form_url: q.google_form_url ?? '',
            is_published: q.is_published,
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
            router.put(route('teacher.quizzes.update', editing.id), payload, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
                onError: (errors) => form.setError(errors as never),
            });
        } else {
            router.post(route('teacher.quizzes.store'), payload, {
                onError: (errors) => form.setError(errors as never),
            });
        }
    };

    return (
        <TeacherLayout title="Kuis & Latihan Soal LMS">
            <Head title="Kuis & Latihan LMS" />

            <PageHeader
                title="Manajemen Kuis & Latihan Soal LMS"
                description="Kelola evaluasi mandiri dan latihan soal pembahasan khusus kelas LMS (terpisah dari Bank Soal CAT resmi Admin)."
                breadcrumbs={[{ label: 'Guru', href: route('teacher.dashboard') }, { label: 'Kuis & Latihan' }]}
                actions={
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" onClick={() => openCreate('practice')}>
                            <Plus className="size-4" />
                            Latihan Soal
                        </Button>
                        <Button onClick={() => openCreate('quiz')}>
                            <Plus className="size-4" />
                            Buat Kuis Baru
                        </Button>
                    </div>
                }
            />

            <div className="mb-4 flex flex-wrap gap-2">
                {[
                    ['all', 'Semua'],
                    ['quiz', 'Kuis Evaluasi'],
                    ['practice', 'Latihan Soal'],
                ].map(([val, label]) => (
                    <button
                        key={val}
                        type="button"
                        onClick={() =>
                            router.get(route('teacher.quizzes.index'), { type: val }, { preserveState: true, replace: true })
                        }
                        className={`rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                            filters.type === val
                                ? 'border-primary bg-primary text-white'
                                : 'border-border bg-surface text-ink-muted'
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {quizzes.data.length === 0 ? (
                <EmptyState
                    icon={FileQuestion}
                    title="Belum ada kuis atau latihan soal"
                    description="Buat kuis pembelajaran lengkap dengan kunci jawaban dan pembahasan bagi siswa."
                    action={
                        <Button onClick={() => openCreate('quiz')}>
                            <Plus className="size-4" />
                            Buat Kuis Pertama
                        </Button>
                    }
                />
            ) : (
                <div className="space-y-3.5">
                    {quizzes.data.map((q) => (
                        <Card key={q.id}>
                            <CardContent className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
                                <div className="min-w-0 flex-1 space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Badge variant={q.quiz_type === 'quiz' ? 'default' : 'gold'}>
                                            {q.quiz_type === 'quiz' ? 'Kuis' : 'Latihan Soal'}
                                        </Badge>
                                        <Badge variant="secondary">{q.category_name}</Badge>
                                        <Badge variant={q.is_published ? 'success' : 'outline'}>
                                            {q.is_published ? 'Tayang' : 'Draft'}
                                        </Badge>
                                    </div>
                                    <h3 className="font-display text-base font-bold text-primary">{q.title}</h3>
                                    {q.description && <p className="text-sm text-ink-muted">{q.description}</p>}
                                    <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 font-mono text-xs text-ink-subtle">
                                        <span className="inline-flex items-center gap-1">
                                            <Clock className="size-3.5" />
                                            {q.duration_minutes} menit
                                        </span>
                                        <span>{q.questions_count} pertanyaan</span>
                                        <span>Ketuntasan: {q.passing_score}%</span>
                                        <span>{q.attempts_count} pengerjaan siswa</span>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <Button asChild size="sm">
                                        <Link href={route('teacher.quizzes.manage', q.id)}>
                                            <ListChecks className="size-3.5" />
                                            Soal & Hasil
                                        </Link>
                                    </Button>
                                    {q.google_form_url && (
                                        <Button asChild size="sm" variant="outline">
                                            <a href={q.google_form_url} target="_blank" rel="noopener noreferrer">
                                                Forms
                                                <ExternalLink className="size-3" />
                                            </a>
                                        </Button>
                                    )}
                                    <Button size="sm" variant="outline" onClick={() => openEdit(q)}>
                                        <Edit3 className="size-3.5" />
                                        Edit
                                    </Button>
                                    <Button
                                        size="icon"
                                        variant="ghost"
                                        className="text-danger hover:bg-danger-soft hover:text-danger"
                                        onClick={() => setDeleting(q)}
                                    >
                                        <Trash2 className="size-4" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))}

                    <Pagination links={quizzes.links} from={quizzes.from} to={quizzes.to} total={quizzes.total} />
                </div>
            )}

            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-xl">
                    <DialogHeader>
                        <DialogTitle>{editing ? 'Edit Kuis LMS' : 'Buat Kuis / Latihan Soal LMS'}</DialogTitle>
                        <DialogDescription>Atur durasi, batas percobaan, dan tampilan pembahasan.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="qz-title">Judul Kuis / Latihan</Label>
                            <Input
                                id="qz-title"
                                value={form.data.title}
                                error={Boolean(form.errors.title)}
                                onChange={(e) => form.setData('title', e.target.value)}
                                required
                            />
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label>Tipe</Label>
                                <Select
                                    value={form.data.quiz_type}
                                    onValueChange={(v) => form.setData('quiz_type', v as 'quiz' | 'practice')}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="quiz">Kuis Evaluasi</SelectItem>
                                        <SelectItem value="practice">Latihan Soal</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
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
                        </div>
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <Label>Durasi (Menit)</Label>
                                <Input
                                    type="number"
                                    min={5}
                                    value={form.data.duration_minutes}
                                    onChange={(e) => form.setData('duration_minutes', Number(e.target.value))}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Maks. Percobaan</Label>
                                <Input
                                    type="number"
                                    min={1}
                                    value={form.data.max_attempts}
                                    onChange={(e) => form.setData('max_attempts', Number(e.target.value))}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Ketuntasan (%)</Label>
                                <Input
                                    type="number"
                                    min={10}
                                    max={100}
                                    value={form.data.passing_score}
                                    onChange={(e) => form.setData('passing_score', Number(e.target.value))}
                                />
                            </div>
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
                        <div className="space-y-1.5">
                            <Label htmlFor="qz-desc">Deskripsi</Label>
                            <Textarea
                                id="qz-desc"
                                rows={2}
                                value={form.data.description}
                                onChange={(e) => form.setData('description', e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="qz-gf">Referensi Google Forms (opsional)</Label>
                            <Input
                                id="qz-gf"
                                type="url"
                                placeholder="https://docs.google.com/forms/..."
                                value={form.data.google_form_url}
                                onChange={(e) => form.setData('google_form_url', e.target.value)}
                            />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="flex items-center justify-between rounded-xl border border-border bg-canvas px-3.5 py-2.5">
                                <span className="text-xs font-medium">Tampilkan Pembahasan</span>
                                <Switch
                                    checked={form.data.show_explanation}
                                    onCheckedChange={(v) => form.setData('show_explanation', v)}
                                />
                            </div>
                            <div className="flex items-center justify-between rounded-xl border border-border bg-canvas px-3.5 py-2.5">
                                <span className="text-xs font-medium">Publikasikan</span>
                                <Switch
                                    checked={form.data.is_published}
                                    onCheckedChange={(v) => form.setData('is_published', v)}
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing && <Loader2 className="size-4 animate-spin" />}
                                Simpan Kuis
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={Boolean(deleting)}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="Hapus Kuis LMS?"
                description={`Kuis "${deleting?.title}" akan dihapus (soft delete).`}
                confirmLabel="Hapus"
                destructive
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(route('teacher.quizzes.destroy', deleting.id), {
                        preserveScroll: true,
                        onFinish: () => setDeleting(null),
                    });
                }}
            />
        </TeacherLayout>
    );
}
