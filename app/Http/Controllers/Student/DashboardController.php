<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\Assignment;
use App\Models\ExamResult;
use App\Models\ExamSchedule;
use App\Models\LearningMaterial;
use App\Models\LearningProgress;
use App\Models\QuizAttempt;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $student = $request->user();
        $student->loadMissing('profile');

        $publishedMaterials = LearningMaterial::query()
            ->with('category:id,name')
            ->where('status', 'published')
            ->orderBy('sort_order')
            ->get();

        $progressByMaterial = LearningProgress::query()
            ->where('student_id', $student->id)
            ->get()
            ->keyBy('material_id');

        $completedCount = $progressByMaterial->where('status', 'completed')->count();
        $totalPublished = $publishedMaterials->count();

        $recommendations = $publishedMaterials
            ->filter(fn (LearningMaterial $m) => ($progressByMaterial[$m->id]->status ?? null) !== 'completed')
            ->take(4)
            ->map(fn (LearningMaterial $m) => [
                'id' => $m->id,
                'title' => $m->title,
                'category' => $m->category?->name ?? 'Umum',
                'estimatedMinutes' => $m->estimated_minutes,
                'status' => $progressByMaterial[$m->id]->status ?? 'not_started',
                'progressPercent' => $progressByMaterial[$m->id]->progress_percent ?? 0,
                'meetUrl' => $m->meet_url,
            ])
            ->values();

        $pendingAssignmentsQuery = Assignment::query()
            ->where('is_published', true)
            ->whereDoesntHave('submissions', fn ($q) => $q->where('student_id', $student->id));

        $pendingAssignmentsCount = (clone $pendingAssignmentsQuery)->count();

        $pendingAssignments = $pendingAssignmentsQuery
            ->orderBy('due_at')
            ->limit(4)
            ->get()
            ->map(fn (Assignment $a) => [
                'id' => $a->id,
                'title' => $a->title,
                'dueAt' => $a->due_at?->format('d M Y, H:i').' WIB',
                'maxScore' => $a->max_score,
            ]);

        $upcomingSchedulesQuery = ExamSchedule::query()
            ->whereIn('status', ['scheduled', 'ongoing'])
            ->where('end_at', '>=', now());

        $upcomingSchedulesCount = (clone $upcomingSchedulesQuery)->count();

        $upcomingSchedules = $upcomingSchedulesQuery
            ->with('package:id,code,title,duration_minutes,twk_count,tiu_count,tkp_count,twk_passing_grade,tiu_passing_grade,tkp_passing_grade')
            ->orderBy('start_at')
            ->limit(4)
            ->get()
            ->map(fn (ExamSchedule $s) => [
                'id' => $s->id,
                'packageId' => $s->exam_package_id,
                'title' => $s->title,
                'packageTitle' => $s->package?->title ?? '-',
                'packageCode' => $s->package?->code ?? '-',
                'durationMinutes' => $s->package?->duration_minutes ?? 100,
                'totalQuestions' => ($s->package?->twk_count ?? 0) + ($s->package?->tiu_count ?? 0) + ($s->package?->tkp_count ?? 0),
                'status' => $s->status,
                'startLabel' => $s->start_at?->format('d M Y, H:i').' WIB',
                'endLabel' => $s->end_at?->format('d M Y, H:i').' WIB',
                'startIso' => $s->start_at?->toIso8601String(),
                'endIso' => $s->end_at?->toIso8601String(),
                'meetUrl' => $s->meet_url,
            ]);

        $latestResult = ExamResult::query()
            ->with([
                'package:id,title,twk_passing_grade,tiu_passing_grade,tkp_passing_grade',
                'session:id,uuid',
            ])
            ->where('student_id', $student->id)
            ->latest('calculated_at')
            ->first();

        $bestScore = (int) (ExamResult::query()->where('student_id', $student->id)->max('total_score') ?? 0);

        $scoreComparison = [
            [
                'subtes' => 'TWK',
                'skor' => $latestResult?->twk_score ?? 0,
                'passingGrade' => $latestResult?->package?->twk_passing_grade ?? 65,
                'maksimal' => 175,
            ],
            [
                'subtes' => 'TIU',
                'skor' => $latestResult?->tiu_score ?? 0,
                'passingGrade' => $latestResult?->package?->tiu_passing_grade ?? 80,
                'maksimal' => 175,
            ],
            [
                'subtes' => 'TKP',
                'skor' => $latestResult?->tkp_score ?? 0,
                'passingGrade' => $latestResult?->package?->tkp_passing_grade ?? 166,
                'maksimal' => 225,
            ],
        ];

        $recentQuizzes = QuizAttempt::query()
            ->with('quiz:id,title,passing_score')
            ->where('student_id', $student->id)
            ->where('status', 'submitted')
            ->latest('submitted_at')
            ->limit(4)
            ->get()
            ->map(fn (QuizAttempt $q) => [
                'id' => $q->id,
                'quizId' => $q->quiz_id,
                'title' => $q->quiz?->title ?? '-',
                'score' => (float) $q->score,
                'passed' => $q->score >= ($q->quiz?->passing_score ?? 70),
                'submittedAt' => $q->submitted_at?->format('d M Y'),
            ]);

        return Inertia::render('Student/Dashboard', [
            'profile' => [
                'targetInstansi' => $student->profile?->target_instansi ?? 'Instansi CPNS Pilihan Anda',
            ],
            'stats' => [
                'totalMaterials' => $totalPublished,
                'completedMaterials' => $completedCount,
                'progressPercent' => $totalPublished > 0 ? (int) round(($completedCount / $totalPublished) * 100) : 0,
                'pendingAssignments' => $pendingAssignmentsCount,
                'upcomingSchedules' => $upcomingSchedulesCount,
                'bestCatScore' => $bestScore,
            ],
            'latestResult' => $latestResult ? [
                'sessionUuid' => $latestResult->session?->uuid,
                'packageTitle' => $latestResult->package?->title ?? '-',
                'twk' => $latestResult->twk_score,
                'tiu' => $latestResult->tiu_score,
                'tkp' => $latestResult->tkp_score,
                'total' => $latestResult->total_score,
                'isPassed' => $latestResult->is_passed,
                'calculatedAt' => $latestResult->calculated_at?->format('d M Y, H:i'),
            ] : null,
            'scoreComparison' => $scoreComparison,
            'recommendations' => $recommendations,
            'pendingAssignmentsList' => $pendingAssignments,
            'upcomingSchedulesList' => $upcomingSchedules,
            'recentQuizzes' => $recentQuizzes,
            'announcements' => Announcement::query()
                ->with('author:id,name')
                ->whereIn('target_role', ['all', 'siswa'])
                ->latest('is_pinned')
                ->latest('published_at')
                ->limit(4)
                ->get()
                ->map(fn (Announcement $a) => [
                    'id' => $a->id,
                    'title' => $a->title,
                    'content' => $a->content,
                    'author' => $a->author?->name ?? 'Admin',
                    'isPinned' => $a->is_pinned,
                    'publishedAt' => $a->published_at?->format('d M Y'),
                ]),
        ]);
    }
}
