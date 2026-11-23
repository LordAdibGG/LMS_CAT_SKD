import { memo, useMemo, useState } from 'react';
import type { AnswerState } from '@/hooks/useCatExamEngine';
import { cn } from '@/lib/utils';

export interface CatQuestionMinimal {
    number: number;
    id: number;
    section_type: 'TWK' | 'TIU' | 'TKP';
}

interface QuestionPaletteProps {
    questions: CatQuestionMinimal[];
    answers: Record<number, AnswerState>;
    currentIndex: number;
    onSelect: (index: number) => void;
}

export const QuestionPalette = memo(function QuestionPalette({
    questions,
    answers,
    currentIndex,
    onSelect,
}: QuestionPaletteProps) {
    const [sectionFilter, setSectionFilter] = useState<'ALL' | 'TWK' | 'TIU' | 'TKP'>('ALL');

    const stats = useMemo(() => {
        let answered = 0;
        let doubtful = 0;
        for (const q of questions) {
            const ans = answers[q.id];
            if (ans?.is_doubtful) doubtful++;
            if (ans?.option_id) answered++;
        }
        return {
            answered,
            doubtful,
            unanswered: questions.length - answered,
        };
    }, [questions, answers]);

    const visibleItems = useMemo(
        () =>
            questions
                .map((q, idx) => ({ ...q, idx }))
                .filter((item) => sectionFilter === 'ALL' || item.section_type === sectionFilter),
        [questions, sectionFilter],
    );

    return (
        <div className="space-y-4">
            {/* Summary Counts */}
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-canvas p-2.5 text-center font-mono text-xs">
                <div>
                    <span className="block text-[10px] text-ink-subtle">Dijawab</span>
                    <span className="font-bold text-emerald">{stats.answered}</span>
                </div>
                <div>
                    <span className="block text-[10px] text-ink-subtle">Ragu</span>
                    <span className="font-bold text-[#8A5D12]">{stats.doubtful}</span>
                </div>
                <div>
                    <span className="block text-[10px] text-ink-subtle">Kosong</span>
                    <span className="font-bold text-ink-muted">{stats.unanswered}</span>
                </div>
            </div>

            {/* Section Tabs */}
            <div className="grid grid-cols-4 gap-1 rounded-lg bg-surface-subtle p-1">
                {(['ALL', 'TWK', 'TIU', 'TKP'] as const).map((sec) => (
                    <button
                        key={sec}
                        type="button"
                        onClick={() => setSectionFilter(sec)}
                        className={cn(
                            'rounded-md py-1.5 text-[11px] font-bold transition-colors',
                            sectionFilter === sec
                                ? 'bg-surface text-primary shadow-xs'
                                : 'text-ink-muted hover:text-primary',
                        )}
                    >
                        {sec === 'ALL' ? 'Semua' : sec}
                    </button>
                ))}
            </div>

            {/* Number Grid */}
            <div className="grid max-h-[52vh] grid-cols-5 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-6 lg:grid-cols-5">
                {visibleItems.map((item) => {
                    const ans = answers[item.id];
                    const isCurrent = item.idx === currentIndex;
                    const isDoubtful = Boolean(ans?.is_doubtful);
                    const isAnswered = Boolean(ans?.option_id);

                    return (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => onSelect(item.idx)}
                            aria-label={`Soal nomor ${item.number} (${item.section_type})`}
                            className={cn(
                                'relative flex h-9.5 items-center justify-center rounded-lg border font-mono text-xs font-bold transition-colors',
                                isDoubtful
                                    ? 'border-gold bg-gold text-white'
                                    : isAnswered
                                      ? 'border-emerald bg-emerald text-white'
                                      : 'border-border bg-surface text-ink-muted hover:border-primary/40 hover:text-primary',
                                isCurrent && 'ring-2 ring-primary ring-offset-2 ring-offset-surface',
                            )}
                        >
                            {item.number}
                        </button>
                    );
                })}
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border pt-3 text-[11px] text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                    <span className="size-3 rounded bg-emerald" />
                    Terjawab
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="size-3 rounded bg-gold" />
                    Ragu-ragu
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="size-3 rounded border border-border-strong bg-surface" />
                    Belum dijawab
                </span>
            </div>
        </div>
    );
});
