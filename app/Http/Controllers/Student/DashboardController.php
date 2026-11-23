<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\Assignment;
use App\Models\ExamSchedule;
use App\Models\LearningMaterial;
use App\Models\LearningProgress;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $student = $request->user();

        $totalPublishedMaterials = LearningMaterial::query()->where('status', 'published')->count();
        $completedMaterials = LearningProgress::query()
            ->where('student_id', $student->id)
            ->where('status', 'completed')
            ->count();

        $pendingAssignments = Assignment::query()
            ->where('is_published', true)
            ->whereDoesntHave('submissions', fn ($q) => $q->where('student_id', $student->id))
            ->count();

        $upcomingSchedules = ExamSchedule::query()
            ->whereIn('status', ['scheduled', 'ongoing'])
            ->where('end_at', '>=', now())
            ->count();

        return Inertia::render('Student/Dashboard', [
            'stats' => [
                'totalMaterials' => $totalPublishedMaterials,
                'completedMaterials' => $completedMaterials,
                'progressPercent' => $totalPublishedMaterials > 0
                    ? (int) round(($completedMaterials / $totalPublishedMaterials) * 100)
                    : 0,
                'pendingAssignments' => $pendingAssignments,
                'upcomingSchedules' => $upcomingSchedules,
            ],
        ]);
    }
}
