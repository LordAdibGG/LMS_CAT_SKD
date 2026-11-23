import { Head, Link } from '@inertiajs/react';
import { ArrowRight, CheckCircle2, ClipboardList, Clock } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination, type PaginationLink } from '@/components/common/Pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StudentLayout } from '@/layouts/StudentLayout';
import type { SharedPageProps } from '@/types';

interface AssignmentCard {
    id: number;
    title: string;
    category_name: string;
    teacher_name: string;
    due_label: string;
    is_overdue: boolean;
    max_score: number;
    submission_status: string;
    submission_label: string;
    score: number | null;
}

interface StudentAssignmentsProps extends SharedPageProps {
    assignments: {
        data: AssignmentCard[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
}

export default function StudentAssignmentsIndex({ assignments }: StudentAssignmentsProps) {
    return (
        <StudentLayout title="Tugas Pembelajaran">
            <Head title="Daftar Tugas" />

            <PageHeader
                title="Daftar Tugas Pembelajaran"
                description="Kerjakan dan kumpulkan tugas sebelum tenggat waktu, lalu pantau nilai serta feedback dari Guru."
                breadcrumbs={[{ label: 'Siswa', href: route('student.dashboard') }, { label: 'Tugas' }]}
            />

            {assignments.data.length === 0 ? (
                <EmptyState
                    icon={ClipboardList}
                    title="Belum ada tugas aktif"
                    description="Tugas yang dipublikasikan oleh Guru pembimbing Anda akan muncul di sini."
                />
            ) : (
                <div className="space-y-3.5">
                    {assignments.data.map((a) => (
                        <Card key={a.id}>
                            <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                                <div className="min-w-0 space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Badge variant="secondary">{a.category_name}</Badge>
                                        <Badge
                                            variant={
                                                a.submission_status === 'graded'
                                                    ? 'success'
                                                    : a.submission_status === 'submitted'
                                                      ? 'default'
                                                      : a.submission_status === 'late' || a.is_overdue
                                                        ? 'destructive'
                                                        : 'gold'
                                            }
                                        >
                                            {a.submission_status === 'graded' && <CheckCircle2 className="size-3" />}
                                            {a.submission_label}
                                        </Badge>
                                        {a.score !== null && (
                                            <Badge variant="success" className="font-mono">
                                                Nilai: {a.score} / {a.max_score}
                                            </Badge>
                                        )}
                                    </div>
                                    <h3 className="font-display text-base font-bold text-primary">{a.title}</h3>
                                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-subtle">
                                        <span>Pengajar: {a.teacher_name}</span>
                                        <span className="inline-flex items-center gap-1 font-mono">
                                            <Clock className="size-3.5" />
                                            Tenggat: {a.due_label}
                                        </span>
                                    </div>
                                </div>

                                <Button asChild size="sm" className="shrink-0">
                                    <Link href={route('student.assignments.show', a.id)}>
                                        {a.submission_status === 'pending' ? 'Kerjakan Tugas' : 'Lihat Detail'}
                                        <ArrowRight className="size-3.5" />
                                    </Link>
                                </Button>
                            </CardContent>
                        </Card>
                    ))}

                    <Pagination
                        links={assignments.links}
                        from={assignments.from}
                        to={assignments.to}
                        total={assignments.total}
                    />
                </div>
            )}
        </StudentLayout>
    );
}
