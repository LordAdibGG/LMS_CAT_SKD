import {
    BookOpen,
    CalendarClock,
    ClipboardList,
    FileQuestion,
    History,
    LayoutDashboard,
    MonitorCheck,
    Trophy,
    UserCircle2,
    Video,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { AppShell, type NavGroup } from '@/components/navigation/AppShell';

interface StudentLayoutProps {
    title?: string;
    children: ReactNode;
}

const studentNavGroups: NavGroup[] = [
    {
        title: 'Beranda Belajar',
        items: [
            {
                label: 'Dashboard Siswa',
                icon: LayoutDashboard,
                href: route('student.dashboard'),
                activePattern: '/siswa/dashboard',
            },
        ],
    },
    {
        title: 'Pembelajaran LMS',
        items: [
            {
                label: 'Katalog Materi',
                icon: BookOpen,
                href: route('student.materials.index'),
                activePattern: '/siswa/materials',
            },
            {
                label: 'Video & Modul PDF',
                icon: Video,
                href: route('student.library.index'),
                activePattern: '/siswa/library',
            },
            {
                label: 'Tugas Saya',
                icon: ClipboardList,
                href: route('student.assignments.index'),
                activePattern: '/siswa/assignments',
            },
            {
                label: 'Kuis Latihan',
                icon: FileQuestion,
                href: route('student.quizzes.index'),
                activePattern: '/siswa/quizzes',
            },
        ],
    },
    {
        title: 'Simulasi CAT CPNS',
        items: [
            { label: 'Paket & Jadwal CAT', icon: CalendarClock, phaseTag: 'Fase 7' },
            { label: 'Mulai Simulasi CAT', icon: MonitorCheck, phaseTag: 'Fase 7' },
            { label: 'Riwayat & Nilai', icon: History, phaseTag: 'Fase 7' },
            { label: 'Peringkat Peserta', icon: Trophy, phaseTag: 'Fase 7' },
        ],
    },
    {
        title: 'Akun',
        items: [
            {
                label: 'Profil & Target CPNS',
                icon: UserCircle2,
                href: route('student.profile.edit'),
                activePattern: '/siswa/profile',
            },
        ],
    },
];

export function StudentLayout({ title = 'Dashboard Siswa', children }: StudentLayoutProps) {
    return (
        <AppShell theme="student" roleBadge="Peserta CPNS" navGroups={studentNavGroups} pageTitle={title}>
            {children}
        </AppShell>
    );
}
