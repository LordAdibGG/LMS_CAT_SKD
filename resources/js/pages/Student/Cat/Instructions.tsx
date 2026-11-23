import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Clock, KeyRound, Loader2, Play, ShieldAlert } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { StudentLayout } from '@/layouts/StudentLayout';
import type { SharedPageProps } from '@/types';

interface InstructionsProps extends SharedPageProps {
    examPackage: {
        id: number;
        code: string;
        title: string;
        description: string | null;
        instructions: string | null;
        duration_minutes: number;
        questions_count: number;
        twk_count: number;
        tiu_count: number;
        tkp_count: number;
        twk_passing_grade: number;
        tiu_passing_grade: number;
        tkp_passing_grade: number;
        show_result_immediately: boolean;
        show_ranking: boolean;
    };
    schedule: {
        id: number;
        title: string;
        requires_token: boolean;
        is_open_now: boolean;
        start_label: string;
        end_label: string;
    } | null;
    activeSessionUuid: string | null;
}

export default function StudentCatInstructions({ examPackage, schedule, activeSessionUuid }: InstructionsProps) {
    const [agreed, setAgreed] = useState(false);

    const form = useForm({
        schedule_id: schedule?.id ?? null,
        access_token: '',
    });

    const handleStart = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('student.cat.start', examPackage.id));
    };

    const formErrors = form.errors as Record<string, string | undefined>;

    return (
        <StudentLayout title="Petunjuk Ujian CAT">
            <Head title={`Petunjuk Ujian — ${examPackage.code}`} />

            <PageHeader
                title={examPackage.title}
                description={schedule ? `Sesi Terjadwal: ${schedule.title}` : `Kode Paket: ${examPackage.code}`}
                breadcrumbs={[
                    { label: 'Siswa', href: route('student.dashboard') },
                    { label: 'CAT CPNS', href: route('student.cat.index') },
                    { label: 'Instruksi Ujian' },
                ]}
                actions={
                    <Button asChild variant="outline">
                        <Link href={route('student.cat.index')}>
                            <ArrowLeft className="size-4" />
                            Kembali
                        </Link>
                    </Button>
                }
            />

            <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-5 lg:col-span-7">
                    <Card>
                        <CardHeader>
                            <CardTitle>Tata Tertib & Petunjuk Pengerjaan CAT</CardTitle>
                            <CardDescription>
                                Baca dengan saksama sebelum memulai timer server (zona waktu Asia/Jakarta).
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm leading-7 text-ink">
                            {examPackage.instructions ? (
                                <p className="whitespace-pre-line">{examPackage.instructions}</p>
                            ) : (
                                <ul className="space-y-2">
                                    <li className="flex items-start gap-2">
                                        <CheckCircle2 className="mt-1 size-4 shrink-0 text-emerald" />
                                        <span>Timer berjalan berdasarkan jam server dan tidak berhenti saat halaman ditutup.</span>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <CheckCircle2 className="mt-1 size-4 shrink-0 text-emerald" />
                                        <span>Setiap pilihan jawaban otomatis tersimpan ke database server secara berkala.</span>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <CheckCircle2 className="mt-1 size-4 shrink-0 text-emerald" />
                                        <span>TWK & TIU: benar +5, salah/kosong 0. TKP: bobot berjenjang 1–5, kosong 0.</span>
                                    </li>
                                </ul>
                            )}

                            <div className="rounded-xl border border-gold/30 bg-gold-soft/60 p-4 text-xs leading-relaxed text-[#8A5D12]">
                                <p className="flex items-center gap-1.5 font-bold">
                                    <ShieldAlert className="size-4" />
                                    Integritas & Keamanan Sistem
                                </p>
                                <p className="mt-1">
                                    Seluruh durasi ujian dan penghitungan nilai dilakukan sepenuhnya di server. Jika
                                    waktu habis, ujian akan terkumpul otomatis.
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="lg:col-span-5">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <Badge variant="default" className="font-mono">
                                    {examPackage.code}
                                </Badge>
                                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-accent">
                                    <Clock className="size-3.5" />
                                    {examPackage.duration_minutes} Menit
                                </span>
                            </div>
                            <CardTitle className="pt-1">Ringkasan Komposisi & Passing Grade</CardTitle>
                        </CardHeader>

                        <CardContent className="space-y-4">
                            <div className="divide-y divide-border rounded-xl border border-border bg-canvas text-sm">
                                <div className="flex items-center justify-between px-4 py-2.5">
                                    <span className="font-medium text-ink-muted">TWK ({examPackage.twk_count} soal)</span>
                                    <span className="font-mono text-xs font-bold text-primary">
                                        PG: {examPackage.twk_passing_grade}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between px-4 py-2.5">
                                    <span className="font-medium text-ink-muted">TIU ({examPackage.tiu_count} soal)</span>
                                    <span className="font-mono text-xs font-bold text-primary">
                                        PG: {examPackage.tiu_passing_grade}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between px-4 py-2.5">
                                    <span className="font-medium text-ink-muted">TKP ({examPackage.tkp_count} soal)</span>
                                    <span className="font-mono text-xs font-bold text-primary">
                                        PG: {examPackage.tkp_passing_grade}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between bg-surface-subtle/70 px-4 py-2.5 font-semibold">
                                    <span>Total Soal Terpasang</span>
                                    <span className="font-mono text-primary">{examPackage.questions_count} Soal</span>
                                </div>
                            </div>

                            {activeSessionUuid ? (
                                <Button asChild size="lg" variant="accent" className="w-full">
                                    <Link href={route('student.cat.exam', activeSessionUuid)}>
                                        <Play className="size-4" />
                                        Lanjutkan Sesi Ujian Berjalan
                                    </Link>
                                </Button>
                            ) : (
                                <form onSubmit={handleStart} className="space-y-4">
                                    {schedule?.requires_token && (
                                        <div className="space-y-1.5">
                                            <Label htmlFor="cat-token" className="inline-flex items-center gap-1.5">
                                                <KeyRound className="size-3.5 text-primary" />
                                                Token Akses Sesi
                                            </Label>
                                            <Input
                                                id="cat-token"
                                                placeholder="Masukkan token dari pengawas"
                                                value={form.data.access_token}
                                                error={Boolean(formErrors.access_token)}
                                                onChange={(e) => form.setData('access_token', e.target.value)}
                                                required
                                            />
                                            {formErrors.access_token && (
                                                <p className="text-xs font-medium text-danger">
                                                    {formErrors.access_token}
                                                </p>
                                            )}
                                        </div>
                                    )}

                                    {(formErrors.schedule || formErrors.package) && (
                                        <p className="rounded-lg border border-danger/25 bg-danger-soft px-3 py-2 text-xs font-medium text-danger">
                                            {formErrors.schedule || formErrors.package}
                                        </p>
                                    )}

                                    <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-ink-muted">
                                        <Checkbox
                                            checked={agreed}
                                            onCheckedChange={(v) => setAgreed(v === true)}
                                            className="mt-0.5"
                                        />
                                        <span>
                                            Saya telah membaca seluruh petunjuk ujian dan siap memulai simulasi CAT
                                            dengan durasi {examPackage.duration_minutes} menit.
                                        </span>
                                    </label>

                                    <Button
                                        type="submit"
                                        size="lg"
                                        className="w-full"
                                        disabled={!agreed || form.processing}
                                    >
                                        {form.processing ? (
                                            <>
                                                <Loader2 className="size-4 animate-spin" />
                                                Menyiapkan Lembar Ujian...
                                            </>
                                        ) : (
                                            <>
                                                <Play className="size-4" />
                                                Mulai Ujian CAT Sekarang
                                            </>
                                        )}
                                    </Button>
                                </form>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </StudentLayout>
    );
}
