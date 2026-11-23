<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AnnouncementController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function index(): Response
    {
        return Inertia::render('Admin/Announcements/Index', [
            'announcements' => Announcement::query()
                ->with('author:id,name')
                ->latest('is_pinned')
                ->latest('created_at')
                ->paginate(12)
                ->through(fn (Announcement $a) => [
                    'id' => $a->id,
                    'title' => $a->title,
                    'content' => $a->content,
                    'target_role' => $a->target_role,
                    'scope' => $a->scope,
                    'is_pinned' => $a->is_pinned,
                    'author_name' => $a->author?->name ?? 'Sistem',
                    'published_at' => $a->published_at?->format('Y-m-d\TH:i'),
                    'published_label' => $a->published_at?->format('d M Y, H:i') ?? 'Draft',
                    'expires_at' => $a->expires_at?->format('Y-m-d\TH:i'),
                ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'content' => ['required', 'string', 'min:10'],
            'target_role' => ['required', Rule::in(['all', 'guru', 'siswa'])],
            'is_pinned' => ['boolean'],
            'published_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date', 'after:published_at'],
        ]);

        $announcement = Announcement::query()->create([
            'author_id' => $request->user()->id,
            'title' => $validated['title'],
            'content' => $validated['content'],
            'target_role' => $validated['target_role'],
            'scope' => 'platform',
            'is_pinned' => $validated['is_pinned'] ?? false,
            'published_at' => $validated['published_at'] ?? now(),
            'expires_at' => $validated['expires_at'] ?? null,
        ]);

        $this->activityLogger->log(
            action: 'admin.announcement.created',
            description: "Admin menerbitkan pengumuman: {$announcement->title}.",
            subject: $announcement,
            request: $request,
        );

        return back()->with('success', 'Pengumuman berhasil dipublikasikan.');
    }

    public function update(Request $request, Announcement $announcement): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'content' => ['required', 'string', 'min:10'],
            'target_role' => ['required', Rule::in(['all', 'guru', 'siswa'])],
            'is_pinned' => ['boolean'],
            'published_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date'],
        ]);

        $announcement->update([
            'title' => $validated['title'],
            'content' => $validated['content'],
            'target_role' => $validated['target_role'],
            'is_pinned' => $validated['is_pinned'] ?? false,
            'published_at' => $validated['published_at'] ?? $announcement->published_at,
            'expires_at' => $validated['expires_at'] ?? null,
        ]);

        $this->activityLogger->log(
            action: 'admin.announcement.updated',
            description: "Admin memperbarui pengumuman: {$announcement->title}.",
            subject: $announcement,
            request: $request,
        );

        return back()->with('success', 'Pengumuman berhasil diperbarui.');
    }

    public function destroy(Request $request, Announcement $announcement): RedirectResponse
    {
        $title = $announcement->title;
        $announcement->delete();

        $this->activityLogger->log(
            action: 'admin.announcement.deleted',
            description: "Admin menghapus pengumuman: {$title}.",
            request: $request,
        );

        return back()->with('success', 'Pengumuman berhasil dihapus.');
    }
}
