<?php

namespace App\Http\Controllers\Admin;

use App\Enums\QuestionSection;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\Question;
use App\Models\QuestionCategory;
use App\Models\User;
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
        $search = trim((string) $request->query('search', ''));
        $section = (string) $request->query('section', 'all');
        $categoryId = $request->query('category_id');
        $difficulty = (string) $request->query('difficulty', 'all');
        $creatorFilter = (string) $request->query('creator', 'all');

        $query = Question::query()
            ->with([
                'category:id,code,name,section_type',
                'creator:id,name,role_id',
                'creator.role:id,name,label',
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

        if ($creatorFilter === 'teachers') {
            $query->whereHas('creator.role', fn ($q) => $q->where('name', UserRole::Guru->value));
        } elseif ($creatorFilter === 'admins') {
            $query->whereHas('creator.role', fn ($q) => $q->where('name', UserRole::Admin->value));
        } elseif (is_numeric($creatorFilter)) {
            $query->where('created_by', (int) $creatorFilter);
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
                'creator_name' => $q->creator?->name ?? 'Sistem',
                'creator_role' => $q->creator?->role?->name?->value ?? 'admin',
                'creator_role_label' => $q->creator?->role?->label ?? 'Administrator',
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
            ->selectRaw('section_type, COUNT(*) as total')
            ->groupBy('section_type')
            ->pluck('total', 'section_type');

        $teacherContributedCount = Question::query()
            ->whereHas('creator.role', fn ($q) => $q->where('name', UserRole::Guru->value))
            ->count();

        $creators = User::query()
            ->with('role:id,name,label')
            ->whereHas('role', fn ($q) => $q->whereIn('name', [UserRole::Admin->value, UserRole::Guru->value]))
            ->orderBy('name')
            ->get(['id', 'name', 'role_id'])
            ->map(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'role' => $u->role?->name?->value ?? 'admin',
                'role_label' => $u->role?->label ?? 'Administrator',
            ]);

        return Inertia::render('Admin/Questions/Index', [
            'questions' => $questions,
            'categories' => QuestionCategory::query()
                ->orderBy('section_type')
                ->orderBy('code')
                ->get(['id', 'code', 'name', 'section_type']),
            'creators' => $creators,
            'summary' => [
                'total' => (int) $sectionTotals->sum(),
                'TWK' => (int) ($sectionTotals['TWK'] ?? 0),
                'TIU' => (int) ($sectionTotals['TIU'] ?? 0),
                'TKP' => (int) ($sectionTotals['TKP'] ?? 0),
                'teacherContributed' => $teacherContributedCount,
            ],
            'filters' => [
                'search' => $search,
                'section' => $section,
                'category_id' => $categoryId ? (string) $categoryId : 'all',
                'difficulty' => $difficulty,
                'creator' => $creatorFilter,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->questionService->validatePayload($request);
        $question = $this->questionService->create($validated, $request->user());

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
        $validated = $this->questionService->validatePayload($request);
        $this->questionService->update($question, $validated, allowToggleActive: true);

        $this->activityLogger->log(
            action: 'admin.question.updated',
            description: "Admin memperbarui soal {$question->section_type->value} (#{$question->id}).",
            subject: $question,
            request: $request,
        );

        return back()->with('success', "Soal #{$question->id} berhasil diperbarui.");
    }

    public function toggleActive(Request $request, Question $question): RedirectResponse
    {
        $question->loadMissing('creator:id,name');
        $question->update(['is_active' => ! $question->is_active]);

        $statusLabel = $question->is_active ? 'mengaktifkan kembali' : 'menonaktifkan';
        $creatorName = $question->creator?->name ?? 'Sistem';

        $this->activityLogger->log(
            action: 'admin.question.toggled',
            description: "Admin {$statusLabel} soal {$question->section_type->value} (#{$question->id}) buatan {$creatorName}.",
            subject: $question,
            request: $request,
        );

        return back()->with(
            'success',
            $question->is_active
                ? "Soal #{$question->id} kembali aktif di Bank Soal CAT."
                : "Soal #{$question->id} dinonaktifkan dan tidak akan masuk ke paket ujian baru.",
        );
    }

    public function destroy(Request $request, Question $question): RedirectResponse
    {
        $question->loadMissing('creator:id,name');
        $id = $question->id;
        $section = $question->section_type->value;
        $creatorName = $question->creator?->name ?? 'Sistem';
        $question->delete();

        $this->activityLogger->log(
            action: 'admin.question.deleted',
            description: "Admin menghapus soal {$section} (#{$id}) buatan {$creatorName} dari Bank Soal CAT.",
            subject: $question,
            request: $request,
        );

        return back()->with('success', "Soal #{$id} berhasil dihapus.");
    }
}
