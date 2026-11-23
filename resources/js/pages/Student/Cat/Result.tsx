import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Clock, Lock, Trophy, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PageHeader } from '@/components/common/PageHeader';
import { AnimatedProgressBar } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StudentLayout } from '@/layouts/StudentLayout';
import type { SharedPageProps } from '@/types';

interface DetailSection {
    section_type: 'TWK' | 'TIU' | 'TKP';
    total_questions: number;
    answered_questions: number;
    correct_answers: number | null;
    score: number;
    max_score: number;
    passing_grade: number;
    is_passed: boolean;
}

interface ReviewQuestion {
    number: number;
    section_type: 'TWK' | 'TIU' | 'TKP';
    question_text: string;
    chosen_label: string | null;
    chosen_text: string | null;
    points_earned: number;
    best_label: string | null;
    best_text: string | null;
    best_weight: number;
    explanation: string | null;
}

interface CatResultProps extends SharedPageProps {
    canShowScore: boolean;
    package: {
        id: number;
        code: string;
        title: string;
        show_ranking: boolean;
        show_explanation: boolean;
    };
    session: {
        uuid: string;
        status_label: string;
        submitted_at: string;
    };
    result: {
        twk_score: number;
        tiu_score: number;
        tkp_score: number;
        total_score: number;
        twk_passed: boolean;
        tiu_passed: boolean;
        tkp_passed: boolean;
        is_passed: boolean;
        answered_count: number;
        unanswered_count: number;
        duration_used_minutes: number;
        details: DetailSection[];
    } | null;
    review: ReviewQuestion[];
}

