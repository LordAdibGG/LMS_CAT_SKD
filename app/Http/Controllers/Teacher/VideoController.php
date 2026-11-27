<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\LearningMaterial;
use App\Models\LearningVideo;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class VideoController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function index(Request $request): Response
    {
        $teacher = $request->user();

        $videos = LearningVideo::query()
            ->where('teacher_id', $teacher->id)
            ->with(['category:id,name', 'material:id,title'])
            ->orderBy('sort_order')
            ->latest('created_at')
            ->paginate(12)
            ->through(fn (LearningVideo $v) => [
                'id' => $v->id,
                'title' => $v->title,
                'description' => $v->description,
                'video_url' => $v->video_url,
                'provider' => $v->provider,
                'duration_minutes' => $v->duration_seconds ? (int) round($v->duration_seconds / 60) : 0,
                'category_id' => $v->category_id,
                'category_name' => $v->category?->name ?? 'Umum',
                'material_id' => $v->material_id,
                'material_title' => $v->material?->title,
                'is_published' => $v->is_published,
            ]);

        return Inertia::render('Teacher/Videos/Index', [
            'videos' => $videos,
            'categories' => Category::query()->where('is_active', true)->orderBy('sort_order')->get(['id', 'name']),
            'materials' => LearningMaterial::query()
                ->where('teacher_id', $teacher->id)
                ->orderBy('title')
                ->get(['id', 'title']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateVideo($request);

        $video = LearningVideo::query()->create([
            'teacher_id' => $request->user()->id,
            'category_id' => $validated['category_id'],
            'material_id' => ! empty($validated['material_id']) ? (int) $validated['material_id'] : null,
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'video_url' => $validated['video_url'],
            'provider' => $this->detectProvider($validated['video_url']),
            'duration_seconds' => ! empty($validated['duration_minutes']) ? ((int) $validated['duration_minutes']) * 60 : null,
            'is_published' => $validated['is_published'] ?? true,
        ]);

        $this->activityLogger->log(
            action: 'teacher.video.created',
            description: "Guru menambahkan video pembelajaran: {$video->title}.",
            subject: $video,
            request: $request,
        );

        return back()->with('success', "Video \"{$video->title}\" berhasil ditambahkan.");
    }

    public function update(Request $request, LearningVideo $video): RedirectResponse
    {
        abort_unless($video->teacher_id === $request->user()->id, 403);
        $validated = $this->validateVideo($request);

        $video->update([
            'category_id' => $validated['category_id'],
            'material_id' => ! empty($validated['material_id']) ? (int) $validated['material_id'] : null,
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'video_url' => $validated['video_url'],
            'provider' => $this->detectProvider($validated['video_url']),
            'duration_seconds' => ! empty($validated['duration_minutes']) ? ((int) $validated['duration_minutes']) * 60 : null,
            'is_published' => $validated['is_published'] ?? true,
        ]);

        $this->activityLogger->log(
            action: 'teacher.video.updated',
            description: "Guru memperbarui video pembelajaran: {$video->title}.",
            subject: $video,
            request: $request,
        );

        return back()->with('success', "Video \"{$video->title}\" berhasil diperbarui.");
    }

    public function destroy(Request $request, LearningVideo $video): RedirectResponse
    {
        abort_unless($video->teacher_id === $request->user()->id, 403);
        $title = $video->title;
        $video->delete();

        $this->activityLogger->log(
            action: 'teacher.video.deleted',
            description: "Guru menghapus video pembelajaran: {$title}.",
            request: $request,
        );

        return back()->with('success', "Video \"{$title}\" berhasil dihapus.");
    }

    /**
     * @return array<string, mixed>
     */
    private function validateVideo(Request $request): array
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
            'video_url' => ['required', 'url:http,https', 'max:500'],
            'duration_minutes' => ['nullable', 'integer', 'min:1', 'max:600'],
            'is_published' => ['boolean'],
        ]);
    }

    private function detectProvider(string $url): string
    {
        $host = strtolower((string) parse_url($url, PHP_URL_HOST));
        if (str_contains($host, 'youtube.com') || str_contains($host, 'youtu.be')) {
            return 'youtube';
        }
        if (str_contains($host, 'drive.google.com')) {
            return 'google_drive';
        }
        if (str_contains($host, 'vimeo.com')) {
            return 'vimeo';
        }

        return 'direct';
    }
}
