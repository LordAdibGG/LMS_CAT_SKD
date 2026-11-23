<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DashboardPagesTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_dashboard_returns_real_mysql_stats_charts_and_results(): void
    {
        $this->seed(DatabaseSeeder::class);
        $admin = User::query()->where('email', 'admin@abdipraja.id')->firstOrFail();

        $this->actingAs($admin)
            ->get(route('admin.dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Dashboard')
                ->where('stats.totalStudents', 5)
                ->where('stats.totalTeachers', 2)
                ->where('stats.totalQuestions', 115)
                ->where('stats.totalCompletedExams', 4)
                ->where('stats.passRatePercent', 75)
                ->has('sectionDistribution', 3)
                ->has('activityTrend', 7)
                ->has('recentResults', 4)
                ->has('announcements')
            );
    }

    public function test_teacher_dashboard_returns_scoped_lms_metrics_and_live_classes(): void
    {
        $this->seed(DatabaseSeeder::class);
        $teacher = User::query()->where('email', 'guru.twk@abdipraja.id')->firstOrFail();

        $this->actingAs($teacher)
            ->get(route('teacher.dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Teacher/Dashboard')
                ->where('stats.assignedStudents', 5)
                ->where('stats.totalMaterials', 2)
                ->where('stats.pendingGrading', 1)
                ->has('materialProgressChart', 2)
                ->has('pendingSubmissions', 1)
                ->has('liveClasses', 1)
            );
    }

    public function test_student_dashboard_returns_progress_skd_comparison_and_schedules(): void
    {
        $this->seed(DatabaseSeeder::class);
        $student = User::query()->where('email', 'siswa@abdipraja.id')->firstOrFail();

        $this->actingAs($student)
            ->get(route('student.dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Student/Dashboard')
                ->where('profile.targetInstansi', 'Kementerian Keuangan RI')
                ->where('stats.totalMaterials', 4)
                ->where('stats.bestCatScore', 427)
                ->where('latestResult.isPassed', true)
                ->has('scoreComparison', 3)
                ->has('upcomingSchedulesList', 2)
                ->has('announcements', 2)
            );
    }
}
