<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ExamSessionStatus;
use App\Http\Controllers\Controller;
use App\Models\ExamPackage;
use App\Models\ExamSession;
use App\Services\ActivityLogger;
use App\Services\CatScoringService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MonitoringController extends Controller
{
    public function __construct(
        private readonly CatScoringService $scoringService,
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function index(Request $request): Response
    {
        $status = (string) $request->query('status', 'all');
        $packageId = $request->query('package_id');

        $query = ExamSession::query()
            ->with([
                'student:id,name,email',
                'package:id,code,title,duration_minutes',
                'schedule:id,title',
                'result:id,exam_session_id,total_score,is_passed',
            ])
            ->withCount([
                'answers as answered_count' => fn ($q) => $q->whereNotNull('question_option_id'),
                'answers as doubtful_count' => fn ($q) => $q->where('is_doubtful', true),
            ]);

        if (in_array($status, ['in_progress', 'submitted', 'auto_submitted', 'disqualified'], true)) {
            $query->where('status', $status);
        }

        if ($packageId && is_numeric($packageId)) {
            $query->where('exam_package_id', (int) $packageId);
        }

        $sessions = $query
            ->latest('started_at')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (ExamSession $s) => [
                'id' => $s->id,
                'uuid' => $s->uuid,
                'studentName' => $s->student?->name ?? '-',
                'studentEmail' => $s->student?->email ?? '-',
                'packageCode' => $s->package?->code ?? '-',
                'packageTitle' => $s->package?->title ?? '-',
                'scheduleTitle' => $s->schedule?->title ?? 'Akses Paket Langsung',
                'status' => $s->status->value,
                'statusLabel' => $s->status->label(),
                'isFinished' => $s->status->isFinished(),
                'startedAt' => $s->started_at?->format('d M Y, H:i'),
                'endsAt' => $s->ends_at?->format('H:i').' WIB',
                'remainingSeconds' => $s->remainingSeconds(),
                'answeredCount' => $s->answered_count,
                'doubtfulCount' => $s->doubtful_count,
                'totalQuestions' => is_array($s->question_order_map) ? count($s->question_order_map) : 0,
                'lastHeartbeat' => $s->last_heartbeat_at?->diffForHumans() ?? '-',
                'totalScore' => $s->result?->total_score,
                'isPassed' => $s->result?->is_passed,
            ]);

        return Inertia::render('Admin/Monitoring/Index', [
            'sessions' => $sessions,
            'packages' => ExamPackage::query()->orderBy('title')->get(['id', 'code', 'title']),
            'summary' => [
                'inProgress' => ExamSession::query()->where('status', ExamSessionStatus::InProgress->value)->count(),
                'submitted' => ExamSession::query()->whereIn('status', [ExamSessionStatus::Submitted->value, ExamSessionStatus::AutoSubmitted->value])->count(),
                'disqualified' => ExamSession::query()->where('status', ExamSessionStatus::Disqualified->value)->count(),
            ],
            'filters' => [
                'status' => $status,
                'package_id' => $packageId ? (string) $packageId : 'all',
            ],
        ]);
    }

    public function forceFinish(Request $request, ExamSession $examSession): RedirectResponse
    {
        if ($examSession->status->isFinished()) {
            return back()->with('info', 'Sesi ujian peserta ini sudah selesai sebelumnya.');
        }

        $result = $this->scoringService->finalizeSession($examSession, ExamSessionStatus::AutoSubmitted);

        $this->activityLogger->log(
            action: 'admin.exam_session.force_finished',
            description: "Admin menyelesaikan paksa sesi ujian #{$examSession->id} dengan skor akhir {$result->total_score}.",
            subject: $examSession,
            request: $request,
        );

        return back()->with('success', "Sesi ujian berhasil diakhiri dan dinilai otomatis (Total skor: {$result->total_score}).");
    }
}
