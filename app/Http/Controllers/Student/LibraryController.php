<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\LearningVideo;
use App\Models\MaterialFile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class LibraryController extends Controller
{
    public function index(Request $request): Response
    {
        $categoryId = $request->query('category_id');

        $videosQuery = LearningVideo::query()
            ->where('is_published', true)
            ->with(['category:id,name', 'teacher:id,name', 'material:id,title,slug']);

        $modulesQuery = MaterialFile::query()
            ->with(['category:id,name', 'uploader:id,name', 'material:id,title,slug']);

        if ($categoryId && is_numeric($categoryId)) {
            $videosQuery->where('category_id', (int) $categoryId);
            $modulesQuery->where('category_id', (int) $categoryId);
        }

        return Inertia::render('Student/Library/Index', [
            'videos' => $videosQuery->orderBy('sort_order')->latest('created_at')->get()->map(fn (LearningVideo $v) => [
                'id' => $v->id,
                'title' => $v->title,
                'description' => $v->description,
                'video_url' => $v->video_url,
                'provider' => $v->provider,
                'duration_minutes' => $v->duration_seconds ? (int) round($v->duration_seconds / 60) : 0,
                'category_name' => $v->category?->name ?? 'Umum',
                'teacher_name' => $v->teacher?->name ?? 'Pengajar',
                'material_id' => $v->material_id,
                'material_title' => $v->material?->title,
            ])->values(),
            'modules' => $modulesQuery->latest('created_at')->get()->map(fn (MaterialFile $f) => [
                'id' => $f->id,
                'title' => $f->title,
                'description' => $f->description,
                'source_type' => $f->source_type,
                'original_name' => $f->original_name,
                'file_size_kb' => $f->file_size ? (int) round($f->file_size / 1024) : null,
                'external_url' => $f->external_url,
                'download_count' => $f->download_count,
                'category_name' => $f->category?->name ?? 'Umum',
                'uploader_name' => $f->uploader?->name ?? 'Pengajar',
            ])->values(),
            'categories' => Category::query()->where('is_active', true)->orderBy('sort_order')->get(['id', 'name']),
            'filters' => [
                'category_id' => $categoryId ? (string) $categoryId : 'all',
            ],
        ]);
    }

    public function downloadModule(MaterialFile $module): BinaryFileResponse|RedirectResponse
    {
        if ($module->source_type === 'google_drive' && $module->external_url) {
            $scheme = strtolower((string) parse_url($module->external_url, PHP_URL_SCHEME));
            abort_unless(in_array($scheme, ['http', 'https'], true), 400);
            $module->increment('download_count');

            return redirect()->away($module->external_url);
        }

        abort_if(! $module->file_path || ! Storage::disk('local')->exists($module->file_path), 404);
        $module->increment('download_count');

        return response()->download(
            Storage::disk('local')->path($module->file_path),
            $module->original_name ?? 'modul-abdipraja.pdf'
        );
    }
}
