import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, ClipboardCheck, Download, Loader2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { TeacherLayout } from '@/layouts/TeacherLayout';
import type { SharedPageProps } from '@/types';

interface SubmissionRow {
    id: number;
    student_name: string;
    student_email: string;
    answer_text: string | null;
    original_name: string | null;
    has_file: boolean;
    submitted_at: string;
    status: string;
    status_label: string;
    score: number | null;
    feedback: string;
    graded_at: string | null;
}

interface SubmissionsProps extends SharedPageProps {
    assignment: {
        id: number;
        title: string;
        description: string;
        due_label: string;
        max_score: number;
    };
    submissions: SubmissionRow[];
}

export default function TeacherAssignmentSubmissions({ assignment, submissions }: SubmissionsProps) {
    const [grading, setGrading] = useState<SubmissionRow | null>(null);

    const form = useForm({
        score: '' as string | number,
        feedback: '',
        status: 'graded' as 'graded' | 'returned',
    });

    const openGrade = (sub: SubmissionRow) => {
        setGrading(sub);
        form.clearErrors();
        form.setData({
            score: sub.score ?? '',
            feedback: sub.feedback ?? '',
            status: 'graded',
        });
    };

    const submitGrade = (e: FormEvent) => {
        e.preventDefault();
        if (!grading) return;
        form.put(route('teacher.assignments.submissions.grade', [assignment.id, grading.id]), {
            preserveScroll: true,
            onSuccess: () => setGrading(null),
        });
    };

    return (
        <TeacherLayout title="Pemeriksaan & Penilaian Tugas">
            <Head title={`Penilaian — ${assignment.title}`} />

            <PageHeader
                title={assignment.title}
                description={`Tenggat: ${assignment.due_label} • Nilai Maksimal: ${assignment.max_score}`}
                breadcrumbs={[
                    { label: 'Guru', href: route('teacher.dashboard') },
                    { label: 'Tugas', href: route('teacher.assignments.index') },
                    { label: 'Penilaian' },
                ]}
                actions={
                    <Button asChild variant="outline">
                        <Link href={route('teacher.assignments.index')}>
                            <ArrowLeft className="size-4" />
                            Kembali ke Daftar Tugas
                        </Link>
                    </Button>
                }
            />

            {submissions.length === 0 ? (
                <EmptyState
                    icon={ClipboardCheck}
                    title="Belum ada pengumpulan siswa"
                    description="Jawaban yang dikirim siswa akan tampil di halaman ini untuk diperiksa dan dinilai."
                />
            ) : (
                <div className="space-y-4">
                    {submissions.map((sub) => (
                        <Card key={sub.id}>
                            <CardContent className="p-5">
                                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="font-display text-base font-bold text-primary">
                                                {sub.student_name}
                                            </h3>
                                            <Badge
                                                variant={
                                                    sub.status === 'graded'
                                                        ? 'success'
                                                        : sub.status === 'late'
                                                          ? 'destructive'
                                                          : 'gold'
                                                }
                                            >
                                                {sub.status_label}
                                            </Badge>
                                            {sub.score !== null && (
                                                <Badge variant="default" className="font-mono">
                                                    Skor: {sub.score} / {assignment.max_score}
                                                </Badge>
                                            )}
                                        </div>
                                        <p className="mt-0.5 text-xs text-ink-subtle">
                                            {sub.student_email} • Dikumpulkan {sub.submitted_at}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        {sub.has_file && (
                                            <Button asChild size="sm" variant="outline">
                                                <a
                                                    href={route('teacher.assignments.submissions.download', [
                                                        assignment.id,
                                                        sub.id,
                                                    ])}
                                                >
                                                    <Download className="size-3.5" />
                                                    {sub.original_name || 'Lampiran'}
                                                </a>
                                            </Button>
                                        )}
                                        <Button size="sm" onClick={() => openGrade(sub)}>
                                            <CheckCircle2 className="size-3.5" />
                                            {sub.score !== null ? 'Ubah Nilai' : 'Beri Nilai'}
                                        </Button>
                                    </div>
                                </div>

                                {sub.answer_text && (
                                    <div className="mt-3 rounded-xl border border-border bg-canvas p-4 text-sm leading-relaxed text-ink">
                                        {sub.answer_text}
                                    </div>
                                )}

                                {sub.feedback && (
                                    <div className="mt-3 rounded-xl border border-emerald/25 bg-emerald-soft/60 px-4 py-3 text-xs text-emerald">
                                        <span className="font-semibold">Feedback Guru:</span> {sub.feedback}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            <Dialog open={Boolean(grading)} onOpenChange={(open) => !open && setGrading(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Penilaian: {grading?.student_name}</DialogTitle>
                        <DialogDescription>
                            Masukkan nilai (0–{assignment.max_score}) serta pembahasan atau umpan balik untuk siswa.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitGrade} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="g-score">Nilai</Label>
                                <Input
                                    id="g-score"
                                    type="number"
                                    step="0.5"
                                    min={0}
                                    max={assignment.max_score}
                                    value={form.data.score}
                                    error={Boolean(form.errors.score)}
                                    onChange={(e) => form.setData('score', e.target.value)}
                                    required
                                />
                                {form.errors.score && <p className="text-xs text-danger">{form.errors.score}</p>}
                            </div>
                            <div className="space-y-1.5">
                                <Label>Status</Label>
                                <Select
                                    value={form.data.status}
                                    onValueChange={(v) => form.setData('status', v as 'graded' | 'returned')}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="graded">Sudah Dinilai</SelectItem>
                                        <SelectItem value="returned">Dikembalikan (Revisi)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="g-feedback">Feedback & Pembahasan Guru</Label>
                            <Textarea
                                id="g-feedback"
                                rows={4}
                                placeholder="Tuliskan apresiasi dan poin perbaikan bagi peserta..."
                                value={form.data.feedback}
                                onChange={(e) => form.setData('feedback', e.target.value)}
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setGrading(null)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing && <Loader2 className="size-4 animate-spin" />}
                                Simpan Penilaian
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </TeacherLayout>
    );
}
