import {
    BookOpen,
    ClipboardCheck,
    FileQuestion,
    FileText,
    LayoutDashboard,
    Megaphone,
    TrendingUp,
    Users,
    Video,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { AppShell, type NavGroup } from '@/components/navigation/AppShell';

interface TeacherLayoutProps {
    title?: string;
    children: ReactNode;
}

const teacherNavGroups: NavGroup[] = [
    {
        title: 'Ikhtisar',
        items: [
            {
                label: 'Dashboard Guru',
                icon: LayoutDashboard,
                href: route('teacher.dashboard'),
                activePattern: '/guru/dashboard',
            },
        ],
    },
    {
        title: 'Kurikulum LMS',
        items: [
            { label: 'Materi Pembelajaran', icon: BookOpen, phaseTag: 'Fase 5' },
            { label: 'Video Pembelajaran', icon: Video, phaseTag: 'Fase 5' },
            { label: 'Modul PDF & Drive', icon: FileText, phaseTag: 'Fase 5' },
        ],
    },
    {
        title: 'Evaluasi & Latihan',
        items: [
            { label: 'Tugas & Penilaian', icon: ClipboardCheck, phaseTag: 'Fase 5' },
            { label: 'Kuis & Latihan Soal', icon: FileQuestion, phaseTag: 'Fase 5' },
        ],
    },
    {
        title: 'Peserta & Informasi',
        items: [
            { label: 'Daftar & Progres Siswa', icon: Users, phaseTag: 'Fase 5' },
            { label: 'Analitik Pembelajaran', icon: TrendingUp, phaseTag: 'Fase 5' },
            { label: 'Pengumuman Kelas', icon: Megaphone, phaseTag: 'Fase 5' },
        ],
    },
];

export function TeacherLayout({ title = 'Dashboard Guru', children }: TeacherLayoutProps) {
    return (
        <AppShell theme="teacher" roleBadge="Ruang Pengajar LMS" navGroups={teacherNavGroups} pageTitle={title}>
            {children}
        </AppShell>
    );
}
