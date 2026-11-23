<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\LearningMaterial;
use App\Models\LearningProgress;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MaterialController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function index(Request $request): Response
    {
        $student = $request->user();
        $search = trim((string) $request->query('search', ''));
        $categoryId = $request->query('category_id');

        $query = LearningMaterial::query()
            ->where('status', 'published')
            ->with(['category:id,name,color', 'teacher:id,name'])
            ->withCount(['files', 'videos', 'assignments', 'quizzes']);

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('summary', 'like', "%{$search}%");
            });
        }

        if ($categoryId && is_numeric($categoryId)) {
            $query->where('category_id', (int) $categoryId);
        }

        $progressMap = LearningProgress::query()
            ->where('student_id', $student->id)
            ->get()
            ->keyBy('material_id');

        $totalPublished = LearningMaterial::query()->where('status', 'published')->count();
        $completedTotal = $progressMap->where('status', 'completed')->count();

        $materials = $query
            ->orderBy('sort_order')
            ->latest('published_at')
            ->paginate(12)
            ->withQueryString()
            ->through(function (LearningMaterial $m) use ($progressMap): array {
                $prog = $progressMap->get($m->id);

                return [
                    'id' => $m->id,
                    'slug' => $m->slug,
                    'title' => $m->title,
                    'summary' => $m->summary,
                    'category_name' => $m->category?->name ?? 'Umum',
                    'teacher_name' => $m->teacher?->name ?? 'Pengajar',
                    'estimated_minutes' => $m->estimated_minutes,
                    'has_meet' => filled($m->meet_url),
                    'files_count' => $m->files_count,
                    'videos_count' => $m->videos_count,
                    'assignments_count' => $m->assignments_count,
                    'quizzes_count' => $m->quizzes_count,
                    'progress_status' => $prog?->status ?? 'not_started',
                    'progress_percent' => $prog?->progress_percent ?? 0,
                ];
            });

        return Inertia::render('Student/Materials/Index', [
            'materials' => $materials,
            'categories' => Category::query()->where('is_active', true)->orderBy('sort_order')->get(['id', 'name']),
            'summary' => [
                'totalPublished' => $totalPublished,
                'completedTotal' => $completedTotal,
                'overallPercent' => $totalPublished > 0 ? (int) round(($completedTotal / $totalPublished) * 100) : 0,
            ],
            'filters' => [
                'search' => $search,
                'category_id' => $categoryId ? (string) $categoryId : 'all',
            ],
        ]);
    }

    public function show(Request $request, LearningMaterial $material): Response
    {
        abort_unless($material->status === 'published', 404);
        $student = $request->user();

        // Catat otomatis bahwa materi telah dibuka tanpa menurunkan status jika sudah selesai
        $progress = LearningProgress::query()->firstOrCreate(
            [
                'student_id' => $student->id,
                'material_id' => $material->id,
            ],
            [
                'status' => 'in_progress',
                'progress_percent' => 35,
                'first_opened_at' => now(),
                'last_accessed_at' => now(),
            ]
        );

        if ($progress->status === 'opened') {
            $progress->update([
                'status' => 'in_progress',
                'progress_percent' => max(35, $progress->progress_percent),
                'last_accessed_at' => now(),
            ]);
        } else {
            $progress->update(['last_accessed_at' => now()]);
        }

        $material->load([
            'category:id,name',
            'teacher:id,name',
            'files:id,material_id,title,description,source_type,original_name,file_size,external_url,download_count',
            'videos' => fn ($q) => $q->where('is_published', true)->orderBy('sort_order'),
            'assignments' => fn ($q) => $q->where('is_published', true)->orderBy('due_at'),
            'quizzes' => fn ($q) => $q->where('is_published', true)->withCount('questions'),
        ]);

        return Inertia::render('Student/Materials/Show', [
            'material' => [
                'id' => $material->id,
                'slug' => $material->slug,
                'title' => $material->title,
                'summary' => $material->summary,
                'content' => $material->content,
                'category_name' => $material->category?->name ?? 'Umum',
                'teacher_name' => $material->teacher?->name ?? 'Pengajar',
                'estimated_minutes' => $material->estimated_minutes,
                'meet_url' => $material->meet_url,
                'scheduled_label' => $material->scheduled_at?->format('d M Y, H:i').($material->scheduled_at ? ' WIB' : ''),
                'start_iso' => $material->scheduled_at?->toIso8601String(),
                'end_iso' => $material->scheduled_at?->copy()->addMinutes($material->estimated_minutes ?: 60)->toIso8601String(),
                'files' => $material->files->map(fn ($f) => [
                    'id' => $f->id,
                    'title' => $f->title,
                    'description' => $f->description,
                    'source_type' => $f->source_type,
                    'original_name' => $f->original_name,
                    'file_size_kb' => $f->file_size ? (int) round($f->file_size / 1024) : null,
                    'external_url' => $f->external_url,
                ])->values(),
                'videos' => $material->videos->map(fn ($v) => [
                    'id' => $v->id,
                    'title' => $v->title,
                    'description' => $v->description,
                    'video_url' => $v->video_url,
                    'provider' => $v->provider,
                    'duration_minutes' => $v->duration_seconds ? (int) round($v->duration_seconds / 60) : 0,
                ])->values(),
                'assignments' => $material->assignments->map(fn ($a) => [
                    'id' => $a->id,
                    'title' => $a->title,
                    'due_label' => $a->due_at?->format('d M Y, H:i').' WIB',
                ])->values(),
                'quizzes' => $material->quizzes->map(fn ($q) => [
                    'id' => $q->id,
                    'title' => $q->title,
                    'quiz_type' => $q->quiz_type,
                    'questions_count' => $q->questions_count,
                    'duration_minutes' => $q->duration_minutes,
                ])->values(),
            ],
            'progress' => [
                'status' => $progress->status,
                'progress_percent' => $progress->progress_percent,
                'completed_at' => $progress->completed_at?->format('d M Y, H:i'),
            ],
        ]);
    }

    public function markComplete(Request $request, LearningMaterial $material): RedirectResponse
    {
        abort_unless($material->status === 'published', 404);
        $student = $request->user();

        LearningProgress::query()->updateOrCreate(
            [
                'student_id' => $student->id,
                'material_id' => $material->id,
            ],
            [
                'status' => 'completed',
                'progress_percent' => 100,
                'first_opened_at' => now(),
                'completed_at' => now(),
                'last_accessed_at' => now(),
            ]
        );

        $this->activityLogger->log(
            action: 'student.material.completed',
            description: "Siswa {$student->name} menuntaskan materi \"{$material->title}\".",
            subject: $material,
            request: $request,
        );

        return back()->with('success', 'Selamat! Materi telah ditandai selesai dan progres belajar Anda diperbarui.');
    }
}
