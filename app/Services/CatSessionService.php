<?php

namespace App\Services;

use App\Enums\ExamSessionStatus;
use App\Enums\QuestionSection;
use App\Models\ExamPackage;
use App\Models\ExamSchedule;
use App\Models\ExamSession;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CatSessionService
{
    public function __construct(
        private readonly CatScoringService $scoringService,
    ) {}

    public function startOrResume(
        User $student,
        ExamPackage $package,
        ?ExamSchedule $schedule = null,
        ?string $accessToken = null,
        ?Request $request = null,
    ): ExamSession {
        abort_unless($package->status === 'published', 404, 'Paket ujian belum dipublikasikan.');

        if ($schedule) {
            abort_unless($schedule->exam_package_id === $package->id, 404);
            $this->validateScheduleEligibility($student, $schedule, $accessToken);
        } else {
            $this->validateUnscheduledAccess($package);
        }

        return DB::transaction(function () use ($student, $package, $schedule, $request): ExamSession {
            // Cek sesi berjalan milik siswa untuk paket/jadwal ini
            $activeQuery = ExamSession::query()
                ->where('student_id', $student->id)
                ->where('exam_package_id', $package->id)
                ->where('status', ExamSessionStatus::InProgress->value)
                ->lockForUpdate();

            if ($schedule) {
                $activeQuery->where('exam_schedule_id', $schedule->id);
            }

            $existing = $activeQuery->first();

            if ($existing) {
                if (now()->greaterThan($existing->ends_at)) {
                    // Sesi sebelumnya sudah melewati batas waktu server -> auto-submit terlebih dahulu
                    $this->scoringService->finalizeSession($existing, ExamSessionStatus::AutoSubmitted);
                } else {
                    $existing->update(['last_heartbeat_at' => now()]);

                    return $existing;
                }
            }

            // Cek kuota peserta jadwal jika dibatasi
            if ($schedule && $schedule->max_participants !== null) {
                $distinctParticipants = ExamSession::query()
                    ->where('exam_schedule_id', $schedule->id)
                    ->where('student_id', '!=', $student->id)
                    ->distinct('student_id')
                    ->count('student_id');

                if ($distinctParticipants >= $schedule->max_participants) {
                    throw ValidationException::withMessages([
                        'schedule' => 'Kuota peserta untuk sesi ujian ini telah penuh.',
                    ]);
                }
            }

            $questionIds = $this->buildQuestionOrder($package);
            if ($questionIds === []) {
                throw ValidationException::withMessages([
                    'package' => 'Paket ujian ini belum memiliki butir soal yang terpasang.',
                ]);
            }

            $startedAt = now();
            $endsAt = $startedAt->copy()->addMinutes($package->duration_minutes);

            // Jika terikat jadwal dengan batas tutup lebih awal dari durasi penuh, hormati batas jadwal
            if ($schedule && $schedule->end_at && $schedule->end_at->lessThan($endsAt)) {
                $endsAt = $schedule->end_at->copy();
            }

            return ExamSession::query()->create([
                'exam_schedule_id' => $schedule?->id,
                'exam_package_id' => $package->id,
                'student_id' => $student->id,
                'started_at' => $startedAt,
                'ends_at' => $endsAt,
                'last_heartbeat_at' => $startedAt,
                'status' => ExamSessionStatus::InProgress->value,
                'question_order_map' => $questionIds,
                'ip_address' => $request?->ip(),
                'user_agent' => $request?->userAgent(),
            ]);
        });
    }

    private function validateScheduleEligibility(User $student, ExamSchedule $schedule, ?string $accessToken): void
    {
        if (! $schedule->isCurrentlyOpen()) {
            throw ValidationException::withMessages([
                'schedule' => 'Sesi ujian ini sedang tidak terbuka atau sudah melewati batas waktu pelaksanaan.',
            ]);
        }

        if ($schedule->enrollment_type === 'assigned') {
            $isEnrolled = $schedule->participants()->where('users.id', $student->id)->exists();
            if (! $isEnrolled) {
                throw ValidationException::withMessages([
                    'schedule' => 'Akun Anda tidak terdaftar pada sesi ujian khusus ini.',
                ]);
            }
        }

        if (filled($schedule->access_token)) {
            $provided = strtoupper(trim((string) $accessToken));
            if ($provided !== strtoupper($schedule->access_token)) {
                throw ValidationException::withMessages([
                    'access_token' => 'Token akses ujian tidak sesuai. Periksa kembali token dari pengawas/Admin.',
                ]);
            }
        }
    }

    /**
     * Cegah bypass jadwal bertoken/terbatas: jika paket memiliki jadwal terdaftar,
     * akses langsung tanpa schedule_id hanya diizinkan apabila ada minimal satu jadwal
     * publik terbuka tanpa token akses (atau jika paket memang tidak dijadwalkan sama sekali).
     */
    private function validateUnscheduledAccess(ExamPackage $package): void
    {
        $schedules = $package->schedules()->get();
        if ($schedules->isEmpty()) {
            return;
        }

        $hasOpenTokenFreeSchedule = $schedules->contains(
            fn (ExamSchedule $s): bool => $s->enrollment_type === 'open'
                && empty($s->access_token)
                && $s->isCurrentlyOpen(),
        );

        if (! $hasOpenTokenFreeSchedule) {
            throw ValidationException::withMessages([
                'schedule' => 'Paket ujian ini dikunci oleh jadwal resmi (memerlukan sesi aktif atau token akses).',
            ]);
        }
    }

    /**
     * Susun urutan soal TWK -> TIU -> TKP. Jika randomize_questions aktif,
     * pengacakan dilakukan di dalam masing-masing subtes agar struktur SKD tetap rapi.
     *
     * @return list<int>
     */
    private function buildQuestionOrder(ExamPackage $package): array
    {
        $questions = $package->questions()
            ->where('questions.is_active', true)
            ->get(['questions.id', 'questions.section_type']);

        if (! $package->randomize_questions) {
            return $questions->pluck('id')->map(fn ($id) => (int) $id)->values()->all();
        }

        $ordered = [];
        foreach ([QuestionSection::TWK, QuestionSection::TIU, QuestionSection::TKP] as $section) {
            $groupIds = $questions
                ->filter(fn ($q) => $q->section_type === $section)
                ->pluck('id')
                ->map(fn ($id) => (int) $id)
                ->shuffle()
                ->values()
                ->all();

            $ordered = [...$ordered, ...$groupIds];
        }

        return $ordered;
    }
}
