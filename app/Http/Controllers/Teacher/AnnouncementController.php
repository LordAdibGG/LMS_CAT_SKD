<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AnnouncementController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function index(Request $request): Response
    {
        $teacher = $request->user();

        return Inertia::render('Teacher/Announcements/Index', [
            'announcements' => Announcement::query()
                ->where('author_id', $teacher->id)
                ->where('scope', 'learning')
                ->latest('created_at')
                ->paginate(12)
                ->through(fn (Announcement $a) => [
                    'id' => $a->id,
                    'title' => $a->title,
                    'content' => $a->content,
                    'is_pinned' => $a->is_pinned,
                    'published_label' => $a->published_at?->format('d M Y, H:i').' WIB',
                ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'min:4', 'max:200'],
            'content' => ['required', 'string', 'min:10'],
            'is_pinned' => ['boolean'],
        ]);

        $announcement = Announcement::query()->create([
            'author_id' => $request->user()->id,
            'title' => $validated['title'],
            'content' => $validated['content'],
            'target_role' => 'siswa',
            'scope' => 'learning',
            'is_pinned' => $validated['is_pinned'] ?? false,
            'published_at' => now(),
        ]);

        $this->activityLogger->log(
            action: 'teacher.announcement.created',
            description: "Guru membuat pengumuman pembelajaran: {$announcement->title}.",
            subject: $announcement,
            request: $request,
        );

        return back()->with('success', 'Pengumuman pembelajaran berhasil diterbitkan untuk siswa.');
    }

    public function update(Request $request, Announcement $announcement): RedirectResponse
    {
        $this->authorize('update', $announcement);

        $validated = $request->validate([
            'title' => ['required', 'string', 'min:4', 'max:200'],
            'content' => ['required', 'string', 'min:10'],
            'is_pinned' => ['boolean'],
        ]);

        $announcement->update([
            'title' => $validated['title'],
            'content' => $validated['content'],
            'is_pinned' => $validated['is_pinned'] ?? false,
        ]);

        return back()->with('success', 'Pengumuman pembelajaran berhasil diperbarui.');
    }

    public function destroy(Announcement $announcement): RedirectResponse
    {
        $this->authorize('delete', $announcement);
        $announcement->delete();

        return back()->with('success', 'Pengumuman pembelajaran berhasil dihapus.');
    }
}
