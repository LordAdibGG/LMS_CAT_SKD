<?php

namespace Tests\Feature\Cat;

use App\Enums\ExamSessionStatus;
use App\Models\ExamAnswer;
use App\Models\ExamPackage;
use App\Models\ExamSchedule;
use App\Models\ExamSession;
use App\Models\Question;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CloseExpiredCatSessionsCommandTest extends TestCase
{
    use RefreshDatabase;

    public function test_scheduler_command_auto_submits_expired_sessions_and_syncs_schedules(): void
    {
        $this->seed(DatabaseSeeder::class);

        $admin = User::query()->where('email', 'admin@abdipraja.id')->firstOrFail();
        $student1 = User::query()->where('email', 'siswa@abdipraja.id')->firstOrFail();
        $student2 = User::query()
            ->where('id', '!=', $student1->id)
            ->whereHas('role', fn ($q) => $q->where('name', 'siswa'))
            ->firstOrFail();
        $package = ExamPackage::query()->where('code', 'SKD-MINI-01')->with('questions.options')->firstOrFail();

        $questionIds = $package->questions->pluck('id')->all();

        // 1. Sesi kedaluwarsa (harus ditutup otomatis & dinilai)
        $expiredSession = ExamSession::query()->create([
            'exam_package_id' => $package->id,
            'student_id' => $student1->id,
            'started_at' => now()->subMinutes(30),
            'ends_at' => now()->subMinute(),
            'status' => ExamSessionStatus::InProgress,
            'question_order_map' => $questionIds,
        ]);

        /** @var Question $firstQuestion */
        $firstQuestion = $package->questions->first();
        $bestOption = $firstQuestion->options->sortByDesc('score_weight')->first();

        ExamAnswer::query()->create([
            'exam_session_id' => $expiredSession->id,
            'question_id' => $firstQuestion->id,
            'question_option_id' => $bestOption->id,
            'is_doubtful' => false,
            'answered_at' => now()->subMinutes(10),
        ]);

        // 2. Sesi masih aktif (tidak boleh ditutup)
        $activeSession = ExamSession::query()->create([
            'exam_package_id' => $package->id,
            'student_id' => $student2->id,
            'started_at' => now()->subMinutes(2),
            'ends_at' => now()->addMinutes(13),
            'status' => ExamSessionStatus::InProgress,
            'question_order_map' => $questionIds,
        ]);

        // 3. Jadwal yang sudah melewati end_at (harus berubah ke completed)
        $pastSchedule = ExamSchedule::query()->create([
            'exam_package_id' => $package->id,
            'created_by' => $admin->id,
            'title' => 'Jadwal Uji Selesai Otomatis',
            'start_at' => now()->subHours(3),
            'end_at' => now()->subMinutes(5),
            'enrollment_type' => 'open',
            'status' => 'ongoing',
        ]);

        $this->artisan('cat:close-expired-sessions')
            ->assertSuccessful();

        $expiredSession->refresh();
        $this->assertSame(ExamSessionStatus::AutoSubmitted, $expiredSession->status);
        $this->assertNotNull($expiredSession->result);
        $this->assertSame((int) $bestOption->score_weight, $expiredSession->result->total_score);

        $activeSession->refresh();
        $this->assertSame(ExamSessionStatus::InProgress, $activeSession->status);
        $this->assertNull($activeSession->result);

        $pastSchedule->refresh();
        $this->assertSame('completed', $pastSchedule->status);
    }
}
