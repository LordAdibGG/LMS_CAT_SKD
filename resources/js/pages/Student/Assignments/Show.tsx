import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Clock, Download, ExternalLink, Loader2, Send, Upload } from 'lucide-react';
import type { FormEvent } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { StudentLayout } from '@/layouts/StudentLayout';
import type { SharedPageProps } from '@/types';

interface AssignmentShowProps extends SharedPageProps {
    assignment: {
        id: number;
        title: string;
        description: string;
        category_name: string;
        teacher_name: string;
        material_id: number | null;
        material_title: string | null;
        has_attachment: boolean;
        attachment_name: string | null;
        google_form_url: string | null;
        due_label: string;
        is_overdue: boolean;
        max_score: number;
    };
    submission: {
        id: number;
        answer_text: string;
        original_name: string | null;
        submitted_at: string;
        status: string;
        status_label: string;
        score: number | null;
        feedback: string | null;
        graded_at: string | null;
        can_edit: boolean;
    } | null;
}

export default function StudentAssignmentShow({ assignment, submission }: AssignmentShowProps) {
    const form = useForm({
        answer_text: submission?.answer_text ?? '',
        file: null as File | null,
    });

    const canEdit = submission ? submission.can_edit : true;

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        router.post(route('student.assignments.submit', assignment.id), form.data, {
            forceFormData: true,
            preserveScroll: true,
            onError: (errors) => form.setError(errors as never),
        });
    };

    return (
        <StudentLayout title={assignment.title}>
            <Head title={assignment.title} />

            <PageHeader
                title={assignment.title}
                description={`${assignment.category_name} • Pengajar: ${assignment.teacher_name}`}
                breadcrumbs={[
                    { label: 'Siswa', href: route('student.dashboard') },
                    { label: 'Tugas', href: route('student.assignments.index') },
                    { label: 'Detail' },
                ]}
                actions={
                    <Button asChild variant="outline">
                        <Link href={route('student.assignments.index')}>
                            <ArrowLeft className="size-4" />
                            Kembali
                        </Link>
                    </Button>
                }
            />

            <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-6 lg:col-span-7">
                    <Card>
                        <CardHeader>
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge variant={assignment.is_overdue ? 'destructive' : 'gold'}>
                                    <Clock className="size-3" />
                                    Tenggat: {assignment.due_label}
                                </Badge>
                                <Badge variant="secondary">Skor Maks: {assignment.max_score}</Badge>
                            </div>
                            <CardTitle className="pt-1">Instruksi Tugas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <p className="text-sm leading-7 whitespace-pre-line text-ink">{assignment.description}</p>

                            <div className="flex flex-wrap gap-2">
                                {assignment.has_attachment && (
                                    <Button asChild size="sm" variant="outline">
                                        <a href={route('student.assignments.attachment', assignment.id)}>
                                            <Download className="size-3.5" />
                                            Unduh Lampiran ({assignment.attachment_name || 'File'})
                                        </a>
                                    </Button>
                                )}
                                {assignment.google_form_url && (
                                    <Button asChild size="sm" variant="outline">
                                        <a href={assignment.google_form_url} target="_blank" rel="noopener noreferrer">
                                            Buka Google Forms
                                            <ExternalLink className="size-3.5" />
                                        </a>
                                    </Button>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Grading Result Card */}
                    {submission && submission.score !== null && (
                        <Card className="border-emerald/30 bg-emerald-soft/40">
                            <CardHeader className="pb-2">
                                <div className="flex items-center justify-between">
                                    <CardTitle className="flex items-center gap-2 text-emerald">
                                        <CheckCircle2 className="size-5" />
                                        Hasil Penilaian Guru
                                    </CardTitle>
                                    <span className="tabular-nums-strict font-mono text-2xl font-extrabold text-primary">
                                        {submission.score} / {assignment.max_score}
                                    </span>
                                </div>
                                <CardDescription>Dinilai pada {submission.graded_at}</CardDescription>
                            </CardHeader>
                            {submission.feedback && (
                                <CardContent>
                                    <p className="rounded-xl border border-emerald/20 bg-surface p-3.5 text-sm leading-relaxed text-ink">
                                        {submission.feedback}
                                    </p>
                                </CardContent>
                            )}
                        </Card>
                    )}
                </div>

                {/* Submission Form */}
                <div className="lg:col-span-5">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between gap-2">
                                <CardTitle>Pengumpulan Jawaban</CardTitle>
                                {submission && (
                                    <Badge variant={submission.status === 'graded' ? 'success' : 'default'}>
                                        {submission.status_label}
                                    </Badge>
                                )}
                            </div>
                            <CardDescription>
                                {submission
                                    ? `Terakhir dikumpulkan pada ${submission.submitted_at}`
                                    : 'Tuliskan jawaban Anda atau unggah dokumen PDF/DOCX.'}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="sub-text">Teks Jawaban</Label>
                                    <Textarea
                                        id="sub-text"
                                        rows={7}
                                        placeholder="Tuliskan analisis atau jawaban lengkap Anda di sini..."
                                        value={form.data.answer_text}
                                        disabled={!canEdit}
                                        error={Boolean(form.errors.answer_text)}
                                        onChange={(e) => form.setData('answer_text', e.target.value)}
                                    />
                                    {form.errors.answer_text && (
                                        <p className="text-xs text-danger">{form.errors.answer_text}</p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="sub-file" className="inline-flex items-center gap-1.5">
                                        <Upload className="size-3.5" />
                                        Unggah Lampiran (PDF/DOCX/JPG/PNG, maks. 10 MB)
                                    </Label>
                                    <Input
                                        id="sub-file"
                                        type="file"
                                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                        disabled={!canEdit}
                                        onChange={(e) => form.setData('file', e.target.files?.[0] ?? null)}
                                    />
                                    {submission?.original_name && (
                                        <p className="text-xs text-ink-muted">
                                            File tersimpan: <span className="font-medium">{submission.original_name}</span>
                                        </p>
                                    )}
                                    {form.errors.file && <p className="text-xs text-danger">{form.errors.file}</p>}
                                </div>

                                {canEdit ? (
                                    <Button type="submit" size="lg" className="w-full" disabled={form.processing}>
                                        {form.processing ? (
                                            <Loader2 className="size-4 animate-spin" />
                                        ) : (
                                            <Send className="size-4" />
                                        )}
                                        {submission ? 'Perbarui Pengumpulan' : 'Kirim Jawaban Tugas'}
                                    </Button>
                                ) : (
                                    <p className="rounded-xl bg-surface-subtle p-3 text-center text-xs text-ink-muted">
                                        Tugas ini telah final dinilai oleh Guru.
                                    </p>
                                )}
                            </form>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </StudentLayout>
    );
}
