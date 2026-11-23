import { Head, Link, router, useForm } from '@inertiajs/react';
import { Clock, Edit3, Layers, ListChecks, Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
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
import { AdminLayout } from '@/layouts/AdminLayout';
import type { SharedPageProps } from '@/types';

interface PackageItem {
    id: number;
    code: string;
    title: string;
    description: string | null;
    instructions: string | null;
    duration_minutes: number;
    twk_count: number;
    tiu_count: number;
    tkp_count: number;
    twk_passing_grade: number;
    tiu_passing_grade: number;
    tkp_passing_grade: number;
    show_result_immediately: boolean;
    show_ranking: boolean;
    show_explanation: boolean;
    randomize_questions: boolean;
    status: 'draft' | 'published' | 'archived';
    attached_total: number;
    attached_twk: number;
    attached_tiu: number;
    attached_tkp: number;
    schedules_count: number;
    results_count: number;
}

interface ExamPackagesIndexProps extends SharedPageProps {
    packages: PackageItem[];
}

export default function AdminExamPackagesIndex({ packages }: ExamPackagesIndexProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<PackageItem | null>(null);
    const [deleting, setDeleting] = useState<PackageItem | null>(null);

    const form = useForm({
        code: '',
        title: '',
        description: '',
        instructions: '',
        duration_minutes: 100,
        twk_count: 35,
        tiu_count: 35,
        tkp_count: 45,
        twk_passing_grade: 65,
        tiu_passing_grade: 80,
        tkp_passing_grade: 166,
        show_result_immediately: true,
        show_ranking: true,
        show_explanation: false,
        randomize_questions: false,
        status: 'published' as 'draft' | 'published' | 'archived',
    });

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            code: '',
            title: '',
            description: '',
            instructions: '1. Pastikan koneksi stabil.\n2. Jawaban tersimpan otomatis ke server.\n3. Ujian berakhir otomatis saat waktu habis.',
            duration_minutes: 100,
            twk_count: 35,
            tiu_count: 35,
            tkp_count: 45,
            twk_passing_grade: 65,
            tiu_passing_grade: 80,
            tkp_passing_grade: 166,
            show_result_immediately: true,
            show_ranking: true,
            show_explanation: false,
            randomize_questions: false,
            status: 'published',
        });
        setModalOpen(true);
    };

    const openEdit = (pkg: PackageItem) => {
        setEditing(pkg);
        form.clearErrors();
        form.setData({
            code: pkg.code,
            title: pkg.title,
            description: pkg.description ?? '',
            instructions: pkg.instructions ?? '',
            duration_minutes: pkg.duration_minutes,
            twk_count: pkg.twk_count,
            tiu_count: pkg.tiu_count,
            tkp_count: pkg.tkp_count,
            twk_passing_grade: pkg.twk_passing_grade,
            tiu_passing_grade: pkg.tiu_passing_grade,
            tkp_passing_grade: pkg.tkp_passing_grade,
            show_result_immediately: pkg.show_result_immediately,
            show_ranking: pkg.show_ranking,
            show_explanation: pkg.show_explanation,
            randomize_questions: pkg.randomize_questions,
            status: pkg.status,
        });
        setModalOpen(true);
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(route('admin.exam-packages.update', editing.id), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post(route('admin.exam-packages.store'), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    };

    return (
        <AdminLayout title="Paket Ujian CAT">
            <Head title="Paket Ujian CAT" />

            <PageHeader
                title="Manajemen Paket Ujian CAT"
                description="Konfigurasi jumlah soal TWK/TIU/TKP, durasi ujian, passing grade spesifik per paket, dan susunan butir soal."
                breadcrumbs={[{ label: 'Admin', href: route('admin.dashboard') }, { label: 'Paket CAT' }]}
                actions={
                    <Button onClick={openCreate}>
                        <Plus className="size-4" />
                        Buat Paket CAT
                    </Button>
                }
            />

            {packages.length === 0 ? (
                <EmptyState
                    icon={Layers}
                    title="Belum ada paket CAT"
                    description="Buat paket ujian CAT baru, tentukan passing grade, lalu pilih soal dari Bank Soal."
                    action={
                        <Button onClick={openCreate}>
                            <Plus className="size-4" />
                            Buat Paket Pertama
                        </Button>
                    }
                />
            ) : (
                <div className="grid gap-5 lg:grid-cols-2">
                    {packages.map((pkg) => {
                        const targetTotal = pkg.twk_count + pkg.tiu_count + pkg.tkp_count;
                        const ready = pkg.attached_total >= targetTotal && targetTotal > 0;
                        return (
                            <Card key={pkg.id} className="flex flex-col justify-between">
                                <CardHeader>
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-mono text-xs font-bold tracking-wider text-accent">
                                            {pkg.code}
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                            <Badge variant={ready ? 'success' : 'gold'}>
                                                {pkg.attached_total}/{targetTotal} Soal Terpasang
                                            </Badge>
                                            <Badge
                                                variant={
                                                    pkg.status === 'published'
                                                        ? 'default'
                                                        : pkg.status === 'draft'
                                                          ? 'secondary'
                                                          : 'outline'
                                                }
                                            >
                                                {pkg.status}
                                            </Badge>
                                        </div>
                                    </div>
                                    <CardTitle className="pt-1 text-lg">{pkg.title}</CardTitle>
                                    {pkg.description && <CardDescription>{pkg.description}</CardDescription>}
                                </CardHeader>

                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-canvas p-3 text-center text-xs">
                                        <div>
                                            <span className="block font-semibold text-ink-subtle">TWK</span>
                                            <span className="tabular-nums-strict font-mono text-sm font-bold text-primary">
                                                {pkg.attached_twk}/{pkg.twk_count}
                                            </span>
                                            <span className="block text-[11px] text-ink-muted">
                                                PG: {pkg.twk_passing_grade}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="block font-semibold text-ink-subtle">TIU</span>
                                            <span className="tabular-nums-strict font-mono text-sm font-bold text-primary">
                                                {pkg.attached_tiu}/{pkg.tiu_count}
                                            </span>
                                            <span className="block text-[11px] text-ink-muted">
                                                PG: {pkg.tiu_passing_grade}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="block font-semibold text-ink-subtle">TKP</span>
                                            <span className="tabular-nums-strict font-mono text-sm font-bold text-primary">
                                                {pkg.attached_tkp}/{pkg.tkp_count}
                                            </span>
                                            <span className="block text-[11px] text-ink-muted">
                                                PG: {pkg.tkp_passing_grade}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-ink">
                                            <Clock className="size-3.5 text-primary" />
                                            {pkg.duration_minutes} menit
                                        </span>
                                        <span>{pkg.schedules_count} jadwal</span>
                                        <span>{pkg.results_count} hasil ujian</span>
                                        <span>{pkg.show_ranking ? 'Ranking Aktif' : 'Ranking Privat'}</span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3.5">
                                        <Button asChild size="sm">
                                            <Link href={route('admin.exam-packages.questions.edit', pkg.id)}>
                                                <ListChecks className="size-3.5" />
                                                Pilih Soal
                                            </Link>
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="secondary"
                                            onClick={() =>
                                                router.post(
                                                    route('admin.exam-packages.autofill', pkg.id),
                                                    {},
                                                    { preserveScroll: true },
                                                )
                                            }
                                        >
                                            <Sparkles className="size-3.5" />
                                            Auto-Isi
                                        </Button>
                                        <Button size="sm" variant="outline" onClick={() => openEdit(pkg)}>
                                            <Edit3 className="size-3.5" />
                                            Edit
                                        </Button>
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            className="ml-auto text-danger hover:bg-danger-soft hover:text-danger"
                                            onClick={() => setDeleting(pkg)}
                                        >
                                            <Trash2 className="size-4" />
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}

            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>{editing ? `Edit Paket ${editing.code}` : 'Buat Paket Ujian CAT'}</DialogTitle>
                        <DialogDescription>
                            Passing grade dan komposisi soal disimpan terpisah untuk setiap paket CAT.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="pkg-code">Kode Paket</Label>
                                <Input
                                    id="pkg-code"
                                    placeholder="SKD-2026-02"
                                    value={form.data.code}
                                    error={Boolean(form.errors.code)}
                                    onChange={(e) => form.setData('code', e.target.value)}
                                    required
                                />
                                {form.errors.code && <p className="text-xs text-danger">{form.errors.code}</p>}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="pkg-dur">Durasi (Menit)</Label>
                                <Input
                                    id="pkg-dur"
                                    type="number"
                                    min={5}
                                    max={300}
                                    value={form.data.duration_minutes}
                                    onChange={(e) => form.setData('duration_minutes', Number(e.target.value))}
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Status Paket</Label>
                                <Select
                                    value={form.data.status}
                                    onValueChange={(v) => form.setData('status', v as 'draft' | 'published' | 'archived')}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="draft">Draft</SelectItem>
                                        <SelectItem value="published">Published</SelectItem>
                                        <SelectItem value="archived">Archived</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="pkg-title">Judul Paket Ujian</Label>
                            <Input
                                id="pkg-title"
                                value={form.data.title}
                                error={Boolean(form.errors.title)}
                                onChange={(e) => form.setData('title', e.target.value)}
                                required
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <Label>Target Soal TWK</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    value={form.data.twk_count}
                                    onChange={(e) => form.setData('twk_count', Number(e.target.value))}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Target Soal TIU</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    value={form.data.tiu_count}
                                    onChange={(e) => form.setData('tiu_count', Number(e.target.value))}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Target Soal TKP</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    value={form.data.tkp_count}
                                    onChange={(e) => form.setData('tkp_count', Number(e.target.value))}
                                />
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <Label>Passing Grade TWK</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    value={form.data.twk_passing_grade}
                                    onChange={(e) => form.setData('twk_passing_grade', Number(e.target.value))}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Passing Grade TIU</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    value={form.data.tiu_passing_grade}
                                    onChange={(e) => form.setData('tiu_passing_grade', Number(e.target.value))}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Passing Grade TKP</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    value={form.data.tkp_passing_grade}
                                    onChange={(e) => form.setData('tkp_passing_grade', Number(e.target.value))}
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="pkg-desc">Deskripsi Paket</Label>
                            <Textarea
                                id="pkg-desc"
                                rows={2}
                                value={form.data.description}
                                onChange={(e) => form.setData('description', e.target.value)}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="pkg-inst">Petunjuk Pengerjaan Ujian</Label>
                            <Textarea
                                id="pkg-inst"
                                rows={3}
                                value={form.data.instructions}
                                onChange={(e) => form.setData('instructions', e.target.value)}
                            />
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            {[
                                ['show_result_immediately', 'Tampilkan Nilai Langsung'],
                                ['show_ranking', 'Aktifkan Peringkat Peserta'],
                                ['show_explanation', 'Tampilkan Pembahasan Usai Ujian'],
                                ['randomize_questions', 'Acak Urutan Soal per Peserta'],
                            ].map(([field, label]) => (
                                <div
                                    key={field}
                                    className="flex items-center justify-between rounded-xl border border-border bg-canvas px-3.5 py-2.5"
                                >
                                    <span className="text-xs font-medium text-ink">{label}</span>
                                    <Switch
                                        checked={Boolean(form.data[field as keyof typeof form.data])}
                                        onCheckedChange={(v) => form.setData(field as keyof typeof form.data, v as never)}
                                    />
                                </div>
                            ))}
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing && <Loader2 className="size-4 animate-spin" />}
                                Simpan Paket
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={Boolean(deleting)}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="Hapus Paket CAT?"
                description={`Paket "${deleting?.code} — ${deleting?.title}" akan dihapus (soft delete).`}
                confirmLabel="Hapus Paket"
                destructive
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(route('admin.exam-packages.destroy', deleting.id), {
                        preserveScroll: true,
                        onFinish: () => setDeleting(null),
                    });
                }}
            />
        </AdminLayout>
    );
}
