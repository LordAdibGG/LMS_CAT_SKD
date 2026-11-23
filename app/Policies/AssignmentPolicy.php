<?php

namespace App\Policies;

use App\Models\Assignment;
use App\Models\User;

class AssignmentPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->is_active;
    }

    public function view(User $user, Assignment $assignment): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        if ($user->isTeacher()) {
            return $assignment->teacher_id === $user->id;
        }

        return $assignment->is_published;
    }

    public function create(User $user): bool
    {
        return $user->isTeacher() || $user->isAdmin();
    }

    public function update(User $user, Assignment $assignment): bool
    {
        return $user->isAdmin() || ($user->isTeacher() && $assignment->teacher_id === $user->id);
    }

    public function delete(User $user, Assignment $assignment): bool
    {
        return $user->isAdmin() || ($user->isTeacher() && $assignment->teacher_id === $user->id);
    }

    public function grade(User $user, Assignment $assignment): bool
    {
        return $user->isAdmin() || ($user->isTeacher() && $assignment->teacher_id === $user->id);
    }
}
