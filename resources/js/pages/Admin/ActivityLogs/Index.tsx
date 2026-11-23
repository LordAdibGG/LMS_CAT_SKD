import { Head, router } from '@inertiajs/react';
import { Activity, Search } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination, type PaginationLink } from '@/components/common/Pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AdminLayout } from '@/layouts/AdminLayout';
import type { SharedPageProps } from '@/types';

interface LogRow {
    id: number;
    action: string;
    description: string;
    actor: string;
    actorEmail: string;
    ipAddress: string;
    createdAt: string | null;
}

interface ActivityLogsProps extends SharedPageProps {
    logs: {
        data: LogRow[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
    filters: { search: string; action: string };
}

export default function AdminActivityLogsIndex({ logs, filters }: ActivityLogsProps) {
    const [search, setSearch] = useState(filters.search);

    const applyFilters = (next: Partial<typeof filters>) => {
        router.get(
            route('admin.activity-logs.index'),
            {
                search: next.search ?? search,
                action: next.action ?? filters.action,
            },
            { preserveState: true, replace: true },
        );
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        applyFilters({ search });
    };

    return (
        <AdminLayout title="Activity Logs">
            <Head title="Activity Logs" />

            <PageHeader
                title="Audit Trail & Activity Logs"
                description="Riwayat lengkap autentikasi, perubahan pengguna, pengelolaan bank soal CAT, dan operasi penting sistem."
                breadcrumbs={[{ label: 'Admin', href: route('admin.dashboard') }, { label: 'Activity Logs' }]}
            />

            <Card className="mb-5">
                <CardContent className="pt-5">
                    <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari deskripsi aktivitas, kode aksi, atau nama aktor..."
                                className="pl-9"
                            />
                        </div>
                        <Select value={filters.action} onValueChange={(v) => applyFilters({ action: v })}>
                            <SelectTrigger className="w-full sm:w-52">
                                <SelectValue placeholder="Filter Modul" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Modul</SelectItem>
                                <SelectItem value="auth.">Autentikasi</SelectItem>
                                <SelectItem value="admin.">Administrasi</SelectItem>
                                <SelectItem value="teacher.">Pembelajaran Guru</SelectItem>
                                <SelectItem value="cat.">Ujian CAT</SelectItem>
                            </SelectContent>
                        </Select>
                        <Button type="submit" variant="secondary">
                            Saring
                        </Button>
                    </form>
                </CardContent>
            </Card>

            <Card>
                <CardContent className="pt-5">
                    {logs.data.length === 0 ? (
                        <EmptyState
                            icon={Activity}
                            title="Tidak ada catatan aktivitas"
                            description="Belum ada rekaman log yang cocok dengan filter yang dipilih."
                        />
                    ) : (
                        <>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Waktu (WIB)</TableHead>
                                        <TableHead>Aktor</TableHead>
                                        <TableHead>Kode Aksi</TableHead>
                                        <TableHead>Deskripsi</TableHead>
                                        <TableHead>IP</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {logs.data.map((log) => (
                                        <TableRow key={log.id}>
                                            <TableCell className="whitespace-nowrap font-mono text-xs text-ink-subtle">
                                                {log.createdAt}
                                            </TableCell>
                                            <TableCell>
                                                <p className="font-semibold text-ink">{log.actor}</p>
                                                <p className="text-xs text-ink-subtle">{log.actorEmail}</p>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="secondary" className="font-mono text-[11px]">
                                                    {log.action}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-sm text-ink-muted">{log.description}</TableCell>
                                            <TableCell className="font-mono text-xs text-ink-subtle">
                                                {log.ipAddress}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>

                            <Pagination links={logs.links} from={logs.from} to={logs.to} total={logs.total} />
                        </>
                    )}
                </CardContent>
            </Card>
        </AdminLayout>
    );
}
