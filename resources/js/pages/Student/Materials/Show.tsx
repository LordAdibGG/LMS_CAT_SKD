import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    CalendarPlus,
    CheckCircle2,
    ClipboardList,
    Clock,
    Download,
    ExternalLink,
    FileQuestion,
    FileText,
    Video,
} from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { VideoEmbed } from '@/components/lms/VideoEmbed';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StudentLayout } from '@/layouts/StudentLayout';
import { buildGoogleCalendarUrl } from '@/lib/google-links';
import type { SharedPageProps } from '@/types';

interface MaterialDetailProps extends SharedPageProps {
    material: {
        id: number;
        title: string;
        summary: string | null;
        content: string;
        category_name: string;
        teacher_name: string;
        estimated_minutes: number;
        meet_url: string | null;
        scheduled_label: string;
        start_iso: string | null;
        end_iso: string | null;
        files: Array<{
            id: number;
            title: string;
            description: string | null;
            source_type: 'upload' | 'google_drive';
            original_name: string | null;
            file_size_kb: number | null;
            external_url: string | null;
        }>;
        videos: Array<{
            id: number;
            title: string;
            description: string | null;
            video_url: string;
            provider: string;
            duration_minutes: number;
        }>;
        assignments: Array<{ id: number; title: string; due_label: string }>;
        quizzes: Array<{
            id: number;
            title: string;
            quiz_type: string;
            questions_count: number;
            duration_minutes: number;
        }>;
    };
    progress: {
        status: string;
        progress_percent: number;
        completed_at: string | null;
    };
}

