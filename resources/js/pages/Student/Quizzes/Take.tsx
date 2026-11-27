import { Head, router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, Clock, Send } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StudentLayout } from '@/layouts/StudentLayout';
import type { SharedPageProps } from '@/types';

interface QuizQuestionPayload {
    id: number;
    question_text: string;
    points: number;
    options: Array<{
        id: number;
        label: string;
        option_text: string;
    }>;
}

interface QuizTakeProps extends SharedPageProps {
    quiz: {
        id: number;
        title: string;
        duration_minutes: number;
        passing_score: number;
    };
    attempt: {
        id: number;
        remaining_seconds: number;
        expires_at_ms?: number | null;
        server_now_ms?: number;
    };
    questions: QuizQuestionPayload[];
}

export default function StudentQuizTake({ quiz, attempt, questions }: QuizTakeProps) {
    const storageKey = `abdipraja_quiz_attempt_${attempt.id}`;

    const [currentIdx, setCurrentIdx] = useState(0);
    const [answers, setAnswers] = useState<Record<number, number>>(() => {
        try {
            const saved = window.sessionStorage.getItem(storageKey);
            if (saved) {
                const parsed = JSON.parse(saved) as Record<string, number>;
                const hydrated: Record<number, number> = {};
                for (const [qId, optId] of Object.entries(parsed)) {
                    hydrated[Number(qId)] = Number(optId);
                }
                return hydrated;
            }
        } catch {
            // Abaikan bila sessionStorage dibatasi
        }
        return {};
    });

    const answersRef = useRef<Record<number, number>>(answers);
    const deadlineMsRef = useRef<number>(
        attempt.expires_at_ms && attempt.server_now_ms
            ? Date.now() + Math.max(0, attempt.expires_at_ms - attempt.server_now_ms)
            : Date.now() + attempt.remaining_seconds * 1000,
    );

    const computeRemaining = useCallback(() => {
        return Math.max(0, Math.ceil((deadlineMsRef.current - Date.now()) / 1000));
    }, []);

    const [remaining, setRemaining] = useState<number>(() => computeRemaining());
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const submittedRef = useRef(false);

    const selectOption = (questionId: number, optionId: number) => {
        setAnswers((prev) => {
            const next = { ...prev, [questionId]: optionId };
            answersRef.current = next;
            try {
                window.sessionStorage.setItem(storageKey, JSON.stringify(next));
            } catch {
                // Abaikan kuota storage
            }
            return next;
        });
    };

    const submitQuiz = useCallback(() => {
        if (submittedRef.current) return;
        submittedRef.current = true;
        setSubmitting(true);

        const latestAnswers = answersRef.current;

        router.post(
            route('student.quizzes.submit', [quiz.id, attempt.id]),
            { answers: latestAnswers },
            {
                onSuccess: () => {
                    try {
                        window.sessionStorage.removeItem(storageKey);
                    } catch {
                        // Abaikan
                    }
                },
                onError: () => {
                    submittedRef.current = false;
                },
                onFinish: () => setSubmitting(false),
            },
        );
    }, [attempt.id, quiz.id, storageKey]);

    useEffect(() => {
        const timer = window.setInterval(() => {
            const nextRemaining = computeRemaining();
            setRemaining(nextRemaining);

            if (nextRemaining <= 0 && !submittedRef.current) {
                window.clearInterval(timer);
                submitQuiz();
            }
        }, 1000);

        return () => window.clearInterval(timer);
    }, [computeRemaining, submitQuiz]);

    const current = questions[currentIdx];
    const answeredCount = Object.keys(answers).length;
    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;

    return (
        <StudentLayout title={`Pengerjaan: ${quiz.title}`}>
            <Head title={quiz.title} />

            {/* Sticky Quiz Bar */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 shadow-xs">
                <div>
                    <h1 className="font-display text-base font-bold text-primary sm:text-lg">{quiz.title}</h1>
                    <p className="text-xs text-ink-muted">
                        Terjawab {answeredCount} dari {questions.length} pertanyaan
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <Badge
                        variant={remaining <= 120 ? 'destructive' : 'default'}
                        className="tabular-nums-strict px-3 py-1.5 font-mono text-sm"
                    >
                        <Clock className="size-4" />
                        {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                    </Badge>
                    <Button size="sm" variant="accent" onClick={() => setConfirmOpen(true)} disabled={submitting}>
                        <Send className="size-3.5" />
                        Selesai
                    </Button>
                </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-8">
                    {current && (
                        <Card>
                            <CardContent className="p-6">
                                <div className="mb-3 flex items-center justify-between">
                                    <Badge variant="secondary" className="font-mono">
                                        Pertanyaan {currentIdx + 1} / {questions.length}
                                    </Badge>
                                    <span className="font-mono text-xs text-ink-subtle">{current.points} poin</span>
                                </div>

                                <p className="text-base leading-relaxed font-medium text-ink">{current.question_text}</p>

                                <div className="mt-5 space-y-2.5">
                                    {current.options.map((opt) => {
                                        const selected = answers[current.id] === opt.id;
                                        return (
                                            <button
                                                key={opt.id}
                                                type="button"
                                                onClick={() => selectOption(current.id, opt.id)}
                                                className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition-colors ${
                                                    selected
                                                        ? 'border-primary bg-primary/8 text-primary'
                                                        : 'border-border bg-canvas text-ink hover:border-border-strong'
                                                }`}
                                            >
                                                <span
                                                    className={`flex size-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                                                        selected
                                                            ? 'bg-primary text-white'
                                                            : 'border border-border-strong bg-surface text-ink-muted'
                                                    }`}
                                                >
                                                    {opt.label}
                                                </span>
                                                <span className="pt-0.5 leading-relaxed">{opt.option_text}</span>
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                                    <Button
                                        variant="outline"
                                        disabled={currentIdx === 0}
                                        onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                                    >
                                        <ChevronLeft className="size-4" />
                                        Sebelumnya
                                    </Button>
                                    {currentIdx < questions.length - 1 ? (
                                        <Button onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}>
                                            Berikutnya
                                            <ChevronRight className="size-4" />
                                        </Button>
                                    ) : (
                                        <Button variant="accent" onClick={() => setConfirmOpen(true)}>
                                            <Send className="size-4" />
                                            Kumpulkan Kuis
                                        </Button>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </div>

                <div className="lg:col-span-4">
                    <Card>
                        <CardContent className="p-5">
                            <p className="mb-3 font-display text-sm font-bold text-primary">Navigasi Nomor Soal</p>
                            <div className="grid grid-cols-5 gap-2">
                                {questions.map((q, idx) => {
                                    const answered = Boolean(answers[q.id]);
                                    const isCurrent = idx === currentIdx;
                                    return (
                                        <button
                                            key={q.id}
                                            type="button"
                                            aria-label={`Pilih pertanyaan nomor ${idx + 1}`}
                                            onClick={() => setCurrentIdx(idx)}
                                            className={`h-10 rounded-lg border font-mono text-xs font-bold transition-colors ${
                                                isCurrent
                                                    ? 'border-primary bg-primary text-white'
                                                    : answered
                                                      ? 'border-emerald/40 bg-emerald-soft text-emerald'
                                                      : 'border-border bg-canvas text-ink-muted'
                                            }`}
                                        >
                                            {idx + 1}
                                        </button>
                                    );
                                })}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <ConfirmDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                title="Kumpulkan Jawaban Kuis?"
                description={`Anda telah menjawab ${answeredCount} dari ${questions.length} soal. Nilai akan langsung dihitung oleh server.`}
                confirmLabel="Kumpulkan Sekarang"
                loading={submitting}
                onConfirm={submitQuiz}
            />
        </StudentLayout>
    );
}
