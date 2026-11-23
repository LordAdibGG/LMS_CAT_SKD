import { Head, router, useForm } from '@inertiajs/react';
import { CalendarClock, CalendarPlus, Edit3, ExternalLink, Loader2, Plus, Trash2, Users, Video } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
import { AdminLayout } from '@/layouts/AdminLayout';
import { buildGoogleCalendarUrl } from '@/lib/google-links';
import type { SharedPageProps } from '@/types';

interface ScheduleItem {
    id: number;
    exam_package_id: number;
    package_code: string | null;
    package_title: string | null;
    duration_minutes: number;
    title: string;
    description: string | null;
    start_at: string | null;
    end_at: string | null;
    start_label: string;
    end_label: string;
    start_iso: string | null;
    end_iso: string | null;
    max_participants: number | null;
    enrollment_type: 'open' | 'assigned';
    access_token: string | null;
    meet_url: string | null;
    status: 'scheduled' | 'ongoing' | 'completed' | 'cancelled';
    sessions_count: number;
    participants_count: number;
    participant_ids: number[];
}

interface SchedulesProps extends SharedPageProps {
    schedules: ScheduleItem[];
    packages: Array<{ id: number; code: string; title: string; status: string; duration_minutes: number; questions_count: number }>;
    students: Array<{ id: number; name: string; email: string }>;
}

