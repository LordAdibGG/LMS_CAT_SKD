<?php

namespace App\Http\Controllers\Teacher;

use App\Enums\SubmissionStatus;
use App\Http\Controllers\Controller;
use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\Category;
use App\Models\LearningMaterial;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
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
        $teacher = $request->user();

        $assignments = Assignment::query()
            ->where('teacher_id', $teacher->id)
            ->with(['category:id,name', 'material:id,title'])
            ->withCount([
                'submissions',
                'submissions as pending_count' => fn ($q) => $q->whereIn('status', [
                    SubmissionStatus::Submitted->value,
                    SubmissionStatus::Late->value,
                ]),
                'submissions as graded_count' => fn ($q) => $q->where('status', SubmissionStatus::Graded->value),
            ])
            ->latest('created_at')
            ->paginate(12)
            ->through(fn (Assignment $a) => [
                'id' => $a->id,
                'title' => $a->title,
                'description' => $a->description,
                'category_id' => $a->category_id,
                'category_name' => $a->category?->name ?? 'Umum',
                'material_id' => $a->material_id,
                'material_title' => $a->material?->title,
                'google_form_url' => $a->google_form_url,
                'attachment_name' => $a->attachment_name,
                'due_at' => $a->due_at?->format('Y-m-d\TH:i'),
                'due_label' => $a->due_at?->format('d M Y, H:i').' WIB',
                'max_score' => $a->max_score,
                'is_published' => $a->is_published,
                'submissions_count' => $a->submissions_count,
                'pending_count' => $a->pending_count,
                'graded_count' => $a->graded_count,
            ]);

        return Inertia::render('Teacher/Assignments/Index', [
            'assignments' => $assignments,
            'categories' => Category::query()->where('is_active', true)->orderBy('sort_order')->get(['id', 'name']),
            'materials' => LearningMaterial::query()
                ->where('teacher_id', $teacher->id)
                ->orderBy('title')
                ->get(['id', 'title']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateAssignment($request);

        $attachmentPath = null;
        $attachmentName = null;
        if ($request->hasFile('attachment')) {
            $file = $request->file('attachment');
            $attachmentPath = $file->store('assignments', 'local');
            $attachmentName = $file->getClientOriginalName();
        }

        $assignment = Assignment::query()->create([
            'teacher_id' => $request->user()->id,
            'category_id' => $validated['category_id'],
            'material_id' => ! empty($validated['material_id']) ? (int) $validated['material_id'] : null,
            'title' => $validated['title'],
            'description' => $validated['description'],
            'attachment_path' => $attachmentPath,
            'attachment_name' => $attachmentName,
            'google_form_url' => ! empty($validated['google_form_url']) ? $validated['google_form_url'] : null,
            'due_at' => $validated['due_at'],
            'max_score' => $validated['max_score'],
            'is_published' => $validated['is_published'] ?? true,
        ]);

        $this->activityLogger->log(
            action: 'teacher.assignment.created',
            description: "Guru membuat tugas baru: {$assignment->title}.",
            subject: $assignment,
            request: $request,
        );

        return back()->with('success', "Tugas \"{$assignment->title}\" berhasil dibuat.");
    }

    public function update(Request $request, Assignment $assignment): RedirectResponse
    {
        $this->authorize('update', $assignment);
        $validated = $this->validateAssignment($request);

        $payload = [
            'category_id' => $validated['category_id'],
            'material_id' => ! empty($validated['material_id']) ? (int) $validated['material_id'] : null,
            'title' => $validated['title'],
            'description' => $validated['description'],
            'google_form_url' => ! empty($validated['google_form_url']) ? $validated['google_form_url'] : null,
            'due_at' => $validated['due_at'],
            'max_score' => $validated['max_score'],
            'is_published' => $validated['is_published'] ?? true,
        ];

        if ($request->hasFile('attachment')) {
            if ($assignment->attachment_path && Storage::disk('local')->exists($assignment->attachment_path)) {
                Storage::disk('local')->delete($assignment->attachment_path);
            }
            $file = $request->file('attachment');
            $payload['attachment_path'] = $file->store('assignments', 'local');
            $payload['attachment_name'] = $file->getClientOriginalName();
        }

        $assignment->update($payload);

        return back()->with('success', "Tugas \"{$assignment->title}\" berhasil diperbarui.");
    }

    public function destroy(Request $request, Assignment $assignment): RedirectResponse
    {
        $this->authorize('delete', $assignment);
        $title = $assignment->title;
        $assignment->delete();

        return back()->with('success', "Tugas \"{$title}\" berhasil dihapus.");
    }

    public function submissions(Assignment $assignment): Response
    {
        $this->authorize('grade', $assignment);

        $submissions = AssignmentSubmission::query()
            ->where('assignment_id', $assignment->id)
            ->with(['student:id,name,email', 'grader:id,name'])
            ->latest('submitted_at')
            ->get()
            ->map(fn (AssignmentSubmission $s) => [
                'id' => $s->id,
                'student_name' => $s->student?->name ?? '-',
                'student_email' => $s->student?->email ?? '-',
                'answer_text' => $s->answer_text,
                'original_name' => $s->original_name,
                'has_file' => filled($s->file_path),
                'submitted_at' => $s->submitted_at?->format('d M Y, H:i').' WIB',
                'status' => $s->status->value,
                'status_label' => $s->status->label(),
                'score' => $s->score,
                'feedback' => $s->feedback ?? '',
                'graded_at' => $s->graded_at?->format('d M Y, H:i'),
            ]);

        return Inertia::render('Teacher/Assignments/Submissions', [
            'assignment' => [
                'id' => $assignment->id,
                'title' => $assignment->title,
                'description' => $assignment->description,
                'due_label' => $assignment->due_at?->format('d M Y, H:i').' WIB',
                'max_score' => $assignment->max_score,
            ],
            'submissions' => $submissions,
        ]);
    }

    public function grade(Request $request, Assignment $assignment, AssignmentSubmission $submission): RedirectResponse
    {
        $this->authorize('grade', $assignment);
        abort_unless($submission->assignment_id === $assignment->id, 404);

        $validated = $request->validate([
            'score' => ['required', 'numeric', 'min:0', "max:{$assignment->max_score}"],
            'feedback' => ['nullable', 'string', 'max:2000'],
            'status' => ['required', Rule::in([SubmissionStatus::Graded->value, SubmissionStatus::Returned->value])],
        ]);

        $submission->update([
            'score' => $validated['score'],
            'feedback' => $validated['feedback'] ?? null,
            'status' => $validated['status'],
            'graded_by' => $request->user()->id,
            'graded_at' => now(),
        ]);

        $this->activityLogger->log(
            action: 'teacher.assignment.graded',
            description: "Guru menilai tugas \"{$assignment->title}\" untuk siswa #{$submission->student_id} (Skor: {$validated['score']}).",
            subject: $submission,
            request: $request,
        );

        return back()->with('success', 'Nilai dan feedback tugas berhasil disimpan.');
    }

    public function downloadSubmission(Assignment $assignment, AssignmentSubmission $submission): BinaryFileResponse
    {
        $this->authorize('grade', $assignment);
        abort_unless($submission->assignment_id === $assignment->id, 404);
        abort_if(! $submission->file_path || ! Storage::disk('local')->exists($submission->file_path), 404);

        return response()->download(
            Storage::disk('local')->path($submission->file_path),
            $submission->original_name ?? 'jawaban-tugas.pdf'
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function validateAssignment(Request $request): array
    {
        return $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'material_id' => [
                'nullable',
                'integer',
                Rule::exists('learning_materials', 'id')->where('teacher_id', $request->user()->id),
            ],
            'title' => ['required', 'string', 'min:4', 'max:200'],
            'description' => ['required', 'string', 'min:10'],
            'attachment' => ['nullable', 'file', 'mimes:pdf,doc,docx', 'max:10240'],
            'google_form_url' => ['nullable', 'url:http,https', 'max:500'],
            'due_at' => ['required', 'date'],
            'max_score' => ['required', 'integer', 'min:10', 'max:1000'],
            'is_published' => ['boolean'],
        ]);
    }
}
