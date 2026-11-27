<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\ExamPackage;
use App\Models\ExamSchedule;
use App\Models\User;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ExamScheduleController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function index(): Response
    {
        $schedules = ExamSchedule::query()
            ->with([
                'package:id,code,title,duration_minutes,twk_count,tiu_count,tkp_count',
                'participants:id,name,email',
            ])
            ->withCount(['sessions', 'participants'])
            ->latest('start_at')
            ->get()
            ->map(fn (ExamSchedule $s) => [
                'id' => $s->id,
                'exam_package_id' => $s->exam_package_id,
                'package_code' => $s->package?->code,
                'package_title' => $s->package?->title,
                'duration_minutes' => $s->package?->duration_minutes ?? 100,
                'title' => $s->title,
                'description' => $s->description,
                'start_at' => $s->start_at?->format('Y-m-d\TH:i'),
                'end_at' => $s->end_at?->format('Y-m-d\TH:i'),
                'start_label' => $s->start_at?->format('d M Y, H:i').' WIB',
                'end_label' => $s->end_at?->format('d M Y, H:i').' WIB',
                'start_iso' => $s->start_at?->toIso8601String(),
                'end_iso' => $s->end_at?->toIso8601String(),
                'max_participants' => $s->max_participants,
                'enrollment_type' => $s->enrollment_type,
                'access_token' => $s->access_token,
                'meet_url' => $s->meet_url,
                'status' => $s->status,
                'sessions_count' => $s->sessions_count,
                'participants_count' => $s->participants_count,
                'participant_ids' => $s->participants->pluck('id')->values()->all(),
            ]);

        return Inertia::render('Admin/ExamSchedules/Index', [
            'schedules' => $schedules,
            'packages' => ExamPackage::query()
                ->withCount('questions')
                ->orderBy('title')
                ->get(['id', 'code', 'title', 'status', 'duration_minutes']),
            'students' => User::query()
                ->whereHas('role', fn ($q) => $q->where('name', UserRole::Siswa->value))
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'email']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateSchedule($request);

        $schedule = DB::transaction(function () use ($validated, $request): ExamSchedule {
            $schedule = ExamSchedule::query()->create([
                'exam_package_id' => $validated['exam_package_id'],
                'created_by' => $request->user()->id,
                'title' => $validated['title'],
                'description' => $validated['description'] ?? null,
                'start_at' => $validated['start_at'],
                'end_at' => $validated['end_at'],
                'max_participants' => $validated['max_participants'] ?? null,
                'enrollment_type' => $validated['enrollment_type'],
                'access_token' => ! empty($validated['access_token']) ? strtoupper(trim($validated['access_token'])) : null,
                'meet_url' => $validated['meet_url'] ?? null,
                'status' => $validated['status'],
            ]);

            if ($validated['enrollment_type'] === 'assigned') {
                $schedule->participants()->sync($validated['participant_ids'] ?? []);
            }

            return $schedule;
        });

        $this->activityLogger->log(
            action: 'admin.exam_schedule.created',
            description: "Admin membuat jadwal ujian CAT: {$schedule->title}.",
            subject: $schedule,
            request: $request,
        );

        return back()->with('success', "Jadwal ujian \"{$schedule->title}\" berhasil dibuat.");
    }

    public function update(Request $request, ExamSchedule $examSchedule): RedirectResponse
    {
        $validated = $this->validateSchedule($request);

        DB::transaction(function () use ($examSchedule, $validated): void {
            $examSchedule->update([
                'exam_package_id' => $validated['exam_package_id'],
                'title' => $validated['title'],
                'description' => $validated['description'] ?? null,
                'start_at' => $validated['start_at'],
                'end_at' => $validated['end_at'],
                'max_participants' => $validated['max_participants'] ?? null,
                'enrollment_type' => $validated['enrollment_type'],
                'access_token' => ! empty($validated['access_token']) ? strtoupper(trim($validated['access_token'])) : null,
                'meet_url' => $validated['meet_url'] ?? null,
                'status' => $validated['status'],
            ]);

            if ($validated['enrollment_type'] === 'assigned') {
                $examSchedule->participants()->sync($validated['participant_ids'] ?? []);
            } else {
                $examSchedule->participants()->detach();
            }
        });

        $this->activityLogger->log(
            action: 'admin.exam_schedule.updated',
            description: "Admin memperbarui jadwal ujian CAT: {$examSchedule->title}.",
            subject: $examSchedule,
            request: $request,
        );

        return back()->with('success', "Jadwal ujian \"{$examSchedule->title}\" berhasil diperbarui.");
    }

    public function destroy(Request $request, ExamSchedule $examSchedule): RedirectResponse
    {
        $title = $examSchedule->title;
        $examSchedule->delete();

        $this->activityLogger->log(
            action: 'admin.exam_schedule.deleted',
            description: "Admin menghapus jadwal ujian CAT: {$title}.",
            request: $request,
        );

        return back()->with('success', "Jadwal ujian \"{$title}\" berhasil dihapus.");
    }

    /**
     * @return array<string, mixed>
     */
    private function validateSchedule(Request $request): array
    {
        return $request->validate([
            'exam_package_id' => ['required', 'integer', 'exists:exam_packages,id'],
            'title' => ['required', 'string', 'max:200'],
            'description' => ['nullable', 'string'],
            'start_at' => ['required', 'date'],
            'end_at' => ['required', 'date', 'after:start_at'],
            'max_participants' => ['nullable', 'integer', 'min:1', 'max:100000'],
            'enrollment_type' => ['required', Rule::in(['open', 'assigned'])],
            'participant_ids' => ['array'],
            'participant_ids.*' => ['integer', 'exists:users,id'],
            'access_token' => ['nullable', 'string', 'max:32'],
            'meet_url' => ['nullable', 'url:http,https', 'max:500'],
            'status' => ['required', Rule::in(['scheduled', 'ongoing', 'completed', 'cancelled'])],
        ], [
            'end_at.after' => 'Waktu selesai ujian harus lebih lambat daripada waktu mulai.',
        ]);
    }
}
