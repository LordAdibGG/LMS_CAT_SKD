<?php

namespace App\Http\Controllers\Admin;

use App\Enums\QuestionSection;
use App\Http\Controllers\Controller;
use App\Models\Question;
use App\Models\QuestionCategory;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class QuestionController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $section = (string) $request->query('section', 'all');
        $categoryId = $request->query('category_id');
        $difficulty = (string) $request->query('difficulty', 'all');

        $query = Question::query()
            ->with([
                'category:id,code,name,section_type',
                'options:id,question_id,label,option_text,is_correct,score_weight',
            ]);

        if ($search !== '') {
            $query->where('question_text', 'like', "%{$search}%");
        }

        if (in_array($section, QuestionSection::values(), true)) {
            $query->where('section_type', $section);
        }

        if ($categoryId && is_numeric($categoryId)) {
            $query->where('question_category_id', (int) $categoryId);
        }

        if (in_array($difficulty, ['easy', 'medium', 'hard'], true)) {
            $query->where('difficulty', $difficulty);
        }

        $questions = $query
            ->latest('id')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Question $q) => [
                'id' => $q->id,
                'question_category_id' => $q->question_category_id,
                'category_code' => $q->category?->code,
                'category_name' => $q->category?->name,
                'section_type' => $q->section_type->value,
                'question_text' => $q->question_text,
                'explanation' => $q->explanation,
                'difficulty' => $q->difficulty,
                'is_active' => $q->is_active,
                'options' => $q->options->map(fn ($o) => [
                    'id' => $o->id,
                    'label' => $o->label,
                    'option_text' => $o->option_text,
                    'is_correct' => $o->is_correct,
                    'score_weight' => $o->score_weight,
                ])->values(),
            ]);

        $sectionTotals = Question::query()
            ->selectRaw('section_type, COUNT(*) as total')
            ->groupBy('section_type')
            ->pluck('total', 'section_type');

        return Inertia::render('Admin/Questions/Index', [
            'questions' => $questions,
            'categories' => QuestionCategory::query()->orderBy('section_type')->orderBy('code')->get(['id', 'code', 'name', 'section_type']),
            'summary' => [
                'total' => (int) $sectionTotals->sum(),
                'TWK' => (int) ($sectionTotals['TWK'] ?? 0),
                'TIU' => (int) ($sectionTotals['TIU'] ?? 0),
                'TKP' => (int) ($sectionTotals['TKP'] ?? 0),
            ],
            'filters' => [
                'search' => $search,
                'section' => $section,
                'category_id' => $categoryId ? (string) $categoryId : 'all',
                'difficulty' => $difficulty,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateQuestionPayload($request);

        $question = DB::transaction(function () use ($validated, $request): Question {
            $question = Question::query()->create([
                'question_category_id' => $validated['question_category_id'],
                'created_by' => $request->user()->id,
                'section_type' => $validated['section_type'],
                'question_text' => $validated['question_text'],
                'explanation' => $validated['explanation'] ?? null,
                'difficulty' => $validated['difficulty'],
                'is_active' => $validated['is_active'] ?? true,
            ]);

            $this->persistOptions($question, $validated);

            return $question;
        });

        $this->activityLogger->log(
            action: 'admin.question.created',
            description: "Admin menambahkan soal {$question->section_type->value} (#{$question->id}) ke Bank Soal CAT.",
            subject: $question,
            request: $request,
        );

        return back()->with('success', "Soal {$question->section_type->value} berhasil ditambahkan ke Bank Soal.");
    }

    public function update(Request $request, Question $question): RedirectResponse
    {
        $validated = $this->validateQuestionPayload($request);

        DB::transaction(function () use ($question, $validated): void {
            $question->update([
                'question_category_id' => $validated['question_category_id'],
                'section_type' => $validated['section_type'],
                'question_text' => $validated['question_text'],
                'explanation' => $validated['explanation'] ?? null,
                'difficulty' => $validated['difficulty'],
                'is_active' => $validated['is_active'] ?? true,
            ]);

            $this->persistOptions($question, $validated);
        });

        $this->activityLogger->log(
            action: 'admin.question.updated',
            description: "Admin memperbarui soal {$question->section_type->value} (#{$question->id}).",
            subject: $question,
            request: $request,
        );

        return back()->with('success', "Soal #{$question->id} berhasil diperbarui.");
    }

    public function destroy(Request $request, Question $question): RedirectResponse
    {
        $id = $question->id;
        $section = $question->section_type->value;
        $question->delete();

        $this->activityLogger->log(
            action: 'admin.question.deleted',
            description: "Admin menghapus soal {$section} (#{$id}) dari Bank Soal CAT.",
            subject: $question,
            request: $request,
        );

        return back()->with('success', "Soal #{$id} berhasil dihapus.");
    }

    /**
     * @return array<string, mixed>
     */
    private function validateQuestionPayload(Request $request): array
    {
        $validated = $request->validate([
            'section_type' => ['required', Rule::in(QuestionSection::values())],
            'question_category_id' => ['required', 'integer', 'exists:question_categories,id'],
            'question_text' => ['required', 'string', 'min:10'],
            'explanation' => ['nullable', 'string'],
            'difficulty' => ['required', Rule::in(['easy', 'medium', 'hard'])],
            'is_active' => ['boolean'],
            'correct_label' => ['nullable', Rule::in(['A', 'B', 'C', 'D', 'E'])],
            'options' => ['required', 'array', 'size:5'],
            'options.*.label' => ['required', Rule::in(['A', 'B', 'C', 'D', 'E'])],
            'options.*.option_text' => ['required', 'string', 'min:1'],
            'options.*.score_weight' => ['nullable', 'integer', 'min:0', 'max:5'],
        ], [
            'question_text.required' => 'Teks pertanyaan wajib diisi.',
            'options.size' => 'Setiap soal CAT wajib memiliki tepat 5 pilihan jawaban (A–E).',
            'options.*.option_text.required' => 'Seluruh teks pilihan jawaban A–E wajib diisi.',
        ]);

        $category = QuestionCategory::query()->findOrFail($validated['question_category_id']);
        if ($category->section_type->value !== $validated['section_type']) {
            throw ValidationException::withMessages([
                'question_category_id' => "Kategori soal yang dipilih harus sesuai dengan subtes {$validated['section_type']}.",
            ]);
        }

        $labels = array_column($validated['options'], 'label');
        if (count(array_unique($labels)) !== 5) {
            throw ValidationException::withMessages([
                'options' => 'Label pilihan jawaban harus unik untuk A, B, C, D, dan E.',
            ]);
        }

        if ($validated['section_type'] === QuestionSection::TKP->value) {
            foreach ($validated['options'] as $idx => $opt) {
                $weight = (int) ($opt['score_weight'] ?? 0);
                if ($weight < 1 || $weight > 5) {
                    throw ValidationException::withMessages([
                        "options.{$idx}.score_weight" => 'Bobot nilai soal TKP harus berada di antara 1 sampai 5.',
                    ]);
                }
            }
        } else {
            if (empty($validated['correct_label'])) {
                throw ValidationException::withMessages([
                    'correct_label' => "Pilih satu kunci jawaban benar untuk soal {$validated['section_type']}.",
                ]);
            }
        }

        return $validated;
    }

    /**
     * @param  array<string, mixed>  $validated
     */
    private function persistOptions(Question $question, array $validated): void
    {
        $isTkp = $validated['section_type'] === QuestionSection::TKP->value;

        foreach ($validated['options'] as $opt) {
            $isCorrect = ! $isTkp && $opt['label'] === $validated['correct_label'];
            $weight = $isTkp ? (int) $opt['score_weight'] : ($isCorrect ? 5 : 0);

            $question->options()->updateOrCreate(
                ['label' => $opt['label']],
                [
                    'option_text' => $opt['option_text'],
                    'is_correct' => $isCorrect,
                    'score_weight' => $weight,
                ]
            );
        }
    }
}
