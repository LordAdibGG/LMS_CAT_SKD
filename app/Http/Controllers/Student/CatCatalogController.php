<?php

namespace App\Http\Controllers\Student;

use App\Enums\ExamSessionStatus;
use App\Http\Controllers\Controller;
use App\Models\ExamPackage;
use App\Models\ExamSchedule;
use App\Models\ExamSession;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CatCatalogController extends Controller
{
    public function index(Request $request): Response
    {
        $student = $request->user();

        // Sesi berjalan jika ada
        $activeSessions = ExamSession::query()
            ->where('student_id', $student->id)
            ->where('status', ExamSessionStatus::InProgress->value)
            ->where('ends_at', '>', now())
            ->with('package:id,code,title')
            ->get();

        $activeByPackage = $activeSessions->keyBy('exam_package_id');
        $activeBySchedule = $activeSessions->whereNotNull('exam_schedule_id')->keyBy('exam_schedule_id');

        $schedules = ExamSchedule::query()
            ->with('package:id,code,title,duration_minutes,twk_count,tiu_count,tkp_count,twk_passing_grade,tiu_passing_grade,tkp_passing_grade,status')
            ->whereHas('package', fn ($q) => $q->where('status', 'published'))
            ->whereIn('status', ['scheduled', 'ongoing'])
            ->where('end_at', '>=', now())
            ->where(function ($q) use ($student): void {
                $q->where('enrollment_type', 'open')
                    ->orWhereHas('participants', fn ($p) => $p->where('users.id', $student->id));
            })
            ->orderBy('start_at')
            ->get()
            ->map(function (ExamSchedule $s) use ($activeBySchedule): array {
                $active = $activeBySchedule->get($s->id);

                return [
                    'id' => $s->id,
                    'title' => $s->title,
                    'description' => $s->description,
                    'package_id' => $s->exam_package_id,
                    'package_code' => $s->package?->code,
                    'package_title' => $s->package?->title,
                    'duration_minutes' => $s->package?->duration_minutes ?? 100,
                    'total_questions' => ($s->package?->twk_count ?? 0) + ($s->package?->tiu_count ?? 0) + ($s->package?->tkp_count ?? 0),
                    'passing_grades' => [
                        'TWK' => $s->package?->twk_passing_grade ?? 65,
                        'TIU' => $s->package?->tiu_passing_grade ?? 80,
                        'TKP' => $s->package?->tkp_passing_grade ?? 166,
                    ],
                    'status' => $s->status,
                    'is_open_now' => $s->isCurrentlyOpen(),
                    'requires_token' => filled($s->access_token),
                    'start_label' => $s->start_at?->format('d M Y, H:i').' WIB',
                    'end_label' => $s->end_at?->format('d M Y, H:i').' WIB',
                    'start_iso' => $s->start_at?->toIso8601String(),
                    'end_iso' => $s->end_at?->toIso8601String(),
                    'meet_url' => $s->meet_url,
                    'active_session_uuid' => $active?->uuid,
                ];
            })->values();

        $packages = ExamPackage::query()
            ->where('status', 'published')
            ->with('schedules:id,exam_package_id,enrollment_type,access_token,status,start_at,end_at')
            ->withCount('questions')
            ->having('questions_count', '>', 0)
            ->latest('created_at')
            ->get()
            ->filter(function (ExamPackage $p): bool {
                if ($p->schedules->isEmpty()) {
                    return true;
                }

                return $p->schedules->contains(
                    fn (ExamSchedule $s): bool => $s->enrollment_type === 'open'
                        && empty($s->access_token)
                        && $s->isCurrentlyOpen(),
                );
            })
            ->map(function (ExamPackage $p) use ($activeByPackage): array {
                $active = $activeByPackage->get($p->id);

                return [
                    'id' => $p->id,
                    'code' => $p->code,
                    'title' => $p->title,
                    'description' => $p->description,
                    'duration_minutes' => $p->duration_minutes,
                    'questions_count' => $p->questions_count,
                    'twk_count' => $p->twk_count,
                    'tiu_count' => $p->tiu_count,
                    'tkp_count' => $p->tkp_count,
                    'twk_passing_grade' => $p->twk_passing_grade,
                    'tiu_passing_grade' => $p->tiu_passing_grade,
                    'tkp_passing_grade' => $p->tkp_passing_grade,
                    'show_ranking' => $p->show_ranking,
                    'active_session_uuid' => $active?->uuid,
                ];
            })->values();

        return Inertia::render('Student/Cat/Catalog', [
            'schedules' => $schedules,
            'packages' => $packages,
            'activeSessions' => $activeSessions->map(fn (ExamSession $s) => [
                'uuid' => $s->uuid,
                'packageCode' => $s->package?->code,
                'packageTitle' => $s->package?->title,
                'remainingSeconds' => $s->remainingSeconds(),
            ])->values(),
        ]);
    }

    public function instructions(Request $request, ExamPackage $examPackage): Response
    {
        abort_unless($examPackage->status === 'published', 404);
        $examPackage->loadCount('questions');

        $schedule = null;
        if ($scheduleId = $request->query('schedule')) {
            $schedule = ExamSchedule::query()
                ->where('id', (int) $scheduleId)
                ->where('exam_package_id', $examPackage->id)
                ->first();
        }

        $activeSession = ExamSession::query()
            ->where('student_id', $request->user()->id)
            ->where('exam_package_id', $examPackage->id)
            ->where('status', ExamSessionStatus::InProgress->value)
            ->where('ends_at', '>', now())
            ->when($schedule, fn ($q) => $q->where('exam_schedule_id', $schedule->id))
            ->first();

        return Inertia::render('Student/Cat/Instructions', [
            'examPackage' => [
                'id' => $examPackage->id,
                'code' => $examPackage->code,
                'title' => $examPackage->title,
                'description' => $examPackage->description,
                'instructions' => $examPackage->instructions,
                'duration_minutes' => $examPackage->duration_minutes,
                'questions_count' => $examPackage->questions_count,
                'twk_count' => $examPackage->twk_count,
                'tiu_count' => $examPackage->tiu_count,
                'tkp_count' => $examPackage->tkp_count,
                'twk_passing_grade' => $examPackage->twk_passing_grade,
                'tiu_passing_grade' => $examPackage->tiu_passing_grade,
                'tkp_passing_grade' => $examPackage->tkp_passing_grade,
                'show_result_immediately' => $examPackage->show_result_immediately,
                'show_ranking' => $examPackage->show_ranking,
            ],
            'schedule' => $schedule ? [
                'id' => $schedule->id,
                'title' => $schedule->title,
                'requires_token' => filled($schedule->access_token),
                'is_open_now' => $schedule->isCurrentlyOpen(),
                'start_label' => $schedule->start_at?->format('d M Y, H:i').' WIB',
                'end_label' => $schedule->end_at?->format('d M Y, H:i').' WIB',
            ] : null,
            'activeSessionUuid' => $activeSession?->uuid,
        ]);
    }
}
