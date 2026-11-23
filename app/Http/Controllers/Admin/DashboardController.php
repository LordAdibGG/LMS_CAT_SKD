<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\ExamPackage;
use App\Models\ExamSchedule;
use App\Models\LearningMaterial;
use App\Models\Question;
use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(): Response
    {
        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'totalStudents' => User::query()
                    ->whereHas('role', fn ($q) => $q->where('name', UserRole::Siswa->value))
                    ->count(),
                'totalTeachers' => User::query()
                    ->whereHas('role', fn ($q) => $q->where('name', UserRole::Guru->value))
                    ->count(),
                'totalMaterials' => LearningMaterial::query()->count(),
                'totalQuestions' => Question::query()->count(),
                'totalExamPackages' => ExamPackage::query()->count(),
                'totalSchedules' => ExamSchedule::query()->count(),
            ],
            'recentActivities' => ActivityLog::query()
                ->with('user:id,name,email')
                ->latest('created_at')
                ->limit(6)
                ->get()
                ->map(fn (ActivityLog $log) => [
                    'id' => $log->id,
                    'action' => $log->action,
                    'description' => $log->description,
                    'actor' => $log->user?->name ?? 'Sistem',
                    'created_at' => $log->created_at?->format('d M Y, H:i'),
                ]),
        ]);
    }
}
