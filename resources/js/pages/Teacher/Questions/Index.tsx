import { Head } from '@inertiajs/react';
import {
    QuestionBankManager,
    type QuestionCategoryOpt,
    type QuestionItem,
} from '@/components/cat/QuestionBankManager';
import { PageHeader } from '@/components/common/PageHeader';
import type { PaginationLink } from '@/components/common/Pagination';
import { TeacherLayout } from '@/layouts/TeacherLayout';
import type { SharedPageProps } from '@/types';

interface TeacherQuestionsIndexProps extends SharedPageProps {
    questions: {
        data: QuestionItem[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
    categories: QuestionCategoryOpt[];
    summary: {
        total: number;
        TWK: number;
        TIU: number;
        TKP: number;
        platformActiveTotal: number;
    };
    filters: {
        search: string;
        section: string;
        category_id: string;
        difficulty: string;
        creator: string;
    };
}

export default function TeacherQuestionsIndex({
    questions,
    categories,
    summary,
    filters,
}: TeacherQuestionsIndexProps) {
    return (
        <TeacherLayout title="Bank Soal SKD (CAT)">
            <Head title="Bank Soal SKD Guru" />

            <PageHeader
                title="Kontribusi Bank Soal SKD (TWK • TIU • TKP)"
                description="Tambahkan dan kelola butir soal SKD standar CAT CPNS milik Anda. Soal yang disimpan langsung aktif di Bank Soal CAT di bawah pengawasan Administrator."
                breadcrumbs={[{ label: 'Guru', href: route('teacher.dashboard') }, { label: 'Bank Soal SKD' }]}
            />

            <QuestionBankManager
                mode="teacher"
                questions={questions}
                categories={categories}
                summary={summary}
                filters={filters}
                routeNames={{
                    index: 'teacher.questions.index',
                    store: 'teacher.questions.store',
                    update: 'teacher.questions.update',
                    destroy: 'teacher.questions.destroy',
                }}
            />
        </TeacherLayout>
    );
}