export default function StudentCatResult({ canShowScore, package: pkg, session, result, review }: CatResultProps) {
    const [reviewFilter, setReviewFilter] = useState<'ALL' | 'TWK' | 'TIU' | 'TKP'>('ALL');

    const visibleReview = review.filter((item) => reviewFilter === 'ALL' || item.section_type === reviewFilter);

    return (
        <StudentLayout title={`Hasil CAT — ${pkg.code}`}>
            <Head title={`Hasil Ujian CAT — ${pkg.code}`} />

            <PageHeader
                title={pkg.title}
                description={`${session.status_label} pada ${session.submitted_at}`}
                breadcrumbs={[
                    { label: 'Siswa', href: route('student.dashboard') },
                    { label: 'Riwayat CAT', href: route('student.cat.history') },
                    { label: pkg.code },
                ]}
                actions={
                    <div className="flex flex-wrap gap-2">
                        <Button asChild variant="outline">
                            <Link href={route('student.cat.history')}>
                                <ArrowLeft className="size-4" />
                                Riwayat Ujian
                            </Link>
                        </Button>
                        {pkg.show_ranking && (
                            <Button asChild>
                                <Link href={route('student.cat.ranking', { package_id: pkg.id })}>
                                    <Trophy className="size-4" />
                                    Lihat Peringkat
                                </Link>
                            </Button>
                        )}
                    </div>
                }
            />

            {!canShowScore || !result ? (
                <Card>
                    <CardContent className="flex flex-col items-center py-12 text-center">
                        <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/8 text-primary">
                            <Lock className="size-6" />
                        </span>
                        <h2 className="mt-4 font-display text-xl font-bold text-primary">
                            Jawaban Anda Telah Direkam Aman
                        </h2>
                        <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
                            Administrator menetapkan hasil paket ujian ini untuk diumumkan secara serentak setelah sesi
                            selesai. Pantau halaman Riwayat Ujian Anda secara berkala.
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <>
                    {/* Hero Score Banner */}
                    <section
                        className={`mb-6 rounded-2xl border p-6 text-white ${
                            result.is_passed
                                ? 'border-emerald/30 bg-[#124535]'
                                : 'border-primary/20 bg-primary'
                        }`}
                    >
                        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                            <div>
                                <Badge variant={result.is_passed ? 'success' : 'destructive'} className="mb-2.5">
                                    {result.is_passed ? (
                                        <CheckCircle2 className="size-3.5" />
                                    ) : (
                                        <XCircle className="size-3.5" />
                                    )}
                                    {result.is_passed ? 'LULUS PASSING GRADE SKD' : 'BELUM MEMENUHI AMBANG BATAS'}
                                </Badge>
                                <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                                    Skor Total: <span className="tabular-nums-strict font-mono">{result.total_score}</span>
                                </h2>
                                <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/80">
                                    <span>Terjawab: {result.answered_count} soal</span>
                                    <span>Kosong: {result.unanswered_count} soal</span>
                                    <span className="inline-flex items-center gap-1">
                                        <Clock className="size-3.5" />
                                        Durasi terpakai: {result.duration_used_minutes} menit
                                    </span>
                                </p>
                            </div>

                            <div className="grid grid-cols-3 gap-2.5 text-center">
                                {result.details.map((d) => (
                                    <div
                                        key={d.section_type}
                                        className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5"
                                    >
                                        <span className="block text-[11px] font-semibold text-white/75">
                                            {d.section_type}
                                        </span>
                                        <span className="tabular-nums-strict font-mono text-xl font-extrabold text-white">
                                            {d.score}
                                        </span>
                                        <span
                                            className={`mt-0.5 block text-[10px] font-semibold ${
                                                d.is_passed ? 'text-[#A7F3D0]' : 'text-[#FCA5A5]'
                                            }`}
                                        >
                                            PG {d.passing_grade}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* Breakdown & Chart */}
                    <div className="mb-6 grid gap-6 lg:grid-cols-12">
                        <div className="space-y-3.5 lg:col-span-6">
                            {result.details.map((d) => {
                                const pct = d.max_score > 0 ? Math.round((d.score / d.max_score) * 100) : 0;
                                return (
                                    <Card key={d.section_type}>
                                        <CardContent className="p-4">
                                            <div className="flex items-center justify-between gap-2">
                                                <div>
                                                    <span className="font-display text-sm font-bold text-primary">
                                                        Subtes {d.section_type}
                                                    </span>
                                                    <p className="text-xs text-ink-muted">
                                                        Dijawab {d.answered_questions}/{d.total_questions}
                                                        {d.correct_answers !== null
                                                            ? ` • Benar ${d.correct_answers} soal`
                                                            : ' • Skala bobot 1–5'}
                                                    </p>
                                                </div>
                                                <Badge variant={d.is_passed ? 'success' : 'destructive'}>
                                                    {d.score} / PG {d.passing_grade}
                                                </Badge>
                                            </div>
                                            <AnimatedProgressBar
                                                value={pct}
                                                className="mt-3 h-2"
                                                barClassName={d.is_passed ? 'bg-emerald' : 'bg-accent'}
                                            />
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>

                        <Card className="lg:col-span-6">
                            <CardHeader>
                                <CardTitle>Visualisasi Skor vs Ambang Batas</CardTitle>
                                <CardDescription>Perbandingan perolehan nilai Anda terhadap passing grade paket.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="h-56 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={result.details} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DC" />
                                            <XAxis dataKey="section_type" tick={{ fontSize: 12, fontWeight: 700 }} />
                                            <YAxis tick={{ fontSize: 11 }} />
                                            <Tooltip />
                                            <Legend wrapperStyle={{ fontSize: 12 }} />
                                            <Bar dataKey="score" name="Skor Anda" fill="#0F2942" radius={[6, 6, 0, 0]} />
                                            <Bar
                                                dataKey="passing_grade"
                                                name="Passing Grade"
                                                fill="#B83B2A"
                                                radius={[6, 6, 0, 0]}
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Explanation Review Section */}
                    {pkg.show_explanation && review.length > 0 && (
                        <div className="space-y-4">
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                <h2 className="font-display text-lg font-bold text-primary">
                                    Pembahasan & Evaluasi Jawaban ({visibleReview.length} Soal)
                                </h2>
                                <div className="flex flex-wrap gap-1.5">
                                    {(['ALL', 'TWK', 'TIU', 'TKP'] as const).map((sec) => (
                                        <button
                                            key={sec}
                                            type="button"
                                            onClick={() => setReviewFilter(sec)}
                                            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                                                reviewFilter === sec
                                                    ? 'border-primary bg-primary text-white'
                                                    : 'border-border bg-surface text-ink-muted'
                                            }`}
                                        >
                                            {sec === 'ALL' ? 'Semua' : sec}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {visibleReview.map((item) => (
                                <Card key={item.number}>
                                    <CardContent className="p-5">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <Badge variant="outline" className="font-mono">
                                                    No. {item.number}
                                                </Badge>
                                                <Badge
                                                    variant={
                                                        item.section_type === 'TWK'
                                                            ? 'default'
                                                            : item.section_type === 'TIU'
                                                              ? 'success'
                                                              : 'accent'
                                                    }
                                                >
                                                    {item.section_type}
                                                </Badge>
                                            </div>
                                            <Badge variant={item.points_earned >= 4 ? 'success' : item.points_earned > 0 ? 'gold' : 'destructive'}>
                                                +{item.points_earned} poin
                                            </Badge>
                                        </div>

                                        <p className="mt-3 text-sm leading-relaxed font-medium text-ink">
                                            {item.question_text}
                                        </p>

                                        <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                                            <div className="rounded-lg border border-border bg-canvas p-3">
                                                <span className="font-semibold text-ink-subtle">Pilihan Anda:</span>
                                                <p className="mt-1 text-ink">
                                                    {item.chosen_label
                                                        ? `${item.chosen_label}. ${item.chosen_text}`
                                                        : 'Tidak dijawab (0 poin)'}
                                                </p>
                                            </div>
                                            <div className="rounded-lg border border-emerald/25 bg-emerald-soft/50 p-3">
                                                <span className="font-semibold text-emerald">
                                                    {item.section_type === 'TKP'
                                                        ? `Opsi Poin Tertinggi (+${item.best_weight}):`
                                                        : 'Kunci Jawaban (+5):'}
                                                </span>
                                                <p className="mt-1 text-ink">
                                                    {item.best_label}. {item.best_text}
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
                </>
            )}
        </StudentLayout>
    );
}
