import { Head } from '@inertiajs/react';
import {
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Cloud,
    CloudOff,
    Flag,
    LayoutGrid,
    Loader2,
    RefreshCw,
    Send,
    WifiOff,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { QuestionPalette } from '@/components/cat/QuestionPalette';
import { BrandLogo } from '@/components/common/BrandLogo';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { type AnswerState, useCatExamEngine } from '@/hooks/useCatExamEngine';
import { cn } from '@/lib/utils';
import type { SharedPageProps } from '@/types';

interface ExamQuestionItem {
    number: number;
    id: number;
    section_type: 'TWK' | 'TIU' | 'TKP';
    question_text: string;
    options: Array<{
        id: number;
        label: 'A' | 'B' | 'C' | 'D' | 'E';
        option_text: string;
    }>;
}

interface CatExamPageProps extends SharedPageProps {
    session: {
        uuid: string;
        package_code: string;
        package_title: string;
        duration_minutes: number;
        started_at: string;
        ends_at_ms: number;
        server_now_ms: number;
        remaining_seconds: number;
    };
    questions: ExamQuestionItem[];
    savedAnswers: Record<string, AnswerState>;
}

function formatTimer(totalSeconds: number): string {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    if (hrs > 0) {
        return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function StudentCatExam({ auth, session, questions, savedAnswers }: CatExamPageProps) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
    const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);

    const {
        answers,
        remainingSeconds,
        saveStatus,
        lastSavedTime,
        isOnline,
        submitting,
        saveAnswer,
        flushPendingQueue,
        submitExam,
    } = useCatExamEngine({
        sessionUuid: session.uuid,
        endsAtMs: session.ends_at_ms,
        serverNowMs: session.server_now_ms,
        initialAnswers: savedAnswers,
    });

    const currentQuestion = questions[currentIndex];
    const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;

    const summary = useMemo(() => {
        let answered = 0;
        let doubtful = 0;
        for (const q of questions) {
            const ans = answers[q.id];
            if (ans?.option_id) answered++;
            if (ans?.is_doubtful) doubtful++;
        }
        return {
            answered,
            doubtful,
            unanswered: questions.length - answered,
        };
    }, [questions, answers]);

    // Pintasan keyboard profesional untuk peserta laptop/desktop
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (confirmSubmitOpen || mobilePaletteOpen || !currentQuestion) return;
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

            const key = e.key.toUpperCase();
            if (e.key === 'ArrowRight') {
                e.preventDefault();
                setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setCurrentIndex((i) => Math.max(0, i - 1));
            } else if (key === 'R') {
                e.preventDefault();
                saveAnswer(currentQuestion.id, { is_doubtful: !currentAnswer?.is_doubtful });
            } else if (['A', 'B', 'C', 'D', 'E'].includes(key)) {
                const match = currentQuestion.options.find((o) => o.label === key);
                if (match) {
                    e.preventDefault();
                    saveAnswer(currentQuestion.id, { option_id: match.id });
                }
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [confirmSubmitOpen, mobilePaletteOpen, currentQuestion, currentAnswer?.is_doubtful, questions.length, saveAnswer]);

    const timerUrgency =
        remainingSeconds <= 300
            ? 'border-danger/40 bg-danger text-white'
            : remainingSeconds <= 600
              ? 'border-gold/50 bg-gold text-white'
              : 'border-white/20 bg-white/12 text-white';

    return (
        <div className="flex min-h-screen flex-col bg-canvas text-ink">
            <Head title={`Ujian CAT — ${session.package_code}`} />

            {/* Sticky Distraction-Free CAT Header */}
            <header className="sticky top-0 z-30 border-b border-primary/20 bg-primary text-white shadow-sm">
                <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <BrandLogo inverted className="hidden sm:inline-flex" />
                        <div className="min-w-0">
                            <p className="truncate font-display text-sm font-bold text-white sm:text-base">
                                {session.package_code} — {session.package_title}
                            </p>
                            <p className="truncate text-xs text-white/75">
                                Peserta: <span className="font-semibold text-white">{auth.user?.name}</span> • Mulai{' '}
                                {session.started_at}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5 sm:gap-3">
                        {/* Autosave & Network Indicator */}
                        <div className="hidden items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-2.5 py-1.5 text-xs md:flex">
                            {saveStatus === 'saving' && (
                                <>
                                    <Loader2 className="size-3.5 animate-spin text-[#F4C774]" />
                                    <span>Menyimpan...</span>
                                </>
                            )}
                            {saveStatus === 'saved' && (
                                <>
                                    <Cloud className="size-3.5 text-[#6EE7B7]" />
                                    <span>Tersimpan {lastSavedTime ? `(${lastSavedTime})` : 'otomatis'}</span>
                                </>
                            )}
                            {(saveStatus === 'offline' || saveStatus === 'error') && (
                                <button
                                    type="button"
                                    onClick={() => void flushPendingQueue()}
                                    className="inline-flex items-center gap-1.5 text-[#F4C774] hover:underline"
                                >
                                    <CloudOff className="size-3.5" />
                                    <span>{isOnline ? 'Sinkronkan Ulang' : 'Offline (antrean aman)'}</span>
                                    <RefreshCw className="size-3" />
                                </button>
                            )}
                        </div>

                        {/* Server Countdown Timer */}
                        <div
                            aria-live="off"
                            className={cn(
                                'tabular-nums-strict inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-sm font-extrabold sm:text-base',
                                timerUrgency,
                            )}
                        >
                            <Clock className="size-4 shrink-0" />
                            <span>{formatTimer(remainingSeconds)}</span>
                        </div>

                        <Button
                            size="sm"
                            variant="accent"
                            disabled={submitting}
                            onClick={() => setConfirmSubmitOpen(true)}
                            className="hidden sm:inline-flex"
                        >
                            <Send className="size-3.5" />
                            Selesai
                        </Button>
                    </div>
                </div>

                {!isOnline && (
                    <div className="border-t border-gold/30 bg-gold-soft px-4 py-2 text-center text-xs font-semibold text-[#8A5D12]">
                        <span className="inline-flex items-center gap-1.5">
                            <WifiOff className="size-3.5" />
                            Koneksi terputus. Jawaban Anda tetap tersimpan lokal dan akan otomatis dikirim ke server
                            saat terhubung kembali.
                        </span>
                    </div>
                )}
            </header>

            {/* Main CAT Workspace */}
            <main className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 py-5 pb-28 sm:px-6 sm:pb-24 lg:grid-cols-12 lg:py-7 lg:pb-8">
                {/* Active Question Card */}
                <section className="lg:col-span-8">
                    {currentQuestion && (
                        <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_2px_10px_rgba(15,41,66,0.04)] sm:p-7">
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
                                <div className="flex items-center gap-2">
                                    <span className="tabular-nums-strict inline-flex items-center rounded-lg bg-primary px-3 py-1 font-mono text-xs font-bold text-white">
                                        Soal No. {currentQuestion.number} / {questions.length}
                                    </span>
                                    <Badge
                                        variant={
                                            currentQuestion.section_type === 'TWK'
                                                ? 'default'
                                                : currentQuestion.section_type === 'TIU'
                                                  ? 'success'
                                                  : 'accent'
                                        }
                                    >
                                        Subtes {currentQuestion.section_type}
                                    </Badge>
                                </div>

                                {currentAnswer?.option_id && (
                                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald">
                                        <CheckCircle2 className="size-3.5" />
                                        Terjawab
                                    </span>
                                )}
                            </div>

                            <div className="text-[15px] leading-7 font-medium text-ink sm:text-base sm:leading-8">
                                {currentQuestion.question_text}
                            </div>

                            {/* Answer Options A–E */}
                            <div className="mt-6 space-y-2.5" role="radiogroup" aria-label="Pilihan jawaban">
                                {currentQuestion.options.map((opt) => {
                                    const selected = currentAnswer?.option_id === opt.id;
                                    return (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            role="radio"
                                            aria-checked={selected}
                                            onClick={() =>
                                                saveAnswer(currentQuestion.id, { option_id: opt.id })
                                            }
                                            className={cn(
                                                'flex w-full items-start gap-3.5 rounded-xl border p-3.5 text-left text-sm transition-colors duration-100 sm:p-4',
                                                selected
                                                    ? 'border-primary bg-primary/8 text-primary ring-1 ring-primary/30'
                                                    : 'border-border bg-canvas text-ink hover:border-border-strong hover:bg-surface-subtle/60',
                                            )}
                                        >
                                            <span
                                                className={cn(
                                                    'flex size-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold',
                                                    selected
                                                        ? 'bg-primary text-white'
                                                        : 'border border-border-strong bg-surface text-ink-muted',
                                                )}
                                            >
                                                {opt.label}
                                            </span>
                                            <span className="pt-1 leading-relaxed">{opt.option_text}</span>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Desktop Action Controls */}
                            <div className="mt-7 hidden items-center justify-between gap-3 border-t border-border pt-5 sm:flex">
                                <Button
                                    variant="outline"
                                    disabled={currentIndex === 0}
                                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                                >
                                    <ChevronLeft className="size-4" />
                                    Sebelumnya
                                </Button>

                                <Button
                                    type="button"
                                    variant={currentAnswer?.is_doubtful ? 'secondary' : 'outline'}
                                    className={
                                        currentAnswer?.is_doubtful
                                            ? 'border-gold bg-gold text-white hover:bg-gold/90'
                                            : 'border-gold/50 text-[#8A5D12] hover:bg-gold-soft'
                                    }
                                    onClick={() =>
                                        saveAnswer(currentQuestion.id, {
                                            is_doubtful: !currentAnswer?.is_doubtful,
                                        })
                                    }
                                >
                                    <Flag className="size-4" />
                                    {currentAnswer?.is_doubtful ? 'Batal Ragu-ragu' : 'Tandai Ragu-ragu'}
                                </Button>

                                {currentIndex < questions.length - 1 ? (
                                    <Button
                                        onClick={() =>
                                            setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                                        }
                                    >
                                        Berikutnya
                                        <ChevronRight className="size-4" />
                                    </Button>
                                ) : (
                                    <Button variant="accent" onClick={() => setConfirmSubmitOpen(true)}>
                                        <Send className="size-4" />
                                        Kumpulkan Ujian
                                    </Button>
                                )}
                            </div>
                        </div>
                    )}

                    <p className="mt-3 hidden text-xs text-ink-subtle lg:block">
                        Pintasan cepat: tekan <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono">A</kbd>–
                        <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono">E</kbd> pilih
                        jawaban, <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono">←</kbd>/
                        <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono">→</kbd> pindah
                        soal, <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono">R</kbd>{' '}
                        ragu-ragu.
                    </p>
                </section>

                {/* Desktop Right Question Navigation Palette */}
                <aside className="hidden lg:col-span-4 lg:block">
                    <div className="sticky top-22 rounded-2xl border border-border bg-surface p-5 shadow-[0_2px_10px_rgba(15,41,66,0.04)]">
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="font-display text-sm font-bold text-primary">Navigasi Nomor Soal</h2>
                            <span className="tabular-nums-strict font-mono text-xs text-ink-subtle">
                                {summary.answered}/{questions.length}
                            </span>
                        </div>
                        <QuestionPalette
                            questions={questions}
                            answers={answers}
                            currentIndex={currentIndex}
                            onSelect={setCurrentIndex}
                        />
                        <Button
                            variant="accent"
                            className="mt-5 w-full"
                            disabled={submitting}
                            onClick={() => setConfirmSubmitOpen(true)}
                        >
                            <Send className="size-4" />
                            Akhiri & Kumpulkan Ujian
                        </Button>
                    </div>
                </aside>
            </main>

            {/* Mobile Sticky Bottom Navigation Bar */}
            <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 px-3 py-2.5 backdrop-blur-md sm:hidden">
                <div className="flex items-center justify-between gap-2">
                    <Button
                        size="sm"
                        variant="outline"
                        disabled={currentIndex === 0}
                        aria-label="Soal sebelumnya"
                        onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                    >
                        <ChevronLeft className="size-4" />
                    </Button>

                    {currentQuestion && (
                        <Button
                            size="sm"
                            variant="outline"
                            className={
                                currentAnswer?.is_doubtful
                                    ? 'border-gold bg-gold text-white'
                                    : 'border-gold/50 text-[#8A5D12]'
                            }
                            onClick={() =>
                                saveAnswer(currentQuestion.id, { is_doubtful: !currentAnswer?.is_doubtful })
                            }
                        >
                            <Flag className="size-3.5" />
                            Ragu
                        </Button>
                    )}

                    <Button size="sm" variant="secondary" onClick={() => setMobilePaletteOpen(true)}>
                        <LayoutGrid className="size-3.5" />
                        {summary.answered}/{questions.length}
                    </Button>

                    {currentIndex < questions.length - 1 ? (
                        <Button
                            size="sm"
                            onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                        >
                            Next
                            <ChevronRight className="size-4" />
                        </Button>
                    ) : (
                        <Button size="sm" variant="accent" onClick={() => setConfirmSubmitOpen(true)}>
                            <Send className="size-3.5" />
                            Selesai
                        </Button>
                    )}
                </div>
            </div>

            {/* Mobile Question Palette Dialog */}
            <Dialog open={mobilePaletteOpen} onOpenChange={setMobilePaletteOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Navigasi Nomor Soal ({summary.answered}/{questions.length})</DialogTitle>
                    </DialogHeader>
                    <QuestionPalette
                        questions={questions}
                        answers={answers}
                        currentIndex={currentIndex}
                        onSelect={(idx) => {
                            setCurrentIndex(idx);
                            setMobilePaletteOpen(false);
                        }}
                    />
                    <Button
                        variant="accent"
                        className="mt-2 w-full"
                        onClick={() => {
                            setMobilePaletteOpen(false);
                            setConfirmSubmitOpen(true);
                        }}
                    >
                        <Send className="size-4" />
                        Akhiri & Kumpulkan Ujian
                    </Button>
                </DialogContent>
            </Dialog>

            {/* Submit Confirmation Dialog */}
            <ConfirmDialog
                open={confirmSubmitOpen}
                onOpenChange={setConfirmSubmitOpen}
                title="Kumpulkan Jawaban Ujian CAT?"
                description={`Ringkasan sebelum dikirim: ${summary.answered} soal terjawab, ${summary.doubtful} soal ditandai ragu-ragu, dan ${summary.unanswered} soal belum dijawab. Setelah dikumpulkan, jawaban tidak dapat diubah kembali.`}
                confirmLabel="Ya, Kumpulkan Sekarang"
                cancelLabel="Periksa Kembali"
                loading={submitting}
                onConfirm={() => void submitExam()}
            />
        </div>
    );
}
