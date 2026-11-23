<?php

namespace Tests\Feature\Student;

use App\Enums\SubmissionStatus;
use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\LearningMaterial;
use App\Models\LearningProgress;
use App\Models\MaterialFile;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class StudentLmsTest extends TestCase
{
    use RefreshDatabase;

    private User $student;

    private User $otherStudent;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        $this->student = User::query()->where('email', 'siswa@abdipraja.id')->firstOrFail();
        $this->otherStudent = User::query()->where('email', 'nadia.putri@abdipraja.id')->firstOrFail();
    }

    public function test_student_can_browse_open_and_complete_learning_material_and_download_module(): void
    {
        $material = LearningMaterial::query()
            ->where('status', 'published')
            ->where('slug', 'mastering-silogisme-dan-deret-angka-tiu')
            ->firstOrFail();

        $this->actingAs($this->student)
            ->get(route('student.materials.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Student/Materials/Index')->has('materials.data'));

        // Membuka materi otomatis mencatat learning_progress
        $this->actingAs($this->student)
            ->get(route('student.materials.show', $material))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Student/Materials/Show'));

        $this->assertDatabaseHas('learning_progress', [
            'student_id' => $this->student->id,
            'material_id' => $material->id,
        ]);

        // Tandai selesai
        $this->actingAs($this->student)
            ->post(route('student.materials.complete', $material))
            ->assertRedirect();

        $progress = LearningProgress::query()
            ->where('student_id', $this->student->id)
            ->where('material_id', $material->id)
            ->firstOrFail();

        $this->assertSame('completed', $progress->status);
        $this->assertSame(100, $progress->progress_percent);

        // Perpustakaan & unduh modul Google Drive menaikkan download_count
        $module = MaterialFile::query()->firstOrFail();
        $beforeDownloads = $module->download_count;

        $this->actingAs($this->student)
            ->get(route('student.library.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Student/Library/Index'));

        $this->actingAs($this->student)
            ->get(route('student.modules.download', $module))
            ->assertRedirect($module->external_url);

        $this->assertSame($beforeDownloads + 1, $module->fresh()->download_count);
    }

    public function test_student_can_submit_assignment_with_file_and_cannot_edit_once_graded(): void
    {
        Storage::fake('local');
        $assignment = Assignment::query()->where('is_published', true)->firstOrFail();

        $this->actingAs($this->otherStudent)
            ->get(route('student.assignments.show', $assignment))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Student/Assignments/Show'));

        $this->actingAs($this->otherStudent)
            ->post(route('student.assignments.submit', $assignment), [
                'answer_text' => 'Jawaban analisis integritas ASN saya terlampir.',
                'file' => UploadedFile::fake()->create('analisis-nadia.pdf', 120, 'application/pdf'),
            ])
            ->assertRedirect();

        $submission = AssignmentSubmission::query()
            ->where('assignment_id', $assignment->id)
            ->where('student_id', $this->otherStudent->id)
            ->firstOrFail();

        Storage::disk('local')->assertExists($submission->file_path);

        // Setelah Guru memberi nilai, siswa tidak dapat menimpa jawaban lagi
        $submission->update([
            'status' => SubmissionStatus::Graded->value,
            'score' => 95,
            'graded_at' => now(),
        ]);

        $this->actingAs($this->otherStudent)
            ->post(route('student.assignments.submit', $assignment), [
                'answer_text' => 'Mencoba mengubah jawaban setelah dinilai.',
            ])
            ->assertSessionHas('error');

        $this->assertSame('Jawaban analisis integritas ASN saya terlampir.', $submission->fresh()->answer_text);
    }

    public function test_student_can_take_quiz_without_answer_key_leak_and_blocks_idor(): void
    {
        $quiz = Quiz::query()->with('questions.options')->where('is_published', true)->firstOrFail();

        $this->actingAs($this->otherStudent)
            ->post(route('student.quizzes.start', $quiz))
            ->assertRedirect();

        $attempt = QuizAttempt::query()
            ->where('quiz_id', $quiz->id)
            ->where('student_id', $this->otherStudent->id)
            ->where('status', 'in_progress')
            ->firstOrFail();

        // Pastikan halaman pengerjaan TIDAK membocorkan is_correct atau explanation
        $this->actingAs($this->otherStudent)
            ->get(route('student.quizzes.take', [$quiz, $attempt]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Student/Quizzes/Take')
                ->has('questions', 3)
                ->missing('questions.0.explanation')
                ->missing('questions.0.options.0.is_correct')
            );

        // Siswa lain diblokir 403 (Anti-IDOR)
        $this->actingAs($this->student)
            ->get(route('student.quizzes.take', [$quiz, $attempt]))
            ->assertForbidden();

        // Jawab seluruh pertanyaan dengan benar
        $answers = [];
        foreach ($quiz->questions as $q) {
            $answers[$q->id] = $q->options->firstWhere('is_correct', true)->id;
        }

        $this->actingAs($this->otherStudent)
            ->post(route('student.quizzes.submit', [$quiz, $attempt]), ['answers' => $answers])
            ->assertRedirect(route('student.quizzes.result', [$quiz, $attempt]));

        $attempt->refresh();
        $this->assertSame('submitted', $attempt->status);
        $this->assertSame(100.0, $attempt->score);
        $this->assertSame(3, $attempt->total_correct);

        // Hasil & pembahasan tampil untuk pemilik, tetap 403 untuk siswa lain
        $this->actingAs($this->otherStudent)
            ->get(route('student.quizzes.result', [$quiz, $attempt]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Student/Quizzes/Result')->has('review', 3));

        $this->actingAs($this->student)
            ->get(route('student.quizzes.result', [$quiz, $attempt]))
            ->assertForbidden();
    }

    public function test_student_can_update_profile_avatar_and_password(): void
    {
        Storage::fake('public');

        $this->actingAs($this->student)
            ->put(route('student.profile.update'), [
                'name' => 'Budi Santoso S.E.',
                'phone' => '085299998888',
                'target_instansi' => 'Badan Pemeriksa Keuangan (BPK)',
                'gender' => 'L',
                'avatar' => UploadedFile::fake()->image('avatar-budi.jpg', 200, 200),
            ])
            ->assertRedirect();

        $this->student->refresh()->load('profile');
        $this->assertSame('Budi Santoso S.E.', $this->student->name);
        $this->assertSame('Badan Pemeriksa Keuangan (BPK)', $this->student->profile->target_instansi);
        Storage::disk('public')->assertExists($this->student->avatar_path);

        // Ubah kata sandi gagal jika current_password salah
        $this->actingAs($this->student)
            ->put(route('student.profile.password'), [
                'current_password' => 'SalahBanget1!',
                'password' => 'PasswordBaru99!',
                'password_confirmation' => 'PasswordBaru99!',
            ])
            ->assertSessionHasErrors('current_password');

        // Ubah kata sandi berhasil jika current_password benar
        $this->actingAs($this->student)
            ->put(route('student.profile.password'), [
                'current_password' => 'Siswa1234!',
                'password' => 'PasswordBaru99!',
                'password_confirmation' => 'PasswordBaru99!',
            ])
            ->assertRedirect();

        $this->assertTrue(Hash::check('PasswordBaru99!', $this->student->fresh()->password));
    }
}
