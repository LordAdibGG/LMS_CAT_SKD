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
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { TeacherLayout } from '@/layouts/TeacherLayout';
import type { SharedPageProps } from '@/types';

interface AnnouncementItem {
    id: number;
    title: string;
    content: string;
    is_pinned: boolean;
    published_label: string;
}

interface TeacherAnnouncementsProps extends SharedPageProps {
    announcements: {
        data: AnnouncementItem[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
}

export default function TeacherAnnouncementsIndex({ announcements }: TeacherAnnouncementsProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<AnnouncementItem | null>(null);
    const [deleting, setDeleting] = useState<AnnouncementItem | null>(null);

    const form = useForm({
        title: '',
        content: '',
        is_pinned: false,
    });

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({ title: '', content: '', is_pinned: false });
        setModalOpen(true);
    };

    const openEdit = (item: AnnouncementItem) => {
        setEditing(item);
        form.clearErrors();
        form.setData({ title: item.title, content: item.content, is_pinned: item.is_pinned });
        setModalOpen(true);
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(route('teacher.announcements.update', editing.id), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post(route('teacher.announcements.store'), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    };

    return (
        <TeacherLayout title="Pengumuman Pembelajaran">
            <Head title="Pengumuman Pembelajaran" />

            <PageHeader
                title="Pengumuman Pembelajaran untuk Siswa"
                description="Sampaikan jadwal kelas Google Meet, pengingat tugas, atau tips pembahasan materi kepada siswa."
                breadcrumbs={[{ label: 'Guru', href: route('teacher.dashboard') }, { label: 'Pengumuman' }]}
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
                    title="Belum ada pengumuman pembelajaran"
                    description="Buat pengumuman kelas pertama Anda untuk menginformasikan agenda belajar siswa."
                    action={
                        <Button onClick={openCreate}>
                            <Plus className="size-4" />
                            Buat Pengumuman
                        </Button>
                    }
                />
            ) : (
                <div className="space-y-3.5">
                    {announcements.data.map((a) => (
                        <Card key={a.id}>
                            <CardContent className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-start">
                                <div className="space-y-1.5">
                                    <div className="flex items-center gap-2">
                                        {a.is_pinned && (
                                            <Badge variant="gold">
                                                <Pin className="size-3" />
                                                Disematkan
                                            </Badge>
                                        )}
                                        <Badge variant="secondary">Pembelajaran Siswa</Badge>
                                    </div>
                                    <h3 className="font-display text-base font-bold text-primary">{a.title}</h3>
                                    <p className="text-sm leading-relaxed text-ink-muted">{a.content}</p>
                                    <p className="font-mono text-xs text-ink-subtle">{a.published_label}</p>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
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
                        <DialogTitle>{editing ? 'Edit Pengumuman' : 'Buat Pengumuman Pembelajaran'}</DialogTitle>
                        <DialogDescription>Pengumuman akan langsung tampil pada dashboard siswa.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="ta-title">Judul</Label>
                            <Input
                                id="ta-title"
                                value={form.data.title}
                                error={Boolean(form.errors.title)}
                                onChange={(e) => form.setData('title', e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="ta-content">Isi Pengumuman</Label>
                            <Textarea
                                id="ta-content"
                                rows={4}
                                value={form.data.content}
                                error={Boolean(form.errors.content)}
                                onChange={(e) => form.setData('content', e.target.value)}
                                required
                            />
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border bg-canvas px-4 py-3">
                            <Label>Sematkan Pengumuman</Label>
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
                    router.delete(route('teacher.announcements.destroy', deleting.id), {
                        preserveScroll: true,
                        onFinish: () => setDeleting(null),
                    });
                }}
            />
        </TeacherLayout>
    );
}
