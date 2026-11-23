<?php

namespace App\Providers;

use App\Models\Announcement;
use App\Models\Assignment;
use App\Models\ExamPackage;
use App\Models\ExamSession;
use App\Models\LearningMaterial;
use App\Models\Question;
use App\Models\Quiz;
use App\Models\User;
use App\Policies\AnnouncementPolicy;
use App\Policies\AssignmentPolicy;
use App\Policies\ExamPackagePolicy;
use App\Policies\ExamSessionPolicy;
use App\Policies\LearningMaterialPolicy;
use App\Policies\QuestionPolicy;
use App\Policies\QuizPolicy;
use App\Policies\UserPolicy;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Gate::policy(User::class, UserPolicy::class);
        Gate::policy(LearningMaterial::class, LearningMaterialPolicy::class);
        Gate::policy(Assignment::class, AssignmentPolicy::class);
        Gate::policy(Quiz::class, QuizPolicy::class);
        Gate::policy(Question::class, QuestionPolicy::class);
        Gate::policy(ExamPackage::class, ExamPackagePolicy::class);
        Gate::policy(ExamSession::class, ExamSessionPolicy::class);
        Gate::policy(Announcement::class, AnnouncementPolicy::class);

        Gate::define('access-admin-panel', fn (User $user): bool => $user->isAdmin());
        Gate::define('access-teacher-panel', fn (User $user): bool => $user->isTeacher());
        Gate::define('access-student-panel', fn (User $user): bool => $user->isStudent());
        Gate::define('manage-cat-official', fn (User $user): bool => $user->isAdmin());
        Gate::define('manage-system-settings', fn (User $user): bool => $user->isAdmin());
    }
}
