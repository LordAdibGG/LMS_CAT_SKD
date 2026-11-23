import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Edit3, FileQuestion, Loader2, Plus, Trash2, Users } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { TeacherLayout } from '@/layouts/TeacherLayout';
import type { SharedPageProps } from '@/types';

const LABELS: Array<'A' | 'B' | 'C' | 'D' | 'E'> = ['A', 'B', 'C', 'D', 'E'];

interface QuizQuestionItem {
    id: number;
    question_text: string;
    explanation: string;
    points: number;
    sort_order: number;
    options: Array<{
        id: number;
        label: 'A' | 'B' | 'C' | 'D' | 'E';
        option_text: string;
        is_correct: boolean;
    }>;
}

interface AttemptRow {
    id: number;
    student_name: string;
    student_email: string;
    status: string;
    score: number;
    total_correct: number;
    total_questions: number;
    passed: boolean;
    submitted_at: string;
}

interface QuizManageProps extends SharedPageProps {
    quiz: {
        id: number;
        title: string;
        quiz_type: string;
        category_name: string;
        duration_minutes: number;
        passing_score: number;
        show_explanation: boolean;
        google_form_url: string | null;
    };
    questions: QuizQuestionItem[];
    attempts: AttemptRow[];
}

export default function TeacherQuizManage({ quiz, questions, attempts }: QuizManageProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<QuizQuestionItem | null>(null);
    const [deleting, setDeleting] = useState<QuizQuestionItem | null>(null);

    const form = useForm({
        question_text: '',
        explanation: '',
        points: 20,
        correct_label: 'A' as 'A' | 'B' | 'C' | 'D' | 'E',
        options: LABELS.map((label) => ({ label, option_text: '' })),
    });

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            question_text: '',
            explanation: '',
            points: 20,
            correct_label: 'A',
            options: LABELS.map((label) => ({ label, option_text: '' })),
        });
        setModalOpen(true);
    };

    const openEdit = (q: QuizQuestionItem) => {
        setEditing(q);
        form.clearErrors();
        const correct = q.options.find((o) => o.is_correct)?.label ?? 'A';
        form.setData({
            question_text: q.question_text,
            explanation: q.explanation,
            points: q.points,
            correct_label: correct,
            options: LABELS.map((label) => ({
                label,
                option_text: q.options.find((o) => o.label === label)?.option_text ?? '',
            })),
        });
        setModalOpen(true);
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(route('teacher.quizzes.questions.update', [quiz.id, editing.id]), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post(route('teacher.quizzes.questions.store', quiz.id), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    };

    return (
        <TeacherLayout title={`Kelola Kuis — ${quiz.title}`}>
            <Head title={`Kelola Kuis — ${quiz.title}`} />

            <PageHeader
                title={quiz.title}
                description={`${quiz.category_name} • ${quiz.duration_minutes} menit • Ketuntasan ${quiz.passing_score}%`}
                breadcrumbs={[
                    { label: 'Guru', href: route('teacher.dashboard') },
                    { label: 'Kuis & Latihan', href: route('teacher.quizzes.index') },
                    { label: 'Kelola Soal & Hasil' },
                ]}
                actions={
                    <div className="flex items-center gap-2">
                        <Button asChild variant="outline">
                            <Link href={route('teacher.quizzes.index')}>
                                <ArrowLeft className="size-4" />
                                Kembali
                            </Link>
                        </Button>
                        <Button onClick={openCreate}>
                            <Plus className="size-4" />
                            Tambah Pertanyaan
                        </Button>
                    </div>
                }
            />

            <Tabs defaultValue="questions">
                <TabsList className="mb-4">
                    <TabsTrigger value="questions">
                        <FileQuestion className="size-3.5" />
                        Daftar Pertanyaan ({questions.length})
                    </TabsTrigger>
                    <TabsTrigger value="attempts">
                        <Users className="size-3.5" />
                        Hasil Siswa ({attempts.length})
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="questions">
                    {questions.length === 0 ? (
                        <EmptyState
                            icon={FileQuestion}
                            title="Belum ada pertanyaan kuis"
                            description="Tambahkan butir soal pilihan ganda lengkap dengan pembahasan untuk siswa."
                            action={
                                <Button onClick={openCreate}>
                                    <Plus className="size-4" />
                                    Tambah Pertanyaan Pertama
                                </Button>
                            }
                        />
                    ) : (
                        <div className="space-y-3.5">
                            {questions.map((q, idx) => (
                                <Card key={q.id}>
                                    <CardContent className="p-5">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-center gap-2">
                                                <Badge variant="default" className="font-mono">
                                                    No. {idx + 1}
                                                </Badge>
                                                <Badge variant="secondary" className="font-mono">
                                                    {q.points} poin
                                                </Badge>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <Button size="sm" variant="outline" onClick={() => openEdit(q)}>
                                                    <Edit3 className="size-3.5" />
                                                    Edit
                                                </Button>
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    className="text-danger hover:bg-danger-soft hover:text-danger"
                                                    onClick={() => setDeleting(q)}
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </div>
                                        </div>

                                        <p className="mt-3 text-sm font-medium text-ink">{q.question_text}</p>

                                        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                                            {q.options.map((o) => (
                                                <div
                                                    key={o.label}
                                                    className={`rounded-lg border p-2.5 text-xs ${
                                                        o.is_correct
                                                            ? 'border-emerald/35 bg-emerald-soft/60 text-ink'
                                                            : 'border-border bg-canvas text-ink-muted'
                                                    }`}
                                                >
                                                    <span className="flex items-center justify-between font-mono font-bold">
                                                        <span>{o.label}</span>
                                                        {o.is_correct && <CheckCircle2 className="size-3.5 text-emerald" />}
                                                    </span>
                                                    <p className="mt-1">{o.option_text}</p>
                                                </div>
                                            ))}
                                        </div>

                                        {q.explanation && (
                                            <div className="mt-3 rounded-lg bg-surface-subtle px-3.5 py-2.5 text-xs text-ink-muted">
                                                <span className="font-semibold text-primary">Pembahasan:</span>{' '}
                                                {q.explanation}
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="attempts">
                    <Card>
                        <CardContent className="pt-5">
                            {attempts.length === 0 ? (
                                <EmptyState
                                    icon={Users}
                                    title="Belum ada siswa yang mengerjakan"
                                    description="Rekap nilai kuis siswa akan muncul otomatis di tab ini."
                                />
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Siswa</TableHead>
                                            <TableHead>Benar</TableHead>
                                            <TableHead>Skor</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Waktu Selesai</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {attempts.map((a) => (
                                            <TableRow key={a.id}>
                                                <TableCell>
                                                    <p className="font-semibold text-ink">{a.student_name}</p>
                                                    <p className="text-xs text-ink-subtle">{a.student_email}</p>
                                                </TableCell>
                                                <TableCell className="tabular-nums-strict font-mono">
                                                    {a.total_correct}/{a.total_questions}
                                                </TableCell>
                                                <TableCell className="tabular-nums-strict font-mono font-bold text-primary">
                                                    {a.score}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant={a.passed ? 'success' : 'secondary'}>
                                                        {a.passed ? 'Tuntas' : 'Belum Tuntas'}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="font-mono text-xs text-ink-subtle">
                                                    {a.submitted_at}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>{editing ? 'Edit Pertanyaan Kuis' : 'Tambah Pertanyaan Kuis'}</DialogTitle>
                        <DialogDescription>Klik huruf opsi A–E untuk menetapkan kunci jawaban benar.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="qq-text">Pertanyaan</Label>
                            <Textarea
                                id="qq-text"
                                rows={3}
                                value={form.data.question_text}
                                onChange={(e) => form.setData('question_text', e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Pilihan Jawaban A–E (klik huruf hijau untuk kunci)</Label>
                            {form.data.options.map((opt, idx) => (
                                <div key={opt.label} className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => form.setData('correct_label', opt.label)}
                                        className={`flex h-10.5 w-11 shrink-0 items-center justify-center rounded-lg border font-mono text-sm font-bold ${
                                            form.data.correct_label === opt.label
                                                ? 'border-emerald bg-emerald text-white'
                                                : 'border-border-strong bg-canvas text-ink-muted'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                    <Input
                                        value={opt.option_text}
                                        placeholder={`Pilihan ${opt.label}`}
                                        onChange={(e) =>
                                            form.setData(
                                                'options',
                                                form.data.options.map((item, i) =>
                                                    i === idx ? { ...item, option_text: e.target.value } : item,
                                                ),
                                            )
                                        }
                                        required
                                    />
                                </div>
                            ))}
                        </div>
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <Label>Bobot Poin</Label>
                                <Input
                                    type="number"
                                    min={1}
                                    value={form.data.points}
                                    onChange={(e) => form.setData('points', Number(e.target.value))}
                                />
                            </div>
                            <div className="space-y-1.5 sm:col-span-2">
                                <Label htmlFor="qq-exp">Pembahasan Jawaban</Label>
                                <Textarea
                                    id="qq-exp"
                                    rows={2}
                                    value={form.data.explanation}
                                    onChange={(e) => form.setData('explanation', e.target.value)}
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing && <Loader2 className="size-4 animate-spin" />}
                                Simpan Pertanyaan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={Boolean(deleting)}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="Hapus Pertanyaan?"
                description="Pertanyaan ini beserta seluruh pilihannya akan dihapus permanen."
                confirmLabel="Hapus"
                destructive
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(route('teacher.quizzes.questions.destroy', [quiz.id, deleting.id]), {
                        preserveScroll: true,
                        onFinish: () => setDeleting(null),
                    });
                }}
            />
        </TeacherLayout>
    );
}
