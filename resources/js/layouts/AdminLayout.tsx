import {
    Activity,
    CalendarClock,
    Database,
    FolderTree,
    GraduationCap,
    LayoutDashboard,
    Layers,
    Megaphone,
    MonitorPlay,
    Settings,
    Trophy,
    Users,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { AppShell, type NavGroup } from '@/components/navigation/AppShell';

interface AdminLayoutProps {
    title?: string;
    children: ReactNode;
}

const adminNavGroups: NavGroup[] = [
    {
        title: 'Ikhtisar',
        items: [
            {
                label: 'Dashboard Admin',
                icon: LayoutDashboard,
                href: route('admin.dashboard'),
                activePattern: '/admin/dashboard',
            },
        ],
    },
    {
        title: 'Pengguna & Kurikulum',
        items: [
            {
                label: 'Manajemen Pengguna',
                icon: Users,
                href: route('admin.users.index'),
                activePattern: '/admin/users',
            },
            {
                label: 'Data Guru & Siswa',
                icon: GraduationCap,
                href: route('admin.users.index', { role: 'guru' }),
            },
            {
                label: 'Kategori Materi & Soal',
                icon: FolderTree,
                href: route('admin.categories.index'),
                activePattern: '/admin/categories',
            },
        ],
    },
    {
        title: 'CAT CPNS Resmi',
        items: [
            {
                label: 'Bank Soal CAT',
                icon: Database,
                href: route('admin.questions.index'),
                activePattern: '/admin/questions',
            },
            {
                label: 'Paket Ujian CAT',
                icon: Layers,
                href: route('admin.exam-packages.index'),
                activePattern: '/admin/exam-packages',
            },
            {
                label: 'Jadwal & Sesi Ujian',
                icon: CalendarClock,
                href: route('admin.exam-schedules.index'),
                activePattern: '/admin/exam-schedules',
            },
            {
                label: 'Monitoring Live',
                icon: MonitorPlay,
                href: route('admin.monitoring.index'),
                activePattern: '/admin/monitoring',
            },
        ],
    },
    {
        title: 'Evaluasi & Sistem',
        items: [
            {
                label: 'Hasil, Ranking & Ekspor',
                icon: Trophy,
                href: route('admin.results.index'),
                activePattern: '/admin/results',
            },
            {
                label: 'Pengumuman',
                icon: Megaphone,
                href: route('admin.announcements.index'),
                activePattern: '/admin/announcements',
            },
            {
                label: 'Activity Logs',
                icon: Activity,
                href: route('admin.activity-logs.index'),
                activePattern: '/admin/activity-logs',
            },
            {
                label: 'Pengaturan Sistem',
                icon: Settings,
                href: route('admin.settings.index'),
                activePattern: '/admin/settings',
            },
        ],
    },
];

export function AdminLayout({ title = 'Dashboard Administrator', children }: AdminLayoutProps) {
    return (
        <AppShell theme="admin" roleBadge="Panel Administrator" navGroups={adminNavGroups} pageTitle={title}>
            {children}
        </AppShell>
    );
}
