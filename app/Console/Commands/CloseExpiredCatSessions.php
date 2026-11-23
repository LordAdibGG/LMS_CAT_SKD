<?php

namespace App\Console\Commands;

use App\Enums\ExamSessionStatus;
use App\Models\ExamSchedule;
use App\Models\ExamSession;
use App\Services\ActivityLogger;
use App\Services\CatScoringService;
use Illuminate\Console\Command;

class CloseExpiredCatSessions extends Command
{
    protected $signature = 'cat:close-expired-sessions';

    protected $description = 'Menutup dan menghitung nilai otomatis sesi ujian CAT yang waktunya telah habis serta menyinkronkan status jadwal ujian.';

    public function handle(CatScoringService $scoringService, ActivityLogger $activityLogger): int
    {
        $now = now();
        $closedCount = 0;

        $expiredSessions = ExamSession::query()
            ->with('student')
            ->where('status', ExamSessionStatus::InProgress->value)
            ->where('ends_at', '<=', $now)
            ->get();

        foreach ($expiredSessions as $session) {
            $result = $scoringService->finalizeSession($session, ExamSessionStatus::AutoSubmitted);

            $activityLogger->log(
                action: 'cat.session.auto_submitted_scheduler',
                description: "Scheduler menutup otomatis sesi CAT #{$session->uuid} yang melewati batas waktu (Total skor: {$result->total_score}).",
                user: $session->student,
                subject: $session,
            );

            $closedCount++;
        }

        // Sinkronisasi otomatis status jadwal ujian berdasarkan jam server WIB
        $openedSchedules = ExamSchedule::query()
            ->where('status', 'scheduled')
            ->where('start_at', '<=', $now)
            ->where('end_at', '>', $now)
            ->update(['status' => 'ongoing']);

        $completedSchedules = ExamSchedule::query()
            ->whereIn('status', ['scheduled', 'ongoing'])
            ->where('end_at', '<=', $now)
            ->update(['status' => 'completed']);

        $this->info("Sesi CAT ditutup otomatis: {$closedCount}. Jadwal dibuka: {$openedSchedules}. Jadwal selesai: {$completedSchedules}.");

        return self::SUCCESS;
    }
}
