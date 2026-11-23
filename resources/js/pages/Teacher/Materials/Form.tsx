import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, FileText, Loader2, Save, Upload } from 'lucide-react';
import type { FormEvent } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { TeacherLayout } from '@/layouts/TeacherLayout';
import type { SharedPageProps } from '@/types';

interface MaterialEditData {
    id: number;
    category_id: number;
    title: string;
    summary: string;
    content: string;
    meet_url: string;
    scheduled_at: string;
    status: 'draft' | 'published' | 'archived';
    estimated_minutes: number;
    sort_order: number;
    files: Array<{
        id: number;
        title: string;
        original_name: string | null;
        source_type: string;
        external_url: string | null;
    }>;
}

interface MaterialFormProps extends SharedPageProps {
    material: MaterialEditData | null;
    categories: Array<{ id: number; name: string }>;
}

export default function TeacherMaterialForm({ material, categories }: MaterialFormProps) {
    const isEdit = Boolean(material);

    const form = useForm({
        category_id: String(material?.category_id ?? categories[0]?.id ?? ''),
        title: material?.title ?? '',
        summary: material?.summary ?? '',
        content: material?.content ?? '',
        meet_url: material?.meet_url ?? '',
        scheduled_at: material?.scheduled_at ?? '',
        status: (material?.status ?? 'published') as 'draft' | 'published' | 'archived',
        estimated_minutes: material?.estimated_minutes ?? 30,
        sort_order: material?.sort_order ?? 0,
        pdf_file: null as File | null,
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (material) {
            router.post(
                route('teacher.materials.update', material.id),
                {
                    _method: 'put',
                    ...form.data,
                },
                {
                    forceFormData: true,
                    onError: (errors) => form.setError(errors as never),
                },
            );
        } else {
            form.post(route('teacher.materials.store'), { forceFormData: true });
        }
    };

    return (
        <TeacherLayout title={isEdit ? 'Edit Materi Pembelajaran' : 'Tambah Materi Pembelajaran'}>
            <Head title={isEdit ? 'Edit Materi' : 'Tambah Materi'} />

            <PageHeader
                title={isEdit ? `Edit Materi: ${material?.title}` : 'Tambah Materi Pembelajaran Baru'}
                description="Tulis materi persiapan CPNS yang jelas dan mudah dipahami, lengkapi lampiran PDF atau jadwal Google Meet."
                breadcrumbs={[
                    { label: 'Guru', href: route('teacher.dashboard') },
                    { label: 'Materi', href: route('teacher.materials.index') },
                    { label: isEdit ? 'Edit' : 'Tambah Baru' },
                ]}
                actions={
                    <Button asChild variant="outline">
                        <Link href={route('teacher.materials.index')}>
                            <ArrowLeft className="size-4" />
                            Kembali
                        </Link>
                    </Button>
                }
            />

            <Card>
                <CardContent className="pt-6">
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="grid gap-4 md:grid-cols-3">
                            <div className="space-y-1.5 md:col-span-2">
                                <Label htmlFor="m-title">Judul Materi</Label>
                                <Input
                                    id="m-title"
                                    value={form.data.title}
                                    error={Boolean(form.errors.title)}
                                    onChange={(e) => form.setData('title', e.target.value)}
                                    required
                                />
                                {form.errors.title && <p className="text-xs text-danger">{form.errors.title}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label>Kategori</Label>
                                <Select
                                    value={form.data.category_id}
                                    onValueChange={(v) => form.setData('category_id', v)}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Pilih kategori" />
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

                        <div className="space-y-1.5">
                            <Label htmlFor="m-summary">Ringkasan Singkat</Label>
                            <Textarea
                                id="m-summary"
                                rows={2}
                                placeholder="Gambaran umum tujuan pembelajaran materi ini..."
                                value={form.data.summary}
                                onChange={(e) => form.setData('summary', e.target.value)}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="m-content">Isi Materi & Pembahasan Lengkap</Label>
                            <Textarea
                                id="m-content"
                                rows={10}
                                value={form.data.content}
                                error={Boolean(form.errors.content)}
                                onChange={(e) => form.setData('content', e.target.value)}
                                required
                            />
                            {form.errors.content && <p className="text-xs text-danger">{form.errors.content}</p>}
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <Label>Status Publikasi</Label>
                                <Select
                                    value={form.data.status}
                                    onValueChange={(v) => form.setData('status', v as 'draft' | 'published' | 'archived')}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="published">Published (Tampil di Siswa)</SelectItem>
                                        <SelectItem value="draft">Draft</SelectItem>
                                        <SelectItem value="archived">Archived</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="m-mins">Estimasi Durasi (Menit)</Label>
                                <Input
                                    id="m-mins"
                                    type="number"
                                    min={5}
                                    max={360}
                                    value={form.data.estimated_minutes}
                                    onChange={(e) => form.setData('estimated_minutes', Number(e.target.value))}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="m-order">Urutan Kurikulum</Label>
                                <Input
                                    id="m-order"
                                    type="number"
                                    min={0}
                                    value={form.data.sort_order}
                                    onChange={(e) => form.setData('sort_order', Number(e.target.value))}
                                />
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="m-meet">Tautan Google Meet (opsional)</Label>
                                <Input
                                    id="m-meet"
                                    type="url"
                                    placeholder="https://meet.google.com/xxx-xxxx-xxx"
                                    value={form.data.meet_url}
                                    onChange={(e) => form.setData('meet_url', e.target.value)}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="m-sched">Jadwal Sesi Daring WIB (opsional)</Label>
                                <Input
                                    id="m-sched"
                                    type="datetime-local"
                                    value={form.data.scheduled_at}
                                    onChange={(e) => form.setData('scheduled_at', e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="space-y-2 rounded-xl border border-dashed border-border-strong bg-canvas p-4">
                            <Label htmlFor="m-pdf" className="inline-flex items-center gap-2">
                                <Upload className="size-4 text-primary" />
                                Lampirkan Modul PDF (opsional, maks. 10 MB)
                            </Label>
                            <Input
                                id="m-pdf"
                                type="file"
                                accept="application/pdf"
                                onChange={(e) => form.setData('pdf_file', e.target.files?.[0] ?? null)}
                            />
                            {form.errors.pdf_file && <p className="text-xs text-danger">{form.errors.pdf_file}</p>}

                            {material && material.files.length > 0 && (
                                <div className="pt-2">
                                    <p className="mb-1.5 text-xs font-semibold text-ink-subtle">Lampiran Terpasang:</p>
                                    <div className="flex flex-wrap gap-2">
                                        {material.files.map((f) => (
                                            <Badge key={f.id} variant="secondary">
                                                <FileText className="size-3" />
                                                {f.original_name || f.title}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end gap-2 border-t border-border pt-4">
                            <Button asChild variant="outline">
                                <Link href={route('teacher.materials.index')}>Batal</Link>
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing ? (
                                    <Loader2 className="size-4 animate-spin" />
                                ) : (
                                    <Save className="size-4" />
                                )}
                                {isEdit ? 'Simpan Perubahan' : 'Publikasikan Materi'}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </TeacherLayout>
    );
}
