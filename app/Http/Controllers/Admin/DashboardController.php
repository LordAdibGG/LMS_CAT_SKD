<?php

namespace App\Http\Controllers\Admin;

use App\Enums\QuestionSection;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Announcement;
use App\Models\ExamPackage;
use App\Models\ExamResult;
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
        $totalResults = ExamResult::query()->count();
        $passedResults = ExamResult::query()->where('is_passed', true)->count();

        $questionCounts = Question::query()
            ->selectRaw('section_type, COUNT(*) as total')
            ->groupBy('section_type')
            ->pluck('total', 'section_type');

        $avgScores = ExamResult::query()
            ->selectRaw('ROUND(AVG(twk_score), 1) as avg_twk, ROUND(AVG(tiu_score), 1) as avg_tiu, ROUND(AVG(tkp_score), 1) as avg_tkp')
            ->first();

        // Tren aktivitas 7 hari terakhir (Asia/Jakarta) — 2 query agregasi tunggal (hindari query per hari)
        $windowStart = now()->subDays(6)->startOfDay();
        $windowEnd = now()->endOfDay();

        $activityByDate = ActivityLog::query()
            ->selectRaw('DATE(created_at) as day_key, COUNT(*) as total')
            ->whereBetween('created_at', [$windowStart, $windowEnd])
            ->groupByRaw('DATE(created_at)')
            ->pluck('total', 'day_key');

        $examsByDate = ExamResult::query()
            ->selectRaw('DATE(calculated_at) as day_key, COUNT(*) as total')
            ->whereBetween('calculated_at', [$windowStart, $windowEnd])
            ->groupByRaw('DATE(calculated_at)')
            ->pluck('total', 'day_key');

        $activityTrend = collect(range(6, 0))->map(function (int $daysAgo) use ($activityByDate, $examsByDate): array {
            $date = now()->subDays($daysAgo);
            $dayKey = $date->toDateString();

            return [
                'label' => $date->translatedFormat('d M'),
                'aktivitas' => (int) ($activityByDate[$dayKey] ?? 0),
                'ujian' => (int) ($examsByDate[$dayKey] ?? 0),
            ];
        })->values();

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
                'totalCompletedExams' => $totalResults,
                'passRatePercent' => $totalResults > 0 ? (int) round(($passedResults / $totalResults) * 100) : 0,
            ],
            'sectionDistribution' => [
                [
                    'section' => 'TWK',
                    'soal' => (int) ($questionCounts[QuestionSection::TWK->value] ?? 0),
                    'rataSkor' => (float) ($avgScores?->avg_twk ?? 0),
                    'passingGrade' => 65,
                ],
                [
                    'section' => 'TIU',
                    'soal' => (int) ($questionCounts[QuestionSection::TIU->value] ?? 0),
                    'rataSkor' => (float) ($avgScores?->avg_tiu ?? 0),
                    'passingGrade' => 80,
                ],
                [
                    'section' => 'TKP',
                    'soal' => (int) ($questionCounts[QuestionSection::TKP->value] ?? 0),
                    'rataSkor' => (float) ($avgScores?->avg_tkp ?? 0),
                    'passingGrade' => 166,
                ],
            ],
            'activityTrend' => $activityTrend,
            'recentResults' => ExamResult::query()
                ->with(['student:id,name,email', 'package:id,code,title'])
                ->latest('calculated_at')
                ->limit(6)
                ->get()
                ->map(fn (ExamResult $r) => [
                    'id' => $r->id,
                    'studentName' => $r->student?->name ?? '-',
                    'packageCode' => $r->package?->code ?? '-',
                    'twk' => $r->twk_score,
                    'tiu' => $r->tiu_score,
                    'tkp' => $r->tkp_score,
                    'total' => $r->total_score,
                    'isPassed' => $r->is_passed,
                    'calculatedAt' => $r->calculated_at?->format('d M Y, H:i'),
                ]),
            'recentActivities' => ActivityLog::query()
                ->with('user:id,name,email')
                ->latest('created_at')
                ->limit(8)
                ->get()
                ->map(fn (ActivityLog $log) => [
                    'id' => $log->id,
                    'action' => $log->action,
                    'description' => $log->description,
                    'actor' => $log->user?->name ?? 'Sistem',
                    'createdAt' => $log->created_at?->format('d M Y, H:i'),
                ]),
            'announcements' => Announcement::query()
                ->with('author:id,name')
                ->latest('is_pinned')
                ->latest('published_at')
                ->limit(4)
                ->get()
                ->map(fn (Announcement $a) => [
                    'id' => $a->id,
                    'title' => $a->title,
                    'scope' => $a->scope,
                    'targetRole' => $a->target_role,
                    'isPinned' => $a->is_pinned,
                    'author' => $a->author?->name ?? 'Sistem',
                    'publishedAt' => $a->published_at?->format('d M Y'),
                ]),
        ]);
    }
}
