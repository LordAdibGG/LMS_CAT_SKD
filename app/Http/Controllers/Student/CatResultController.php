<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\ExamAnswer;
use App\Models\ExamPackage;
use App\Models\ExamResult;
use App\Models\ExamSession;
use App\Models\Question;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CatResultController extends Controller
{
    public function show(Request $request, ExamSession $examSession): Response|RedirectResponse
    {
        $this->authorize('view', $examSession);

        if (! $examSession->status->isFinished()) {
            return redirect()->route('student.cat.exam', $examSession);
        }

        $examSession->load(['package', 'result.details']);
        $package = $examSession->package;
        $result = $examSession->result;

        abort_if(! $result, 404);

        $canShowScore = (bool) $package->show_result_immediately;

        $review = [];
        if ($canShowScore && $package->show_explanation) {
            $orderedIds = is_array($examSession->question_order_map)
                ? array_values(array_map('intval', $examSession->question_order_map))
                : [];

            $questionsMap = Question::query()
                ->with('options:id,question_id,label,option_text,is_correct,score_weight')
                ->whereIn('id', $orderedIds)
                ->get()
                ->keyBy('id');

            $answersMap = ExamAnswer::query()
                ->where('exam_session_id', $examSession->id)
                ->get()
                ->keyBy('question_id');

            foreach ($orderedIds as $idx => $qId) {
                $q = $questionsMap->get($qId);
                if (! $q) {
                    continue;
                }
                $ans = $answersMap->get($qId);
                $chosenOpt = $ans?->question_option_id
                    ? $q->options->firstWhere('id', $ans->question_option_id)
                    : null;
                $bestOpt = $q->section_type->value === 'TKP'
                    ? $q->options->sortByDesc('score_weight')->first()
                    : $q->options->firstWhere('is_correct', true);

                $review[] = [
                    'number' => $idx + 1,
                    'section_type' => $q->section_type->value,
                    'question_text' => $q->question_text,
                    'chosen_label' => $chosenOpt?->label,
                    'chosen_text' => $chosenOpt?->option_text,
                    'points_earned' => $chosenOpt ? (int) $chosenOpt->score_weight : 0,
                    'best_label' => $bestOpt?->label,
                    'best_text' => $bestOpt?->option_text,
                    'best_weight' => $bestOpt ? (int) $bestOpt->score_weight : 5,
                    'explanation' => $q->explanation,
                ];
            }
        }

        return Inertia::render('Student/Cat/Result', [
            'canShowScore' => $canShowScore,
            'package' => [
                'id' => $package->id,
                'code' => $package->code,
                'title' => $package->title,
                'show_ranking' => $package->show_ranking,
                'show_explanation' => $package->show_explanation,
            ],
            'session' => [
                'uuid' => $examSession->uuid,
                'status_label' => $examSession->status->label(),
                'submitted_at' => $examSession->submitted_at?->format('d M Y, H:i').' WIB',
            ],
            'result' => $canShowScore ? [
                'twk_score' => $result->twk_score,
                'tiu_score' => $result->tiu_score,
                'tkp_score' => $result->tkp_score,
                'total_score' => $result->total_score,
                'twk_passed' => $result->twk_passed,
                'tiu_passed' => $result->tiu_passed,
                'tkp_passed' => $result->tkp_passed,
                'is_passed' => $result->is_passed,
                'answered_count' => $result->answered_count,
                'unanswered_count' => $result->unanswered_count,
                'duration_used_minutes' => round($result->duration_used_seconds / 60, 1),
                'details' => $result->details->map(fn ($d) => [
                    'section_type' => $d->section_type->value,
                    'total_questions' => $d->total_questions,
                    'answered_questions' => $d->answered_questions,
                    'correct_answers' => $d->correct_answers,
                    'score' => $d->score,
                    'max_score' => $d->max_score,
                    'passing_grade' => $d->passing_grade,
                    'is_passed' => $d->is_passed,
                ])->values(),
            ] : null,
            'review' => $review,
        ]);
    }

    public function history(Request $request): Response
    {
        $student = $request->user();

        $results = ExamResult::query()
            ->where('student_id', $student->id)
            ->with([
                'package:id,code,title,show_result_immediately,show_ranking',
                'session:id,uuid,status',
            ])
            ->latest('calculated_at')
            ->paginate(12)
            ->through(fn (ExamResult $r) => [
                'id' => $r->id,
                'session_uuid' => $r->session?->uuid,
                'package_id' => $r->exam_package_id,
                'package_code' => $r->package?->code ?? '-',
                'package_title' => $r->package?->title ?? '-',
                'can_show_score' => (bool) ($r->package?->show_result_immediately ?? true),
                'show_ranking' => (bool) ($r->package?->show_ranking ?? false),
                'twk' => $r->package?->show_result_immediately ? $r->twk_score : null,
                'tiu' => $r->package?->show_result_immediately ? $r->tiu_score : null,
                'tkp' => $r->package?->show_result_immediately ? $r->tkp_score : null,
                'total' => $r->package?->show_result_immediately ? $r->total_score : null,
                'is_passed' => $r->package?->show_result_immediately ? $r->is_passed : null,
                'duration_minutes' => (int) round($r->duration_used_seconds / 60),
                'calculated_at' => $r->calculated_at?->format('d M Y, H:i').' WIB',
            ]);

        return Inertia::render('Student/Cat/History', [
            'results' => $results,
        ]);
    }

    public function ranking(Request $request): Response
    {
        $student = $request->user();

        $packages = ExamPackage::query()
            ->where('status', 'published')
            ->where('show_ranking', true)
            ->orderBy('title')
            ->get(['id', 'code', 'title']);

        $selectedPackageId = $request->query('package_id')
            ? (int) $request->query('package_id')
            : ($packages->first()?->id ?? 0);

        $selectedPackage = $packages->firstWhere('id', $selectedPackageId);

        $rows = collect();
        $myRank = null;

        if ($selectedPackage) {
            $allOrdered = ExamResult::query()
                ->where('exam_package_id', $selectedPackage->id)
                ->with(['student:id,name', 'student.profile:id,user_id,target_instansi'])
                ->orderByDesc('is_passed')
                ->orderByDesc('total_score')
                ->orderByDesc('tkp_score')
                ->orderByDesc('tiu_score')
                ->orderByDesc('twk_score')
                ->orderBy('duration_used_seconds')
                ->get();

            $rows = $allOrdered->values()->map(function (ExamResult $r, int $idx) use ($student, &$myRank): array {
                $rank = $idx + 1;
                $isMe = $r->student_id === $student->id;
                if ($isMe && $myRank === null) {
                    $myRank = $rank;
                }

                return [
                    'rank' => $rank,
                    'id' => $r->id,
                    'student_name' => $r->student?->name ?? 'Peserta',
                    'target_instansi' => $r->student?->profile?->target_instansi ?? '-',
                    'twk' => $r->twk_score,
                    'tiu' => $r->tiu_score,
                    'tkp' => $r->tkp_score,
                    'total' => $r->total_score,
                    'is_passed' => $r->is_passed,
                    'duration_minutes' => (int) round($r->duration_used_seconds / 60),
                    'is_me' => $isMe,
                ];
            })->take(100);
        }

        return Inertia::render('Student/Cat/Ranking', [
            'packages' => $packages,
            'selectedPackageId' => $selectedPackage ? (string) $selectedPackage->id : '',
            'rankings' => $rows->values(),
            'myRank' => $myRank,
        ]);
    }
}
