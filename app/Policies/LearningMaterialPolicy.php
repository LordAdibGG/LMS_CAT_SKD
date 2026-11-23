<?php

namespace App\Policies;

use App\Models\LearningMaterial;
use App\Models\User;

class LearningMaterialPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->is_active;
    }

    public function view(User $user, LearningMaterial $material): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        if ($user->isTeacher()) {
            return $material->teacher_id === $user->id;
        }

        return $material->status === 'published';
    }

    public function create(User $user): bool
    {
        return $user->isTeacher() || $user->isAdmin();
    }

    public function update(User $user, LearningMaterial $material): bool
    {
        return $user->isAdmin() || ($user->isTeacher() && $material->teacher_id === $user->id);
    }

    public function delete(User $user, LearningMaterial $material): bool
    {
        return $user->isAdmin() || ($user->isTeacher() && $material->teacher_id === $user->id);
    }
}
