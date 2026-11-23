<?php

namespace App\Policies;

use App\Models\ExamSession;
use App\Models\User;

class ExamSessionPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isAdmin();
    }

    public function view(User $user, ExamSession $session): bool
    {
        return $user->isAdmin() || $session->student_id === $user->id;
    }

    public function answer(User $user, ExamSession $session): bool
    {
        return $user->isStudent()
            && $session->student_id === $user->id
            && ! $session->status->isFinished();
    }

    public function submit(User $user, ExamSession $session): bool
    {
        return $user->isStudent()
            && $session->student_id === $user->id
            && ! $session->status->isFinished();
    }
}