export default function AdminExamSchedulesIndex({ schedules, packages, students }: SchedulesProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<ScheduleItem | null>(null);
    const [deleting, setDeleting] = useState<ScheduleItem | null>(null);

    const form = useForm({
        exam_package_id: String(packages[0]?.id ?? ''),
        title: '',
        description: '',
        start_at: '',
        end_at: '',
        max_participants: '' as string | number,
        enrollment_type: 'open' as 'open' | 'assigned',
        participant_ids: [] as number[],
        access_token: '',
        meet_url: '',
        status: 'scheduled' as 'scheduled' | 'ongoing' | 'completed' | 'cancelled',
    });

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            exam_package_id: String(packages[0]?.id ?? ''),
            title: '',
            description: '',
            start_at: '',
            end_at: '',
            max_participants: '',
            enrollment_type: 'open',
            participant_ids: [],
            access_token: '',
            meet_url: '',
            status: 'ongoing',
        });
        setModalOpen(true);
    };

    const openEdit = (item: ScheduleItem) => {
        setEditing(item);
        form.clearErrors();
        form.setData({
            exam_package_id: String(item.exam_package_id),
            title: item.title,
            description: item.description ?? '',
            start_at: item.start_at ?? '',
            end_at: item.end_at ?? '',
            max_participants: item.max_participants ?? '',
            enrollment_type: item.enrollment_type,
            participant_ids: item.participant_ids,
            access_token: item.access_token ?? '',
            meet_url: item.meet_url ?? '',
            status: item.status,
        });
        setModalOpen(true);
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(route('admin.exam-schedules.update', editing.id), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post(route('admin.exam-schedules.store'), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    };

    return (
        <AdminLayout title="Jadwal & Sesi Ujian CAT">
            <Head title="Jadwal Ujian CAT" />

            <PageHeader
                title="Jadwal & Sesi Pelaksanaan CAT"
                description="Atur waktu buka dan tutup ujian (WIB), kuota, kepesertaan terbuka/terdaftar, serta tautan briefing Google Meet."
                breadcrumbs={[{ label: 'Admin', href: route('admin.dashboard') }, { label: 'Jadwal Ujian' }]}
                actions={
                    <Button onClick={openCreate}>
                        <Plus className="size-4" />
                        Buat Jadwal Ujian
                    </Button>
                }
            />

            {schedules.length === 0 ? (
                <EmptyState
                    icon={CalendarClock}
                    title="Belum ada jadwal ujian"
                    description="Buat jadwal pelaksanaan untuk paket CAT yang telah dipublikasikan."
                    action={
                        <Button onClick={openCreate}>
                            <Plus className="size-4" />
                            Buat Jadwal Pertama
                        </Button>
                    }
                />
            ) : (
                <div className="space-y-4">
                    {schedules.map((s) => (
                        <Card key={s.id}>
                            <CardContent className="p-5">
                                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                                    <div className="space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-mono text-xs font-bold text-accent">
                                                {s.package_code}
                                            </span>
                                            <Badge
                                                variant={
                                                    s.status === 'ongoing'
                                                        ? 'success'
                                                        : s.status === 'scheduled'
                                                          ? 'gold'
                                                          : s.status === 'cancelled'
                                                            ? 'destructive'
                                                            : 'secondary'
                                                }
                                            >
                                                {s.status}
                                            </Badge>
                                            <Badge variant="outline">
                                                {s.enrollment_type === 'open'
                                                    ? 'Terbuka Semua Siswa'
                                                    : `Peserta Terdaftar (${s.participants_count})`}
                                            </Badge>
                                            {s.access_token && (
                                                <Badge variant="secondary" className="font-mono">
                                                    Token: {s.access_token}
                                                </Badge>
                                            )}
                                        </div>
                                        <h3 className="font-display text-base font-bold text-primary">{s.title}</h3>
                                        <p className="text-xs text-ink-muted">{s.package_title}</p>
                                        <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 font-mono text-xs text-ink-subtle">
                                            <span>Mulai: {s.start_label}</span>
                                            <span>Selesai: {s.end_label}</span>
                                            <span className="inline-flex items-center gap-1 text-ink">
                                                <Users className="size-3.5" />
                                                {s.sessions_count} sesi berjalan/selesai
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        {s.start_iso && s.end_iso && (
                                            <Button asChild size="sm" variant="outline">
                                                <a
                                                    href={buildGoogleCalendarUrl({
                                                        title: `CAT CPNS: ${s.title}`,
                                                        description: s.package_title ?? '',
                                                        startIso: s.start_iso,
                                                        endIso: s.end_iso,
                                                        location: s.meet_url ?? undefined,
                                                    })}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                >
                                                    <CalendarPlus className="size-3.5" />
                                                    Calendar
                                                </a>
                                            </Button>
                                        )}
                                        {s.meet_url && (
                                            <Button asChild size="sm" variant="outline">
                                                <a href={s.meet_url} target="_blank" rel="noopener noreferrer">
                                                    <Video className="size-3.5" />
                                                    Meet
                                                    <ExternalLink className="size-3" />
                                                </a>
                                            </Button>
                                        )}
                                        <Button size="sm" variant="outline" onClick={() => openEdit(s)}>
                                            <Edit3 className="size-3.5" />
                                            Edit
                                        </Button>
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            className="text-danger hover:bg-danger-soft hover:text-danger"
                                            onClick={() => setDeleting(s)}
                                        >
                                            <Trash2 className="size-4" />
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-xl">
                    <DialogHeader>
                        <DialogTitle>{editing ? 'Edit Jadwal Ujian' : 'Buat Jadwal Ujian CAT'}</DialogTitle>
                        <DialogDescription>Seluruh waktu menggunakan zona waktu server Asia/Jakarta (WIB).</DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label>Paket Ujian CAT</Label>
                            <Select
                                value={form.data.exam_package_id}
                                onValueChange={(v) => form.setData('exam_package_id', v)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Pilih paket CAT" />
                                </SelectTrigger>
                                <SelectContent>
                                    {packages.map((p) => (
                                        <SelectItem key={p.id} value={String(p.id)}>
                                            {p.code} — {p.title} ({p.questions_count} soal)
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="sch-title">Judul Sesi Ujian</Label>
                            <Input
                                id="sch-title"
                                value={form.data.title}
                                error={Boolean(form.errors.title)}
                                onChange={(e) => form.setData('title', e.target.value)}
                                required
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="sch-start">Waktu Mulai (WIB)</Label>
                                <Input
                                    id="sch-start"
                                    type="datetime-local"
                                    value={form.data.start_at}
                                    error={Boolean(form.errors.start_at)}
                                    onChange={(e) => form.setData('start_at', e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="sch-end">Waktu Selesai (WIB)</Label>
                                <Input
                                    id="sch-end"
                                    type="datetime-local"
                                    value={form.data.end_at}
                                    error={Boolean(form.errors.end_at)}
                                    onChange={(e) => form.setData('end_at', e.target.value)}
                                    required
                                />
                                {form.errors.end_at && <p className="text-xs text-danger">{form.errors.end_at}</p>}
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <Label>Status</Label>
                                <Select
                                    value={form.data.status}
                                    onValueChange={(v) =>
                                        form.setData('status', v as 'scheduled' | 'ongoing' | 'completed' | 'cancelled')
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="scheduled">Terjadwal</SelectItem>
                                        <SelectItem value="ongoing">Berlangsung / Dibuka</SelectItem>
                                        <SelectItem value="completed">Selesai</SelectItem>
                                        <SelectItem value="cancelled">Dibatalkan</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label>Kepesertaan</Label>
                                <Select
                                    value={form.data.enrollment_type}
                                    onValueChange={(v) => form.setData('enrollment_type', v as 'open' | 'assigned')}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="open">Terbuka</SelectItem>
                                        <SelectItem value="assigned">Peserta Khusus</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="sch-token">Token Akses (opsional)</Label>
                                <Input
                                    id="sch-token"
                                    placeholder="SKD2026"
                                    value={form.data.access_token}
                                    onChange={(e) => form.setData('access_token', e.target.value)}
                                />
                            </div>
                        </div>

                        {form.data.enrollment_type === 'assigned' && (
                            <div className="space-y-1.5">
                                <Label>Pilih Peserta Terdaftar ({form.data.participant_ids.length})</Label>
                                <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-border bg-canvas p-2.5">
                                    {students.map((st) => {
                                        const checked = form.data.participant_ids.includes(st.id);
                                        return (
                                            <label key={st.id} className="flex cursor-pointer items-center gap-2 text-xs">
                                                <Checkbox
                                                    checked={checked}
                                                    onCheckedChange={(v) =>
                                                        form.setData(
                                                            'participant_ids',
                                                            v === true
                                                                ? [...form.data.participant_ids, st.id]
                                                                : form.data.participant_ids.filter((id) => id !== st.id),
                                                        )
                                                    }
                                                />
                                                <span className="font-medium text-ink">{st.name}</span>
                                                <span className="text-ink-subtle">({st.email})</span>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <Label htmlFor="sch-meet">Tautan Google Meet Briefing (opsional)</Label>
                            <Input
                                id="sch-meet"
                                type="url"
                                placeholder="https://meet.google.com/..."
                                value={form.data.meet_url}
                                onChange={(e) => form.setData('meet_url', e.target.value)}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="sch-desc">Catatan Jadwal</Label>
                            <Textarea
                                id="sch-desc"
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
                                Simpan Jadwal
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={Boolean(deleting)}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="Hapus Jadwal Ujian?"
                description={`Jadwal "${deleting?.title}" akan dihapus.`}
                confirmLabel="Hapus Jadwal"
                destructive
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(route('admin.exam-schedules.destroy', deleting.id), {
                        preserveScroll: true,
                        onFinish: () => setDeleting(null),
                    });
                }}
            />
        </AdminLayout>
    );
}
