<?php

namespace App\Http\Controllers\Teacher;

use App\Enums\SubmissionStatus;
use App\Http\Controllers\Controller;
use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\LearningMaterial;
use App\Models\Quiz;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $teacher = $request->user();

        return Inertia::render('Teacher/Dashboard', [
            'stats' => [
                'assignedStudents' => $teacher->assignedStudents()->count(),
                'totalMaterials' => LearningMaterial::query()->where('teacher_id', $teacher->id)->count(),
                'totalAssignments' => Assignment::query()->where('teacher_id', $teacher->id)->count(),
                'totalQuizzes' => Quiz::query()->where('teacher_id', $teacher->id)->count(),
                'pendingGrading' => AssignmentSubmission::query()
                    ->whereHas('assignment', fn ($q) => $q->where('teacher_id', $teacher->id))
                    ->whereIn('status', [SubmissionStatus::Submitted->value, SubmissionStatus::Late->value])
                    ->count(),
            ],
        ]);
    }
}
