<?php

namespace App\Services;

use App\Enums\ExamSessionStatus;
use App\Enums\QuestionSection;
use App\Models\ExamAnswer;
use App\Models\ExamResult;
use App\Models\ExamResultDetail;
use App\Models\ExamSession;
use App\Models\Question;
use Illuminate\Support\Facades\DB;

/**
 * Mesin perhitungan nilai CAT CPNS murni di sisi server (anti-manipulasi frontend).
 * - TWK & TIU: benar = 5, salah/kosong = 0.
 * - TKP: bobot per opsi 1..5, kosong = 0 (tanpa benar/salah biner).
 * - Passing grade dibaca dinamis dari paket ujian terkait.
 */
class CatScoringService
{
    public function finalizeSession(
        ExamSession $session,
        ExamSessionStatus $finalStatus = ExamSessionStatus::Submitted,
    ): ExamResult {
        return DB::transaction(function () use ($session, $finalStatus): ExamResult {
            /** @var ExamSession $lockedSession */
            $lockedSession = ExamSession::query()
                ->with(['package', 'result'])
                ->whereKey($session->id)
                ->lockForUpdate()
                ->firstOrFail();

            // Idempoten: cegah duplikasi pengiriman & perhitungan ulang jika sesi sudah selesai
            if ($lockedSession->status->isFinished() && $lockedSession->result) {
                return $lockedSession->result;
            }

            $package = $lockedSession->package;
            $questionIds = is_array($lockedSession->question_order_map)
                ? array_values(array_map('intval', $lockedSession->question_order_map))
                : [];

            $questions = Question::query()
                ->whereIn('id', $questionIds)
                ->get(['id', 'section_type'])
                ->keyBy('id');

            $answers = ExamAnswer::query()
                ->with('option:id,question_id,is_correct,score_weight')
                ->where('exam_session_id', $lockedSession->id)
                ->whereNotNull('question_option_id')
                ->get()
                ->keyBy('question_id');

            $sections = [
                QuestionSection::TWK->value => [
                    'total_questions' => 0,
                    'answered_questions' => 0,
                    'correct_answers' => 0,
                    'score' => 0,
                    'passing_grade' => $package->twk_passing_grade,
                ],
                QuestionSection::TIU->value => [
                    'total_questions' => 0,
                    'answered_questions' => 0,
                    'correct_answers' => 0,
                    'score' => 0,
                    'passing_grade' => $package->tiu_passing_grade,
                ],
                QuestionSection::TKP->value => [
                    'total_questions' => 0,
                    'answered_questions' => 0,
                    'correct_answers' => null,
                    'score' => 0,
                    'passing_grade' => $package->tkp_passing_grade,
                ],
            ];

            $answeredCount = 0;

            foreach ($questionIds as $qId) {
                $question = $questions->get($qId);
                if (! $question) {
                    continue;
                }

                $secKey = $question->section_type->value;
                $sections[$secKey]['total_questions']++;

                $answer = $answers->get($qId);
                if (! $answer || ! $answer->option || $answer->option->question_id !== $qId) {
                    continue;
                }

                $answeredCount++;
                $sections[$secKey]['answered_questions']++;

                if ($question->section_type === QuestionSection::TKP) {
                    $sections[$secKey]['score'] += (int) $answer->option->score_weight;
                } else {
                    if ($answer->option->is_correct) {
                        $sections[$secKey]['correct_answers']++;
                        $sections[$secKey]['score'] += 5;
                    }
                }
            }

            $twkScore = $sections['TWK']['score'];
            $tiuScore = $sections['TIU']['score'];
            $tkpScore = $sections['TKP']['score'];
            $totalScore = $twkScore + $tiuScore + $tkpScore;

            $twkPassed = $twkScore >= $package->twk_passing_grade;
            $tiuPassed = $tiuScore >= $package->tiu_passing_grade;
            $tkpPassed = $tkpScore >= $package->tkp_passing_grade;
            $isPassed = $twkPassed && $tiuPassed && $tkpPassed;

            $now = now();
            $effectiveSubmitted = $now->greaterThan($lockedSession->ends_at)
                ? $lockedSession->ends_at
                : $now;

            $durationUsed = max(0, (int) $lockedSession->started_at->diffInSeconds($effectiveSubmitted, false));
            $totalQuestions = count($questionIds);

            $lockedSession->update([
                'status' => $finalStatus->value,
                'submitted_at' => $now,
                'last_heartbeat_at' => $now,
            ]);

            $result = ExamResult::query()->updateOrCreate(
                ['exam_session_id' => $lockedSession->id],
                [
                    'exam_package_id' => $lockedSession->exam_package_id,
                    'exam_schedule_id' => $lockedSession->exam_schedule_id,
                    'student_id' => $lockedSession->student_id,
                    'twk_score' => $twkScore,
                    'tiu_score' => $tiuScore,
                    'tkp_score' => $tkpScore,
                    'total_score' => $totalScore,
                    'twk_passed' => $twkPassed,
                    'tiu_passed' => $tiuPassed,
                    'tkp_passed' => $tkpPassed,
                    'is_passed' => $isPassed,
                    'answered_count' => $answeredCount,
                    'unanswered_count' => max(0, $totalQuestions - $answeredCount),
                    'duration_used_seconds' => $durationUsed,
                    'calculated_at' => $now,
                ]
            );

            $passedMap = [
                'TWK' => $twkPassed,
                'TIU' => $tiuPassed,
                'TKP' => $tkpPassed,
            ];

            foreach ($sections as $secKey => $data) {
                ExamResultDetail::query()->updateOrCreate(
                    [
                        'exam_result_id' => $result->id,
                        'section_type' => $secKey,
                    ],
                    [
                        'total_questions' => $data['total_questions'],
                        'answered_questions' => $data['answered_questions'],
                        'correct_answers' => $data['correct_answers'],
                        'score' => $data['score'],
                        'max_score' => $data['total_questions'] * 5,
                        'passing_grade' => $data['passing_grade'],
                        'is_passed' => $passedMap[$secKey],
                    ]
                );
            }

            return $result->load('details');
        });
    }
}
