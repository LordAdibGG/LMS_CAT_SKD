<?php

namespace App\Http\Controllers\Student;

use App\Enums\ExamSessionStatus;
use App\Http\Controllers\Controller;
use App\Models\ExamAnswer;
use App\Models\ExamPackage;
use App\Models\ExamSchedule;
use App\Models\ExamSession;
use App\Models\Question;
use App\Models\QuestionOption;
use App\Services\ActivityLogger;
use App\Services\CatScoringService;
use App\Services\CatSessionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CatExamController extends Controller
{
    public function __construct(
        private readonly CatSessionService $sessionService,
        private readonly CatScoringService $scoringService,
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function start(Request $request, ExamPackage $examPackage): RedirectResponse
    {
        $validated = $request->validate([
            'schedule_id' => ['nullable', 'integer', 'exists:exam_schedules,id'],
            'access_token' => ['nullable', 'string', 'max:32'],
        ]);

        $schedule = ! empty($validated['schedule_id'])
            ? ExamSchedule::query()->findOrFail((int) $validated['schedule_id'])
            : null;

        $session = $this->sessionService->startOrResume(
            student: $request->user(),
            package: $examPackage,
            schedule: $schedule,
            accessToken: $validated['access_token'] ?? null,
            request: $request,
        );

        $this->activityLogger->log(
            action: 'cat.session.started',
            description: "Peserta {$request->user()->name} memulai/melanjutkan sesi CAT {$examPackage->code}.",
            subject: $session,
            request: $request,
        );

        return redirect()->route('student.cat.exam', $session);
    }

    public function take(Request $request, ExamSession $examSession): Response|RedirectResponse
    {
        $this->authorize('view', $examSession);

        if ($examSession->status->isFinished()) {
            return redirect()->route('student.cat.result', $examSession);
        }

        // Jika waktu server telah habis saat peserta membuka/me-reload halaman -> auto-submit otomatis!
        if (now()->greaterThanOrEqualTo($examSession->ends_at)) {
            $this->scoringService->finalizeSession($examSession, ExamSessionStatus::AutoSubmitted);

            return redirect()
                ->route('student.cat.result', $examSession)
                ->with('info', 'Waktu ujian telah berakhir. Seluruh jawaban tersimpan telah dinilai otomatis.');
        }

        $examSession->update(['last_heartbeat_at' => now()]);
        $examSession->load('package:id,code,title,duration_minutes');

        $orderedIds = is_array($examSession->question_order_map)
            ? array_values(array_map('intval', $examSession->question_order_map))
            : [];

        $questionsMap = Question::query()
            ->with('options:id,question_id,label,option_text')
            ->whereIn('id', $orderedIds)
            ->get(['id', 'section_type', 'question_text', 'image_path'])
            ->keyBy('id');

        // KEAMANAN: JANGAN PERNAH kirimkan is_correct, score_weight, atau explanation saat ujian berlangsung!
        $questions = [];
        foreach ($orderedIds as $index => $qId) {
            $q = $questionsMap->get($qId);
            if (! $q) {
                continue;
            }
            $questions[] = [
                'number' => $index + 1,
                'id' => $q->id,
                'section_type' => $q->section_type->value,
                'question_text' => $q->question_text,
                'options' => $q->options->map(fn (QuestionOption $o) => [
                    'id' => $o->id,
                    'label' => $o->label,
                    'option_text' => $o->option_text,
                ])->values()->all(),
            ];
        }

        $savedAnswers = ExamAnswer::query()
            ->where('exam_session_id', $examSession->id)
            ->get(['question_id', 'question_option_id', 'is_doubtful'])
            ->mapWithKeys(fn (ExamAnswer $a) => [
                (string) $a->question_id => [
                    'option_id' => $a->question_option_id,
                    'is_doubtful' => (bool) $a->is_doubtful,
                ],
            ]);

        return Inertia::render('Student/Cat/Exam', [
            'session' => [
                'uuid' => $examSession->uuid,
                'package_code' => $examSession->package?->code,
                'package_title' => $examSession->package?->title,
                'duration_minutes' => $examSession->package?->duration_minutes ?? 100,
                'started_at' => $examSession->started_at?->format('H:i:s').' WIB',
                'ends_at_ms' => $examSession->ends_at->getTimestampMs(),
                'server_now_ms' => now()->getTimestampMs(),
                'remaining_seconds' => $examSession->remainingSeconds(),
            ],
            'questions' => $questions,
            'savedAnswers' => $savedAnswers,
        ]);
    }

    public function saveAnswer(Request $request, ExamSession $examSession): JsonResponse
    {
        $this->authorize('view', $examSession);

        if ($examSession->status->isFinished()) {
            return response()->json([
                'ok' => false,
                'expired' => true,
                'message' => 'Sesi ujian sudah berakhir.',
                'redirect_url' => route('student.cat.result', $examSession),
            ], 409);
        }

        // Enforce server clock: peserta tidak dapat memperpanjang waktu dari browser
        if (now()->greaterThan($examSession->ends_at)) {
            $this->scoringService->finalizeSession($examSession, ExamSessionStatus::AutoSubmitted);

            return response()->json([
                'ok' => false,
                'expired' => true,
                'message' => 'Waktu ujian telah habis dan jawaban telah dikumpulkan otomatis.',
                'redirect_url' => route('student.cat.result', $examSession),
            ], 409);
        }

        $validated = $request->validate([
            'question_id' => ['required', 'integer'],
            'question_option_id' => ['nullable', 'integer'],
            'is_doubtful' => ['sometimes', 'boolean'],
        ]);

        $questionId = (int) $validated['question_id'];
        $allowedQuestionIds = array_map('intval', $examSession->question_order_map ?? []);

        if (! in_array($questionId, $allowedQuestionIds, true)) {
            return response()->json([
                'ok' => false,
                'message' => 'Soal tidak termasuk dalam sesi ujian ini.',
            ], 422);
        }

        $optionId = isset($validated['question_option_id']) ? (int) $validated['question_option_id'] : null;

        if ($optionId !== null) {
            $belongs = QuestionOption::query()
                ->where('id', $optionId)
                ->where('question_id', $questionId)
                ->exists();

            if (! $belongs) {
                return response()->json([
                    'ok' => false,
                    'message' => 'Pilihan jawaban tidak sesuai dengan butir soal.',
                ], 422);
            }
        }

        $existing = ExamAnswer::query()
            ->where('exam_session_id', $examSession->id)
            ->where('question_id', $questionId)
            ->first();

        $isDoubtful = array_key_exists('is_doubtful', $validated)
            ? (bool) $validated['is_doubtful']
            : (bool) ($existing?->is_doubtful ?? false);

        $finalOptionId = array_key_exists('question_option_id', $validated)
            ? $optionId
            : $existing?->question_option_id;

        ExamAnswer::query()->updateOrCreate(
            [
                'exam_session_id' => $examSession->id,
                'question_id' => $questionId,
            ],
            [
                'question_option_id' => $finalOptionId,
                'is_doubtful' => $isDoubtful,
                'answered_at' => $finalOptionId ? now() : null,
            ]
        );

        $examSession->update(['last_heartbeat_at' => now()]);

        return response()->json([
            'ok' => true,
            'question_id' => $questionId,
            'option_id' => $finalOptionId,
            'is_doubtful' => $isDoubtful,
            'saved_at' => now()->format('H:i:s'),
            'server_now_ms' => now()->getTimestampMs(),
            'remaining_seconds' => $examSession->remainingSeconds(),
        ]);
    }

    public function syncTime(Request $request, ExamSession $examSession): JsonResponse
    {
        $this->authorize('view', $examSession);

        if ($examSession->status->isFinished()) {
            return response()->json([
                'finished' => true,
                'redirect_url' => route('student.cat.result', $examSession),
            ]);
        }

        if (now()->greaterThanOrEqualTo($examSession->ends_at)) {
            $this->scoringService->finalizeSession($examSession, ExamSessionStatus::AutoSubmitted);

            return response()->json([
                'finished' => true,
                'expired' => true,
                'redirect_url' => route('student.cat.result', $examSession),
            ]);
        }

        $examSession->update(['last_heartbeat_at' => now()]);

        return response()->json([
            'finished' => false,
            'server_now_ms' => now()->getTimestampMs(),
            'ends_at_ms' => $examSession->ends_at->getTimestampMs(),
            'remaining_seconds' => $examSession->remainingSeconds(),
        ]);
    }

    public function submit(Request $request, ExamSession $examSession): RedirectResponse
    {
        $this->authorize('view', $examSession);

        if ($examSession->status->isFinished()) {
            return redirect()
                ->route('student.cat.result', $examSession)
                ->with('info', 'Ujian Anda sudah dikumpulkan sebelumnya.');
        }

        $finalStatus = now()->greaterThan($examSession->ends_at)
            ? ExamSessionStatus::AutoSubmitted
            : ExamSessionStatus::Submitted;

        $result = $this->scoringService->finalizeSession($examSession, $finalStatus);

        $this->activityLogger->log(
            action: 'cat.submitted',
            description: "Peserta {$request->user()->name} menyelesaikan CAT (Skor total: {$result->total_score}, Lulus PG: ".($result->is_passed ? 'Ya' : 'Belum').').',
            subject: $examSession,
            request: $request,
        );

        return redirect()
            ->route('student.cat.result', $examSession)
            ->with('success', 'Jawaban ujian CAT Anda telah berhasil dikumpulkan dan dinilai oleh server.');
    }
}
