<?php

namespace App\Policies;

use App\Models\Quiz;
use App\Models\User;

class QuizPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->is_active;
    }

    public function view(User $user, Quiz $quiz): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        if ($user->isTeacher()) {
            return $quiz->teacher_id === $user->id;
        }

        return $quiz->is_published;
    }

    public function create(User $user): bool
    {
        return $user->isTeacher() || $user->isAdmin();
    }

    public function update(User $user, Quiz $quiz): bool
    {
        return $user->isAdmin() || ($user->isTeacher() && $quiz->teacher_id === $user->id);
    }

    public function delete(User $user, Quiz $quiz): bool
    {
        return $user->isAdmin() || ($user->isTeacher() && $quiz->teacher_id === $user->id);
    }
}
