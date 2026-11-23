<?php

namespace Tests\Feature\Teacher;

use App\Enums\SubmissionStatus;
use App\Models\Announcement;
use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\Category;
use App\Models\LearningMaterial;
use App\Models\MaterialFile;
use App\Models\Quiz;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class TeacherModulesTest extends TestCase
{
    use RefreshDatabase;

    private User $teacherTwk;

    private User $teacherTiu;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        $this->teacherTwk = User::query()->where('email', 'guru.twk@abdipraja.id')->firstOrFail();
        $this->teacherTiu = User::query()->where('email', 'guru.tiu@abdipraja.id')->firstOrFail();
    }

    public function test_teacher_can_create_material_with_pdf_upload_and_manage_videos_and_modules(): void
    {
        Storage::fake('local');
        $category = Category::query()->firstOrFail();

        $this->actingAs($this->teacherTwk)
            ->post(route('teacher.materials.store'), [
                'category_id' => $category->id,
                'title' => 'Pendalaman Pilar Kebangsaan HOTS',
                'summary' => 'Pembahasan studi kasus bela negara.',
                'content' => 'Materi mendalam mengenai implementasi nilai bela negara dalam birokrasi ASN modern.',
                'meet_url' => 'https://meet.google.com/abp-test-meet',
                'status' => 'published',
                'estimated_minutes' => 35,
                'pdf_file' => UploadedFile::fake()->create('modul-bela-negara.pdf', 150, 'application/pdf'),
            ])
            ->assertRedirect(route('teacher.materials.index'));

        $material = LearningMaterial::query()->where('title', 'Pendalaman Pilar Kebangsaan HOTS')->firstOrFail();
        $this->assertSame(1, $material->files()->count());

        // Tambah video
        $this->actingAs($this->teacherTwk)
            ->post(route('teacher.videos.store'), [
                'category_id' => $category->id,
                'material_id' => $material->id,
                'title' => 'Rekaman Kelas Pilar Kebangsaan',
                'video_url' => 'https://youtu.be/abc123xyz',
                'duration_minutes' => 30,
                'is_published' => true,
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('learning_videos', [
            'title' => 'Rekaman Kelas Pilar Kebangsaan',
            'provider' => 'youtube',
        ]);

        // Unggah Modul PDF terpisah
        $this->actingAs($this->teacherTwk)
            ->post(route('teacher.modules.store'), [
                'category_id' => $category->id,
                'title' => 'Ringkasan Pasal UUD 1945',
                'source_type' => 'upload',
                'pdf_file' => UploadedFile::fake()->create('ringkasan-uud.pdf', 200, 'application/pdf'),
            ])
            ->assertRedirect();

        $mod = MaterialFile::query()->where('title', 'Ringkasan Pasal UUD 1945')->firstOrFail();
        Storage::disk('local')->assertExists($mod->file_path);
    }

    public function test_teacher_can_create_assignment_grade_submission_and_manage_lms_quiz(): void
    {
        $category = Category::query()->firstOrFail();

        // Nilai tugas yang sudah dikumpulkan siswa demo
        $assignment = Assignment::query()->where('teacher_id', $this->teacherTwk->id)->firstOrFail();
        $submission = AssignmentSubmission::query()->where('assignment_id', $assignment->id)->firstOrFail();

        $this->actingAs($this->teacherTwk)
            ->get(route('teacher.assignments.submissions', $assignment))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Teacher/Assignments/Submissions')->has('submissions', 1));

        $this->actingAs($this->teacherTwk)
            ->put(route('teacher.assignments.submissions.grade', [$assignment, $submission]), [
                'score' => 92.5,
                'feedback' => 'Analisis sangat tajam dan sesuai regulasi UPG KPK.',
                'status' => SubmissionStatus::Graded->value,
            ])
            ->assertRedirect();

        $submission->refresh();
        $this->assertSame(92.5, $submission->score);
        $this->assertSame(SubmissionStatus::Graded, $submission->status);

        // Buat Kuis LMS & tambah pertanyaan + pembahasan
        $this->actingAs($this->teacherTwk)
            ->post(route('teacher.quizzes.store'), [
                'category_id' => $category->id,
                'title' => 'Latihan Cepat UUD 1945',
                'quiz_type' => 'practice',
                'duration_minutes' => 15,
                'max_attempts' => 3,
                'passing_score' => 75,
                'show_explanation' => true,
                'is_published' => true,
            ])
            ->assertRedirect();

        $quiz = Quiz::query()->where('title', 'Latihan Cepat UUD 1945')->firstOrFail();

        $this->actingAs($this->teacherTwk)
            ->post(route('teacher.quizzes.questions.store', $quiz), [
                'question_text' => 'Berapa kali UUD NRI Tahun 1945 telah diamandemen oleh MPR?',
                'explanation' => 'UUD 1945 telah mengalami 4 kali amandemen (1999–2002).',
                'points' => 25,
                'correct_label' => 'D',
                'options' => [
                    ['label' => 'A', 'option_text' => '1 kali'],
                    ['label' => 'B', 'option_text' => '2 kali'],
                    ['label' => 'C', 'option_text' => '3 kali'],
                    ['label' => 'D', 'option_text' => '4 kali'],
                    ['label' => 'E', 'option_text' => '5 kali'],
                ],
            ])
            ->assertRedirect();

        $this->assertSame(1, $quiz->questions()->count());
    }

    public function test_teacher_ownership_isolation_prevents_editing_other_teachers_or_admin_resources(): void
    {
        $materialTwk = LearningMaterial::query()->where('teacher_id', $this->teacherTwk->id)->firstOrFail();
        $assignmentTwk = Assignment::query()->where('teacher_id', $this->teacherTwk->id)->firstOrFail();
        $platformAnn = Announcement::query()->where('scope', 'platform')->firstOrFail();

        // Guru TIU tidak boleh mengedit/menghapus materi & tugas Guru TWK
        $this->actingAs($this->teacherTiu)
            ->get(route('teacher.materials.edit', $materialTwk))
            ->assertForbidden();

        $this->actingAs($this->teacherTiu)
            ->delete(route('teacher.materials.destroy', $materialTwk))
            ->assertForbidden();

        $this->actingAs($this->teacherTiu)
            ->get(route('teacher.assignments.submissions', $assignmentTwk))
            ->assertForbidden();

        // Guru tidak boleh mengedit/menghapus pengumuman platform Admin
        $this->actingAs($this->teacherTwk)
            ->put(route('teacher.announcements.update', $platformAnn), [
                'title' => 'Dibajak Guru',
                'content' => 'Tidak boleh lolos otorisasi.',
            ])
            ->assertForbidden();

        // Monitoring siswa & pengumuman pembelajaran milik sendiri berjalan lancar
        $this->actingAs($this->teacherTwk)
            ->get(route('teacher.students.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Teacher/Students/Index')->has('students', 5));

        $this->actingAs($this->teacherTwk)
            ->post(route('teacher.announcements.store'), [
                'title' => 'Pengingat Kelas TWK Malam Ini',
                'content' => 'Harap bergabung 10 menit sebelum sesi Google Meet dimulai.',
                'is_pinned' => false,
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('announcements', [
            'title' => 'Pengingat Kelas TWK Malam Ini',
            'scope' => 'learning',
            'target_role' => 'siswa',
        ]);
    }
}
