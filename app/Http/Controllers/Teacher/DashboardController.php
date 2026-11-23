<?php

namespace App\Http\Controllers\Teacher;

use App\Enums\SubmissionStatus;
use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\LearningMaterial;
use App\Models\LearningVideo;
use App\Models\MaterialFile;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $teacher = $request->user();

        $assignedCount = $teacher->assignedStudents()->count();

        $materials = LearningMaterial::query()
            ->where('teacher_id', $teacher->id)
            ->with(['category:id,name'])
            ->withCount([
                'progressRecords as completed_count' => fn ($q) => $q->where('status', 'completed'),
                'progressRecords as opened_count',
            ])
            ->orderBy('sort_order')
            ->get();

        $pendingQuery = AssignmentSubmission::query()
            ->whereHas('assignment', fn ($q) => $q->where('teacher_id', $teacher->id))
            ->whereIn('status', [SubmissionStatus::Submitted->value, SubmissionStatus::Late->value]);

        $pendingGradingCount = (clone $pendingQuery)->count();

        $pendingSubmissions = $pendingQuery
            ->with(['assignment:id,title,due_at', 'student:id,name,email'])
            ->latest('submitted_at')
            ->limit(6)
            ->get()
            ->map(fn (AssignmentSubmission $s) => [
                'id' => $s->id,
                'assignmentId' => $s->assignment_id,
                'assignmentTitle' => $s->assignment?->title ?? '-',
                'studentName' => $s->student?->name ?? '-',
                'status' => $s->status->value,
                'statusLabel' => $s->status->label(),
                'submittedAt' => $s->submitted_at?->format('d M Y, H:i'),
            ]);

        $quizSummary = QuizAttempt::query()
            ->whereHas('quiz', fn ($q) => $q->where('teacher_id', $teacher->id))
            ->where('status', 'submitted')
            ->selectRaw('COUNT(*) as attempts_count, ROUND(AVG(score), 1) as avg_score')
            ->first();

        $recentQuizAttempts = QuizAttempt::query()
            ->with(['quiz:id,title,passing_score', 'student:id,name'])
            ->whereHas('quiz', fn ($q) => $q->where('teacher_id', $teacher->id))
            ->where('status', 'submitted')
            ->latest('submitted_at')
            ->limit(5)
            ->get()
            ->map(fn (QuizAttempt $a) => [
                'id' => $a->id,
                'quizId' => $a->quiz_id,
                'quizTitle' => $a->quiz?->title ?? '-',
                'studentName' => $a->student?->name ?? '-',
                'score' => (float) $a->score,
                'passed' => $a->score >= ($a->quiz?->passing_score ?? 70),
                'submittedAt' => $a->submitted_at?->format('d M Y, H:i'),
            ]);

        $liveClasses = LearningMaterial::query()
            ->where('teacher_id', $teacher->id)
            ->whereNotNull('meet_url')
            ->orderBy('scheduled_at')
            ->limit(4)
            ->get()
            ->map(fn (LearningMaterial $m) => [
                'id' => $m->id,
                'title' => $m->title,
                'meetUrl' => $m->meet_url,
                'scheduledAt' => $m->scheduled_at?->format('d M Y, H:i').' WIB',
                'startIso' => $m->scheduled_at?->toIso8601String(),
                'endIso' => $m->scheduled_at?->copy()->addMinutes($m->estimated_minutes ?: 60)->toIso8601String(),
            ]);

        return Inertia::render('Teacher/Dashboard', [
            'stats' => [
                'assignedStudents' => $assignedCount,
                'totalMaterials' => $materials->count(),
                'totalVideos' => LearningVideo::query()->where('teacher_id', $teacher->id)->count(),
                'totalModules' => MaterialFile::query()->where('uploaded_by', $teacher->id)->count(),
                'totalAssignments' => Assignment::query()->where('teacher_id', $teacher->id)->count(),
                'totalQuizzes' => Quiz::query()->where('teacher_id', $teacher->id)->count(),
                'pendingGrading' => $pendingGradingCount,
                'avgQuizScore' => (int) round((float) ($quizSummary?->avg_score ?? 0)),
            ],
            'materialProgressChart' => $materials->map(fn (LearningMaterial $m) => [
                'name' => mb_strimwidth($m->title, 0, 26, '…'),
                'selesai' => $m->completed_count,
                'dipelajari' => max(0, $m->opened_count - $m->completed_count),
            ])->values(),
            'pendingSubmissions' => $pendingSubmissions,
            'recentQuizAttempts' => $recentQuizAttempts,
            'liveClasses' => $liveClasses,
            'announcements' => Announcement::query()
                ->where(fn ($q) => $q->where('author_id', $teacher->id)->orWhereIn('target_role', ['all', 'guru']))
                ->latest('is_pinned')
                ->latest('published_at')
                ->limit(4)
                ->get()
                ->map(fn (Announcement $a) => [
                    'id' => $a->id,
                    'title' => $a->title,
                    'scope' => $a->scope,
                    'publishedAt' => $a->published_at?->format('d M Y'),
                ]),
        ]);
    }
}
