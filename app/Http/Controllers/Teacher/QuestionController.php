<?php

namespace App\Http\Controllers\Teacher;

use App\Enums\QuestionSection;
use App\Http\Controllers\Controller;
use App\Models\Question;
use App\Models\QuestionCategory;
use App\Services\ActivityLogger;
use App\Services\CatQuestionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class QuestionController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
        private readonly CatQuestionService $questionService,
    ) {}

    public function index(Request $request): Response
    {
        $teacher = $request->user();
        $search = trim((string) $request->query('search', ''));
        $section = (string) $request->query('section', 'all');
        $categoryId = $request->query('category_id');
        $difficulty = (string) $request->query('difficulty', 'all');

        $query = Question::query()
            ->where('created_by', $teacher->id)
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
                'creator_id' => $q->created_by,
                'creator_name' => $teacher->name,
                'creator_role' => 'guru',
                'creator_role_label' => 'Guru / Pengajar',
                'created_at_label' => $q->created_at?->format('d M Y, H:i').' WIB',
                'options' => $q->options->map(fn ($o) => [
                    'id' => $o->id,
                    'label' => $o->label,
                    'option_text' => $o->option_text,
                    'is_correct' => $o->is_correct,
                    'score_weight' => $o->score_weight,
                ])->values(),
            ]);

        $sectionTotals = Question::query()
            ->where('created_by', $teacher->id)
            ->selectRaw('section_type, COUNT(*) as total')
            ->groupBy('section_type')
            ->pluck('total', 'section_type');

        return Inertia::render('Teacher/Questions/Index', [
            'questions' => $questions,
            'categories' => QuestionCategory::query()
                ->orderBy('section_type')
                ->orderBy('code')
                ->get(['id', 'code', 'name', 'section_type']),
            'summary' => [
                'total' => (int) $sectionTotals->sum(),
                'TWK' => (int) ($sectionTotals['TWK'] ?? 0),
                'TIU' => (int) ($sectionTotals['TIU'] ?? 0),
                'TKP' => (int) ($sectionTotals['TKP'] ?? 0),
                'platformActiveTotal' => Question::query()->where('is_active', true)->count(),
            ],
            'filters' => [
                'search' => $search,
                'section' => $section,
                'category_id' => $categoryId ? (string) $categoryId : 'all',
                'difficulty' => $difficulty,
                'creator' => 'all',
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorize('create', Question::class);

        $validated = $this->questionService->validatePayload($request);
        // Soal SKD baru dari Guru langsung berstatus aktif di Bank Soal CAT (diawasi Admin)
        $question = $this->questionService->create($validated, $request->user(), forceActive: true);

        $this->activityLogger->log(
            action: 'teacher.question.created',
            description: "Guru ({$request->user()->name}) menambahkan soal SKD {$question->section_type->value} (#{$question->id}) ke Bank Soal CAT.",
            subject: $question,
            request: $request,
        );

        return back()->with('success', "Soal SKD {$question->section_type->value} (#{$question->id}) berhasil ditambahkan dan langsung aktif di Bank Soal CAT.");
    }

    public function update(Request $request, Question $question): RedirectResponse
    {
        $this->authorize('update', $question);

        $validated = $this->questionService->validatePayload($request);
        // Status aktif/nonaktif jika sudah dinonaktifkan Admin tidak bisa di-override sendiri oleh Guru
        $this->questionService->update($question, $validated, allowToggleActive: false);

        $this->activityLogger->log(
            action: 'teacher.question.updated',
            description: "Guru ({$request->user()->name}) memperbarui soal SKD {$question->section_type->value} (#{$question->id}).",
            subject: $question,
            request: $request,
        );

        return back()->with('success', "Soal SKD #{$question->id} berhasil diperbarui.");
    }

    public function destroy(Request $request, Question $question): RedirectResponse
    {
        $this->authorize('delete', $question);

        $id = $question->id;
        $section = $question->section_type->value;
        $question->delete();

        $this->activityLogger->log(
            action: 'teacher.question.deleted',
            description: "Guru ({$request->user()->name}) menghapus soal SKD {$section} (#{$id}) miliknya dari Bank Soal CAT.",
            subject: $question,
            request: $request,
        );

        return back()->with('success', "Soal SKD #{$id} berhasil dihapus.");
    }
}
