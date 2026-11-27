<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\Quiz;
use App\Models\QuizAnswer;
use App\Models\QuizAttempt;
use App\Models\User;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class QuizController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function index(Request $request): Response
    {
        $student = $request->user();
        $this->expireStaleAttemptsForStudent($student->id);

        $attemptsByQuiz = QuizAttempt::query()
            ->where('student_id', $student->id)
            ->latest('created_at')
            ->get()
            ->groupBy('quiz_id');

        $quizzes = Quiz::query()
            ->where('is_published', true)
            ->with(['category:id,name', 'teacher:id,name'])
            ->withCount('questions')
            ->latest('created_at')
            ->paginate(12)
            ->through(function (Quiz $q) use ($attemptsByQuiz): array {
                $myAttempts = $attemptsByQuiz->get($q->id, collect());
                $completed = $myAttempts->whereIn('status', ['submitted', 'expired']);
                $submitted = $myAttempts->where('status', 'submitted');
                $activeAttempt = $myAttempts->firstWhere('status', 'in_progress');

                return [
                    'id' => $q->id,
                    'title' => $q->title,
                    'description' => $q->description,
                    'quiz_type' => $q->quiz_type,
                    'category_name' => $q->category?->name ?? 'Umum',
                    'teacher_name' => $q->teacher?->name ?? 'Pengajar',
                    'duration_minutes' => $q->duration_minutes,
                    'max_attempts' => $q->max_attempts,
                    'passing_score' => $q->passing_score,
                    'questions_count' => $q->questions_count,
                    'google_form_url' => $q->google_form_url,
                    'attempts_used' => $completed->count(),
                    'best_score' => $submitted->isNotEmpty() ? (float) $submitted->max('score') : null,
                    'latest_attempt_id' => $completed->first()?->id,
                    'active_attempt_id' => $activeAttempt?->id,
                    'can_start' => $q->questions_count > 0 && ($activeAttempt !== null || $completed->count() < $q->max_attempts),
                ];
            });

        return Inertia::render('Student/Quizzes/Index', [
            'quizzes' => $quizzes,
        ]);
    }

    public function start(Request $request, Quiz $quiz): RedirectResponse
    {
        abort_unless($quiz->is_published, 404);
        $student = $request->user();

        $questionsCount = $quiz->questions()->count();
        if ($questionsCount === 0) {
            return back()->with('warning', 'Kuis ini belum memiliki pertanyaan.');
        }

        $result = DB::transaction(function () use ($quiz, $student, $questionsCount): array {
            // Kunci baris siswa untuk mencegah race condition klik ganda
            User::query()->whereKey($student->id)->lockForUpdate()->first();

            $this->expireStaleAttemptsForStudent($student->id, $quiz->id);

            $existingActive = QuizAttempt::query()
                ->where('quiz_id', $quiz->id)
                ->where('student_id', $student->id)
                ->where('status', 'in_progress')
                ->first();

            if ($existingActive) {
                return ['ok' => true, 'attempt' => $existingActive];
            }

            $usedCount = QuizAttempt::query()
                ->where('quiz_id', $quiz->id)
                ->where('student_id', $student->id)
                ->whereIn('status', ['submitted', 'expired'])
                ->count();

            if ($usedCount >= $quiz->max_attempts) {
                return ['ok' => false, 'attempt' => null];
            }

            $attempt = QuizAttempt::query()->create([
                'quiz_id' => $quiz->id,
                'student_id' => $student->id,
                'started_at' => now(),
                'expires_at' => now()->addMinutes($quiz->duration_minutes),
                'status' => 'in_progress',
                'total_questions' => $questionsCount,
            ]);

            return ['ok' => true, 'attempt' => $attempt];
        });

        if (! $result['ok'] || ! $result['attempt']) {
            return back()->with('error', "Anda telah mencapai batas maksimal {$quiz->max_attempts} kali percobaan untuk kuis ini.");
        }

        return redirect()->route('student.quizzes.take', [$quiz, $result['attempt']]);
    }

    public function take(Request $request, Quiz $quiz, QuizAttempt $attempt): Response|RedirectResponse
    {
        abort_unless($attempt->student_id === $request->user()->id && $attempt->quiz_id === $quiz->id, 403);

        if ($attempt->status === 'in_progress' && $attempt->expires_at && now()->greaterThanOrEqualTo($attempt->expires_at)) {
            $attempt->update([
                'status' => 'expired',
                'submitted_at' => $attempt->expires_at,
                'score' => 0,
            ]);

            return redirect()
                ->route('student.quizzes.result', [$quiz, $attempt])
                ->with('warning', 'Waktu pengerjaan kuis telah berakhir.');
        }

        if ($attempt->status !== 'in_progress') {
            return redirect()->route('student.quizzes.result', [$quiz, $attempt]);
        }

        $quiz->load(['questions.options']);

        return Inertia::render('Student/Quizzes/Take', [
            'quiz' => [
                'id' => $quiz->id,
                'title' => $quiz->title,
                'duration_minutes' => $quiz->duration_minutes,
                'passing_score' => $quiz->passing_score,
            ],
            'attempt' => [
                'id' => $attempt->id,
                'remaining_seconds' => max(0, (int) now()->diffInSeconds($attempt->expires_at, false)),
                'expires_at_ms' => $attempt->expires_at?->getTimestampMs(),
                'server_now_ms' => now()->getTimestampMs(),
            ],
            // Penting: JANGAN pernah kirimkan is_correct atau explanation saat ujian/kuis berlangsung!
            'questions' => $quiz->questions->map(fn ($q) => [
                'id' => $q->id,
                'question_text' => $q->question_text,
                'points' => $q->points,
                'options' => $q->options->map(fn ($o) => [
                    'id' => $o->id,
                    'label' => $o->label,
                    'option_text' => $o->option_text,
                ])->values(),
            ])->values(),
        ]);
    }

    public function submit(Request $request, Quiz $quiz, QuizAttempt $attempt): RedirectResponse
    {
        abort_unless($attempt->student_id === $request->user()->id && $attempt->quiz_id === $quiz->id, 403);

        if ($attempt->status !== 'in_progress') {
            return redirect()->route('student.quizzes.result', [$quiz, $attempt]);
        }

        $validated = $request->validate([
            'answers' => ['array'],
            'answers.*' => ['nullable', 'integer'],
        ]);

        $submittedAnswers = $validated['answers'] ?? [];
        $expiredLate = false;

        DB::transaction(function () use ($quiz, $attempt, $submittedAnswers, &$expiredLate): void {
            /** @var QuizAttempt $locked */
            $locked = QuizAttempt::query()->whereKey($attempt->id)->lockForUpdate()->firstOrFail();
            if ($locked->status !== 'in_progress') {
                return;
            }

            // Enforce batas waktu di sisi server (toleransi latensi jaringan 15 detik untuk auto-submit timer)
            if ($locked->expires_at && now()->greaterThan($locked->expires_at->copy()->addSeconds(15))) {
                $expiredLate = true;
                $locked->update([
                    'submitted_at' => now(),
                    'status' => 'expired',
                    'score' => 0,
                    'total_correct' => 0,
                ]);

                return;
            }

            $questions = $quiz->questions()->with('options')->get();
            $totalPointsPossible = max(1, (int) $questions->sum('points'));
            $earnedPoints = 0;
            $correctCount = 0;

            foreach ($questions as $question) {
                $chosenOptId = isset($submittedAnswers[$question->id])
                    ? (int) $submittedAnswers[$question->id]
                    : null;

                $chosenOpt = $chosenOptId
                    ? $question->options->firstWhere('id', $chosenOptId)
                    : null;

                $isCorrect = $chosenOpt ? (bool) $chosenOpt->is_correct : false;
                $pts = $isCorrect ? $question->points : 0;

                if ($isCorrect) {
                    $correctCount++;
                    $earnedPoints += $pts;
                }

                QuizAnswer::query()->updateOrCreate(
                    [
                        'quiz_attempt_id' => $locked->id,
                        'quiz_question_id' => $question->id,
                    ],
                    [
                        'quiz_option_id' => $chosenOpt?->id,
                        'is_correct' => $isCorrect,
                        'points_earned' => $pts,
                    ]
                );
            }

            $scorePercent = round(($earnedPoints / $totalPointsPossible) * 100, 2);

            $locked->update([
                'submitted_at' => now(),
                'status' => 'submitted',
                'score' => $scorePercent,
                'total_correct' => $correctCount,
                'total_questions' => $questions->count(),
            ]);
        });

        if ($expiredLate) {
            $this->activityLogger->log(
                action: 'student.quiz.expired_late_submit',
                description: "Pengiriman kuis \"{$quiz->title}\" ditolak karena melewati batas waktu server.",
                subject: $attempt,
                request: $request,
            );

            return redirect()
                ->route('student.quizzes.result', [$quiz, $attempt])
                ->with('warning', 'Batas waktu kuis telah habis sebelum jawaban dikirim.');
        }

        $this->activityLogger->log(
            action: 'student.quiz.submitted',
            description: "Siswa {$request->user()->name} menyelesaikan kuis \"{$quiz->title}\".",
            subject: $attempt,
            request: $request,
        );

        return redirect()
            ->route('student.quizzes.result', [$quiz, $attempt])
            ->with('success', 'Kuis berhasil dikumpulkan dan dinilai secara otomatis.');
    }

    public function result(Request $request, Quiz $quiz, QuizAttempt $attempt): Response
    {
        abort_unless($attempt->student_id === $request->user()->id && $attempt->quiz_id === $quiz->id, 403);

        $attempt->load('answers');
        $answersMap = $attempt->answers->keyBy('quiz_question_id');
        $quiz->load('questions.options');

        $review = $quiz->show_explanation
            ? $quiz->questions->map(function ($q) use ($answersMap): array {
                $ans = $answersMap->get($q->id);
                $correctOpt = $q->options->firstWhere('is_correct', true);
                $chosenOpt = $ans?->quiz_option_id ? $q->options->firstWhere('id', $ans->quiz_option_id) : null;

                return [
                    'id' => $q->id,
                    'question_text' => $q->question_text,
                    'chosen_label' => $chosenOpt?->label,
                    'chosen_text' => $chosenOpt?->option_text,
                    'correct_label' => $correctOpt?->label,
                    'correct_text' => $correctOpt?->option_text,
                    'is_correct' => (bool) ($ans?->is_correct ?? false),
                    'explanation' => $q->explanation,
                ];
            })->values()
            : [];

        return Inertia::render('Student/Quizzes/Result', [
            'quiz' => [
                'id' => $quiz->id,
                'title' => $quiz->title,
                'passing_score' => $quiz->passing_score,
                'show_explanation' => $quiz->show_explanation,
            ],
            'attempt' => [
                'id' => $attempt->id,
                'score' => (float) $attempt->score,
                'total_correct' => $attempt->total_correct,
                'total_questions' => $attempt->total_questions,
                'passed' => $attempt->status === 'submitted' && $attempt->score >= $quiz->passing_score,
                'submitted_at' => ($attempt->submitted_at ?? $attempt->expires_at)?->format('d M Y, H:i').' WIB',
            ],
            'review' => $review,
        ]);
    }

    private function expireStaleAttemptsForStudent(int $studentId, ?int $quizId = null): void
    {
        QuizAttempt::query()
            ->where('student_id', $studentId)
            ->when($quizId, fn ($q) => $q->where('quiz_id', $quizId))
            ->where('status', 'in_progress')
            ->whereNotNull('expires_at')
            ->where('expires_at', '<=', now())
            ->update([
                'status' => 'expired',
                'submitted_at' => now(),
                'score' => 0,
            ]);
    }
}
