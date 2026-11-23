import { Head, router, useForm } from '@inertiajs/react';
import { Download, ExternalLink, FileText, Loader2, Plus, Trash2, Upload } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import { TeacherLayout } from '@/layouts/TeacherLayout';
import type { SharedPageProps } from '@/types';

interface ModuleRow {
    id: number;
    title: string;
    description: string | null;
    source_type: 'upload' | 'google_drive';
    original_name: string | null;
    file_size_kb: number | null;
    external_url: string | null;
    download_count: number;
    category_name: string;
    material_title: string | null;
    created_at: string | null;
}

interface ModulesProps extends SharedPageProps {
    modules: {
        data: ModuleRow[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
    categories: Array<{ id: number; name: string }>;
    materials: Array<{ id: number; title: string }>;
}

export default function TeacherModulesIndex({ modules, categories, materials }: ModulesProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [deleting, setDeleting] = useState<ModuleRow | null>(null);

    const form = useForm({
        category_id: String(categories[0]?.id ?? ''),
        material_id: 'none',
        title: '',
        description: '',
        source_type: 'upload' as 'upload' | 'google_drive',
        pdf_file: null as File | null,
        external_url: '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        router.post(
            route('teacher.modules.store'),
            {
                ...form.data,
                material_id: form.data.material_id === 'none' ? null : form.data.material_id,
            },
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    setModalOpen(false);
                    form.reset('title', 'description', 'pdf_file', 'external_url');
                },
                onError: (errors) => form.setError(errors as never),
            },
        );
    };

    return (
        <TeacherLayout title="Modul PDF & Google Drive">
            <Head title="Modul PDF" />

            <PageHeader
                title="Manajemen Modul PDF & Google Drive"
                description="Unggah modul belajar PDF langsung ke penyimpanan aman server atau tautkan dokumen dari Google Drive."
                breadcrumbs={[{ label: 'Guru', href: route('teacher.dashboard') }, { label: 'Modul PDF' }]}
                actions={
                    <Button onClick={() => setModalOpen(true)}>
                        <Plus className="size-4" />
                        Tambah Modul PDF
                    </Button>
                }
            />

            {modules.data.length === 0 ? (
                <EmptyState
                    icon={FileText}
                    title="Belum ada modul PDF"
                    description="Bagikan ringkasan materi, bank rumus TIU, atau modul UUD 1945 kepada siswa."
                    action={
                        <Button onClick={() => setModalOpen(true)}>
                            <Plus className="size-4" />
                            Unggah Modul Pertama
                        </Button>
                    }
                />
            ) : (
                <div className="space-y-3.5">
                    {modules.data.map((mod) => (
                        <Card key={mod.id}>
                            <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                                <div className="min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Badge variant="secondary">{mod.category_name}</Badge>
                                        <Badge variant={mod.source_type === 'upload' ? 'default' : 'gold'}>
                                            {mod.source_type === 'upload' ? 'Upload PDF Server' : 'Google Drive'}
                                        </Badge>
                                        {mod.file_size_kb && (
                                            <span className="font-mono text-xs text-ink-subtle">
                                                {mod.file_size_kb} KB
                                            </span>
                                        )}
                                    </div>
                                    <h3 className="font-display text-base font-bold text-primary">{mod.title}</h3>
                                    {mod.description && <p className="text-sm text-ink-muted">{mod.description}</p>}
                                    <p className="font-mono text-xs text-ink-subtle">
                                        Diunduh {mod.download_count}× • Ditambahkan {mod.created_at}
                                    </p>
                                </div>

                                <div className="flex shrink-0 items-center gap-2">
                                    <Button asChild size="sm" variant="outline">
                                        <a
                                            href={route('teacher.modules.download', mod.id)}
                                            target={mod.source_type === 'google_drive' ? '_blank' : undefined}
                                            rel="noopener noreferrer"
                                        >
                                            {mod.source_type === 'google_drive' ? (
                                                <>
                                                    Buka Drive
                                                    <ExternalLink className="size-3.5" />
                                                </>
                                            ) : (
                                                <>
                                                    <Download className="size-3.5" />
                                                    Unduh PDF
                                                </>
                                            )}
                                        </a>
                                    </Button>
                                    <Button
                                        size="icon"
                                        variant="ghost"
                                        className="text-danger hover:bg-danger-soft hover:text-danger"
                                        onClick={() => setDeleting(mod)}
                                    >
                                        <Trash2 className="size-4" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))}

                    <Pagination links={modules.links} from={modules.from} to={modules.to} total={modules.total} />
                </div>
            )}

            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Tambah Modul PDF</DialogTitle>
                        <DialogDescription>Pilih unggah PDF langsung atau tautan Google Drive.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="mod-title">Judul Modul</Label>
                            <Input
                                id="mod-title"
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
                                <Label>Sumber Modul</Label>
                                <Select
                                    value={form.data.source_type}
                                    onValueChange={(v) => form.setData('source_type', v as 'upload' | 'google_drive')}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="upload">Unggah PDF (Maks 10MB)</SelectItem>
                                        <SelectItem value="google_drive">Tautan Google Drive</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {form.data.source_type === 'upload' ? (
                            <div className="space-y-1.5">
                                <Label htmlFor="mod-file" className="inline-flex items-center gap-1.5">
                                    <Upload className="size-3.5" />
                                    Pilih File PDF
                                </Label>
                                <Input
                                    id="mod-file"
                                    type="file"
                                    accept="application/pdf"
                                    onChange={(e) => form.setData('pdf_file', e.target.files?.[0] ?? null)}
                                    required
                                />
                                {form.errors.pdf_file && <p className="text-xs text-danger">{form.errors.pdf_file}</p>}
                            </div>
                        ) : (
                            <div className="space-y-1.5">
                                <Label htmlFor="mod-url">Tautan Google Drive</Label>
                                <Input
                                    id="mod-url"
                                    type="url"
                                    placeholder="https://drive.google.com/file/d/..."
                                    value={form.data.external_url}
                                    onChange={(e) => form.setData('external_url', e.target.value)}
                                    required
                                />
                                {form.errors.external_url && (
                                    <p className="text-xs text-danger">{form.errors.external_url}</p>
                                )}
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <Label>Tautkan ke Materi (opsional)</Label>
                            <Select
                                value={form.data.material_id}
                                onValueChange={(v) => form.setData('material_id', v)}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">Umum (tidak terikat materi tertentu)</SelectItem>
                                    {materials.map((m) => (
                                        <SelectItem key={m.id} value={String(m.id)}>
                                            {m.title}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="mod-desc">Deskripsi</Label>
                            <Textarea
                                id="mod-desc"
                                rows={2}
                                value={form.data.description}
                                onChange={(e) => form.setData('description', e.target.value)}
                            />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing && <Loader2 className="size-4 animate-spin" />}
                                Simpan Modul
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={Boolean(deleting)}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="Hapus Modul PDF?"
                description={`Modul "${deleting?.title}" akan dihapus permanen.`}
                confirmLabel="Hapus Modul"
                destructive
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(route('teacher.modules.destroy', deleting.id), {
                        preserveScroll: true,
                        onFinish: () => setDeleting(null),
                    });
                }}
            />
        </TeacherLayout>
    );
}
