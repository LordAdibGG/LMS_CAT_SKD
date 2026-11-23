<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ActivityLogController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $actionFilter = (string) $request->query('action', 'all');

        $query = ActivityLog::query()->with('user:id,name,email');

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('description', 'like', "%{$search}%")
                    ->orWhere('action', 'like', "%{$search}%")
                    ->orWhereHas('user', fn ($u) => $u->where('name', 'like', "%{$search}%"));
            });
        }

        if ($actionFilter !== 'all' && $actionFilter !== '') {
            $query->where('action', 'like', "{$actionFilter}%");
        }

        $logs = $query
            ->latest('created_at')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (ActivityLog $log) => [
                'id' => $log->id,
                'action' => $log->action,
                'description' => $log->description,
                'actor' => $log->user?->name ?? 'Sistem',
                'actorEmail' => $log->user?->email ?? '-',
                'ipAddress' => $log->ip_address ?? '-',
                'createdAt' => $log->created_at?->format('d M Y, H:i:s'),
            ]);

        return Inertia::render('Admin/ActivityLogs/Index', [
            'logs' => $logs,
            'filters' => [
                'search' => $search,
                'action' => $actionFilter,
            ],
        ]);
    }
}
