<?php

namespace Database\Seeders;

use App\Enums\ExamSessionStatus;
use App\Enums\QuestionSection;
use App\Models\ActivityLog;
use App\Models\ExamPackage;
use App\Models\ExamResult;
use App\Models\ExamResultDetail;
use App\Models\ExamSchedule;
use App\Models\ExamSession;
use App\Models\LearningMaterial;
use App\Models\LearningProgress;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\User;
use Illuminate\Database\Seeder;

class DemoLearningAndCatResultSeeder extends Seeder
{
    public function run(): void
    {
        if (ExamResult::query()->exists()) {
            return;
        }

        $package = ExamPackage::query()->with('questions:id')->where('code', 'SKD-FULL-2026')->first();
        $schedule = ExamSchedule::query()->where('exam_package_id', $package?->id)->first();
        $quiz = Quiz::query()->withCount('questions')->first();
        $materials = LearningMaterial::query()->where('status', 'published')->orderBy('sort_order')->get();

        if (! $package || $materials->isEmpty()) {
            return;
        }

        $questionMap = $package->questions->pluck('id')->all();

        $sampleScores = [
            ['email' => 'siswa@abdipraja.id', 'twk' => 110, 'tiu' => 125, 'tkp' => 192, 'daysAgo' => 2, 'dur' => 5340],
            ['email' => 'nadia.putri@abdipraja.id', 'twk' => 120, 'tiu' => 140, 'tkp' => 198, 'daysAgo' => 1, 'dur' => 5120],
            ['email' => 'dimas.pratama@abdipraja.id', 'twk' => 95, 'tiu' => 75, 'tkp' => 181, 'daysAgo' => 3, 'dur' => 5890],
            ['email' => 'siti.aisyah@abdipraja.id', 'twk' => 105, 'tiu' => 115, 'tkp' => 189, 'daysAgo' => 0, 'dur' => 5460],
        ];

        foreach ($sampleScores as $row) {
            $student = User::query()->where('email', $row['email'])->first();
            if (! $student) {
                continue;
            }

            $startedAt = now()->subDays($row['daysAgo'])->subMinutes(110);
            $submittedAt = $startedAt->copy()->addSeconds($row['dur']);

            $session = ExamSession::query()->create([
                'exam_schedule_id' => $schedule?->id,
                'exam_package_id' => $package->id,
                'student_id' => $student->id,
                'started_at' => $startedAt,
                'ends_at' => $startedAt->copy()->addMinutes($package->duration_minutes),
                'submitted_at' => $submittedAt,
                'last_heartbeat_at' => $submittedAt,
                'status' => ExamSessionStatus::Submitted->value,
                'question_order_map' => $questionMap,
                'ip_address' => '127.0.0.1',
                'user_agent' => 'AbdiPraja-Seeder',
            ]);

            $twkPassed = $row['twk'] >= $package->twk_passing_grade;
            $tiuPassed = $row['tiu'] >= $package->tiu_passing_grade;
            $tkpPassed = $row['tkp'] >= $package->tkp_passing_grade;
            $isPassed = $twkPassed && $tiuPassed && $tkpPassed;

            $result = ExamResult::query()->create([
                'exam_session_id' => $session->id,
                'exam_package_id' => $package->id,
                'exam_schedule_id' => $schedule?->id,
                'student_id' => $student->id,
                'twk_score' => $row['twk'],
                'tiu_score' => $row['tiu'],
                'tkp_score' => $row['tkp'],
                'total_score' => $row['twk'] + $row['tiu'] + $row['tkp'],
                'twk_passed' => $twkPassed,
                'tiu_passed' => $tiuPassed,
                'tkp_passed' => $tkpPassed,
                'is_passed' => $isPassed,
                'answered_count' => 115,
                'unanswered_count' => 0,
                'duration_used_seconds' => $row['dur'],
                'calculated_at' => $submittedAt,
            ]);

            $details = [
                [QuestionSection::TWK->value, 35, 35, (int) ($row['twk'] / 5), $row['twk'], 175, $package->twk_passing_grade, $twkPassed],
                [QuestionSection::TIU->value, 35, 35, (int) ($row['tiu'] / 5), $row['tiu'], 175, $package->tiu_passing_grade, $tiuPassed],
                [QuestionSection::TKP->value, 45, 45, null, $row['tkp'], 225, $package->tkp_passing_grade, $tkpPassed],
            ];

            foreach ($details as [$section, $totalQ, $ansQ, $correct, $score, $max, $pg, $passed]) {
                ExamResultDetail::query()->create([
                    'exam_result_id' => $result->id,
                    'section_type' => $section,
                    'total_questions' => $totalQ,
                    'answered_questions' => $ansQ,
                    'correct_answers' => $correct,
                    'score' => $score,
                    'max_score' => $max,
                    'passing_grade' => $pg,
                    'is_passed' => $passed,
                ]);
            }

            ActivityLog::query()->create([
                'user_id' => $student->id,
                'action' => 'cat.submitted',
                'subject_type' => ExamSession::class,
                'subject_id' => $session->id,
                'description' => "{$student->name} menyelesaikan {$package->title} dengan skor total {$result->total_score}.",
                'created_at' => $submittedAt,
            ]);
        }

        // Progres belajar beragam untuk seluruh siswa demo
        $students = User::query()
            ->whereIn('email', [
                'siswa@abdipraja.id',
                'nadia.putri@abdipraja.id',
                'dimas.pratama@abdipraja.id',
                'siti.aisyah@abdipraja.id',
                'rizky.fauzan@abdipraja.id',
            ])
            ->get()
            ->values();

        foreach ($students as $sIndex => $student) {
            foreach ($materials as $mIndex => $material) {
                if (($sIndex + $mIndex) % 3 === 0) {
                    LearningProgress::query()->updateOrCreate(
                        ['student_id' => $student->id, 'material_id' => $material->id],
                        [
                            'status' => 'completed',
                            'progress_percent' => 100,
                            'first_opened_at' => now()->subDays(4 - min($mIndex, 3)),
                            'completed_at' => now()->subDays(max(0, 2 - $mIndex)),
                            'last_accessed_at' => now()->subHours(6 + $sIndex),
                        ]
                    );
                } elseif (($sIndex + $mIndex) % 2 === 0) {
                    LearningProgress::query()->updateOrCreate(
                        ['student_id' => $student->id, 'material_id' => $material->id],
                        [
                            'status' => 'in_progress',
                            'progress_percent' => 55,
                            'first_opened_at' => now()->subDays(2),
                            'last_accessed_at' => now()->subHours(3 + $mIndex),
                        ]
                    );
                }
            }

            if ($quiz && $sIndex < 3) {
                $totalQ = max(1, $quiz->questions_count);
                $correct = max(1, $totalQ - ($sIndex % 2));
                QuizAttempt::query()->create([
                    'quiz_id' => $quiz->id,
                    'student_id' => $student->id,
                    'started_at' => now()->subDays($sIndex + 1)->subMinutes(12),
                    'expires_at' => now()->subDays($sIndex + 1)->addMinutes(3),
                    'submitted_at' => now()->subDays($sIndex + 1),
                    'status' => 'submitted',
                    'score' => round(($correct / $totalQ) * 100, 2),
                    'total_correct' => $correct,
                    'total_questions' => $totalQ,
                ]);
            }
        }
    }
}
