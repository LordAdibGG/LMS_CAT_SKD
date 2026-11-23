import { Head } from '@inertiajs/react';
import {
    QuestionBankManager,
    type QuestionCategoryOpt,
    type QuestionCreatorOpt,
    type QuestionItem,
} from '@/components/cat/QuestionBankManager';
import { PageHeader } from '@/components/common/PageHeader';
import type { PaginationLink } from '@/components/common/Pagination';
import { AdminLayout } from '@/layouts/AdminLayout';
import type { SharedPageProps } from '@/types';

interface AdminQuestionsIndexProps extends SharedPageProps {
    questions: {
        data: QuestionItem[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
    categories: QuestionCategoryOpt[];
    creators: QuestionCreatorOpt[];
    summary: {
        total: number;
        TWK: number;
        TIU: number;
        TKP: number;
        teacherContributed: number;
    };
    filters: {
        search: string;
        section: string;
        category_id: string;
        difficulty: string;
        creator: string;
    };
}

export default function AdminQuestionsIndex({
    questions,
    categories,
    creators,
    summary,
    filters,
}: AdminQuestionsIndexProps) {
    return (
        <AdminLayout title="Pengawasan Bank Soal CAT">
            <Head title="Bank Soal CAT" />

            <PageHeader
                title="Bank Soal CAT CPNS (TWK • TIU • TKP)"
                description="Awasi seluruh soal buatan Admin maupun kontribusi Guru, filter per pembuat, serta nonaktifkan/sunting soal bila ditemukan kekeliruan."
                breadcrumbs={[{ label: 'Admin', href: route('admin.dashboard') }, { label: 'Bank Soal CAT' }]}
            />

            <QuestionBankManager
                mode="admin"
                questions={questions}
                categories={categories}
                creators={creators}
                summary={summary}
                filters={filters}
                routeNames={{
                    index: 'admin.questions.index',
                    store: 'admin.questions.store',
                    update: 'admin.questions.update',
                    destroy: 'admin.questions.destroy',
                    toggleActive: 'admin.questions.toggle-active',
                }}
            />
        </AdminLayout>
    );
}
