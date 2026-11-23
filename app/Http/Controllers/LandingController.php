<?php

namespace App\Http\Controllers;

use App\Models\ExamPackage;
use App\Models\ExamSchedule;
use App\Models\LearningMaterial;
use App\Models\Question;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class LandingController extends Controller
{
    public function __invoke(): Response
    {
        $dbConnected = false;
        $dbName = config('database.connections.mysql.database');
        $dbDriver = config('database.default');

        $platformStats = [
            'questionsCount' => 0,
            'packagesCount' => 0,
            'materialsCount' => 0,
            'activeSchedulesCount' => 0,
        ];

        try {
            DB::connection()->getPdo();
            $dbConnected = true;

            $platformStats = [
                'questionsCount' => Question::query()->where('is_active', true)->count(),
                'packagesCount' => ExamPackage::query()->where('status', 'published')->count(),
                'materialsCount' => LearningMaterial::query()->where('status', 'published')->count(),
                'activeSchedulesCount' => ExamSchedule::query()
                    ->whereIn('status', ['scheduled', 'ongoing'])
                    ->where('end_at', '>=', now())
                    ->count(),
            ];
        } catch (Throwable) {
            // Biarkan fallback 0 jika migrasi belum dijalankan
        }

        return Inertia::render('Welcome', [
            'system' => [
                'laravelVersion' => app()->isProduction() ? '13.x' : Application::VERSION,
                'phpVersion' => app()->isProduction() ? '8.3' : PHP_VERSION,
                'timezone' => config('app.timezone'),
                'dbDriver' => $dbDriver,
                'dbName' => app()->isProduction() ? 'protected' : $dbName,
                'dbConnected' => $dbConnected,
                'serverTime' => now()->format('d M Y, H:i:s').' WIB',
            ],
            'platformStats' => $platformStats,
            'examBlueprint' => [
                [
                    'code' => 'TWK',
                    'name' => 'Tes Wawasan Kebangsaan',
                    'questionCount' => 35,
                    'maxScore' => 175,
                    'scoringRule' => 'Benar +5, Salah 0',
                ],
                [
                    'code' => 'TIU',
                    'name' => 'Tes Intelegensi Umum',
                    'questionCount' => 35,
                    'maxScore' => 175,
                    'scoringRule' => 'Benar +5, Salah 0',
                ],
                [
                    'code' => 'TKP',
                    'name' => 'Tes Karakteristik Pribadi',
                    'questionCount' => 45,
                    'maxScore' => 225,
                    'scoringRule' => 'Bobot berjenjang 1–5',
                ],
            ],
        ]);
    }
}
