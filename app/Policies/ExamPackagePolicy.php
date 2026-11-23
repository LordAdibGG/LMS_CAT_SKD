<?php

namespace App\Policies;

use App\Models\ExamPackage;
use App\Models\User;

class ExamPackagePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isAdmin() || $user->isStudent();
    }

    public function view(User $user, ExamPackage $package): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return $user->isStudent() && $package->status === 'published';
    }

    public function create(User $user): bool
    {
        return $user->isAdmin();
    }

    public function update(User $user, ExamPackage $package): bool
    {
        return $user->isAdmin();
    }

    public function delete(User $user, ExamPackage $package): bool
    {
        return $user->isAdmin();
    }
}
