import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Trophy, XCircle } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StudentLayout } from '@/layouts/StudentLayout';
import type { SharedPageProps } from '@/types';

interface ReviewItem {
    id: number;
    question_text: string;
    chosen_label: string | null;
    chosen_text: string | null;
    correct_label: string | null;
    correct_text: string | null;
    is_correct: boolean;
    explanation: string | null;
}

interface QuizResultProps extends SharedPageProps {
    quiz: {
        id: number;
        title: string;
        passing_score: number;
        show_explanation: boolean;
    };
    attempt: {
        id: number;
        score: number;
        total_correct: number;
        total_questions: number;
        passed: boolean;
        submitted_at: string;
    };
    review: ReviewItem[];
}

export default function StudentQuizResult({ quiz, attempt, review }: QuizResultProps) {
    return (
        <StudentLayout title={`Hasil Kuis — ${quiz.title}`}>
            <Head title={`Hasil — ${quiz.title}`} />

            <PageHeader
                title={quiz.title}
                description={`Diselesaikan pada ${attempt.submitted_at}`}
                breadcrumbs={[
                    { label: 'Siswa', href: route('student.dashboard') },
                    { label: 'Kuis', href: route('student.quizzes.index') },
                    { label: 'Hasil' },
                ]}
                actions={
                    <Button asChild variant="outline">
                        <Link href={route('student.quizzes.index')}>
                            <ArrowLeft className="size-4" />
                            Kembali ke Kuis
                        </Link>
                    </Button>
                }
            />

            <Card className="mb-6">
                <CardContent className="flex flex-col items-center justify-between gap-5 p-6 sm:flex-row">
                    <div className="flex items-center gap-4">
                        <span
                            className={`flex size-14 items-center justify-center rounded-2xl ${
                                attempt.passed ? 'bg-emerald-soft text-emerald' : 'bg-gold-soft text-[#8A5D12]'
                            }`}
                        >
                            <Trophy className="size-7" />
                        </span>
                        <div>
                            <Badge variant={attempt.passed ? 'success' : 'gold'}>
                                {attempt.passed ? 'Tuntas Melampaui KKM' : 'Perlu Latihan Lagi'}
                            </Badge>
                            <p className="mt-1 font-display text-2xl font-extrabold text-primary">
                                Skor Akhir: <span className="font-mono">{attempt.score}</span> / 100
                            </p>
                            <p className="text-xs text-ink-muted">
                                Jawaban benar: {attempt.total_correct} dari {attempt.total_questions} soal (KKM:{' '}
                                {quiz.passing_score})
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {quiz.show_explanation && review.length > 0 && (
                <div className="space-y-4">
                    <h2 className="font-display text-lg font-bold text-primary">Pembahasan Soal</h2>
                    {review.map((item, idx) => (
                        <Card key={item.id}>
                            <CardContent className="p-5">
                                <div className="flex items-start justify-between gap-2">
                                    <span className="font-mono text-xs font-bold text-ink-subtle">Soal #{idx + 1}</span>
                                    <Badge variant={item.is_correct ? 'success' : 'destructive'}>
                                        {item.is_correct ? (
                                            <CheckCircle2 className="size-3" />
                                        ) : (
                                            <XCircle className="size-3" />
                                        )}
                                        {item.is_correct ? 'Benar' : 'Salah'}
                                    </Badge>
                                </div>
                                <p className="mt-2 text-sm font-medium text-ink">{item.question_text}</p>
                                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                                    <div className="rounded-lg border border-border bg-canvas p-3">
                                        <span className="font-semibold text-ink-subtle">Jawaban Anda:</span>
                                        <p className="mt-1 font-medium text-ink">
                                            {item.chosen_label
                                                ? `${item.chosen_label}. ${item.chosen_text}`
                                                : 'Tidak dijawab'}
                                        </p>
                                    </div>
                                    <div className="rounded-lg border border-emerald/25 bg-emerald-soft/50 p-3">
                                        <span className="font-semibold text-emerald">Kunci Jawaban:</span>
                                        <p className="mt-1 font-medium text-ink">
                                            {item.correct_label}. {item.correct_text}
                                        </p>
                                    </div>
                                </div>
                                {item.explanation && (
                                    <div className="mt-3 rounded-lg bg-surface-subtle px-3.5 py-2.5 text-xs leading-relaxed text-ink-muted">
                                        <span className="font-semibold text-primary">Pembahasan:</span>{' '}
                                        {item.explanation}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </StudentLayout>
    );
}
