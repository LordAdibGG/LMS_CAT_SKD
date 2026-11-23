import { router, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    Database,
    Edit3,
    Loader2,
    Plus,
    Power,
    Search,
    ShieldAlert,
    Trash2,
    UserCheck,
} from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { Pagination, type PaginationLink } from '@/components/common/Pagination';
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
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

export type SectionType = 'TWK' | 'TIU' | 'TKP';

export interface QuestionOptionItem {
    id?: number;
    label: 'A' | 'B' | 'C' | 'D' | 'E';
    option_text: string;
    is_correct: boolean;
    score_weight: number;
}

export interface QuestionItem {
    id: number;
    question_category_id: number;
    category_code: string | null;
    category_name: string | null;
    section_type: SectionType;
    question_text: string;
    explanation: string | null;
    difficulty: 'easy' | 'medium' | 'hard';
    is_active: boolean;
    creator_id: number;
    creator_name: string;
    creator_role: string;
    creator_role_label: string;
    created_at_label: string;
    options: QuestionOptionItem[];
}

export interface QuestionCategoryOpt {
    id: number;
    code: string;
    name: string;
    section_type: SectionType;
}

export interface QuestionCreatorOpt {
    id: number;
    name: string;
    role: string;
    role_label: string;
}

export interface QuestionBankProps {
    mode: 'admin' | 'teacher';
    questions: {
        data: QuestionItem[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
    categories: QuestionCategoryOpt[];
    creators?: QuestionCreatorOpt[];
    summary: {
        total: number;
        TWK: number;
        TIU: number;
        TKP: number;
        teacherContributed?: number;
        platformActiveTotal?: number;
    };
    filters: {
        search: string;
        section: string;
        category_id: string;
        difficulty: string;
        creator: string;
    };
    routeNames: {
        index: string;
        store: string;
        update: string;
        destroy: string;
        toggleActive?: string;
    };
}

const LABELS: Array<'A' | 'B' | 'C' | 'D' | 'E'> = ['A', 'B', 'C', 'D', 'E'];

function buildDefaultOptions(section: SectionType): QuestionOptionItem[] {
    return LABELS.map((label, idx) => ({
        label,
        option_text: '',
        is_correct: section !== 'TKP' && idx === 0,
        score_weight: section === 'TKP' ? 5 - idx : idx === 0 ? 5 : 0,
    }));
}

export function QuestionBankManager({
    mode,
    questions,
    categories,
    creators = [],
    summary,
    filters,
    routeNames,
}: QuestionBankProps) {
    const isAdmin = mode === 'admin';
    const [search, setSearch] = useState(filters.search);
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<QuestionItem | null>(null);
    const [deleting, setDeleting] = useState<QuestionItem | null>(null);

    const form = useForm({
        section_type: 'TWK' as SectionType,
        question_category_id: String(categories.find((c) => c.section_type === 'TWK')?.id ?? ''),
        question_text: '',
        explanation: '',
        difficulty: 'medium' as 'easy' | 'medium' | 'hard',
        is_active: true,
        correct_label: 'A' as 'A' | 'B' | 'C' | 'D' | 'E',
        options: buildDefaultOptions('TWK'),
    });

    const filteredModalCategories = useMemo(
        () => categories.filter((c) => c.section_type === form.data.section_type),
        [categories, form.data.section_type],
    );

    const applyFilters = (next: Partial<typeof filters>) => {
        const payload: Record<string, string> = {
            search: next.search ?? search,
            section: next.section ?? filters.section,
            category_id: next.category_id ?? filters.category_id,
            difficulty: next.difficulty ?? filters.difficulty,
        };
        if (isAdmin) {
            payload.creator = next.creator ?? filters.creator;
        }
        router.get(route(routeNames.index), payload, { preserveState: true, replace: true });
    };

    const openCreate = (section: SectionType = 'TWK') => {
        setEditing(null);
        form.clearErrors();
        const firstCat = categories.find((c) => c.section_type === section);
        form.setData({
            section_type: section,
            question_category_id: firstCat ? String(firstCat.id) : '',
            question_text: '',
            explanation: '',
            difficulty: 'medium',
            is_active: true,
            correct_label: 'A',
            options: buildDefaultOptions(section),
        });
        setModalOpen(true);
    };

    const openEdit = (q: QuestionItem) => {
        setEditing(q);
        form.clearErrors();
        const correctOpt = q.options.find((o) => o.is_correct)?.label ?? 'A';
        form.setData({
            section_type: q.section_type,
            question_category_id: String(q.question_category_id),
            question_text: q.question_text,
            explanation: q.explanation ?? '',
            difficulty: q.difficulty,
            is_active: q.is_active,
            correct_label: correctOpt,
            options: LABELS.map((label, idx) => {
                const existing = q.options.find((o) => o.label === label);
                return (
                    existing ?? {
                        label,
                        option_text: '',
                        is_correct: false,
                        score_weight: q.section_type === 'TKP' ? 5 - idx : 0,
                    }
                );
            }),
        });
        setModalOpen(true);
    };

    const handleSectionChange = (section: SectionType) => {
        const firstCat = categories.find((c) => c.section_type === section);
        form.setData((prev) => ({
            ...prev,
            section_type: section,
            question_category_id: firstCat ? String(firstCat.id) : '',
            options: prev.options.map((o, idx) => ({
                ...o,
                score_weight:
                    section === 'TKP'
                        ? o.score_weight >= 1 && o.score_weight <= 5
                            ? o.score_weight
                            : 5 - idx
                        : o.label === prev.correct_label
                          ? 5
                          : 0,
            })),
        }));
    };

    const updateOption = (index: number, patch: Partial<QuestionOptionItem>) => {
        form.setData(
            'options',
            form.data.options.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
        );
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(route(routeNames.update, editing.id), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post(route(routeNames.store), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    };

    const handleToggleActive = (q: QuestionItem) => {
        if (!routeNames.toggleActive) return;
        router.patch(route(routeNames.toggleActive, q.id), {}, { preserveScroll: true });
    };

    return (
        <>
            {/* Top Action Bar & Contextual Notice */}
            <div className="mb-5 flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3.5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-muted">
                    <UserCheck className="mt-0.5 size-4 shrink-0 text-emerald" />
                    {isAdmin ? (
                        <p>
                            <span className="font-semibold text-ink">Pengawasan Bank Soal Aktif:</span> Guru dapat
                            menambahkan soal SKD (TWK/TIU/TKP) secara langsung. Tercatat{' '}
                            <span className="font-mono font-bold text-primary">
                                {summary.teacherContributed ?? 0} soal
                            </span>{' '}
                            berasal dari kontribusi Guru. Anda dapat menonaktifkan, menyunting, atau menghapus soal
                            kapan saja.
                        </p>
                    ) : (
                        <p>
                            <span className="font-semibold text-ink">Kontribusi Bank Soal SKD Resmi:</span> Soal yang
                            Anda tambahkan langsung aktif dan tersedia untuk paket ujian CAT (total bank aktif platform:{' '}
                            <span className="font-mono font-bold text-primary">
                                {summary.platformActiveTotal ?? 0} butir
                            </span>
                            ). Seluruh perubahan diawasi Administrator melalui log aktivitas.
                        </p>
                    )}
                </div>

                <Button
                    className="shrink-0"
                    onClick={() => openCreate(filters.section !== 'all' ? (filters.section as SectionType) : 'TWK')}
                >
                    <Plus className="size-4" />
                    Tambah Soal SKD
                </Button>
            </div>

            {/* Section Summary Strip */}
            <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                    { key: 'all', label: isAdmin ? 'Seluruh Soal' : 'Soal Saya', count: summary.total },
                    { key: 'TWK', label: 'TWK (+5 / 0)', count: summary.TWK },
                    { key: 'TIU', label: 'TIU (+5 / 0)', count: summary.TIU },
                    { key: 'TKP', label: 'TKP (Bobot 1–5)', count: summary.TKP },
                ].map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        onClick={() => applyFilters({ section: item.key, category_id: 'all' })}
                        className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                            filters.section === item.key
                                ? 'border-primary bg-primary text-white'
                                : 'border-border bg-surface text-ink hover:border-primary/35'
                        }`}
                    >
                        <p
                            className={`text-xs font-medium ${
                                filters.section === item.key ? 'text-white/75' : 'text-ink-subtle'
                            }`}
                        >
                            {item.label}
                        </p>
                        <p className="mt-1 tabular-nums-strict font-mono text-xl font-bold">{item.count}</p>
                    </button>
                ))}
            </div>

            {/* Filter Bar */}
            <Card className="mb-5">
                <CardContent className="pt-5">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilters({ search });
                        }}
                        className="flex flex-col gap-3 md:flex-row"
                    >
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari teks pertanyaan soal..."
                                className="pl-9"
                            />
                        </div>
                        <Select value={filters.category_id} onValueChange={(v) => applyFilters({ category_id: v })}>
                            <SelectTrigger className="w-full md:w-52">
                                <SelectValue placeholder="Subkategori" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Subkategori</SelectItem>
                                {categories.map((cat) => (
                                    <SelectItem key={cat.id} value={String(cat.id)}>
                                        {cat.code} — {cat.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select value={filters.difficulty} onValueChange={(v) => applyFilters({ difficulty: v })}>
                            <SelectTrigger className="w-full md:w-36">
                                <SelectValue placeholder="Kesulitan" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Level</SelectItem>
                                <SelectItem value="easy">Mudah</SelectItem>
                                <SelectItem value="medium">Sedang</SelectItem>
                                <SelectItem value="hard">HOTS / Sulit</SelectItem>
                            </SelectContent>
                        </Select>
                        {isAdmin && (
                            <Select value={filters.creator} onValueChange={(v) => applyFilters({ creator: v })}>
                                <SelectTrigger className="w-full md:w-48">
                                    <SelectValue placeholder="Pembuat Soal" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Pembuat</SelectItem>
                                    <SelectItem value="teachers">Semua Guru</SelectItem>
                                    <SelectItem value="admins">Administrator</SelectItem>
                                    {creators.map((c) => (
                                        <SelectItem key={c.id} value={String(c.id)}>
                                            {c.name} ({c.role === 'guru' ? 'Guru' : 'Admin'})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                        <Button type="submit" variant="secondary">
                            Cari
                        </Button>
                    </form>
                </CardContent>
            </Card>

            {/* Questions List */}
            {questions.data.length === 0 ? (
                <EmptyState
                    icon={Database}
                    title={isAdmin ? 'Belum ada soal sesuai filter' : 'Anda belum menambahkan soal SKD'}
                    description={
                        isAdmin
                            ? 'Tambahkan butir soal baru atau ubah kriteria pencarian Anda.'
                            : 'Mulai berkontribusi menambahkan butir soal TWK, TIU, atau TKP (bobot 1–5) ke Bank Soal CAT.'
                    }
                    action={
                        <Button onClick={() => openCreate('TWK')}>
                            <Plus className="size-4" />
                            Tambah Soal Pertama
                        </Button>
                    }
                />
            ) : (
                <div className="space-y-3.5">
                    {questions.data.map((q) => (
                        <Card key={q.id} className={!q.is_active ? 'border-danger/30 bg-danger-soft/20' : undefined}>
                            <CardContent className="p-5">
                                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                                    <div className="space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-mono text-xs font-bold text-ink-subtle">#{q.id}</span>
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
                                            <Badge variant="outline" className="capitalize">
                                                {q.difficulty}
                                            </Badge>
                                            {!q.is_active ? (
                                                <Badge variant="destructive">
                                                    <ShieldAlert className="size-3" />
                                                    Dinonaktifkan Admin
                                                </Badge>
                                            ) : (
                                                <Badge variant="success">Aktif</Badge>
                                            )}
                                        </div>
                                        <p className="text-xs text-ink-subtle">
                                            Pembuat:{' '}
                                            <span className="font-semibold text-ink">{q.creator_name}</span>{' '}
                                            <span className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] uppercase">
                                                {q.creator_role === 'guru' ? 'Guru' : 'Admin'}
                                            </span>{' '}
                                            • <span className="font-mono">{q.created_at_label}</span>
                                        </p>
                                    </div>

                                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                                        {isAdmin && routeNames.toggleActive && (
                                            <Button
                                                size="sm"
                                                variant={q.is_active ? 'outline' : 'default'}
                                                onClick={() => handleToggleActive(q)}
                                                title={
                                                    q.is_active
                                                        ? 'Nonaktifkan soal dari Bank CAT'
                                                        : 'Aktifkan kembali soal ini'
                                                }
                                            >
                                                <Power className="size-3.5" />
                                                {q.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                            </Button>
                                        )}
                                        <Button size="sm" variant="outline" onClick={() => openEdit(q)}>
                                            <Edit3 className="size-3.5" />
                                            Edit
                                        </Button>
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            aria-label={`Hapus soal #${q.id}`}
                                            className="text-danger hover:bg-danger-soft hover:text-danger"
                                            onClick={() => setDeleting(q)}
                                        >
                                            <Trash2 className="size-4" />
                                        </Button>
                                    </div>
                                </div>

                                <p className="mt-3 text-sm leading-relaxed font-medium text-ink">{q.question_text}</p>

                                <div className="mt-3.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                                    {q.options.map((opt) => (
                                        <div
                                            key={opt.label}
                                            className={`rounded-lg border px-3 py-2 text-xs ${
                                                opt.is_correct || (q.section_type === 'TKP' && opt.score_weight === 5)
                                                    ? 'border-emerald/35 bg-emerald-soft/60 text-ink'
                                                    : 'border-border bg-canvas text-ink-muted'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between font-mono font-bold">
                                                <span>Opsi {opt.label}</span>
                                                <span className="inline-flex items-center gap-1 text-[11px] text-primary">
                                                    {opt.is_correct && <CheckCircle2 className="size-3 text-emerald" />}
                                                    +{opt.score_weight}
                                                </span>
                                            </div>
                                            <p className="mt-1 line-clamp-2 leading-snug">{opt.option_text}</p>
                                        </div>
                                    ))}
                                </div>

                                {q.explanation && (
                                    <p className="mt-3 rounded-lg bg-canvas px-3 py-2 text-xs leading-relaxed text-ink-muted">
                                        <span className="font-semibold text-ink">Pembahasan:</span> {q.explanation}
                                    </p>
                                )}
                            </CardContent>
                        </Card>
                    ))}

                    <Pagination
                        links={questions.links}
                        from={questions.from}
                        to={questions.to}
                        total={questions.total}
                    />
                </div>
            )}

            {/* Create/Edit Question Modal */}
            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>
                            {editing ? `Edit Soal SKD #${editing.id}` : 'Tambah Soal Bank CAT SKD'}
                        </DialogTitle>
                        <DialogDescription>
                            TWK & TIU menggunakan 1 kunci jawaban benar (+5 poin). TKP menggunakan bobot nilai 1–5 pada
                            masing-masing opsi A–E.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <Label>Subtes CAT</Label>
                                <Select
                                    value={form.data.section_type}
                                    onValueChange={(v) => handleSectionChange(v as SectionType)}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="TWK">TWK</SelectItem>
                                        <SelectItem value="TIU">TIU</SelectItem>
                                        <SelectItem value="TKP">TKP</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-1.5">
                                <Label>Subkategori</Label>
                                <Select
                                    value={form.data.question_category_id}
                                    onValueChange={(v) => form.setData('question_category_id', v)}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Pilih subkategori" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {filteredModalCategories.map((c) => (
                                            <SelectItem key={c.id} value={String(c.id)}>
                                                {c.code} — {c.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {form.errors.question_category_id && (
                                    <p className="text-xs text-danger">{form.errors.question_category_id}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label>Tingkat Kesulitan</Label>
                                <Select
                                    value={form.data.difficulty}
                                    onValueChange={(v) => form.setData('difficulty', v as 'easy' | 'medium' | 'hard')}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="easy">Mudah</SelectItem>
                                        <SelectItem value="medium">Sedang</SelectItem>
                                        <SelectItem value="hard">HOTS / Sulit</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="q-text">Teks Pertanyaan</Label>
                            <Textarea
                                id="q-text"
                                rows={3}
                                value={form.data.question_text}
                                error={Boolean(form.errors.question_text)}
                                onChange={(e) => form.setData('question_text', e.target.value)}
                                required
                            />
                            {form.errors.question_text && (
                                <p className="text-xs text-danger">{form.errors.question_text}</p>
                            )}
                        </div>

                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                                <Label>Pilihan Jawaban A–E</Label>
                                <span className="text-xs font-medium text-ink-muted">
                                    {form.data.section_type === 'TKP'
                                        ? 'Atur bobot 1–5 per opsi'
                                        : 'Pilih satu kunci jawaban benar (+5)'}
                                </span>
                            </div>

                            {form.data.options.map((opt, idx) => (
                                <div key={opt.label} className="flex items-start gap-2.5">
                                    {form.data.section_type === 'TKP' ? (
                                        <div className="w-20 shrink-0">
                                            <Select
                                                value={String(opt.score_weight || 1)}
                                                onValueChange={(val) =>
                                                    updateOption(idx, { score_weight: Number(val) })
                                                }
                                            >
                                                <SelectTrigger className="h-10.5 font-mono text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {[5, 4, 3, 2, 1].map((w) => (
                                                        <SelectItem key={w} value={String(w)}>
                                                            {opt.label}: {w}pt
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => form.setData('correct_label', opt.label)}
                                            className={`flex h-10.5 w-11 shrink-0 items-center justify-center rounded-lg border font-mono text-sm font-bold transition-colors ${
                                                form.data.correct_label === opt.label
                                                    ? 'border-emerald bg-emerald text-white'
                                                    : 'border-border-strong bg-canvas text-ink-muted hover:border-primary'
                                            }`}
                                            title={`Jadikan ${opt.label} sebagai kunci jawaban`}
                                        >
                                            {opt.label}
                                        </button>
                                    )}

                                    <Input
                                        value={opt.option_text}
                                        placeholder={`Teks pilihan ${opt.label}`}
                                        onChange={(e) => updateOption(idx, { option_text: e.target.value })}
                                        required
                                    />
                                </div>
                            ))}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="q-exp">Pembahasan Soal (opsional)</Label>
                            <Textarea
                                id="q-exp"
                                rows={2}
                                value={form.data.explanation}
                                onChange={(e) => form.setData('explanation', e.target.value)}
                            />
                        </div>

                        {isAdmin && (
                            <div className="flex items-center justify-between rounded-xl border border-border bg-canvas px-4 py-3">
                                <Label>Soal Aktif untuk Paket CAT</Label>
                                <Switch
                                    checked={form.data.is_active}
                                    onCheckedChange={(v) => form.setData('is_active', v)}
                                />
                            </div>
                        )}

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing && <Loader2 className="size-4 animate-spin" />}
                                {editing ? 'Simpan Perubahan' : 'Simpan Soal'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={Boolean(deleting)}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="Hapus Soal dari Bank CAT?"
                description={`Soal #${deleting?.id} (${deleting?.section_type}) akan dihapus (soft delete) dan tercatat di log aktivitas.`}
                confirmLabel="Hapus Soal"
                destructive
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(route(routeNames.destroy, deleting.id), {
                        preserveScroll: true,
                        onFinish: () => setDeleting(null),
                    });
                }}
            />
        </>
    );
}
