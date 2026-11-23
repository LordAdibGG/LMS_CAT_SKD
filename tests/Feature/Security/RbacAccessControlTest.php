<?php

namespace Tests\Feature\Security;

use App\Enums\ExamSessionStatus;
use App\Enums\QuestionSection;
use App\Models\Announcement;
use App\Models\Category;
use App\Models\ExamPackage;
use App\Models\ExamSession;
use App\Models\LearningMaterial;
use App\Models\Question;
use App\Models\QuestionCategory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Tests\TestCase;

class RbacAccessControlTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_login_from_all_role_dashboards(): void
    {
        $this->get(route('admin.dashboard'))->assertRedirect(route('login'));
        $this->get(route('teacher.dashboard'))->assertRedirect(route('login'));
        $this->get(route('student.dashboard'))->assertRedirect(route('login'));
    }

    public function test_strict_role_isolation_between_admin_teacher_and_student_routes(): void
    {
        $admin = User::factory()->admin()->create();
        $teacher = User::factory()->teacher()->create();
        $student = User::factory()->student()->create();

        // Admin hanya akses /admin/*
        $this->actingAs($admin)->get(route('admin.dashboard'))->assertOk();
        $this->actingAs($admin)->get(route('teacher.dashboard'))->assertForbidden();
        $this->actingAs($admin)->get(route('student.dashboard'))->assertForbidden();

        // Guru hanya akses /guru/*
        $this->actingAs($teacher)->get(route('teacher.dashboard'))->assertOk();
        $this->actingAs($teacher)->get(route('admin.dashboard'))->assertForbidden();
        $this->actingAs($teacher)->get(route('student.dashboard'))->assertForbidden();

        // Siswa hanya akses /siswa/*
        $this->actingAs($student)->get(route('student.dashboard'))->assertOk();
        $this->actingAs($student)->get(route('admin.dashboard'))->assertForbidden();
        $this->actingAs($student)->get(route('teacher.dashboard'))->assertForbidden();
    }

    public function test_policies_enforce_cat_and_lms_ownership_boundaries(): void
    {
        $admin = User::factory()->admin()->create();
        $teacherA = User::factory()->teacher()->create();
        $teacherB = User::factory()->teacher()->create();
        $studentA = User::factory()->student()->create();
        $studentB = User::factory()->student()->create();

        $cat = Category::query()->create([
            'name' => 'TWK',
            'slug' => 'twk-test',
            'type' => 'both',
        ]);

        $materialA = LearningMaterial::query()->create([
            'category_id' => $cat->id,
            'teacher_id' => $teacherA->id,
            'title' => 'Materi Guru A',
            'slug' => 'materi-guru-a',
            'content' => 'Konten materi A',
            'status' => 'published',
        ]);

        $qCat = QuestionCategory::query()->create([
            'code' => 'TWK-TEST',
            'section_type' => QuestionSection::TWK->value,
            'name' => 'TWK Test',
        ]);

        $officialQuestion = Question::query()->create([
            'question_category_id' => $qCat->id,
            'created_by' => $admin->id,
            'section_type' => QuestionSection::TWK->value,
            'question_text' => 'Soal resmi CAT',
        ]);

        $package = ExamPackage::query()->create([
            'created_by' => $admin->id,
            'code' => 'PKG-TEST',
            'title' => 'Paket Resmi',
            'status' => 'published',
        ]);

        $sessionA = ExamSession::query()->create([
            'exam_package_id' => $package->id,
            'student_id' => $studentA->id,
            'started_at' => now(),
            'ends_at' => now()->addMinutes(100),
            'status' => ExamSessionStatus::InProgress->value,
            'question_order_map' => [$officialQuestion->id],
        ]);

        $platformAnnouncement = Announcement::query()->create([
            'author_id' => $admin->id,
            'title' => 'Pengumuman Sistem',
            'content' => 'Isi pengumuman sistem.',
            'target_role' => 'all',
            'scope' => 'platform',
        ]);

        $teacherQuestion = Question::query()->create([
            'question_category_id' => $qCat->id,
            'created_by' => $teacherA->id,
            'section_type' => QuestionSection::TWK->value,
            'question_text' => 'Soal kontribusi SKD Guru A',
        ]);

        // Guru boleh menambah & mengubah soal SKD miliknya sendiri, namun dilarang mengubah soal Admin/Guru lain, Paket CAT, pengaturan sistem, & materi guru lain
        $this->assertTrue(Gate::forUser($teacherA)->allows('create', Question::class));
        $this->assertTrue(Gate::forUser($teacherA)->allows('update', $teacherQuestion));
        $this->assertFalse(Gate::forUser($teacherB)->allows('update', $teacherQuestion));
        $this->assertFalse(Gate::forUser($teacherA)->allows('update', $officialQuestion));
        $this->assertFalse(Gate::forUser($teacherA)->allows('create', ExamPackage::class));
        $this->assertFalse(Gate::forUser($teacherA)->allows('update', $package));
        $this->assertFalse(Gate::forUser($teacherA)->allows('manage-system-settings'));
        $this->assertFalse(Gate::forUser($teacherA)->allows('update', $platformAnnouncement));

        $this->assertTrue(Gate::forUser($teacherA)->allows('update', $materialA));
        $this->assertFalse(Gate::forUser($teacherB)->allows('update', $materialA));

        // Batasan Siswa: hanya bisa mengakses sesi ujian miliknya sendiri
        $this->assertTrue(Gate::forUser($studentA)->allows('answer', $sessionA));
        $this->assertFalse(Gate::forUser($studentB)->allows('view', $sessionA));
        $this->assertFalse(Gate::forUser($studentB)->allows('answer', $sessionA));

        // Admin memiliki kewenangan penuh atas bank soal dan paket CAT
        $this->assertTrue(Gate::forUser($admin)->allows('create', Question::class));
        $this->assertTrue(Gate::forUser($admin)->allows('update', $package));
        $this->assertTrue(Gate::forUser($admin)->allows('manage-system-settings'));
    }
}
