<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\LearningMaterial;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\QuizQuestion;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class QuizController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function index(Request $request): Response
    {
        $teacher = $request->user();
        $type = (string) $request->query('type', 'all');

        $query = Quiz::query()
            ->where('teacher_id', $teacher->id)
            ->with(['category:id,name', 'material:id,title'])
            ->withCount(['questions', 'attempts']);

        if (in_array($type, ['quiz', 'practice'], true)) {
            $query->where('quiz_type', $type);
        }

        $quizzes = $query
            ->latest('created_at')
            ->paginate(12)
            ->withQueryString()
            ->through(fn (Quiz $q) => [
                'id' => $q->id,
                'title' => $q->title,
                'description' => $q->description,
                'quiz_type' => $q->quiz_type,
                'category_id' => $q->category_id,
                'category_name' => $q->category?->name ?? 'Umum',
                'material_id' => $q->material_id,
                'material_title' => $q->material?->title,
                'duration_minutes' => $q->duration_minutes,
                'max_attempts' => $q->max_attempts,
                'passing_score' => $q->passing_score,
                'show_explanation' => $q->show_explanation,
                'google_form_url' => $q->google_form_url,
                'is_published' => $q->is_published,
                'questions_count' => $q->questions_count,
                'attempts_count' => $q->attempts_count,
            ]);

        return Inertia::render('Teacher/Quizzes/Index', [
            'quizzes' => $quizzes,
            'categories' => Category::query()->where('is_active', true)->orderBy('sort_order')->get(['id', 'name']),
            'materials' => LearningMaterial::query()
                ->where('teacher_id', $teacher->id)
                ->orderBy('title')
                ->get(['id', 'title']),
            'filters' => ['type' => $type],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateQuiz($request);

        $quiz = Quiz::query()->create([
            ...$validated,
            'teacher_id' => $request->user()->id,
            'material_id' => ! empty($validated['material_id']) ? (int) $validated['material_id'] : null,
            'google_form_url' => ! empty($validated['google_form_url']) ? $validated['google_form_url'] : null,
        ]);

        $this->activityLogger->log(
            action: 'teacher.quiz.created',
            description: "Guru membuat {$quiz->quiz_type} LMS: {$quiz->title}.",
            subject: $quiz,
            request: $request,
        );

        return redirect()
            ->route('teacher.quizzes.manage', $quiz)
            ->with('success', "Kuis \"{$quiz->title}\" berhasil dibuat. Tambahkan pertanyaan di halaman ini.");
    }

    public function update(Request $request, Quiz $quiz): RedirectResponse
    {
        $this->authorize('update', $quiz);
        $validated = $this->validateQuiz($request);

        $quiz->update([
            ...$validated,
            'material_id' => ! empty($validated['material_id']) ? (int) $validated['material_id'] : null,
            'google_form_url' => ! empty($validated['google_form_url']) ? $validated['google_form_url'] : null,
        ]);

        return back()->with('success', "Kuis \"{$quiz->title}\" berhasil diperbarui.");
    }

    public function destroy(Request $request, Quiz $quiz): RedirectResponse
    {
        $this->authorize('delete', $quiz);
        $title = $quiz->title;
        $quiz->delete();

        return back()->with('success', "Kuis \"{$title}\" berhasil dihapus.");
    }

    public function manage(Quiz $quiz): Response
    {
        $this->authorize('update', $quiz);
        $quiz->load(['questions.options', 'category:id,name']);

        $attempts = QuizAttempt::query()
            ->where('quiz_id', $quiz->id)
            ->with('student:id,name,email')
            ->latest('submitted_at')
            ->get()
            ->map(fn (QuizAttempt $a) => [
                'id' => $a->id,
                'student_name' => $a->student?->name ?? '-',
                'student_email' => $a->student?->email ?? '-',
                'status' => $a->status,
                'score' => (float) $a->score,
                'total_correct' => $a->total_correct,
                'total_questions' => $a->total_questions,
                'passed' => $a->score >= $quiz->passing_score,
                'submitted_at' => $a->submitted_at?->format('d M Y, H:i').($a->submitted_at ? ' WIB' : ''),
            ]);

        return Inertia::render('Teacher/Quizzes/Manage', [
            'quiz' => [
                'id' => $quiz->id,
                'title' => $quiz->title,
                'quiz_type' => $quiz->quiz_type,
                'category_name' => $quiz->category?->name ?? 'Umum',
                'duration_minutes' => $quiz->duration_minutes,
                'passing_score' => $quiz->passing_score,
                'show_explanation' => $quiz->show_explanation,
                'google_form_url' => $quiz->google_form_url,
            ],
            'questions' => $quiz->questions->map(fn (QuizQuestion $q) => [
                'id' => $q->id,
                'question_text' => $q->question_text,
                'explanation' => $q->explanation ?? '',
                'points' => $q->points,
                'sort_order' => $q->sort_order,
                'options' => $q->options->map(fn ($o) => [
                    'id' => $o->id,
                    'label' => $o->label,
                    'option_text' => $o->option_text,
                    'is_correct' => $o->is_correct,
                ])->values(),
            ])->values(),
            'attempts' => $attempts,
        ]);
    }

    public function storeQuestion(Request $request, Quiz $quiz): RedirectResponse
    {
        $this->authorize('update', $quiz);
        $validated = $this->validateQuestion($request);

        DB::transaction(function () use ($quiz, $validated): void {
            $nextOrder = ((int) $quiz->questions()->max('sort_order')) + 1;
            $question = $quiz->questions()->create([
                'question_text' => $validated['question_text'],
                'explanation' => $validated['explanation'] ?? null,
                'points' => $validated['points'],
                'sort_order' => $nextOrder,
            ]);

            foreach ($validated['options'] as $opt) {
                $question->options()->create([
                    'label' => $opt['label'],
                    'option_text' => $opt['option_text'],
                    'is_correct' => $opt['label'] === $validated['correct_label'],
                ]);
            }
        });

        return back()->with('success', 'Pertanyaan kuis berhasil ditambahkan.');
    }

    public function updateQuestion(Request $request, Quiz $quiz, QuizQuestion $question): RedirectResponse
    {
        $this->authorize('update', $quiz);
        abort_unless($question->quiz_id === $quiz->id, 404);
        $validated = $this->validateQuestion($request);

        DB::transaction(function () use ($question, $validated): void {
            $question->update([
                'question_text' => $validated['question_text'],
                'explanation' => $validated['explanation'] ?? null,
                'points' => $validated['points'],
            ]);

            foreach ($validated['options'] as $opt) {
                $question->options()->updateOrCreate(
                    ['label' => $opt['label']],
                    [
                        'option_text' => $opt['option_text'],
                        'is_correct' => $opt['label'] === $validated['correct_label'],
                    ]
                );
            }
        });

        return back()->with('success', 'Pertanyaan kuis berhasil diperbarui.');
    }

    public function destroyQuestion(Quiz $quiz, QuizQuestion $question): RedirectResponse
    {
        $this->authorize('update', $quiz);
        abort_unless($question->quiz_id === $quiz->id, 404);

        $question->delete();

        return back()->with('success', 'Pertanyaan kuis berhasil dihapus.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validateQuiz(Request $request): array
    {
        return $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'material_id' => [
                'nullable',
                'integer',
                Rule::exists('learning_materials', 'id')->where('teacher_id', $request->user()->id),
            ],
            'title' => ['required', 'string', 'min:4', 'max:200'],
            'description' => ['nullable', 'string', 'max:1000'],
            'quiz_type' => ['required', Rule::in(['quiz', 'practice'])],
            'duration_minutes' => ['required', 'integer', 'min:5', 'max:180'],
            'max_attempts' => ['required', 'integer', 'min:1', 'max:20'],
            'passing_score' => ['required', 'integer', 'min:10', 'max:100'],
            'show_explanation' => ['boolean'],
            'google_form_url' => ['nullable', 'url:http,https', 'max:500'],
            'is_published' => ['boolean'],
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function validateQuestion(Request $request): array
    {
        return $request->validate([
            'question_text' => ['required', 'string', 'min:8'],
            'explanation' => ['nullable', 'string'],
            'points' => ['required', 'integer', 'min:1', 'max:100'],
            'correct_label' => ['required', Rule::in(['A', 'B', 'C', 'D', 'E'])],
            'options' => ['required', 'array', 'size:5'],
            'options.*.label' => ['required', Rule::in(['A', 'B', 'C', 'D', 'E'])],
            'options.*.option_text' => ['required', 'string', 'min:1'],
        ]);
    }
}
