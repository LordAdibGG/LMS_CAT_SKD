import {
    BookOpen,
    ClipboardCheck,
    Database,
    FileQuestion,
    FileText,
    LayoutDashboard,
    Megaphone,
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
            {
                label: 'Materi Pembelajaran',
                icon: BookOpen,
                href: route('teacher.materials.index'),
                activePattern: '/guru/materials',
            },
            {
                label: 'Video Pembelajaran',
                icon: Video,
                href: route('teacher.videos.index'),
                activePattern: '/guru/videos',
            },
            {
                label: 'Modul PDF & Drive',
                icon: FileText,
                href: route('teacher.modules.index'),
                activePattern: '/guru/modules',
            },
        ],
    },
    {
        title: 'Evaluasi & Latihan',
        items: [
            {
                label: 'Tugas & Penilaian',
                icon: ClipboardCheck,
                href: route('teacher.assignments.index'),
                activePattern: '/guru/assignments',
            },
            {
                label: 'Kuis & Latihan Soal',
                icon: FileQuestion,
                href: route('teacher.quizzes.index'),
                activePattern: '/guru/quizzes',
            },
            {
                label: 'Bank Soal SKD (CAT)',
                icon: Database,
                href: route('teacher.questions.index'),
                activePattern: '/guru/questions',
            },
        ],
    },
    {
        title: 'Peserta & Informasi',
        items: [
            {
                label: 'Daftar & Progres Siswa',
                icon: Users,
                href: route('teacher.students.index'),
                activePattern: '/guru/students',
            },
            {
                label: 'Pengumuman Kelas',
                icon: Megaphone,
                href: route('teacher.announcements.index'),
                activePattern: '/guru/announcements',
            },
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
