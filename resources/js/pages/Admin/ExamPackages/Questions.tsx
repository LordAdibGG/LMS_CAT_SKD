import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Loader2, Save, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { AdminLayout } from '@/layouts/AdminLayout';
import type { SharedPageProps } from '@/types';

interface QuestionRow {
    id: number;
    section_type: 'TWK' | 'TIU' | 'TKP';
    category_code: string | null;
    question_text: string;
    difficulty: string;
}

interface PackageQuestionsProps extends SharedPageProps {
    examPackage: {
        id: number;
        code: string;
        title: string;
        twk_count: number;
        tiu_count: number;
        tkp_count: number;
        duration_minutes: number;
    };
    selectedIds: number[];
    availableQuestions: QuestionRow[];
}

export default function AdminExamPackageQuestions({
    examPackage,
    selectedIds,
    availableQuestions,
}: PackageQuestionsProps) {
    const [picked, setPicked] = useState<number[]>(selectedIds);
    const [sectionFilter, setSectionFilter] = useState<'ALL' | 'TWK' | 'TIU' | 'TKP'>('ALL');
    const [search, setSearch] = useState('');
    const [saving, setSaving] = useState(false);

    const counts = useMemo(() => {
        const pickedSet = new Set(picked);
        let twk = 0;
        let tiu = 0;
        let tkp = 0;
        for (const q of availableQuestions) {
            if (!pickedSet.has(q.id)) continue;
            if (q.section_type === 'TWK') twk++;
            else if (q.section_type === 'TIU') tiu++;
            else tkp++;
        }
        return { twk, tiu, tkp, total: picked.length };
    }, [picked, availableQuestions]);

    const visibleQuestions = useMemo(() => {
        const keyword = search.trim().toLowerCase();
        return availableQuestions.filter((q) => {
            if (sectionFilter !== 'ALL' && q.section_type !== sectionFilter) return false;
            if (keyword && !q.question_text.toLowerCase().includes(keyword)) return false;
            return true;
        });
    }, [availableQuestions, sectionFilter, search]);

    const toggle = (id: number) => {
        setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const handleSave = () => {
        setSaving(true);
        router.put(
            route('admin.exam-packages.questions.sync', examPackage.id),
            { question_ids: picked },
            { onFinish: () => setSaving(false) },
        );
    };

    return (
        <AdminLayout title={`Susun Soal — ${examPackage.code}`}>
            <Head title={`Susun Soal ${examPackage.code}`} />

            <PageHeader
                title={`Pilih Soal untuk ${examPackage.code}`}
                description={examPackage.title}
                breadcrumbs={[
                    { label: 'Admin', href: route('admin.dashboard') },
                    { label: 'Paket CAT', href: route('admin.exam-packages.index') },
                    { label: examPackage.code },
                ]}
                actions={
                    <div className="flex items-center gap-2">
                        <Button asChild variant="outline">
                            <Link href={route('admin.exam-packages.index')}>
                                <ArrowLeft className="size-4" />
                                Kembali
                            </Link>
                        </Button>
                        <Button onClick={handleSave} disabled={saving || picked.length === 0}>
                            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                            Simpan ({picked.length} Soal)
                        </Button>
                    </div>
                }
            />

            {/* Quota Monitor */}
            <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-border bg-surface p-3.5">
                    <span className="text-xs text-ink-subtle">Total Dipilih</span>
                    <p className="mt-1 tabular-nums-strict font-mono text-lg font-bold text-primary">
                        {counts.total} / {examPackage.twk_count + examPackage.tiu_count + examPackage.tkp_count}
                    </p>
                </div>
                <div className="rounded-xl border border-border bg-surface p-3.5">
                    <span className="text-xs text-ink-subtle">TWK</span>
                    <p className="mt-1 tabular-nums-strict font-mono text-lg font-bold text-primary">
                        {counts.twk} / {examPackage.twk_count}
                    </p>
                </div>
                <div className="rounded-xl border border-border bg-surface p-3.5">
                    <span className="text-xs text-ink-subtle">TIU</span>
                    <p className="mt-1 tabular-nums-strict font-mono text-lg font-bold text-emerald">
                        {counts.tiu} / {examPackage.tiu_count}
                    </p>
                </div>
                <div className="rounded-xl border border-border bg-surface p-3.5">
                    <span className="text-xs text-ink-subtle">TKP</span>
                    <p className="mt-1 tabular-nums-strict font-mono text-lg font-bold text-accent">
                        {counts.tkp} / {examPackage.tkp_count}
                    </p>
                </div>
            </div>

            <Card>
                <CardContent className="pt-5">
                    <div className="mb-4 flex flex-col gap-3 sm:flex-row">
                        <div className="flex flex-wrap gap-1.5">
                            {(['ALL', 'TWK', 'TIU', 'TKP'] as const).map((sec) => (
                                <button
                                    key={sec}
                                    type="button"
                                    onClick={() => setSectionFilter(sec)}
                                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                                        sectionFilter === sec
                                            ? 'border-primary bg-primary text-white'
                                            : 'border-border bg-canvas text-ink-muted'
                                    }`}
                                >
                                    {sec === 'ALL' ? 'Semua' : sec}
                                </button>
                            ))}
                        </div>
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Saring butir soal..."
                                className="pl-9"
                            />
                        </div>
                    </div>

                    <div className="max-h-[58vh] space-y-2 overflow-y-auto pr-1">
                        {visibleQuestions.map((q) => {
                            const checked = picked.includes(q.id);
                            return (
                                <label
                                    key={q.id}
                                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition-colors ${
                                        checked
                                            ? 'border-primary/40 bg-primary/5'
                                            : 'border-border bg-canvas hover:border-border-strong'
                                    }`}
                                >
                                    <Checkbox
                                        checked={checked}
                                        onCheckedChange={() => toggle(q.id)}
                                        className="mt-0.5"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="font-mono text-xs text-ink-subtle">#{q.id}</span>
                                            <Badge
                                                variant={
                                                    q.section_type === 'TWK'
                                                        ? 'default'
                                                        : q.section_type === 'TIU'
                                                          ? 'success'
                                                          : 'accent'
                                                }
                                            >
                                                {q.section_type}
                                            </Badge>
                                            {q.category_code && <Badge variant="secondary">{q.category_code}</Badge>}
                                        </div>
                                        <p className="mt-1.5 text-ink">{q.question_text}</p>
                                    </div>
                                </label>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>
        </AdminLayout>
    );
}