export default function StudentMaterialShow({ material, progress }: MaterialDetailProps) {
    const [marking, setMarking] = useState(false);
    const isCompleted = progress.status === 'completed';

    const handleMarkComplete = () => {
        setMarking(true);
        router.post(
            route('student.materials.complete', material.id),
            {},
            {
                preserveScroll: true,
                onFinish: () => setMarking(false),
            },
        );
    };

    return (
        <StudentLayout title={material.title}>
            <Head title={material.title} />

            <PageHeader
                title={material.title}
                description={`${material.category_name} • Pengajar: ${material.teacher_name} • Estimasi ${material.estimated_minutes} menit`}
                breadcrumbs={[
                    { label: 'Siswa', href: route('student.dashboard') },
                    { label: 'Materi', href: route('student.materials.index') },
                    { label: 'Detail Materi' },
                ]}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <Button asChild variant="outline">
                            <Link href={route('student.materials.index')}>
                                <ArrowLeft className="size-4" />
                                Kembali
                            </Link>
                        </Button>
                        {isCompleted ? (
                            <Badge variant="success" className="px-3 py-1.5 text-xs">
                                <CheckCircle2 className="size-4" />
                                Materi Selesai ({progress.completed_at})
                            </Badge>
                        ) : (
                            <Button onClick={handleMarkComplete} disabled={marking}>
                                <CheckCircle2 className="size-4" />
                                Tandai Materi Selesai
                            </Button>
                        )}
                    </div>
                }
            />

            <div className="grid gap-6 lg:grid-cols-12">
                {/* Main Reading Column */}
                <div className="space-y-6 lg:col-span-8">
                    {material.meet_url && (
                        <Card className="border-emerald/30 bg-emerald-soft/45">
                            <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald">
                                        Kelas Daring Google Meet
                                    </p>
                                    <p className="mt-1 font-display text-sm font-bold text-primary">
                                        Sesi Bimbingan Langsung Bersama {material.teacher_name}
                                    </p>
                                    {material.scheduled_label && (
                                        <p className="mt-0.5 font-mono text-xs text-ink-muted">
                                            Jadwal: {material.scheduled_label}
                                        </p>
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <Button asChild size="sm">
                                        <a href={material.meet_url} target="_blank" rel="noopener noreferrer">
                                            <Video className="size-3.5" />
                                            Gabung Meet
                                            <ExternalLink className="size-3" />
                                        </a>
                                    </Button>
                                    {material.start_iso && material.end_iso && (
                                        <Button asChild size="sm" variant="outline">
                                            <a
                                                href={buildGoogleCalendarUrl({
                                                    title: `Kelas CPNS: ${material.title}`,
                                                    description: `Tautan Google Meet: ${material.meet_url}`,
                                                    startIso: material.start_iso,
                                                    endIso: material.end_iso,
                                                    location: material.meet_url,
                                                })}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                <CalendarPlus className="size-3.5" />
                                                Calendar
                                            </a>
                                        </Button>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    <Card>
                        <CardHeader>
                            <CardTitle>Uraian Materi Pembelajaran</CardTitle>
                            {material.summary && <CardDescription>{material.summary}</CardDescription>}
                        </CardHeader>
                        <CardContent>
                            <article className="space-y-4 text-sm leading-7 whitespace-pre-line text-ink sm:text-[15px]">
                                {material.content}
                            </article>
                        </CardContent>
                    </Card>

                    {material.videos.length > 0 && (
                        <div className="space-y-4">
                            <h2 className="font-display text-lg font-bold text-primary">Video Pembelajaran Terkait</h2>
                            {material.videos.map((v) => (
                                <Card key={v.id}>
                                    <CardHeader className="pb-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <CardTitle className="text-base">{v.title}</CardTitle>
                                            <span className="inline-flex items-center gap-1 font-mono text-xs text-ink-subtle">
                                                <Clock className="size-3.5" />
                                                {v.duration_minutes} mnt
                                            </span>
                                        </div>
                                        {v.description && <CardDescription>{v.description}</CardDescription>}
                                    </CardHeader>
                                    <CardContent>
                                        <VideoEmbed url={v.video_url} title={v.title} />
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </div>

                {/* Right Resources Sidebar */}
                <div className="space-y-5 lg:col-span-4">
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <FileText className="size-4 text-primary" />
                                Modul PDF & Referensi
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2.5">
                            {material.files.length === 0 ? (
                                <p className="text-xs text-ink-muted">Tidak ada modul PDF lampiran pada materi ini.</p>
                            ) : (
                                material.files.map((f) => (
                                    <div
                                        key={f.id}
                                        className="rounded-xl border border-border bg-canvas p-3.5 text-xs"
                                    >
                                        <p className="font-semibold text-ink">{f.title}</p>
                                        {f.description && <p className="mt-1 text-ink-muted">{f.description}</p>}
                                        <Button asChild size="sm" variant="outline" className="mt-2.5 w-full">
                                            <a
                                                href={route('student.modules.download', f.id)}
                                                target={f.source_type === 'google_drive' ? '_blank' : undefined}
                                                rel="noopener noreferrer"
                                            >
                                                {f.source_type === 'google_drive' ? (
                                                    <>
                                                        Buka Google Drive
                                                        <ExternalLink className="size-3.5" />
                                                    </>
                                                ) : (
                                                    <>
                                                        <Download className="size-3.5" />
                                                        Unduh PDF {f.file_size_kb ? `(${f.file_size_kb} KB)` : ''}
                                                    </>
                                                )}
                                            </a>
                                        </Button>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>

                    {material.assignments.length > 0 && (
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <ClipboardList className="size-4 text-gold" />
                                    Tugas Terkait
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2.5">
                                {material.assignments.map((a) => (
                                    <Link
                                        key={a.id}
                                        href={route('student.assignments.show', a.id)}
                                        className="block rounded-xl border border-border bg-canvas p-3.5 transition-colors hover:border-primary/40"
                                    >
                                        <p className="text-sm font-semibold text-primary">{a.title}</p>
                                        <p className="mt-1 font-mono text-[11px] text-ink-subtle">
                                            Tenggat: {a.due_label}
                                        </p>
                                    </Link>
                                ))}
                            </CardContent>
                        </Card>
                    )}

                    {material.quizzes.length > 0 && (
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <FileQuestion className="size-4 text-emerald" />
                                    Kuis & Latihan Terkait
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2.5">
                                {material.quizzes.map((q) => (
                                    <div key={q.id} className="rounded-xl border border-border bg-canvas p-3.5">
                                        <p className="text-sm font-semibold text-ink">{q.title}</p>
                                        <p className="mt-1 font-mono text-[11px] text-ink-subtle">
                                            {q.questions_count} soal • {q.duration_minutes} menit
                                        </p>
                                        <Button
                                            size="sm"
                                            className="mt-2.5 w-full"
                                            onClick={() => router.post(route('student.quizzes.start', q.id))}
                                        >
                                            Kerjakan Sekarang
                                        </Button>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>
        </StudentLayout>
    );
}
