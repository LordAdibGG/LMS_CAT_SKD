<?php

namespace App\Http\Controllers\Admin;

use App\Enums\QuestionSection;
use App\Http\Controllers\Controller;
use App\Models\ExamPackage;
use App\Models\Question;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ExamPackageController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function index(): Response
    {
        $packages = ExamPackage::query()
            ->withCount([
                'questions',
                'questions as attached_twk_count' => fn ($q) => $q->where('section_type', QuestionSection::TWK->value),
                'questions as attached_tiu_count' => fn ($q) => $q->where('section_type', QuestionSection::TIU->value),
                'questions as attached_tkp_count' => fn ($q) => $q->where('section_type', QuestionSection::TKP->value),
                'schedules',
                'results',
            ])
            ->latest('created_at')
            ->get()
            ->map(fn (ExamPackage $p) => [
                'id' => $p->id,
                'code' => $p->code,
                'title' => $p->title,
                'description' => $p->description,
                'instructions' => $p->instructions,
                'duration_minutes' => $p->duration_minutes,
                'twk_count' => $p->twk_count,
                'tiu_count' => $p->tiu_count,
                'tkp_count' => $p->tkp_count,
                'twk_passing_grade' => $p->twk_passing_grade,
                'tiu_passing_grade' => $p->tiu_passing_grade,
                'tkp_passing_grade' => $p->tkp_passing_grade,
                'show_result_immediately' => $p->show_result_immediately,
                'show_ranking' => $p->show_ranking,
                'show_explanation' => $p->show_explanation,
                'randomize_questions' => $p->randomize_questions,
                'status' => $p->status,
                'attached_total' => $p->questions_count,
                'attached_twk' => $p->attached_twk_count,
                'attached_tiu' => $p->attached_tiu_count,
                'attached_tkp' => $p->attached_tkp_count,
                'schedules_count' => $p->schedules_count,
                'results_count' => $p->results_count,
            ]);

        return Inertia::render('Admin/ExamPackages/Index', [
            'packages' => $packages,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validatePackage($request);

        $package = ExamPackage::query()->create([
            ...$validated,
            'code' => strtoupper(trim($validated['code'])),
            'created_by' => $request->user()->id,
        ]);

        $this->activityLogger->log(
            action: 'admin.exam_package.created',
            description: "Admin membuat paket CAT {$package->code} — {$package->title}.",
            subject: $package,
            request: $request,
        );

        return back()->with('success', "Paket CAT {$package->code} berhasil dibuat. Lanjutkan dengan memilih soal paket.");
    }

    public function update(Request $request, ExamPackage $examPackage): RedirectResponse
    {
        $validated = $this->validatePackage($request, $examPackage->id);

        $examPackage->update([
            ...$validated,
            'code' => strtoupper(trim($validated['code'])),
        ]);

        $this->activityLogger->log(
            action: 'admin.exam_package.updated',
            description: "Admin memperbarui paket CAT {$examPackage->code}.",
            subject: $examPackage,
            request: $request,
        );

        return back()->with('success', "Paket CAT {$examPackage->code} berhasil diperbarui.");
    }

    public function destroy(Request $request, ExamPackage $examPackage): RedirectResponse
    {
        $code = $examPackage->code;
        $examPackage->delete();

        $this->activityLogger->log(
            action: 'admin.exam_package.deleted',
            description: "Admin menghapus paket CAT {$code}.",
            subject: $examPackage,
            request: $request,
        );

        return back()->with('success', "Paket CAT {$code} berhasil dihapus.");
    }

    public function editQuestions(ExamPackage $examPackage): Response
    {
        $selectedIds = $examPackage->questions()->pluck('questions.id')->all();

        $availableQuestions = Question::query()
            ->with('category:id,code,name')
            ->where('is_active', true)
            ->orderByRaw("FIELD(section_type, 'TWK', 'TIU', 'TKP')")
            ->orderBy('id')
            ->get()
            ->map(fn (Question $q) => [
                'id' => $q->id,
                'section_type' => $q->section_type->value,
                'category_code' => $q->category?->code,
                'question_text' => mb_strimwidth($q->question_text, 0, 140, '…'),
                'difficulty' => $q->difficulty,
            ]);

        return Inertia::render('Admin/ExamPackages/Questions', [
            'examPackage' => [
                'id' => $examPackage->id,
                'code' => $examPackage->code,
                'title' => $examPackage->title,
                'twk_count' => $examPackage->twk_count,
                'tiu_count' => $examPackage->tiu_count,
                'tkp_count' => $examPackage->tkp_count,
                'duration_minutes' => $examPackage->duration_minutes,
            ],
            'selectedIds' => $selectedIds,
            'availableQuestions' => $availableQuestions,
        ]);
    }

    public function syncQuestions(Request $request, ExamPackage $examPackage): RedirectResponse
    {
        $validated = $request->validate([
            'question_ids' => ['required', 'array', 'min:1'],
            'question_ids.*' => ['integer', 'exists:questions,id'],
        ], [
            'question_ids.required' => 'Pilih minimal 1 soal untuk dipasang pada paket ujian.',
        ]);

        // Urutkan otomatis TWK -> TIU -> TKP sesuai standar CAT SKD
        $ordered = Question::query()
            ->whereIn('id', $validated['question_ids'])
            ->orderByRaw("FIELD(section_type, 'TWK', 'TIU', 'TKP')")
            ->orderBy('id')
            ->pluck('id')
            ->all();

        DB::transaction(function () use ($examPackage, $ordered): void {
            $pivot = [];
            foreach ($ordered as $idx => $qId) {
                $pivot[$qId] = ['question_order' => $idx + 1];
            }
            $examPackage->questions()->sync($pivot);
        });

        $this->activityLogger->log(
            action: 'admin.exam_package.questions_synced',
            description: "Admin memasang ".count($ordered)." soal pada paket CAT {$examPackage->code}.",
            subject: $examPackage,
            request: $request,
        );

        return redirect()
            ->route('admin.exam-packages.index')
            ->with('success', count($ordered)." soal berhasil dipasang pada paket {$examPackage->code}.");
    }

    public function autoFillQuestions(Request $request, ExamPackage $examPackage): RedirectResponse
    {
        $twkIds = Question::query()->where('is_active', true)->where('section_type', QuestionSection::TWK->value)->orderBy('id')->limit($examPackage->twk_count)->pluck('id')->all();
        $tiuIds = Question::query()->where('is_active', true)->where('section_type', QuestionSection::TIU->value)->orderBy('id')->limit($examPackage->tiu_count)->pluck('id')->all();
        $tkpIds = Question::query()->where('is_active', true)->where('section_type', QuestionSection::TKP->value)->orderBy('id')->limit($examPackage->tkp_count)->pluck('id')->all();

        $combined = [...$twkIds, ...$tiuIds, ...$tkpIds];

        if ($combined === []) {
            return back()->with('error', 'Tidak ada soal aktif di Bank Soal untuk diisi otomatis.');
        }

        $pivot = [];
        foreach ($combined as $idx => $qId) {
            $pivot[$qId] = ['question_order' => $idx + 1];
        }

        $examPackage->questions()->sync($pivot);

        $this->activityLogger->log(
            action: 'admin.exam_package.autofilled',
            description: "Admin mengisi otomatis ".count($combined)." soal (TWK ".count($twkIds).", TIU ".count($tiuIds).", TKP ".count($tkpIds).") untuk paket {$examPackage->code}.",
            subject: $examPackage,
            request: $request,
        );

        return back()->with('success', "Berhasil memasang otomatis ".count($combined)." soal (TWK ".count($twkIds)." • TIU ".count($tiuIds)." • TKP ".count($tkpIds).").");
    }

    /**
     * @return array<string, mixed>
     */
    private function validatePackage(Request $request, ?int $ignoreId = null): array
    {
        return $request->validate([
            'code' => ['required', 'string', 'max:50', Rule::unique('exam_packages', 'code')->ignore($ignoreId)],
            'title' => ['required', 'string', 'max:200'],
            'description' => ['nullable', 'string'],
            'instructions' => ['nullable', 'string'],
            'duration_minutes' => ['required', 'integer', 'min:5', 'max:300'],
            'twk_count' => ['required', 'integer', 'min:0', 'max:100'],
            'tiu_count' => ['required', 'integer', 'min:0', 'max:100'],
            'tkp_count' => ['required', 'integer', 'min:0', 'max:100'],
            'twk_passing_grade' => ['required', 'integer', 'min:0', 'max:500'],
            'tiu_passing_grade' => ['required', 'integer', 'min:0', 'max:500'],
            'tkp_passing_grade' => ['required', 'integer', 'min:0', 'max:500'],
            'show_result_immediately' => ['boolean'],
            'show_ranking' => ['boolean'],
            'show_explanation' => ['boolean'],
            'randomize_questions' => ['boolean'],
            'status' => ['required', Rule::in(['draft', 'published', 'archived'])],
        ]);
    }
}
