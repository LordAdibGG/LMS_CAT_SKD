import { Head, router, useForm } from '@inertiajs/react';
import { Edit3, FolderTree, Loader2, Plus, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageHeader } from '@/components/common/PageHeader';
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { AdminLayout } from '@/layouts/AdminLayout';
import type { SharedPageProps } from '@/types';

interface LearningCategoryItem {
    id: number;
    name: string;
    slug: string;
    type: 'lms' | 'cat' | 'both';
    description: string | null;
    color: string;
    sort_order: number;
    is_active: boolean;
    usage_count: number;
}

interface QuestionCategoryItem {
    id: number;
    code: string;
    section_type: 'TWK' | 'TIU' | 'TKP';
    name: string;
    description: string | null;
    questions_count: number;
}

interface CategoriesProps extends SharedPageProps {
    learningCategories: LearningCategoryItem[];
    questionCategories: QuestionCategoryItem[];
}

export default function AdminCategoriesIndex({ learningCategories, questionCategories }: CategoriesProps) {
    const [lmsModal, setLmsModal] = useState(false);
    const [editLms, setEditLms] = useState<LearningCategoryItem | null>(null);
    const [deleteLms, setDeleteLms] = useState<LearningCategoryItem | null>(null);

    const [qCatModal, setQCatModal] = useState(false);
    const [editQCat, setEditQCat] = useState<QuestionCategoryItem | null>(null);
    const [deleteQCat, setDeleteQCat] = useState<QuestionCategoryItem | null>(null);

    const lmsForm = useForm({
        name: '',
        type: 'both' as 'lms' | 'cat' | 'both',
        description: '',
        color: '#0F2942',
        sort_order: 0,
        is_active: true,
    });

    const qCatForm = useForm({
        code: '',
        section_type: 'TWK' as 'TWK' | 'TIU' | 'TKP',
        name: '',
        description: '',
    });

    const openLmsModal = (item?: LearningCategoryItem) => {
        setEditLms(item ?? null);
        lmsForm.clearErrors();
        lmsForm.setData({
            name: item?.name ?? '',
            type: item?.type ?? 'both',
            description: item?.description ?? '',
            color: item?.color ?? '#0F2942',
            sort_order: item?.sort_order ?? 0,
            is_active: item?.is_active ?? true,
        });
        setLmsModal(true);
    };

    const submitLms = (e: FormEvent) => {
        e.preventDefault();
        if (editLms) {
            lmsForm.put(route('admin.categories.learning.update', editLms.id), {
                preserveScroll: true,
                onSuccess: () => setLmsModal(false),
            });
        } else {
            lmsForm.post(route('admin.categories.learning.store'), {
                preserveScroll: true,
                onSuccess: () => setLmsModal(false),
            });
        }
    };

    const openQCatModal = (item?: QuestionCategoryItem) => {
        setEditQCat(item ?? null);
        qCatForm.clearErrors();
        qCatForm.setData({
            code: item?.code ?? '',
            section_type: item?.section_type ?? 'TWK',
            name: item?.name ?? '',
            description: item?.description ?? '',
        });
        setQCatModal(true);
    };

    const submitQCat = (e: FormEvent) => {
        e.preventDefault();
        if (editQCat) {
            qCatForm.put(route('admin.categories.questions.update', editQCat.id), {
                preserveScroll: true,
                onSuccess: () => setQCatModal(false),
            });
        } else {
            qCatForm.post(route('admin.categories.questions.store'), {
                preserveScroll: true,
                onSuccess: () => setQCatModal(false),
            });
        }
    };

    return (
        <AdminLayout title="Manajemen Kategori">
            <Head title="Manajemen Kategori" />

            <PageHeader
                title="Manajemen Kategori Materi & Soal CAT"
                description="Kelompokkan kurikulum LMS dan subkategori kisi-kisi soal TWK, TIU, serta TKP secara terstruktur."
                breadcrumbs={[{ label: 'Admin', href: route('admin.dashboard') }, { label: 'Kategori' }]}
            />

            <Tabs defaultValue="learning">
                <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <TabsList>
                        <TabsTrigger value="learning">
                            <FolderTree className="size-3.5" />
                            Kategori Pembelajaran ({learningCategories.length})
                        </TabsTrigger>
                        <TabsTrigger value="questions">
                            Subkategori Soal CAT ({questionCategories.length})
                        </TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="learning">
                    <div className="mb-4 flex justify-end">
                        <Button onClick={() => openLmsModal()}>
                            <Plus className="size-4" />
                            Tambah Kategori Materi
                        </Button>
                    </div>
                    <Card>
                        <CardContent className="pt-5">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Kategori</TableHead>
                                        <TableHead>Cakupan</TableHead>
                                        <TableHead>Konten Terkait</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {learningCategories.map((cat) => (
                                        <TableRow key={cat.id}>
                                            <TableCell>
                                                <div className="flex items-center gap-2.5">
                                                    <span
                                                        className="size-3 shrink-0 rounded-full"
                                                        style={{ backgroundColor: cat.color }}
                                                    />
                                                    <div>
                                                        <p className="font-semibold text-ink">{cat.name}</p>
                                                        {cat.description && (
                                                            <p className="max-w-md truncate text-xs text-ink-muted">
                                                                {cat.description}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="secondary" className="uppercase">
                                                    {cat.type}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="tabular-nums-strict font-mono text-xs">
                                                {cat.usage_count} item
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={cat.is_active ? 'success' : 'secondary'}>
                                                    {cat.is_active ? 'Aktif' : 'Nonaktif'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="inline-flex gap-1.5">
                                                    <Button size="sm" variant="outline" onClick={() => openLmsModal(cat)}>
                                                        <Edit3 className="size-3.5" />
                                                        Edit
                                                    </Button>
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        className="text-danger hover:bg-danger-soft hover:text-danger"
                                                        onClick={() => setDeleteLms(cat)}
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="questions">
                    <div className="mb-4 flex justify-end">
                        <Button onClick={() => openQCatModal()}>
                            <Plus className="size-4" />
                            Tambah Subkategori Soal
                        </Button>
                    </div>
                    <Card>
                        <CardContent className="pt-5">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Kode</TableHead>
                                        <TableHead>Subtes</TableHead>
                                        <TableHead>Nama Subkategori</TableHead>
                                        <TableHead>Jumlah Soal</TableHead>
                                        <TableHead className="text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {questionCategories.map((qc) => (
                                        <TableRow key={qc.id}>
                                            <TableCell className="font-mono text-xs font-bold text-primary">
                                                {qc.code}
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant={
                                                        qc.section_type === 'TWK'
                                                            ? 'default'
                                                            : qc.section_type === 'TIU'
                                                              ? 'success'
                                                              : 'accent'
                                                    }
                                                >
                                                    {qc.section_type}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <p className="font-semibold text-ink">{qc.name}</p>
                                                {qc.description && (
                                                    <p className="text-xs text-ink-muted">{qc.description}</p>
                                                )}
                                            </TableCell>
                                            <TableCell className="tabular-nums-strict font-mono font-semibold">
                                                {qc.questions_count}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="inline-flex gap-1.5">
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() => openQCatModal(qc)}
                                                    >
                                                        <Edit3 className="size-3.5" />
                                                        Edit
                                                    </Button>
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        className="text-danger hover:bg-danger-soft hover:text-danger"
                                                        onClick={() => setDeleteQCat(qc)}
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            {/* Dialog Kategori LMS */}
            <Dialog open={lmsModal} onOpenChange={setLmsModal}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editLms ? 'Edit Kategori Pembelajaran' : 'Tambah Kategori Pembelajaran'}</DialogTitle>
                        <DialogDescription>Digunakan untuk mengelompokkan materi, video, tugas, dan kuis.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitLms} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="cat-name">Nama Kategori</Label>
                            <Input
                                id="cat-name"
                                value={lmsForm.data.name}
                                error={Boolean(lmsForm.errors.name)}
                                onChange={(e) => lmsForm.setData('name', e.target.value)}
                                required
                            />
                            {lmsForm.errors.name && <p className="text-xs text-danger">{lmsForm.errors.name}</p>}
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label>Cakupan</Label>
                                <Select
                                    value={lmsForm.data.type}
                                    onValueChange={(v) => lmsForm.setData('type', v as 'lms' | 'cat' | 'both')}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="both">LMS & CAT</SelectItem>
                                        <SelectItem value="lms">Khusus LMS</SelectItem>
                                        <SelectItem value="cat">Khusus CAT</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="cat-order">Urutan Tampil</Label>
                                <Input
                                    id="cat-order"
                                    type="number"
                                    min={0}
                                    value={lmsForm.data.sort_order}
                                    onChange={(e) => lmsForm.setData('sort_order', Number(e.target.value))}
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="cat-desc">Deskripsi</Label>
                            <Textarea
                                id="cat-desc"
                                value={lmsForm.data.description}
                                onChange={(e) => lmsForm.setData('description', e.target.value)}
                            />
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border bg-canvas px-4 py-3">
                            <Label>Status Aktif</Label>
                            <Switch
                                checked={lmsForm.data.is_active}
                                onCheckedChange={(v) => lmsForm.setData('is_active', v)}
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setLmsModal(false)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={lmsForm.processing}>
                                {lmsForm.processing && <Loader2 className="size-4 animate-spin" />}
                                Simpan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Dialog Kategori Soal CAT */}
            <Dialog open={qCatModal} onOpenChange={setQCatModal}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editQCat ? 'Edit Subkategori Soal CAT' : 'Tambah Subkategori Soal CAT'}</DialogTitle>
                        <DialogDescription>Subkategori terikat pada salah satu subtes resmi SKD (TWK/TIU/TKP).</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitQCat} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="qc-code">Kode Unik</Label>
                                <Input
                                    id="qc-code"
                                    placeholder="TWK-PANCASILA"
                                    value={qCatForm.data.code}
                                    error={Boolean(qCatForm.errors.code)}
                                    onChange={(e) => qCatForm.setData('code', e.target.value)}
                                    required
                                />
                                {qCatForm.errors.code && <p className="text-xs text-danger">{qCatForm.errors.code}</p>}
                            </div>
                            <div className="space-y-1.5">
                                <Label>Subtes CAT</Label>
                                <Select
                                    value={qCatForm.data.section_type}
                                    onValueChange={(v) => qCatForm.setData('section_type', v as 'TWK' | 'TIU' | 'TKP')}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="TWK">TWK</SelectItem>
                                        <SelectItem value="TIU">TIU</SelectItem>
                                        <SelectItem value="TKP">TKP</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="qc-name">Nama Subkategori</Label>
                            <Input
                                id="qc-name"
                                value={qCatForm.data.name}
                                error={Boolean(qCatForm.errors.name)}
                                onChange={(e) => qCatForm.setData('name', e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="qc-desc">Deskripsi</Label>
                            <Textarea
                                id="qc-desc"
                                value={qCatForm.data.description}
                                onChange={(e) => qCatForm.setData('description', e.target.value)}
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setQCatModal(false)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={qCatForm.processing}>
                                {qCatForm.processing && <Loader2 className="size-4 animate-spin" />}
                                Simpan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={Boolean(deleteLms)}
                onOpenChange={(open) => !open && setDeleteLms(null)}
                title="Hapus Kategori Pembelajaran?"
                description={`Kategori "${deleteLms?.name}" akan dihapus permanen jika tidak sedang digunakan konten LMS.`}
                confirmLabel="Hapus"
                destructive
                onConfirm={() => {
                    if (!deleteLms) return;
                    router.delete(route('admin.categories.learning.destroy', deleteLms.id), {
                        preserveScroll: true,
                        onFinish: () => setDeleteLms(null),
                    });
                }}
            />

            <ConfirmDialog
                open={Boolean(deleteQCat)}
                onOpenChange={(open) => !open && setDeleteQCat(null)}
                title="Hapus Subkategori Soal CAT?"
                description={`Subkategori "${deleteQCat?.code}" hanya dapat dihapus apabila belum memiliki soal.`}
                confirmLabel="Hapus"
                destructive
                onConfirm={() => {
                    if (!deleteQCat) return;
                    router.delete(route('admin.categories.questions.destroy', deleteQCat.id), {
                        preserveScroll: true,
                        onFinish: () => setDeleteQCat(null),
                    });
                }}
            />
        </AdminLayout>
    );
}
