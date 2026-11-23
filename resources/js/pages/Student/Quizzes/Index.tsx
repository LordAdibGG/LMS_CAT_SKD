import { Head, Link, router } from '@inertiajs/react';
import { Clock, ExternalLink, FileQuestion, Play, Trophy } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination, type PaginationLink } from '@/components/common/Pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StudentLayout } from '@/layouts/StudentLayout';
import type { SharedPageProps } from '@/types';

interface StudentQuizCard {
    id: number;
    title: string;
    description: string | null;
    quiz_type: 'quiz' | 'practice';
    category_name: string;
    teacher_name: string;
    duration_minutes: number;
    max_attempts: number;
    passing_score: number;
    questions_count: number;
    google_form_url: string | null;
    attempts_used: number;
    best_score: number | null;
    latest_attempt_id: number | null;
    active_attempt_id: number | null;
    can_start: boolean;
}

interface StudentQuizzesProps extends SharedPageProps {
    quizzes: {
        data: StudentQuizCard[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
}

export default function StudentQuizzesIndex({ quizzes }: StudentQuizzesProps) {
    return (
        <StudentLayout title="Kuis & Latihan Soal LMS">
            <Head title="Kuis Latihan" />

            <PageHeader
                title="Kuis & Latihan Soal Pembelajaran"
                description="Uji pemahaman materi setiap topik beserta pembahasan jawaban secara langsung."
                breadcrumbs={[{ label: 'Siswa', href: route('student.dashboard') }, { label: 'Kuis Latihan' }]}
            />

            {quizzes.data.length === 0 ? (
                <EmptyState
                    icon={FileQuestion}
                    title="Belum ada kuis latihan tersedia"
                    description="Kuis dan latihan soal dari Guru akan muncul di halaman ini."
                />
            ) : (
                <>
                    <div className="grid gap-5 md:grid-cols-2">
                        {quizzes.data.map((q) => (
                            <Card key={q.id} className="flex flex-col justify-between">
                                <CardHeader>
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-1.5">
                                            <Badge variant={q.quiz_type === 'quiz' ? 'default' : 'gold'}>
                                                {q.quiz_type === 'quiz' ? 'Kuis' : 'Latihan'}
                                            </Badge>
                                            <Badge variant="secondary">{q.category_name}</Badge>
                                        </div>
                                        {q.best_score !== null && (
                                            <Badge variant={q.best_score >= q.passing_score ? 'success' : 'secondary'}>
                                                <Trophy className="size-3" />
                                                Skor Terbaik: {q.best_score}
                                            </Badge>
                                        )}
                                    </div>
                                    <CardTitle className="pt-1.5 text-lg">{q.title}</CardTitle>
                                    {q.description && <CardDescription>{q.description}</CardDescription>}
                                </CardHeader>

                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-canvas p-3 text-center font-mono text-xs">
                                        <div>
                                            <span className="block text-[10px] text-ink-subtle">Soal</span>
                                            <span className="font-bold text-primary">{q.questions_count}</span>
                                        </div>
                                        <div>
                                            <span className="block text-[10px] text-ink-subtle">Durasi</span>
                                            <span className="inline-flex items-center gap-1 font-bold text-primary">
                                                <Clock className="size-3" />
                                                {q.duration_minutes}m
                                            </span>
                                        </div>
                                        <div>
                                            <span className="block text-[10px] text-ink-subtle">Percobaan</span>
                                            <span className="font-bold text-primary">
                                                {q.attempts_used}/{q.max_attempts}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        {q.can_start && (
                                            <Button
                                                className="flex-1"
                                                onClick={() => router.post(route('student.quizzes.start', q.id))}
                                            >
                                                <Play className="size-4" />
                                                {q.active_attempt_id
                                                    ? 'Lanjutkan Kuis'
                                                    : q.attempts_used > 0
                                                      ? 'Ulangi Kuis'
                                                      : 'Mulai Kuis'}
                                            </Button>
                                        )}
                                        {q.latest_attempt_id && (
                                            <Button asChild variant="outline">
                                                <Link
                                                    href={route('student.quizzes.result', [q.id, q.latest_attempt_id])}
                                                >
                                                    Lihat Hasil
                                                </Link>
                                            </Button>
                                        )}
                                        {q.google_form_url && (
                                            <Button asChild variant="ghost" size="sm">
                                                <a href={q.google_form_url} target="_blank" rel="noopener noreferrer">
                                                    Forms
                                                    <ExternalLink className="size-3" />
                                                </a>
                                            </Button>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    <Pagination links={quizzes.links} from={quizzes.from} to={quizzes.to} total={quizzes.total} />
                </>
            )}
        </StudentLayout>
    );
}
