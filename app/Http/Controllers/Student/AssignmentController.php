<?php

namespace App\Http\Controllers\Student;

use App\Enums\SubmissionStatus;
use App\Http\Controllers\Controller;
use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class AssignmentController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function index(Request $request): Response
    {
        $student = $request->user();

        $submissionsMap = AssignmentSubmission::query()
            ->where('student_id', $student->id)
            ->get()
            ->keyBy('assignment_id');

        $assignments = Assignment::query()
            ->where('is_published', true)
            ->with(['category:id,name', 'teacher:id,name'])
            ->orderBy('due_at')
            ->paginate(12)
            ->through(function (Assignment $a) use ($submissionsMap): array {
                $sub = $submissionsMap->get($a->id);

                return [
                    'id' => $a->id,
                    'title' => $a->title,
                    'category_name' => $a->category?->name ?? 'Umum',
                    'teacher_name' => $a->teacher?->name ?? 'Pengajar',
                    'due_label' => $a->due_at?->format('d M Y, H:i').' WIB',
                    'is_overdue' => $a->due_at ? now()->greaterThan($a->due_at) : false,
                    'max_score' => $a->max_score,
                    'submission_status' => $sub?->status?->value ?? 'pending',
                    'submission_label' => $sub ? $sub->status->label() : 'Belum Dikumpulkan',
                    'score' => $sub?->score,
                ];
            });

        return Inertia::render('Student/Assignments/Index', [
            'assignments' => $assignments,
        ]);
    }

    public function show(Request $request, Assignment $assignment): Response
    {
        abort_unless($assignment->is_published, 404);
        $assignment->load(['category:id,name', 'teacher:id,name', 'material:id,title']);

        $submission = AssignmentSubmission::query()
            ->where('assignment_id', $assignment->id)
            ->where('student_id', $request->user()->id)
            ->first();

        return Inertia::render('Student/Assignments/Show', [
            'assignment' => [
                'id' => $assignment->id,
                'title' => $assignment->title,
                'description' => $assignment->description,
                'category_name' => $assignment->category?->name ?? 'Umum',
                'teacher_name' => $assignment->teacher?->name ?? 'Pengajar',
                'material_id' => $assignment->material_id,
                'material_title' => $assignment->material?->title,
                'has_attachment' => filled($assignment->attachment_path),
                'attachment_name' => $assignment->attachment_name,
                'google_form_url' => $assignment->google_form_url,
                'due_label' => $assignment->due_at?->format('d M Y, H:i').' WIB',
                'is_overdue' => $assignment->due_at ? now()->greaterThan($assignment->due_at) : false,
                'max_score' => $assignment->max_score,
            ],
            'submission' => $submission ? [
                'id' => $submission->id,
                'answer_text' => $submission->answer_text ?? '',
                'original_name' => $submission->original_name,
                'submitted_at' => $submission->submitted_at?->format('d M Y, H:i').' WIB',
                'status' => $submission->status->value,
                'status_label' => $submission->status->label(),
                'score' => $submission->score,
                'feedback' => $submission->feedback,
                'graded_at' => $submission->graded_at?->format('d M Y, H:i'),
                'can_edit' => $submission->status !== SubmissionStatus::Graded,
            ] : null,
        ]);
    }

    public function submit(Request $request, Assignment $assignment): RedirectResponse
    {
        abort_unless($assignment->is_published, 404);
        $student = $request->user();

        $existing = AssignmentSubmission::query()
            ->where('assignment_id', $assignment->id)
            ->where('student_id', $student->id)
            ->first();

        if ($existing && $existing->status === SubmissionStatus::Graded) {
            return back()->with('error', 'Tugas ini sudah dinilai oleh Guru dan tidak dapat diubah kembali.');
        }

        $validated = $request->validate([
            'answer_text' => ['nullable', 'string', 'max:15000'],
            'file' => ['nullable', 'file', 'mimes:pdf,doc,docx,jpg,jpeg,png', 'max:10240'],
        ], [
            'file.mimes' => 'Format file jawaban hanya mendukung PDF, DOC, DOCX, JPG, atau PNG.',
            'file.max' => 'Ukuran maksimal lampiran jawaban adalah 10 MB.',
        ]);

        if (empty(trim((string) ($validated['answer_text'] ?? ''))) && ! $request->hasFile('file') && ! $existing?->file_path) {
            throw ValidationException::withMessages([
                'answer_text' => 'Isi teks jawaban atau unggah file lampiran sebelum mengumpulkan tugas.',
            ]);
        }

        $filePath = $existing?->file_path;
        $originalName = $existing?->original_name;

        if ($request->hasFile('file')) {
            if ($filePath && Storage::disk('local')->exists($filePath)) {
                Storage::disk('local')->delete($filePath);
            }
            $uploaded = $request->file('file');
            $filePath = $uploaded->store('submissions', 'local');
            $originalName = $uploaded->getClientOriginalName();
        }

        $isLate = $assignment->due_at && now()->greaterThan($assignment->due_at);

        $submission = AssignmentSubmission::query()->updateOrCreate(
            [
                'assignment_id' => $assignment->id,
                'student_id' => $student->id,
            ],
            [
                'answer_text' => $validated['answer_text'] ?? null,
                'file_path' => $filePath,
                'original_name' => $originalName,
                'submitted_at' => now(),
                'status' => $isLate ? SubmissionStatus::Late->value : SubmissionStatus::Submitted->value,
            ]
        );

        $this->activityLogger->log(
            action: 'student.assignment.submitted',
            description: "Siswa {$student->name} mengumpulkan tugas \"{$assignment->title}\".",
            subject: $submission,
            request: $request,
        );

        return back()->with('success', 'Jawaban tugas Anda berhasil dikumpulkan.');
    }

    public function downloadAttachment(Assignment $assignment): BinaryFileResponse
    {
        abort_unless($assignment->is_published, 404);
        abort_if(! $assignment->attachment_path || ! Storage::disk('local')->exists($assignment->attachment_path), 404);

        return response()->download(
            Storage::disk('local')->path($assignment->attachment_path),
            $assignment->attachment_name ?? 'lampiran-tugas.pdf'
        );
    }
}
