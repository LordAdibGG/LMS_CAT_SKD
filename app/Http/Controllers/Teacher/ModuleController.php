<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\LearningMaterial;
use App\Models\MaterialFile;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ModuleController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function index(Request $request): Response
    {
        $teacher = $request->user();

        $modules = MaterialFile::query()
            ->where('uploaded_by', $teacher->id)
            ->with(['category:id,name', 'material:id,title'])
            ->latest('created_at')
            ->paginate(12)
            ->through(fn (MaterialFile $f) => [
                'id' => $f->id,
                'title' => $f->title,
                'description' => $f->description,
                'source_type' => $f->source_type,
                'original_name' => $f->original_name,
                'file_size_kb' => $f->file_size ? (int) round($f->file_size / 1024) : null,
                'external_url' => $f->external_url,
                'download_count' => $f->download_count,
                'category_id' => $f->category_id,
                'category_name' => $f->category?->name ?? 'Umum',
                'material_id' => $f->material_id,
                'material_title' => $f->material?->title,
                'created_at' => $f->created_at?->format('d M Y'),
            ]);

        return Inertia::render('Teacher/Modules/Index', [
            'modules' => $modules,
            'categories' => Category::query()->where('is_active', true)->orderBy('sort_order')->get(['id', 'name']),
            'materials' => LearningMaterial::query()
                ->where('teacher_id', $teacher->id)
                ->orderBy('title')
                ->get(['id', 'title']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'material_id' => [
                'nullable',
                'integer',
                Rule::exists('learning_materials', 'id')->where('teacher_id', $request->user()->id),
            ],
            'title' => ['required', 'string', 'min:3', 'max:200'],
            'description' => ['nullable', 'string', 'max:1000'],
            'source_type' => ['required', Rule::in(['upload', 'google_drive'])],
            'pdf_file' => ['required_if:source_type,upload', 'nullable', 'file', 'mimes:pdf', 'max:10240'],
            'external_url' => ['required_if:source_type,google_drive', 'nullable', 'url:http,https', 'max:500'],
        ], [
            'pdf_file.required_if' => 'File modul PDF wajib diunggah untuk tipe Unggah PDF.',
            'pdf_file.mimes' => 'Hanya file berformat PDF yang diizinkan.',
            'pdf_file.max' => 'Ukuran maksimal modul PDF adalah 10 MB.',
            'external_url.required_if' => 'Tautan Google Drive wajib diisi.',
        ]);

        $payload = [
            'category_id' => $validated['category_id'],
            'material_id' => ! empty($validated['material_id']) ? (int) $validated['material_id'] : null,
            'uploaded_by' => $request->user()->id,
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'source_type' => $validated['source_type'],
            'external_url' => $validated['source_type'] === 'google_drive' ? $validated['external_url'] : null,
        ];

        if ($validated['source_type'] === 'upload' && $request->hasFile('pdf_file')) {
            $file = $request->file('pdf_file');
            $payload['file_path'] = $file->store('modules', 'local');
            $payload['original_name'] = $file->getClientOriginalName();
            $payload['mime_type'] = $file->getClientMimeType();
            $payload['file_size'] = $file->getSize();
        }

        $module = MaterialFile::query()->create($payload);

        $this->activityLogger->log(
            action: 'teacher.module.created',
            description: "Guru menambahkan modul PDF: {$module->title}.",
            subject: $module,
            request: $request,
        );

        return back()->with('success', "Modul \"{$module->title}\" berhasil disimpan.");
    }

    public function update(Request $request, MaterialFile $module): RedirectResponse
    {
        abort_unless($module->uploaded_by === $request->user()->id, 403);

        $validated = $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'material_id' => [
                'nullable',
                'integer',
                Rule::exists('learning_materials', 'id')->where('teacher_id', $request->user()->id),
            ],
            'title' => ['required', 'string', 'min:3', 'max:200'],
            'description' => ['nullable', 'string', 'max:1000'],
            'external_url' => ['nullable', 'url:http,https', 'max:500'],
        ]);

        $module->update([
            'category_id' => $validated['category_id'],
            'material_id' => ! empty($validated['material_id']) ? (int) $validated['material_id'] : null,
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'external_url' => $module->source_type === 'google_drive' ? ($validated['external_url'] ?? $module->external_url) : null,
        ]);

        return back()->with('success', "Informasi modul \"{$module->title}\" berhasil diperbarui.");
    }

    public function download(Request $request, MaterialFile $module): BinaryFileResponse|RedirectResponse
    {
        abort_unless($module->uploaded_by === $request->user()->id, 403);

        if ($module->source_type === 'google_drive' && $module->external_url) {
            return redirect()->away($module->external_url);
        }

        abort_if(! $module->file_path || ! Storage::disk('local')->exists($module->file_path), 404);

        return response()->download(
            Storage::disk('local')->path($module->file_path),
            $module->original_name ?? 'modul.pdf'
        );
    }

    public function destroy(Request $request, MaterialFile $module): RedirectResponse
    {
        abort_unless($module->uploaded_by === $request->user()->id, 403);

        if ($module->file_path && Storage::disk('local')->exists($module->file_path)) {
            Storage::disk('local')->delete($module->file_path);
        }

        $title = $module->title;
        $module->delete();

        $this->activityLogger->log(
            action: 'teacher.module.deleted',
            description: "Guru menghapus modul PDF: {$title}.",
            request: $request,
        );

        return back()->with('success', "Modul \"{$title}\" berhasil dihapus.");
    }
}
