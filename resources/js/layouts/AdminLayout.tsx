import {
    Activity,
    BarChart3,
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
            { label: 'Manajemen Pengguna', icon: Users, phaseTag: 'Fase 4' },
            { label: 'Data Guru & Siswa', icon: GraduationCap, phaseTag: 'Fase 4' },
            { label: 'Kategori Materi & Soal', icon: FolderTree, phaseTag: 'Fase 4' },
        ],
    },
    {
        title: 'CAT CPNS Resmi',
        items: [
            { label: 'Bank Soal CAT', icon: Database, phaseTag: 'Fase 4' },
            { label: 'Paket Ujian CAT', icon: Layers, phaseTag: 'Fase 4' },
            { label: 'Jadwal & Sesi Ujian', icon: CalendarClock, phaseTag: 'Fase 4' },
            { label: 'Monitoring Live', icon: MonitorPlay, phaseTag: 'Fase 4' },
        ],
    },
    {
        title: 'Evaluasi & Sistem',
        items: [
            { label: 'Hasil & Ranking', icon: Trophy, phaseTag: 'Fase 4' },
            { label: 'Laporan & Ekspor', icon: BarChart3, phaseTag: 'Fase 4' },
            { label: 'Pengumuman', icon: Megaphone, phaseTag: 'Fase 4' },
            { label: 'Activity Logs', icon: Activity, phaseTag: 'Fase 4' },
            { label: 'Pengaturan Sistem', icon: Settings, phaseTag: 'Fase 4' },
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
