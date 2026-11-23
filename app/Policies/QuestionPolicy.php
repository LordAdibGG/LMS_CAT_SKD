<?php

namespace App\Policies;

use App\Models\Question;
use App\Models\User;

/**
 * Bank Soal CAT Resmi sepenuhnya berada di bawah kewenangan Administrator.
 * Guru mengelola kuis & latihan soal melalui modul LMS terpisah.
 */
class QuestionPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isAdmin();
    }

    public function view(User $user, Question $question): bool
    {
        return $user->isAdmin();
    }

    public function create(User $user): bool
    {
        return $user->isAdmin();
    }

    public function update(User $user, Question $question): bool
    {
        return $user->isAdmin();
    }

    public function delete(User $user, Question $question): bool
    {
        return $user->isAdmin();
    }
}
