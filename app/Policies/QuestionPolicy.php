<?php

namespace App\Policies;

use App\Models\Question;
use App\Models\User;

/**
 * Bank Soal CAT SKD:
 * - Administrator memiliki pengawasan & kewenangan penuh atas seluruh soal.
 * - Guru dapat menambahkan soal SKD baru secara langsung serta mengubah/menghapus
 *   hanya soal SKD yang dibuatnya sendiri.
 */
class QuestionPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isAdmin() || $user->isTeacher();
    }

    public function view(User $user, Question $question): bool
    {
        return $user->isAdmin()
            || ($user->isTeacher() && $question->created_by === $user->id);
    }

    public function create(User $user): bool
    {
        return $user->isAdmin() || $user->isTeacher();
    }

    public function update(User $user, Question $question): bool
    {
        return $user->isAdmin()
            || ($user->isTeacher() && $question->created_by === $user->id);
    }

    public function delete(User $user, Question $question): bool
    {
        return $user->isAdmin()
            || ($user->isTeacher() && $question->created_by === $user->id);
    }
}
