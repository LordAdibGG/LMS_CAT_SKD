<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\LearningMaterial;
use App\Models\MaterialFile;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class MaterialController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function index(Request $request): Response
    {
        $teacher = $request->user();
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');
        $categoryId = $request->query('category_id');

        $query = LearningMaterial::query()
            ->where('teacher_id', $teacher->id)
            ->with(['category:id,name,color'])
            ->withCount([
                'files',
                'videos',
                'progressRecords as completed_count' => fn ($q) => $q->where('status', 'completed'),
            ]);

        if ($search !== '') {
            $query->where('title', 'like', "%{$search}%");
        }

        if (in_array($status, ['draft', 'published', 'archived'], true)) {
            $query->where('status', $status);
        }

        if ($categoryId && is_numeric($categoryId)) {
            $query->where('category_id', (int) $categoryId);
        }

        $materials = $query
            ->orderBy('sort_order')
            ->latest('created_at')
            ->paginate(12)
            ->withQueryString()
            ->through(fn (LearningMaterial $m) => [
                'id' => $m->id,
                'title' => $m->title,
                'slug' => $m->slug,
                'summary' => $m->summary,
                'category_name' => $m->category?->name ?? 'Umum',
                'category_color' => $m->category?->color ?? '#0F2942',
                'status' => $m->status,
                'estimated_minutes' => $m->estimated_minutes,
                'meet_url' => $m->meet_url,
                'scheduled_label' => $m->scheduled_at?->format('d M Y, H:i').($m->scheduled_at ? ' WIB' : ''),
                'files_count' => $m->files_count,
                'videos_count' => $m->videos_count,
                'completed_count' => $m->completed_count,
                'updated_at' => $m->updated_at?->format('d M Y'),
            ]);

        return Inertia::render('Teacher/Materials/Index', [
            'materials' => $materials,
            'categories' => Category::query()->where('is_active', true)->orderBy('sort_order')->get(['id', 'name']),
            'filters' => [
                'search' => $search,
                'status' => $status,
                'category_id' => $categoryId ? (string) $categoryId : 'all',
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Teacher/Materials/Form', [
            'material' => null,
            'categories' => Category::query()->where('is_active', true)->orderBy('sort_order')->get(['id', 'name']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateMaterial($request);

        $material = DB::transaction(function () use ($validated, $request): LearningMaterial {
            $material = LearningMaterial::query()->create([
                'category_id' => $validated['category_id'],
                'teacher_id' => $request->user()->id,
                'title' => $validated['title'],
                'slug' => $this->uniqueSlug($validated['title']),
                'summary' => $validated['summary'] ?? null,
                'content' => $validated['content'],
                'meet_url' => ! empty($validated['meet_url']) ? $validated['meet_url'] : null,
                'scheduled_at' => ! empty($validated['scheduled_at']) ? $validated['scheduled_at'] : null,
                'status' => $validated['status'],
                'estimated_minutes' => $validated['estimated_minutes'],
                'sort_order' => $validated['sort_order'] ?? 0,
                'published_at' => $validated['status'] === 'published' ? now() : null,
            ]);

            if ($request->hasFile('pdf_file')) {
                $file = $request->file('pdf_file');
                $path = $file->store('modules', 'local');

                MaterialFile::query()->create([
                    'material_id' => $material->id,
                    'category_id' => $material->category_id,
                    'uploaded_by' => $request->user()->id,
                    'title' => pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME),
                    'source_type' => 'upload',
                    'file_path' => $path,
                    'original_name' => $file->getClientOriginalName(),
                    'mime_type' => $file->getClientMimeType(),
                    'file_size' => $file->getSize(),
                ]);
            }

            return $material;
        });

        $this->activityLogger->log(
            action: 'teacher.material.created',
            description: "Guru menambahkan materi pembelajaran: {$material->title}.",
            subject: $material,
            request: $request,
        );

        return redirect()
            ->route('teacher.materials.index')
            ->with('success', "Materi \"{$material->title}\" berhasil dibuat.");
    }

    public function edit(Request $request, LearningMaterial $material): Response
    {
        $this->authorize('update', $material);
        $material->load('files:id,material_id,title,original_name,source_type,external_url');

        return Inertia::render('Teacher/Materials/Form', [
            'material' => [
                'id' => $material->id,
                'category_id' => $material->category_id,
                'title' => $material->title,
                'summary' => $material->summary ?? '',
                'content' => $material->content,
                'meet_url' => $material->meet_url ?? '',
                'scheduled_at' => $material->scheduled_at?->format('Y-m-d\TH:i') ?? '',
                'status' => $material->status,
                'estimated_minutes' => $material->estimated_minutes,
                'sort_order' => $material->sort_order,
                'files' => $material->files,
            ],
            'categories' => Category::query()->where('is_active', true)->orderBy('sort_order')->get(['id', 'name']),
        ]);
    }

    public function update(Request $request, LearningMaterial $material): RedirectResponse
    {
        $this->authorize('update', $material);
        $validated = $this->validateMaterial($request);

        DB::transaction(function () use ($material, $validated, $request): void {
            $material->update([
                'category_id' => $validated['category_id'],
                'title' => $validated['title'],
                'summary' => $validated['summary'] ?? null,
                'content' => $validated['content'],
                'meet_url' => ! empty($validated['meet_url']) ? $validated['meet_url'] : null,
                'scheduled_at' => ! empty($validated['scheduled_at']) ? $validated['scheduled_at'] : null,
                'status' => $validated['status'],
                'estimated_minutes' => $validated['estimated_minutes'],
                'sort_order' => $validated['sort_order'] ?? 0,
                'published_at' => $validated['status'] === 'published'
                    ? ($material->published_at ?? now())
                    : $material->published_at,
            ]);

            if ($request->hasFile('pdf_file')) {
                $file = $request->file('pdf_file');
                $path = $file->store('modules', 'local');

                MaterialFile::query()->create([
                    'material_id' => $material->id,
                    'category_id' => $material->category_id,
                    'uploaded_by' => $request->user()->id,
                    'title' => pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME),
                    'source_type' => 'upload',
                    'file_path' => $path,
                    'original_name' => $file->getClientOriginalName(),
                    'mime_type' => $file->getClientMimeType(),
                    'file_size' => $file->getSize(),
                ]);
            }
        });

        $this->activityLogger->log(
            action: 'teacher.material.updated',
            description: "Guru memperbarui materi pembelajaran: {$material->title}.",
            subject: $material,
            request: $request,
        );

        return redirect()
            ->route('teacher.materials.index')
            ->with('success', "Materi \"{$material->title}\" berhasil diperbarui.");
    }

    public function destroy(Request $request, LearningMaterial $material): RedirectResponse
    {
        $this->authorize('delete', $material);
        $title = $material->title;
        $material->delete();

        $this->activityLogger->log(
            action: 'teacher.material.deleted',
            description: "Guru menghapus materi pembelajaran: {$title}.",
            subject: $material,
            request: $request,
        );

        return back()->with('success', "Materi \"{$title}\" berhasil dihapus.");
    }

    /**
     * @return array<string, mixed>
     */
    private function validateMaterial(Request $request): array
    {
        return $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'title' => ['required', 'string', 'min:4', 'max:200'],
            'summary' => ['nullable', 'string', 'max:500'],
            'content' => ['required', 'string', 'min:20'],
            'meet_url' => ['nullable', 'url:http,https', 'max:500'],
            'scheduled_at' => ['nullable', 'date'],
            'status' => ['required', Rule::in(['draft', 'published', 'archived'])],
            'estimated_minutes' => ['required', 'integer', 'min:5', 'max:360'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
            'pdf_file' => ['nullable', 'file', 'mimes:pdf', 'max:10240'],
        ], [
            'pdf_file.mimes' => 'Lampiran materi hanya mendukung file PDF.',
            'pdf_file.max' => 'Ukuran maksimal lampiran PDF adalah 10 MB.',
        ]);
    }

    private function uniqueSlug(string $title): string
    {
        $base = Str::slug($title);
        $slug = $base;
        $i = 1;
        while (LearningMaterial::withTrashed()->where('slug', $slug)->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }

        return $slug;
    }
}
