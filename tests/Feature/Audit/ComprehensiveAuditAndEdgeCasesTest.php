<?php

namespace Tests\Feature\Audit;

use App\Models\Category;
use App\Models\ExamPackage;
use App\Models\ExamSchedule;
use App\Models\LearningMaterial;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\Setting;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;
use Mockery;
use Tests\TestCase;

class ComprehensiveAuditAndEdgeCasesTest extends TestCase
{
    use RefreshDatabase;

    public function test_custom_inertia_error_pages_render_for_404_and_403_while_preserving_json(): void
    {
        $this->seed(DatabaseSeeder::class);
        $student = User::query()->where('email', 'siswa@abdipraja.id')->firstOrFail();

        // 404 Inertia page
        $this->get('/halaman-yang-tidak-ada-sama-sekali')
            ->assertNotFound()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Error')
                ->where('status', 404)
            );

        // 403 Inertia page
        $this->actingAs($student)
            ->get(route('admin.dashboard'))
            ->assertForbidden()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Error')
                ->where('status', 403)
            );

        // Pure JSON API requests keep JSON error structure
        $this->actingAs($student)
            ->getJson('/halaman-json-tidak-ada')
            ->assertNotFound()
            ->assertHeader('Content-Type', 'application/json');
    }

    public function test_lms_quiz_server_timer_blocks_late_submission_and_recovers_expired_attempts(): void
    {
        $this->seed(DatabaseSeeder::class);
        $teacher = User::query()->where('email', 'guru.twk@abdipraja.id')->firstOrFail();
        $student = User::query()->where('email', 'siswa@abdipraja.id')->firstOrFail();
        $category = Category::query()->firstOrFail();

        $quiz = Quiz::query()->create([
            'category_id' => $category->id,
            'teacher_id' => $teacher->id,
            'title' => 'Kuis Audit Timer Server',
            'quiz_type' => 'quiz',
            'duration_minutes' => 10,
            'max_attempts' => 2,
            'passing_score' => 70,
            'show_explanation' => true,
            'is_published' => true,
        ]);

        $q = $quiz->questions()->create([
            'question_text' => 'Ibu kota negara Republik Indonesia sesuai UU IKN adalah?',
            'points' => 10,
            'sort_order' => 1,
        ]);
        $correctOpt = $q->options()->create(['label' => 'A', 'option_text' => 'Nusantara', 'is_correct' => true]);
        $q->options()->create(['label' => 'B', 'option_text' => 'Bandung', 'is_correct' => false]);

        // Mulai percobaan 1
        $this->actingAs($student)->post(route('student.quizzes.start', $quiz))->assertRedirect();
        $attempt1 = QuizAttempt::query()->where('quiz_id', $quiz->id)->where('student_id', $student->id)->firstOrFail();

        // Simulasikan waktu server sudah lewat 2 menit dari expires_at
        $attempt1->update(['expires_at' => now()->subMinutes(2)]);

        // Percobaan kirim jawaban benar setelah batas waktu wajib ditolak (status = expired, score = 0)
        $this->actingAs($student)
            ->post(route('student.quizzes.submit', [$quiz, $attempt1]), [
                'answers' => [$q->id => $correctOpt->id],
            ])
            ->assertRedirect(route('student.quizzes.result', [$quiz, $attempt1]));

        $attempt1->refresh();
        $this->assertSame('expired', $attempt1->status);
        $this->assertEquals(0.0, (float) $attempt1->score);

        // Karena max_attempts = 2, siswa dapat memulai percobaan ke-2 yang baru
        $this->actingAs($student)->post(route('student.quizzes.start', $quiz))->assertRedirect();
        $attempt2 = QuizAttempt::query()
            ->where('quiz_id', $quiz->id)
            ->where('student_id', $student->id)
            ->where('status', 'in_progress')
            ->firstOrFail();
        $this->assertNotSame($attempt1->id, $attempt2->id);
    }

    public function test_restricted_cat_schedule_cannot_be_bypassed_without_schedule_id(): void
    {
        $this->seed(DatabaseSeeder::class);
        $admin = User::query()->where('email', 'admin@abdipraja.id')->firstOrFail();
        $student = User::query()->where('email', 'siswa@abdipraja.id')->firstOrFail();
        $basePackage = ExamPackage::query()->with('questions')->where('code', 'SKD-MINI-01')->firstOrFail();

        $lockedPackage = ExamPackage::query()->create([
            'created_by' => $admin->id,
            'code' => 'SKD-LOCKED-TOKEN',
            'title' => 'Paket Khusus Sesi Bertoken',
            'duration_minutes' => 30,
            'twk_count' => 5,
            'tiu_count' => 5,
            'tkp_count' => 5,
            'twk_passing_grade' => 15,
            'tiu_passing_grade' => 15,
            'tkp_passing_grade' => 18,
            'status' => 'published',
        ]);
        $syncData = [];
        foreach ($basePackage->questions->values() as $idx => $qItem) {
            $syncData[$qItem->id] = ['question_order' => $idx + 1];
        }
        $lockedPackage->questions()->sync($syncData);

        ExamSchedule::query()->create([
            'exam_package_id' => $lockedPackage->id,
            'created_by' => $admin->id,
            'title' => 'Sesi Tertutup Bertoken',
            'start_at' => now()->subMinutes(5),
            'end_at' => now()->addHour(),
            'enrollment_type' => 'open',
            'access_token' => 'RAHASIA99',
            'status' => 'ongoing',
        ]);

        // Upaya bypass dengan memanggil start tanpa schedule_id wajib ditolak!
        $this->actingAs($student)
            ->post(route('student.cat.start', $lockedPackage))
            ->assertSessionHasErrors('schedule');
    }

    public function test_cross_teacher_material_idor_and_unsafe_url_schemes_are_blocked(): void
    {
        $this->seed(DatabaseSeeder::class);
        $teacherA = User::query()->where('email', 'guru.twk@abdipraja.id')->firstOrFail();
        $teacherB = User::query()->where('email', 'guru.tiu@abdipraja.id')->firstOrFail();
        $category = Category::query()->firstOrFail();
        $materialOfTeacherA = LearningMaterial::query()->where('teacher_id', $teacherA->id)->firstOrFail();

        // Guru B mencoba menempelkan video ke materi milik Guru A -> wajib ditolak 422
        $this->actingAs($teacherB)
            ->post(route('teacher.videos.store'), [
                'category_id' => $category->id,
                'material_id' => $materialOfTeacherA->id,
                'title' => 'Injeksi Video Silang',
                'video_url' => 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                'is_published' => true,
            ])
            ->assertSessionHasErrors('material_id');

        // Skema URL berbahaya (javascript: / ftp:) wajib ditolak
        $this->actingAs($teacherA)
            ->post(route('teacher.modules.store'), [
                'category_id' => $category->id,
                'material_id' => $materialOfTeacherA->id,
                'title' => 'Modul Skema Berbahaya',
                'source_type' => 'google_drive',
                'external_url' => 'javascript:alert(document.cookie)',
            ])
            ->assertSessionHasErrors('external_url');
    }

    public function test_system_settings_and_oauth_hardening_block_disabled_registration_unverified_and_trashed_users(): void
    {
        $this->seed(DatabaseSeeder::class);

        // 1. Matikan registrasi mandiri siswa melalui tabel settings
        Setting::query()->updateOrCreate(
            ['key' => 'allow_student_registration'],
            ['group' => 'exam', 'value' => 'false', 'type' => 'boolean']
        );

        $this->get(route('register'))->assertRedirect(route('login'));
        $this->post(route('register.store'), [
            'name' => 'Pendaftar Gelap',
            'email' => 'gelap@example.com',
            'password' => 'Pass1234!',
            'password_confirmation' => 'Pass1234!',
        ])->assertRedirect(route('login'));
        $this->assertDatabaseMissing('users', ['email' => 'gelap@example.com']);

        // Aktifkan kembali registrasi
        Setting::query()->where('key', 'allow_student_registration')->update(['value' => 'true']);

        // 2. Uji Google OAuth menolak email_verified = false & tidak crash 500 pada user soft-deleted
        config()->set('services.google.client_id', 'test-id');
        config()->set('services.google.client_secret', 'test-secret');

        $trashedStudent = User::factory()->student()->create(['email' => 'dihapus@abdipraja.id']);
        $trashedStudent->delete();

        $mockTrashedOAuth = new SocialiteUser;
        $mockTrashedOAuth->map([
            'id' => 'google-trashed-1',
            'name' => 'User Terhapus',
            'email' => 'dihapus@abdipraja.id',
        ]);
        $mockTrashedOAuth->user = ['email_verified' => true];

        Socialite::shouldReceive('driver')->with('google')->once()->andReturnSelf();
        Socialite::shouldReceive('user')->once()->andReturn($mockTrashedOAuth);

        $this->get(route('auth.google.callback'))
            ->assertRedirect(route('login'))
            ->assertSessionHas('error');
        $this->assertGuest();

        // Uji email_verified = false ditolak
        $mockUnverified = Mockery::mock(SocialiteUser::class);
        $mockUnverified->shouldReceive('getId')->andReturn('google-unverified-2');
        $mockUnverified->shouldReceive('getEmail')->andReturn('admin@abdipraja.id');
        $mockUnverified->user = ['email_verified' => false];

        Socialite::shouldReceive('driver')->with('google')->once()->andReturnSelf();
        Socialite::shouldReceive('user')->once()->andReturn($mockUnverified);

        $this->get(route('auth.google.callback'))
            ->assertRedirect(route('login'))
            ->assertSessionHas('error');
        $this->assertGuest();
    }

    public function test_forgot_password_prevents_enumeration_and_search_inputs_handle_sqli_xss_payloads(): void
    {
        $this->seed(DatabaseSeeder::class);
        $admin = User::query()->where('email', 'admin@abdipraja.id')->firstOrFail();
        $student = User::query()->where('email', 'siswa@abdipraja.id')->firstOrFail();

        // Forgot password pada email tak terdaftar tetap mengembalikan status netral (bukan error 422)
        $this->post(route('password.email'), ['email' => 'tidak.pernah.ada@example.com'])
            ->assertRedirect()
            ->assertSessionHasNoErrors()
            ->assertSessionHas('status');

        // Input berbahaya SQLi & XSS pada parameter pencarian ditangani aman oleh prepared statements & React escaping
        $sqliPayload = "' OR '1'='1' -- <script>alert(1)</script>";

        $this->actingAs($admin)
            ->get(route('admin.questions.index', ['search' => $sqliPayload]))
            ->assertOk();

        $this->actingAs($admin)
            ->get(route('admin.users.index', ['search' => $sqliPayload]))
            ->assertOk();

        $this->actingAs($student)
            ->get(route('student.materials.index', ['search' => $sqliPayload]))
            ->assertOk();
    }
}
