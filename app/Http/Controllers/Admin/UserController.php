<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\User;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $roleFilter = (string) $request->query('role', 'all');
        $statusFilter = (string) $request->query('status', 'all');

        $query = User::query()
            ->with(['role:id,name,label', 'profile:id,user_id,phone,nik_or_nip,target_instansi,specialization'])
            ->withCount([
                'learningMaterials',
                'assignedStudents',
                'examResults',
                'learningProgress as completed_materials_count' => fn ($q) => $q->where('status', 'completed'),
            ]);

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if (in_array($roleFilter, UserRole::values(), true)) {
            $query->whereHas('role', fn ($q) => $q->where('name', $roleFilter));
        }

        if ($statusFilter === 'active') {
            $query->where('is_active', true);
        } elseif ($statusFilter === 'inactive') {
            $query->where('is_active', false);
        }

        $users = $query
            ->latest('created_at')
            ->paginate(12)
            ->withQueryString()
            ->through(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'role' => $u->role?->name?->value ?? 'siswa',
                'role_label' => $u->role?->label ?? 'Siswa',
                'is_active' => $u->is_active,
                'last_login_at' => $u->last_login_at?->format('d M Y, H:i'),
                'created_at' => $u->created_at?->format('d M Y'),
                'phone' => $u->profile?->phone,
                'nik_or_nip' => $u->profile?->nik_or_nip,
                'target_instansi' => $u->profile?->target_instansi,
                'specialization' => $u->profile?->specialization,
                'metrics' => [
                    'materials' => $u->learning_materials_count,
                    'assignedStudents' => $u->assigned_students_count,
                    'examResults' => $u->exam_results_count,
                    'completedMaterials' => $u->completed_materials_count,
                ],
            ]);

        $counts = [
            'all' => User::query()->count(),
            'admin' => User::query()->whereHas('role', fn ($q) => $q->where('name', UserRole::Admin->value))->count(),
            'guru' => User::query()->whereHas('role', fn ($q) => $q->where('name', UserRole::Guru->value))->count(),
            'siswa' => User::query()->whereHas('role', fn ($q) => $q->where('name', UserRole::Siswa->value))->count(),
        ];

        $allStudents = User::query()
            ->whereHas('role', fn ($q) => $q->where('name', UserRole::Siswa->value))
            ->orderBy('name')
            ->get(['id', 'name', 'email']);

        $teacherAssignments = DB::table('teacher_student_assignments')
            ->get()
            ->groupBy('teacher_id')
            ->map(fn ($rows) => $rows->pluck('student_id')->values()->all());

        return Inertia::render('Admin/Users/Index', [
            'users' => $users,
            'counts' => $counts,
            'roles' => Role::query()->orderBy('id')->get(['id', 'name', 'label']),
            'allStudents' => $allStudents,
            'teacherAssignments' => $teacherAssignments,
            'filters' => [
                'search' => $search,
                'role' => $roleFilter,
                'status' => $statusFilter,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:120'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:180', 'unique:users,email'],
            'role' => ['required', Rule::in(UserRole::values())],
            'password' => ['required', Password::min(8)->letters()->numbers()],
            'is_active' => ['boolean'],
            'phone' => ['nullable', 'string', 'max:30'],
            'nik_or_nip' => ['nullable', 'string', 'max:32'],
            'target_instansi' => ['nullable', 'string', 'max:150'],
            'specialization' => ['nullable', 'string', 'max:150'],
        ], [
            'name.required' => 'Nama lengkap wajib diisi.',
            'email.unique' => 'Alamat email sudah digunakan pengguna lain.',
            'password.required' => 'Kata sandi wajib diisi untuk akun baru.',
        ]);

        $roleModel = Role::query()->where('name', $validated['role'])->firstOrFail();

        $user = DB::transaction(function () use ($validated, $roleModel): User {
            $user = User::query()->create([
                'role_id' => $roleModel->id,
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => $validated['password'],
                'email_verified_at' => now(),
                'is_active' => $validated['is_active'] ?? true,
            ]);

            $user->profile()->create([
                'phone' => $validated['phone'] ?? null,
                'nik_or_nip' => $validated['nik_or_nip'] ?? null,
                'target_instansi' => $validated['target_instansi'] ?? null,
                'specialization' => $validated['specialization'] ?? null,
            ]);

            return $user;
        });

        $this->activityLogger->log(
            action: 'admin.user.created',
            description: "Admin menambahkan akun {$user->name} dengan peran {$roleModel->label}.",
            subject: $user,
            request: $request,
        );

        return back()->with('success', "Akun {$user->name} ({$roleModel->label}) berhasil ditambahkan.");
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:120'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:180', Rule::unique('users', 'email')->ignore($user->id)],
            'role' => ['required', Rule::in(UserRole::values())],
            'password' => ['nullable', Password::min(8)->letters()->numbers()],
            'is_active' => ['boolean'],
            'phone' => ['nullable', 'string', 'max:30'],
            'nik_or_nip' => ['nullable', 'string', 'max:32'],
            'target_instansi' => ['nullable', 'string', 'max:150'],
            'specialization' => ['nullable', 'string', 'max:150'],
        ]);

        if ($user->id === $request->user()->id) {
            if (($validated['is_active'] ?? true) === false) {
                return back()->with('error', 'Anda tidak dapat menonaktifkan akun Administrator Anda sendiri.');
            }
            if ($validated['role'] !== UserRole::Admin->value) {
                return back()->with('error', 'Anda tidak dapat menurunkan peran akun Administrator Anda sendiri.');
            }
        }

        $roleModel = Role::query()->where('name', $validated['role'])->firstOrFail();

        DB::transaction(function () use ($user, $validated, $roleModel): void {
            $payload = [
                'role_id' => $roleModel->id,
                'name' => $validated['name'],
                'email' => $validated['email'],
                'is_active' => $validated['is_active'] ?? $user->is_active,
            ];

            if (! empty($validated['password'])) {
                $payload['password'] = $validated['password'];
            }

            $user->update($payload);

            $user->profile()->updateOrCreate(
                ['user_id' => $user->id],
                [
                    'phone' => $validated['phone'] ?? null,
                    'nik_or_nip' => $validated['nik_or_nip'] ?? null,
                    'target_instansi' => $validated['target_instansi'] ?? null,
                    'specialization' => $validated['specialization'] ?? null,
                ]
            );
        });

        $this->activityLogger->log(
            action: 'admin.user.updated',
            description: "Admin memperbarui akun {$user->name} ({$roleModel->label}).",
            subject: $user,
            request: $request,
        );

        return back()->with('success', "Data pengguna {$user->name} berhasil diperbarui.");
    }

    public function toggleStatus(Request $request, User $user): RedirectResponse
    {
        if ($user->id === $request->user()->id) {
            return back()->with('error', 'Anda tidak dapat menonaktifkan akun sendiri.');
        }

        $user->update(['is_active' => ! $user->is_active]);
        $state = $user->is_active ? 'diaktifkan' : 'dinonaktifkan';

        $this->activityLogger->log(
            action: 'admin.user.status_toggled',
            description: "Admin mengubah status akun {$user->name} menjadi {$state}.",
            subject: $user,
            request: $request,
        );

        return back()->with('success', "Akun {$user->name} berhasil {$state}.");
    }

    public function syncStudents(Request $request, User $user): RedirectResponse
    {
        $user->loadMissing('role');
        if (! $user->isTeacher()) {
            return back()->with('error', 'Penugasan siswa bimbingan hanya berlaku untuk akun Guru.');
        }

        $validated = $request->validate([
            'student_ids' => ['array'],
            'student_ids.*' => ['integer', 'exists:users,id'],
        ]);

        $validStudentIds = User::query()
            ->whereIn('id', $validated['student_ids'] ?? [])
            ->whereHas('role', fn ($q) => $q->where('name', UserRole::Siswa->value))
            ->pluck('id')
            ->all();

        $user->assignedStudents()->sync($validStudentIds);

        $this->activityLogger->log(
            action: 'admin.teacher.students_synced',
            description: "Admin memperbarui daftar siswa bimbingan untuk Guru {$user->name} (".count($validStudentIds).' siswa).',
            subject: $user,
            request: $request,
        );

        return back()->with('success', "Daftar siswa bimbingan {$user->name} berhasil disimpan.");
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        if ($user->id === $request->user()->id) {
            return back()->with('error', 'Anda tidak dapat menghapus akun Administrator Anda sendiri.');
        }

        $name = $user->name;
        $user->delete();

        $this->activityLogger->log(
            action: 'admin.user.deleted',
            description: "Admin menghapus (soft delete) akun {$name}.",
            subject: $user,
            request: $request,
        );

        return back()->with('success', "Akun {$name} berhasil dihapus.");
    }
}
