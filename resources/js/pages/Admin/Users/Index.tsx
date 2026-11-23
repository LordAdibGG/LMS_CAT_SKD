import { Head, router, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    Edit3,
    Loader2,
    Plus,
    Power,
    Search,
    Trash2,
    UserCheck,
    Users,
    XCircle,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination, type PaginationLink } from '@/components/common/Pagination';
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
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AdminLayout } from '@/layouts/AdminLayout';
import type { SharedPageProps, UserRole } from '@/types';

interface UserItem {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    role_label: string;
    is_active: boolean;
    last_login_at: string | null;
    created_at: string | null;
    phone: string | null;
    nik_or_nip: string | null;
    target_instansi: string | null;
    specialization: string | null;
    metrics: {
        materials: number;
        assignedStudents: number;
        examResults: number;
        completedMaterials: number;
    };
}

interface UsersIndexProps extends SharedPageProps {
    users: {
        data: UserItem[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
    counts: Record<'all' | UserRole, number>;
    allStudents: Array<{ id: number; name: string; email: string }>;
    teacherAssignments: Record<string, number[]>;
    filters: {
        search: string;
        role: string;
        status: string;
    };
}

export default function AdminUsersIndex({
    auth,
    users,
    counts,
    allStudents,
    teacherAssignments,
    filters,
}: UsersIndexProps) {
    const [search, setSearch] = useState(filters.search);
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<UserItem | null>(null);
    const [deleting, setDeleting] = useState<UserItem | null>(null);
    const [assigningTeacher, setAssigningTeacher] = useState<UserItem | null>(null);
    const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);
    const [syncingStudents, setSyncingStudents] = useState(false);

    const form = useForm({
        name: '',
        email: '',
        role: 'siswa' as UserRole,
        password: '',
        is_active: true,
        phone: '',
        nik_or_nip: '',
        target_instansi: '',
        specialization: '',
    });

    const applyFilters = (next: Partial<typeof filters>) => {
        router.get(
            route('admin.users.index'),
            {
                search: next.search ?? search,
                role: next.role ?? filters.role,
                status: next.status ?? filters.status,
            },
            { preserveState: true, replace: true },
        );
    };

    const handleSearchSubmit = (e: FormEvent) => {
        e.preventDefault();
        applyFilters({ search });
    };

    const openCreate = (defaultRole: UserRole = 'siswa') => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            name: '',
            email: '',
            role: defaultRole,
            password: '',
            is_active: true,
            phone: '',
            nik_or_nip: '',
            target_instansi: '',
            specialization: '',
        });
        setModalOpen(true);
    };

    const openEdit = (item: UserItem) => {
        setEditing(item);
        form.clearErrors();
        form.setData({
            name: item.name,
            email: item.email,
            role: item.role,
            password: '',
            is_active: item.is_active,
            phone: item.phone ?? '',
            nik_or_nip: item.nik_or_nip ?? '',
            target_instansi: item.target_instansi ?? '',
            specialization: item.specialization ?? '',
        });
        setModalOpen(true);
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(route('admin.users.update', editing.id), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post(route('admin.users.store'), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    };

    const openAssignStudents = (teacher: UserItem) => {
        setAssigningTeacher(teacher);
        setSelectedStudentIds(teacherAssignments[String(teacher.id)] ?? []);
    };

    const saveTeacherStudents = () => {
        if (!assigningTeacher) {
            return;
        }
        setSyncingStudents(true);
        router.put(
            route('admin.users.sync-students', assigningTeacher.id),
            { student_ids: selectedStudentIds },
            {
                preserveScroll: true,
                onFinish: () => {
                    setSyncingStudents(false);
                    setAssigningTeacher(null);
                },
            },
        );
    };

    const roleTabs: Array<{ key: 'all' | UserRole; label: string }> = [
        { key: 'all', label: `Semua (${counts.all})` },
        { key: 'admin', label: `Admin (${counts.admin})` },
        { key: 'guru', label: `Guru (${counts.guru})` },
        { key: 'siswa', label: `Siswa (${counts.siswa})` },
    ];

    return (
        <AdminLayout title="Manajemen Pengguna">
            <Head title="Manajemen Pengguna" />

            <PageHeader
                title="Manajemen Pengguna, Guru & Siswa"
                description="Kelola akun lintas peran, status aktivasi, hak akses RBAC, dan penugasan siswa bimbingan guru."
                breadcrumbs={[{ label: 'Admin', href: route('admin.dashboard') }, { label: 'Pengguna' }]}
                actions={
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" onClick={() => openCreate('guru')}>
                            <Plus className="size-4" />
                            Tambah Guru
                        </Button>
                        <Button onClick={() => openCreate('siswa')}>
                            <Plus className="size-4" />
                            Tambah Pengguna
                        </Button>
                    </div>
                }
            />

            {/* Role Filter Tabs */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                {roleTabs.map((tab) => {
                    const active = filters.role === tab.key;
                    return (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => applyFilters({ role: tab.key })}
                            className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                                active
                                    ? 'border-primary bg-primary text-white'
                                    : 'border-border bg-surface text-ink-muted hover:border-border-strong hover:text-primary'
                            }`}
                        >
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            {/* Search & Status Filter */}
            <Card className="mb-5">
                <CardContent className="pt-5">
                    <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama atau alamat email pengguna..."
                                className="pl-9"
                            />
                        </div>
                        <Select value={filters.status} onValueChange={(v) => applyFilters({ status: v })}>
                            <SelectTrigger className="w-full sm:w-44">
                                <SelectValue placeholder="Status Akun" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Status</SelectItem>
                                <SelectItem value="active">Aktif</SelectItem>
                                <SelectItem value="inactive">Nonaktif</SelectItem>
                            </SelectContent>
                        </Select>
                        <Button type="submit" variant="secondary">
                            Terapkan
                        </Button>
                    </form>
                </CardContent>
            </Card>

            {/* List */}
            <Card>
                <CardContent className="pt-5">
                    {users.data.length === 0 ? (
                        <EmptyState
                            icon={Users}
                            title="Tidak ada pengguna ditemukan"
                            description="Ubah kata kunci pencarian atau filter peran untuk melihat daftar pengguna."
                        />
                    ) : (
                        <>
                            {/* Mobile Cards */}
                            <div className="space-y-3 md:hidden">
                                {users.data.map((u) => (
                                    <div key={u.id} className="rounded-xl border border-border bg-canvas p-4 text-sm">
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <p className="font-semibold text-ink">{u.name}</p>
                                                <p className="text-xs text-ink-muted">{u.email}</p>
                                            </div>
                                            <Badge variant={u.is_active ? 'success' : 'destructive'}>
                                                {u.is_active ? 'Aktif' : 'Nonaktif'}
                                            </Badge>
                                        </div>
                                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                            <Badge
                                                variant={
                                                    u.role === 'admin'
                                                        ? 'gold'
                                                        : u.role === 'guru'
                                                          ? 'success'
                                                          : 'default'
                                                }
                                            >
                                                {u.role_label}
                                            </Badge>
                                            {u.role === 'guru' && (
                                                <span className="text-xs text-ink-muted">
                                                    {u.metrics.assignedStudents} siswa • {u.metrics.materials} materi
                                                </span>
                                            )}
                                            {u.role === 'siswa' && (
                                                <span className="text-xs text-ink-muted">
                                                    {u.metrics.completedMaterials} materi • {u.metrics.examResults} CAT
                                                </span>
                                            )}
                                        </div>
                                        <div className="mt-3 flex flex-wrap gap-2">
                                            <Button size="sm" variant="outline" onClick={() => openEdit(u)}>
                                                <Edit3 className="size-3.5" />
                                                Edit
                                            </Button>
                                            {u.role === 'guru' && (
                                                <Button size="sm" variant="outline" onClick={() => openAssignStudents(u)}>
                                                    <UserCheck className="size-3.5" />
                                                    Siswa
                                                </Button>
                                            )}
                                            {u.id !== auth.user?.id && (
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="text-danger hover:bg-danger-soft hover:text-danger"
                                                    onClick={() => setDeleting(u)}
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Desktop Table */}
                            <div className="hidden md:block">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Pengguna</TableHead>
                                            <TableHead>Peran</TableHead>
                                            <TableHead>Ringkasan Aktivitas</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="text-right">Aksi</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {users.data.map((u) => (
                                            <TableRow key={u.id}>
                                                <TableCell>
                                                    <p className="font-semibold text-ink">{u.name}</p>
                                                    <p className="text-xs text-ink-muted">{u.email}</p>
                                                    {u.role === 'siswa' && u.target_instansi && (
                                                        <p className="mt-0.5 text-[11px] text-ink-subtle">
                                                            Target: {u.target_instansi}
                                                        </p>
                                                    )}
                                                    {u.role === 'guru' && u.specialization && (
                                                        <p className="mt-0.5 text-[11px] text-ink-subtle">
                                                            Bidang: {u.specialization}
                                                        </p>
                                                    )}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge
                                                        variant={
                                                            u.role === 'admin'
                                                                ? 'gold'
                                                                : u.role === 'guru'
                                                                  ? 'success'
                                                                  : 'default'
                                                        }
                                                    >
                                                        {u.role_label}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-xs text-ink-muted">
                                                    {u.role === 'guru' && (
                                                        <span>
                                                            {u.metrics.assignedStudents} siswa diampu •{' '}
                                                            {u.metrics.materials} materi
                                                        </span>
                                                    )}
                                                    {u.role === 'siswa' && (
                                                        <span>
                                                            {u.metrics.completedMaterials} materi selesai •{' '}
                                                            {u.metrics.examResults} hasil CAT
                                                        </span>
                                                    )}
                                                    {u.role === 'admin' && <span>Administrator Sistem</span>}
                                                    <p className="mt-0.5 font-mono text-[11px] text-ink-subtle">
                                                        Login terakhir: {u.last_login_at ?? 'Belum pernah'}
                                                    </p>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant={u.is_active ? 'success' : 'destructive'}>
                                                        {u.is_active ? (
                                                            <CheckCircle2 className="size-3" />
                                                        ) : (
                                                            <XCircle className="size-3" />
                                                        )}
                                                        {u.is_active ? 'Aktif' : 'Nonaktif'}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        {u.role === 'guru' && (
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => openAssignStudents(u)}
                                                            >
                                                                <UserCheck className="size-3.5" />
                                                                Siswa
                                                            </Button>
                                                        )}
                                                        <Button size="sm" variant="outline" onClick={() => openEdit(u)}>
                                                            <Edit3 className="size-3.5" />
                                                            Edit
                                                        </Button>
                                                        {u.id !== auth.user?.id && (
                                                            <>
                                                                <Button
                                                                    size="icon"
                                                                    variant="ghost"
                                                                    title={u.is_active ? 'Nonaktifkan akun' : 'Aktifkan akun'}
                                                                    onClick={() =>
                                                                        router.patch(
                                                                            route('admin.users.toggle-status', u.id),
                                                                            {},
                                                                            { preserveScroll: true },
                                                                        )
                                                                    }
                                                                >
                                                                    <Power className="size-4" />
                                                                </Button>
                                                                <Button
                                                                    size="icon"
                                                                    variant="ghost"
                                                                    title="Hapus pengguna"
                                                                    className="text-danger hover:bg-danger-soft hover:text-danger"
                                                                    onClick={() => setDeleting(u)}
                                                                >
                                                                    <Trash2 className="size-4" />
                                                                </Button>
                                                            </>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>

                            <Pagination
                                links={users.links}
                                from={users.from}
                                to={users.to}
                                total={users.total}
                            />
                        </>
                    )}
                </CardContent>
            </Card>

            {/* Create/Edit User Dialog */}
            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-xl">
                    <DialogHeader>
                        <DialogTitle>{editing ? `Edit Akun: ${editing.name}` : 'Tambah Pengguna Baru'}</DialogTitle>
                        <DialogDescription>
                            Atur identitas, peran RBAC, dan profil singkat pengguna.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="u-name">Nama Lengkap</Label>
                                <Input
                                    id="u-name"
                                    value={form.data.name}
                                    error={Boolean(form.errors.name)}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    required
                                />
                                {form.errors.name && <p className="text-xs text-danger">{form.errors.name}</p>}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="u-email">Email</Label>
                                <Input
                                    id="u-email"
                                    type="email"
                                    value={form.data.email}
                                    error={Boolean(form.errors.email)}
                                    onChange={(e) => form.setData('email', e.target.value)}
                                    required
                                />
                                {form.errors.email && <p className="text-xs text-danger">{form.errors.email}</p>}
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label>Peran (Role RBAC)</Label>
                                <Select
                                    value={form.data.role}
                                    onValueChange={(val) => form.setData('role', val as UserRole)}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="admin">Administrator</SelectItem>
                                        <SelectItem value="guru">Guru / Pengajar</SelectItem>
                                        <SelectItem value="siswa">Siswa / Peserta</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="u-pass">
                                    Kata Sandi {editing ? '(kosongkan jika tetap)' : '(wajib)'}
                                </Label>
                                <Input
                                    id="u-pass"
                                    type="password"
                                    value={form.data.password}
                                    error={Boolean(form.errors.password)}
                                    placeholder="Min. 8 karakter (huruf & angka)"
                                    onChange={(e) => form.setData('password', e.target.value)}
                                    required={!editing}
                                />
                                {form.errors.password && <p className="text-xs text-danger">{form.errors.password}</p>}
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="u-phone">No. HP / WhatsApp</Label>
                                <Input
                                    id="u-phone"
                                    value={form.data.phone}
                                    onChange={(e) => form.setData('phone', e.target.value)}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="u-nip">NIK / NIP</Label>
                                <Input
                                    id="u-nip"
                                    value={form.data.nik_or_nip}
                                    onChange={(e) => form.setData('nik_or_nip', e.target.value)}
                                />
                            </div>
                        </div>

                        {form.data.role === 'guru' && (
                            <div className="space-y-1.5">
                                <Label htmlFor="u-spec">Spesialisasi Pengajaran</Label>
                                <Input
                                    id="u-spec"
                                    placeholder="Contoh: TWK & TKP BerAKHLAK"
                                    value={form.data.specialization}
                                    onChange={(e) => form.setData('specialization', e.target.value)}
                                />
                            </div>
                        )}

                        {form.data.role === 'siswa' && (
                            <div className="space-y-1.5">
                                <Label htmlFor="u-target">Target Instansi CPNS</Label>
                                <Input
                                    id="u-target"
                                    placeholder="Contoh: Kementerian Keuangan RI"
                                    value={form.data.target_instansi}
                                    onChange={(e) => form.setData('target_instansi', e.target.value)}
                                />
                            </div>
                        )}

                        <div className="flex items-center justify-between rounded-xl border border-border bg-canvas px-4 py-3">
                            <div>
                                <p className="text-sm font-medium text-ink">Status Akun Aktif</p>
                                <p className="text-xs text-ink-muted">Pengguna nonaktif tidak dapat masuk ke sistem.</p>
                            </div>
                            <Switch
                                checked={form.data.is_active}
                                onCheckedChange={(checked) => form.setData('is_active', checked)}
                            />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing && <Loader2 className="size-4 animate-spin" />}
                                {editing ? 'Simpan Perubahan' : 'Buat Akun'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Assign Students to Teacher Dialog */}
            <Dialog open={Boolean(assigningTeacher)} onOpenChange={(open) => !open && setAssigningTeacher(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Siswa Bimbingan: {assigningTeacher?.name}</DialogTitle>
                        <DialogDescription>
                            Pilih siswa yang dapat dipantau progres belajarnya oleh guru ini.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                        {allStudents.map((st) => {
                            const checked = selectedStudentIds.includes(st.id);
                            return (
                                <label
                                    key={st.id}
                                    className="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-canvas px-3 py-2.5 text-sm hover:border-primary/30"
                                >
                                    <Checkbox
                                        checked={checked}
                                        onCheckedChange={(val) =>
                                            setSelectedStudentIds((prev) =>
                                                val === true ? [...prev, st.id] : prev.filter((id) => id !== st.id),
                                            )
                                        }
                                    />
                                    <div className="min-w-0">
                                        <p className="truncate font-medium text-ink">{st.name}</p>
                                        <p className="truncate text-xs text-ink-subtle">{st.email}</p>
                                    </div>
                                </label>
                            );
                        })}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setAssigningTeacher(null)}>
                            Batal
                        </Button>
                        <Button onClick={saveTeacherStudents} disabled={syncingStudents}>
                            {syncingStudents && <Loader2 className="size-4 animate-spin" />}
                            Simpan Penugasan ({selectedStudentIds.length})
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={Boolean(deleting)}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="Hapus Pengguna?"
                description={`Akun "${deleting?.name}" akan dihapus (soft delete) dan tidak lagi dapat login.`}
                confirmLabel="Hapus Akun"
                destructive
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(route('admin.users.destroy', deleting.id), {
                        preserveScroll: true,
                        onFinish: () => setDeleting(null),
                    });
                }}
            />
        </AdminLayout>
    );
}
