<?php

namespace Tests\Feature\Admin;

use App\Enums\ExamSessionStatus;
use App\Models\ExamAnswer;
use App\Models\ExamPackage;
use App\Models\ExamSchedule;
use App\Models\ExamSession;
use App\Models\Question;
use App\Models\QuestionCategory;
use App\Models\Setting;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminModulesTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        $this->admin = User::query()->where('email', 'admin@abdipraja.id')->firstOrFail();
    }

    public function test_admin_can_crud_users_and_cannot_deactivate_self(): void
    {
        $this->actingAs($this->admin)
            ->get(route('admin.users.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Admin/Users/Index')->has('users.data'));

        // Tambah Guru baru
        $this->actingAs($this->admin)
            ->post(route('admin.users.store'), [
                'name' => 'Dr. Ahmad Fauzi',
                'email' => 'ahmad.fauzi@abdipraja.id',
                'role' => 'guru',
                'password' => 'GuruBaru123!',
                'is_active' => true,
                'specialization' => 'TWK & Sejarah',
            ])
            ->assertRedirect();

        $teacher = User::query()->where('email', 'ahmad.fauzi@abdipraja.id')->firstOrFail();
        $this->assertTrue($teacher->isTeacher());

        // Toggle nonaktif
        $this->actingAs($this->admin)
            ->patch(route('admin.users.toggle-status', $teacher))
            ->assertRedirect();
        $this->assertFalse($teacher->fresh()->is_active);

        // Proteksi tidak bisa menonaktifkan diri sendiri
        $this->actingAs($this->admin)
            ->patch(route('admin.users.toggle-status', $this->admin))
            ->assertSessionHas('error');
        $this->assertTrue($this->admin->fresh()->is_active);

        // Soft delete
        $this->actingAs($this->admin)
            ->delete(route('admin.users.destroy', $teacher))
            ->assertRedirect();
        $this->assertSoftDeleted('users', ['id' => $teacher->id]);
    }

    public function test_admin_can_crud_learning_and_question_categories(): void
    {
        $this->actingAs($this->admin)
            ->get(route('admin.categories.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Admin/Categories/Index'));

        $this->actingAs($this->admin)
            ->post(route('admin.categories.learning.store'), [
                'name' => 'Pendalaman Figural',
                'type' => 'lms',
                'description' => 'Latihan pola gambar figural.',
                'sort_order' => 10,
                'is_active' => true,
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('categories', ['name' => 'Pendalaman Figural']);

        $this->actingAs($this->admin)
            ->post(route('admin.categories.questions.store'), [
                'code' => 'TIU-FIGURAL-ADV',
                'section_type' => 'TIU',
                'name' => 'Figural Lanjutan',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('question_categories', ['code' => 'TIU-FIGURAL-ADV']);
    }

    public function test_admin_can_create_twk_and_tkp_questions_with_strict_weight_validation(): void
    {
        $twkCat = QuestionCategory::query()->where('section_type', 'TWK')->firstOrFail();
        $tkpCat = QuestionCategory::query()->where('section_type', 'TKP')->firstOrFail();

        // Buat soal TWK
        $this->actingAs($this->admin)
            ->post(route('admin.questions.store'), [
                'section_type' => 'TWK',
                'question_category_id' => $twkCat->id,
                'question_text' => 'Siapakah perumus naskah proklamasi bersama Soekarno dan Hatta?',
                'difficulty' => 'easy',
                'is_active' => true,
                'correct_label' => 'B',
                'options' => [
                    ['label' => 'A', 'option_text' => 'Soepomo'],
                    ['label' => 'B', 'option_text' => 'Ahmad Subardjo'],
                    ['label' => 'C', 'option_text' => 'Moh. Yamin'],
                    ['label' => 'D', 'option_text' => 'Sutan Sjahrir'],
                    ['label' => 'E', 'option_text' => 'Agus Salim'],
                ],
            ])
            ->assertRedirect();

        $twkQ = Question::query()->latest('id')->with('options')->firstOrFail();
        $this->assertSame(5, $twkQ->options->firstWhere('label', 'B')->score_weight);
        $this->assertSame(0, $twkQ->options->firstWhere('label', 'A')->score_weight);

        // Validasi TKP menolak bobot 0
        $this->actingAs($this->admin)
            ->post(route('admin.questions.store'), [
                'section_type' => 'TKP',
                'question_category_id' => $tkpCat->id,
                'question_text' => 'Bagaimana sikap Anda menghadapi perubahan sistem digital kantor?',
                'difficulty' => 'medium',
                'is_active' => true,
                'options' => [
                    ['label' => 'A', 'option_text' => 'Opsi A', 'score_weight' => 0],
                    ['label' => 'B', 'option_text' => 'Opsi B', 'score_weight' => 2],
                    ['label' => 'C', 'option_text' => 'Opsi C', 'score_weight' => 3],
                    ['label' => 'D', 'option_text' => 'Opsi D', 'score_weight' => 4],
                    ['label' => 'E', 'option_text' => 'Opsi E', 'score_weight' => 5],
                ],
            ])
            ->assertSessionHasErrors('options.0.score_weight');

        // Buat soal TKP valid bobot 1-5
        $this->actingAs($this->admin)
            ->post(route('admin.questions.store'), [
                'section_type' => 'TKP',
                'question_category_id' => $tkpCat->id,
                'question_text' => 'Bagaimana sikap Anda menghadapi perubahan sistem digital kantor secara proaktif?',
                'difficulty' => 'medium',
                'is_active' => true,
                'options' => [
                    ['label' => 'A', 'option_text' => 'Opsi A', 'score_weight' => 1],
                    ['label' => 'B', 'option_text' => 'Opsi B', 'score_weight' => 2],
                    ['label' => 'C', 'option_text' => 'Opsi C', 'score_weight' => 3],
                    ['label' => 'D', 'option_text' => 'Opsi D', 'score_weight' => 4],
                    ['label' => 'E', 'option_text' => 'Opsi E', 'score_weight' => 5],
                ],
            ])
            ->assertRedirect();

        $tkpQ = Question::query()->latest('id')->with('options')->firstOrFail();
        $this->assertSame(5, $tkpQ->options->firstWhere('label', 'E')->score_weight);
        $this->assertFalse($tkpQ->options->firstWhere('label', 'E')->is_correct);
    }

    public function test_admin_can_create_package_autofill_schedule_and_force_finish_monitoring(): void
    {
        $this->actingAs($this->admin)
            ->post(route('admin.exam-packages.store'), [
                'code' => 'SKD-TEST-09',
                'title' => 'Paket Uji Coba Admin',
                'duration_minutes' => 30,
                'twk_count' => 3,
                'tiu_count' => 3,
                'tkp_count' => 4,
                'twk_passing_grade' => 10,
                'tiu_passing_grade' => 10,
                'tkp_passing_grade' => 12,
                'show_result_immediately' => true,
                'show_ranking' => true,
                'show_explanation' => false,
                'randomize_questions' => false,
                'status' => 'published',
            ])
            ->assertRedirect();

        $pkg = ExamPackage::query()->where('code', 'SKD-TEST-09')->firstOrFail();

        $this->actingAs($this->admin)
            ->post(route('admin.exam-packages.autofill', $pkg))
            ->assertRedirect();

        $this->assertSame(10, $pkg->questions()->count());

        // Buat Jadwal
        $this->actingAs($this->admin)
            ->post(route('admin.exam-schedules.store'), [
                'exam_package_id' => $pkg->id,
                'title' => 'Sesi Uji Coba Monitoring',
                'start_at' => now()->subMinutes(10)->format('Y-m-d H:i:s'),
                'end_at' => now()->addHours(2)->format('Y-m-d H:i:s'),
                'enrollment_type' => 'open',
                'status' => 'ongoing',
            ])
            ->assertRedirect();

        $schedule = ExamSchedule::query()->where('title', 'Sesi Uji Coba Monitoring')->firstOrFail();
        $student = User::query()->where('email', 'siswa@abdipraja.id')->firstOrFail();
        $qIds = $pkg->questions()->pluck('questions.id')->all();

        // Simulasikan sesi aktif yang dipantau lalu diselesaikan paksa oleh Admin
        $session = ExamSession::query()->create([
            'exam_schedule_id' => $schedule->id,
            'exam_package_id' => $pkg->id,
            'student_id' => $student->id,
            'started_at' => now()->subMinutes(5),
            'ends_at' => now()->addMinutes(25),
            'status' => ExamSessionStatus::InProgress->value,
            'question_order_map' => $qIds,
        ]);

        // Jawab 1 soal TWK dengan benar (+5)
        $firstQ = Question::query()->with('options')->findOrFail($qIds[0]);
        $correctOpt = $firstQ->options->firstWhere('is_correct', true);
        ExamAnswer::query()->create([
            'exam_session_id' => $session->id,
            'question_id' => $firstQ->id,
            'question_option_id' => $correctOpt->id,
            'answered_at' => now(),
        ]);

        $this->actingAs($this->admin)
            ->post(route('admin.monitoring.force-finish', $session))
            ->assertRedirect();

        $session->refresh();
        $this->assertSame(ExamSessionStatus::AutoSubmitted, $session->status);
        $this->assertSame(5, $session->result->twk_score);
        $this->assertSame(5, $session->result->total_score);
    }

    public function test_admin_can_export_csv_manage_announcements_logs_and_settings(): void
    {
        $this->actingAs($this->admin)
            ->get(route('admin.results.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Admin/Results/Index')->has('results.data', 4));

        $csvResponse = $this->actingAs($this->admin)->get(route('admin.results.export'));
        $csvResponse->assertOk();
        $this->assertStringContainsString('text/csv', (string) $csvResponse->headers->get('Content-Type'));
        $content = $csvResponse->streamedContent();
        $this->assertStringContainsString('Nama Peserta', $content);
        $this->assertStringContainsString('Nadia Putri Rahmawati', $content);

        // Pengumuman
        $this->actingAs($this->admin)
            ->post(route('admin.announcements.store'), [
                'title' => 'Pengumuman Maintenance Ringan',
                'content' => 'Sistem akan diperbarui pada pukul 01.00 WIB.',
                'target_role' => 'all',
                'is_pinned' => true,
            ])
            ->assertRedirect();
        $this->assertDatabaseHas('announcements', ['title' => 'Pengumuman Maintenance Ringan']);

        // Activity Logs
        $this->actingAs($this->admin)
            ->get(route('admin.activity-logs.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Admin/ActivityLogs/Index'));

        // Settings
        $this->actingAs($this->admin)
            ->put(route('admin.settings.update'), [
                'app_name' => 'AbdiPraja Pro',
                'app_tagline' => 'Persiapan ASN Unggul',
                'institution_name' => 'AbdiPraja Institute',
                'support_email' => 'admin@abdipraja.id',
                'default_duration_minutes' => 110,
                'default_twk_count' => 35,
                'default_tiu_count' => 35,
                'default_tkp_count' => 45,
                'default_twk_passing_grade' => 65,
                'default_tiu_passing_grade' => 80,
                'default_tkp_passing_grade' => 166,
                'allow_student_registration' => true,
                'default_show_ranking' => true,
                'google_oauth_enabled' => true,
            ])
            ->assertRedirect();

        $this->assertSame('AbdiPraja Pro', Setting::getValue('app_name'));
        $this->assertSame(110, Setting::getValue('default_duration_minutes'));
    }

    public function test_teacher_and_student_are_forbidden_from_all_admin_modules(): void
    {
        $teacher = User::query()->where('email', 'guru.twk@abdipraja.id')->firstOrFail();
        $student = User::query()->where('email', 'siswa@abdipraja.id')->firstOrFail();

        $adminRoutes = [
            route('admin.users.index'),
            route('admin.categories.index'),
            route('admin.questions.index'),
            route('admin.exam-packages.index'),
            route('admin.exam-schedules.index'),
            route('admin.monitoring.index'),
            route('admin.results.index'),
            route('admin.results.export'),
            route('admin.announcements.index'),
            route('admin.activity-logs.index'),
            route('admin.settings.index'),
        ];

        foreach ($adminRoutes as $url) {
            $this->actingAs($teacher)->get($url)->assertForbidden();
            $this->actingAs($student)->get($url)->assertForbidden();
        }
    }
}
