import { Head, router, useForm } from '@inertiajs/react';
import { Edit3, Loader2, Megaphone, Pin, Plus, Trash2 } from 'lucide-react';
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
import { AdminLayout } from '@/layouts/AdminLayout';
import type { SharedPageProps } from '@/types';

interface AnnouncementItem {
    id: number;
    title: string;
    content: string;
    target_role: 'all' | 'guru' | 'siswa';
    scope: string;
    is_pinned: boolean;
    author_name: string;
    published_at: string | null;
    published_label: string;
    expires_at: string | null;
}

interface AnnouncementsProps extends SharedPageProps {
    announcements: {
        data: AnnouncementItem[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
}

export default function AdminAnnouncementsIndex({ announcements }: AnnouncementsProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<AnnouncementItem | null>(null);
    const [deleting, setDeleting] = useState<AnnouncementItem | null>(null);

    const form = useForm({
        title: '',
        content: '',
        target_role: 'all' as 'all' | 'guru' | 'siswa',
        is_pinned: false,
        published_at: '',
        expires_at: '',
    });

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            title: '',
            content: '',
            target_role: 'all',
            is_pinned: false,
            published_at: '',
            expires_at: '',
        });
        setModalOpen(true);
    };

    const openEdit = (item: AnnouncementItem) => {
        setEditing(item);
        form.clearErrors();
        form.setData({
            title: item.title,
            content: item.content,
            target_role: item.target_role,
            is_pinned: item.is_pinned,
            published_at: item.published_at ?? '',
            expires_at: item.expires_at ?? '',
        });
        setModalOpen(true);
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(route('admin.announcements.update', editing.id), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post(route('admin.announcements.store'), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    };

    return (
        <AdminLayout title="Manajemen Pengumuman">
            <Head title="Pengumuman Platform" />

            <PageHeader
                title="Pengumuman Platform"
                description="Publikasikan informasi resmi mengenai jadwal ujian CAT, pembaruan sistem, maupun kebijakan belajar."
                breadcrumbs={[{ label: 'Admin', href: route('admin.dashboard') }, { label: 'Pengumuman' }]}
                actions={
                    <Button onClick={openCreate}>
                        <Plus className="size-4" />
                        Buat Pengumuman
                    </Button>
                }
            />

            {announcements.data.length === 0 ? (
                <EmptyState
                    icon={Megaphone}
                    title="Belum ada pengumuman"
                    description="Buat pengumuman pertama untuk disampaikan kepada seluruh guru atau peserta."
                    action={
                        <Button onClick={openCreate}>
                            <Plus className="size-4" />
                            Buat Pengumuman
                        </Button>
                    }
                />
            ) : (
                <div className="space-y-3.5">
                    {announcements.data.map((ann) => (
                        <Card key={ann.id}>
                            <CardContent className="p-5">
                                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                                    <div className="space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            {ann.is_pinned && (
                                                <Badge variant="accent">
                                                    <Pin className="size-3" />
                                                    Disematkan
                                                </Badge>
                                            )}
                                            <Badge variant="secondary">Target: {ann.target_role}</Badge>
                                            <Badge variant="outline">{ann.scope}</Badge>
                                        </div>
                                        <h3 className="font-display text-base font-bold text-primary">{ann.title}</h3>
                                        <p className="text-sm leading-relaxed text-ink-muted">{ann.content}</p>
                                        <p className="pt-1 font-mono text-xs text-ink-subtle">
                                            Oleh {ann.author_name} • {ann.published_label}
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1.5">
                                        <Button size="sm" variant="outline" onClick={() => openEdit(ann)}>
                                            <Edit3 className="size-3.5" />
                                            Edit
                                        </Button>
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            className="text-danger hover:bg-danger-soft hover:text-danger"
                                            onClick={() => setDeleting(ann)}
                                        >
                                            <Trash2 className="size-4" />
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}

                    <Pagination
                        links={announcements.links}
                        from={announcements.from}
                        to={announcements.to}
                        total={announcements.total}
                    />
                </div>
            )}

            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>{editing ? 'Edit Pengumuman' : 'Buat Pengumuman Baru'}</DialogTitle>
                        <DialogDescription>Pengumuman akan langsung tampil pada dashboard target peran.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="ann-title">Judul Pengumuman</Label>
                            <Input
                                id="ann-title"
                                value={form.data.title}
                                error={Boolean(form.errors.title)}
                                onChange={(e) => form.setData('title', e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Target Penerima</Label>
                            <Select
                                value={form.data.target_role}
                                onValueChange={(v) => form.setData('target_role', v as 'all' | 'guru' | 'siswa')}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Pengguna</SelectItem>
                                    <SelectItem value="guru">Khusus Guru</SelectItem>
                                    <SelectItem value="siswa">Khusus Siswa</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="ann-content">Isi Pengumuman</Label>
                            <Textarea
                                id="ann-content"
                                rows={4}
                                value={form.data.content}
                                error={Boolean(form.errors.content)}
                                onChange={(e) => form.setData('content', e.target.value)}
                                required
                            />
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border bg-canvas px-4 py-3">
                            <Label>Sematkan di Bagian Atas</Label>
                            <Switch
                                checked={form.data.is_pinned}
                                onCheckedChange={(v) => form.setData('is_pinned', v)}
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing && <Loader2 className="size-4 animate-spin" />}
                                Simpan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={Boolean(deleting)}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="Hapus Pengumuman?"
                description={`Pengumuman "${deleting?.title}" akan dihapus permanen.`}
                confirmLabel="Hapus"
                destructive
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(route('admin.announcements.destroy', deleting.id), {
                        preserveScroll: true,
                        onFinish: () => setDeleting(null),
                    });
                }}
            />
        </AdminLayout>
    );
}
