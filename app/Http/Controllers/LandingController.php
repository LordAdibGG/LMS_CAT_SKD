<?php

namespace App\Http\Controllers;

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

        try {
            DB::connection()->getPdo();
            $dbConnected = true;
        } catch (Throwable) {
            $dbConnected = false;
        }

        return Inertia::render('Welcome', [
            'system' => [
                'laravelVersion' => Application::VERSION,
                'phpVersion' => PHP_VERSION,
                'timezone' => config('app.timezone'),
                'dbDriver' => $dbDriver,
                'dbName' => $dbName,
                'dbConnected' => $dbConnected,
                'serverTime' => now()->format('d M Y, H:i:s').' WIB',
            ],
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
