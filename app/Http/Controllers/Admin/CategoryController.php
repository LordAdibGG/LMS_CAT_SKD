<?php

namespace App\Http\Controllers\Admin;

use App\Enums\QuestionSection;
use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\QuestionCategory;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CategoryController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function index(): Response
    {
        return Inertia::render('Admin/Categories/Index', [
            'learningCategories' => Category::query()
                ->withCount(['learningMaterials', 'learningVideos', 'assignments', 'quizzes'])
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get()
                ->map(fn (Category $c) => [
                    'id' => $c->id,
                    'name' => $c->name,
                    'slug' => $c->slug,
                    'type' => $c->type,
                    'description' => $c->description,
                    'color' => $c->color ?? '#0F2942',
                    'sort_order' => $c->sort_order,
                    'is_active' => $c->is_active,
                    'usage_count' => $c->learning_materials_count + $c->learning_videos_count + $c->assignments_count + $c->quizzes_count,
                ]),
            'questionCategories' => QuestionCategory::query()
                ->withCount('questions')
                ->orderBy('section_type')
                ->orderBy('code')
                ->get()
                ->map(fn (QuestionCategory $qc) => [
                    'id' => $qc->id,
                    'code' => $qc->code,
                    'section_type' => $qc->section_type->value,
                    'name' => $qc->name,
                    'description' => $qc->description,
                    'questions_count' => $qc->questions_count,
                ]),
        ]);
    }

    public function storeLearning(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'type' => ['required', Rule::in(['lms', 'cat', 'both'])],
            'description' => ['nullable', 'string', 'max:500'],
            'color' => ['nullable', 'string', 'max:32'],
            'sort_order' => ['integer', 'min:0', 'max:999'],
            'is_active' => ['boolean'],
        ]);

        $slug = $this->uniqueSlug($validated['name']);

        $category = Category::query()->create([
            'name' => $validated['name'],
            'slug' => $slug,
            'type' => $validated['type'],
            'description' => $validated['description'] ?? null,
            'color' => $validated['color'] ?? '#0F2942',
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        $this->activityLogger->log(
            action: 'admin.category.created',
            description: "Admin menambahkan kategori pembelajaran {$category->name}.",
            subject: $category,
            request: $request,
        );

        return back()->with('success', "Kategori {$category->name} berhasil ditambahkan.");
    }

    public function updateLearning(Request $request, Category $category): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'type' => ['required', Rule::in(['lms', 'cat', 'both'])],
            'description' => ['nullable', 'string', 'max:500'],
            'color' => ['nullable', 'string', 'max:32'],
            'sort_order' => ['integer', 'min:0', 'max:999'],
            'is_active' => ['boolean'],
        ]);

        $category->update([
            'name' => $validated['name'],
            'type' => $validated['type'],
            'description' => $validated['description'] ?? null,
            'color' => $validated['color'] ?? '#0F2942',
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        $this->activityLogger->log(
            action: 'admin.category.updated',
            description: "Admin memperbarui kategori pembelajaran {$category->name}.",
            subject: $category,
            request: $request,
        );

        return back()->with('success', "Kategori {$category->name} berhasil diperbarui.");
    }

    public function destroyLearning(Request $request, Category $category): RedirectResponse
    {
        $inUse = $category->learningMaterials()->exists()
            || $category->learningVideos()->exists()
            || $category->materialFiles()->exists()
            || $category->assignments()->exists()
            || $category->quizzes()->exists();

        if ($inUse) {
            return back()->with('error', "Kategori {$category->name} masih digunakan oleh materi/tugas/kuis. Pindahkan atau hapus konten terkait terlebih dahulu.");
        }

        $name = $category->name;
        $category->delete();

        $this->activityLogger->log(
            action: 'admin.category.deleted',
            description: "Admin menghapus kategori pembelajaran {$name}.",
            request: $request,
        );

        return back()->with('success', "Kategori {$name} berhasil dihapus.");
    }

    public function storeQuestionCategory(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40', 'unique:question_categories,code'],
            'section_type' => ['required', Rule::in(QuestionSection::values())],
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:500'],
        ]);

        $qc = QuestionCategory::query()->create([
            'code' => strtoupper(trim($validated['code'])),
            'section_type' => $validated['section_type'],
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
        ]);

        $this->activityLogger->log(
            action: 'admin.question_category.created',
            description: "Admin menambahkan kategori soal {$qc->code} ({$qc->name}).",
            subject: $qc,
            request: $request,
        );

        return back()->with('success', "Kategori soal {$qc->code} berhasil ditambahkan.");
    }

    public function updateQuestionCategory(Request $request, QuestionCategory $questionCategory): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40', Rule::unique('question_categories', 'code')->ignore($questionCategory->id)],
            'section_type' => ['required', Rule::in(QuestionSection::values())],
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:500'],
        ]);

        $questionCategory->update([
            'code' => strtoupper(trim($validated['code'])),
            'section_type' => $validated['section_type'],
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
        ]);

        $this->activityLogger->log(
            action: 'admin.question_category.updated',
            description: "Admin memperbarui kategori soal {$questionCategory->code}.",
            subject: $questionCategory,
            request: $request,
        );

        return back()->with('success', "Kategori soal {$questionCategory->code} berhasil diperbarui.");
    }

    public function destroyQuestionCategory(Request $request, QuestionCategory $questionCategory): RedirectResponse
    {
        if ($questionCategory->questions()->exists()) {
            return back()->with('error', "Kategori soal {$questionCategory->code} masih memiliki butir soal di Bank Soal CAT.");
        }

        $code = $questionCategory->code;
        $questionCategory->delete();

        $this->activityLogger->log(
            action: 'admin.question_category.deleted',
            description: "Admin menghapus kategori soal {$code}.",
            request: $request,
        );

        return back()->with('success', "Kategori soal {$code} berhasil dihapus.");
    }

    private function uniqueSlug(string $name): string
    {
        $base = Str::slug($name);
        $slug = $base;
        $i = 1;
        while (Category::query()->where('slug', $slug)->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }

        return $slug;
    }
}
