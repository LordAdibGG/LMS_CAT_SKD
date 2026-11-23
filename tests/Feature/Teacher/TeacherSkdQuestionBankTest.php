<?php

namespace Tests\Feature\Teacher;

use App\Enums\QuestionSection;
use App\Models\ActivityLog;
use App\Models\Question;
use App\Models\QuestionCategory;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class TeacherSkdQuestionBankTest extends TestCase
{
    use RefreshDatabase;

    public function test_teacher_can_directly_add_active_twk_and_tkp_questions_with_audit_logs(): void
    {
        $this->seed(DatabaseSeeder::class);

        $teacher = User::query()->where('email', 'guru.twk@abdipraja.id')->firstOrFail();
        $twkCat = QuestionCategory::query()->where('section_type', QuestionSection::TWK->value)->firstOrFail();
        $tkpCat = QuestionCategory::query()->where('section_type', QuestionSection::TKP->value)->firstOrFail();

        // 1. Guru menambahkan soal TWK langsung aktif
        $this->actingAs($teacher)
            ->post(route('teacher.questions.store'), [
                'section_type' => 'TWK',
                'question_category_id' => $twkCat->id,
                'question_text' => 'Nilai persatuan Indonesia dalam pengamalan sehari-hari ASN tercermin melalui sikap?',
                'explanation' => 'Sila ke-3 mengutamakan persatuan bangsa di atas kepentingan golongan.',
                'difficulty' => 'medium',
                'correct_label' => 'B',
                'options' => [
                    ['label' => 'A', 'option_text' => 'Mengutamakan kelompok asal daerah'],
                    ['label' => 'B', 'option_text' => 'Menjaga kerukunan lintas suku dan agama'],
                    ['label' => 'C', 'option_text' => 'Menolak kerja sama lintas instansi'],
                    ['label' => 'D', 'option_text' => 'Memprioritaskan kepentingan pribadi'],
                    ['label' => 'E', 'option_text' => 'Menghindari musyawarah mufakat'],
                ],
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $twkQuestion = Question::query()
            ->where('created_by', $teacher->id)
            ->where('section_type', 'TWK')
            ->latest('id')
            ->firstOrFail();

        $this->assertTrue($twkQuestion->is_active);
        $this->assertSame(5, $twkQuestion->options()->where('label', 'B')->value('score_weight'));
        $this->assertSame(0, $twkQuestion->options()->where('label', 'A')->value('score_weight'));

        // 2. Guru menambahkan soal TKP bobot 1-5 langsung aktif
        $this->actingAs($teacher)
            ->post(route('teacher.questions.store'), [
                'section_type' => 'TKP',
                'question_category_id' => $tkpCat->id,
                'question_text' => 'Ketika antrean layanan publik membludak sementara sistem lambat, tindakan Anda sebagai ASN adalah?',
                'explanation' => 'Pelayanan publik berorientasi solusi menuntut komunikasi proaktif dan alternatif cepat.',
                'difficulty' => 'hard',
                'options' => [
                    ['label' => 'A', 'option_text' => 'Menjelaskan kendala dengan ramah dan membuka jalur antrean manual terdata', 'score_weight' => 5],
                    ['label' => 'B', 'option_text' => 'Meminta warga menunggu sambil melapor ke tim TI', 'score_weight' => 4],
                    ['label' => 'C', 'option_text' => 'Tetap bekerja sesuai kecepatan sistem tanpa memberi informasi', 'score_weight' => 3],
                    ['label' => 'D', 'option_text' => 'Menutup loket sementara sampai jaringan normal', 'score_weight' => 2],
                    ['label' => 'E', 'option_text' => 'Meminta warga pulang dan kembali esok hari', 'score_weight' => 1],
                ],
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $tkpQuestion = Question::query()
            ->where('created_by', $teacher->id)
            ->where('section_type', 'TKP')
            ->latest('id')
            ->firstOrFail();

        $this->assertTrue($tkpQuestion->is_active);
        $this->assertSame(5, $tkpQuestion->options()->where('label', 'A')->value('score_weight'));
        $this->assertSame(1, $tkpQuestion->options()->where('label', 'E')->value('score_weight'));

        // Pastikan tercatat di ActivityLog untuk pengawasan Admin
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $teacher->id,
            'action' => 'teacher.question.created',
            'subject_id' => $twkQuestion->id,
        ]);

        // Halaman Guru hanya menampilkan soal miliknya (2 soal)
        $this->actingAs($teacher)
            ->get(route('teacher.questions.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Teacher/Questions/Index')
                ->where('summary.total', 2)
                ->where('summary.TWK', 1)
                ->where('summary.TKP', 1)
            );
    }

    public function test_admin_oversees_filters_toggles_and_teacher_cannot_bypass_deactivation_or_edit_others(): void
    {
        $this->seed(DatabaseSeeder::class);

        $admin = User::query()->where('email', 'admin@abdipraja.id')->firstOrFail();
        $teacherA = User::query()->where('email', 'guru.twk@abdipraja.id')->firstOrFail();
        $teacherB = User::query()->where('email', 'guru.tiu@abdipraja.id')->firstOrFail();
        $student = User::query()->where('email', 'siswa@abdipraja.id')->firstOrFail();

        $twkCat = QuestionCategory::query()->where('section_type', QuestionSection::TWK->value)->firstOrFail();
        $adminQuestion = Question::query()->where('created_by', $admin->id)->firstOrFail();

        // Guru A menambahkan soal SKD
        $this->actingAs($teacherA)->post(route('teacher.questions.store'), [
            'section_type' => 'TWK',
            'question_category_id' => $twkCat->id,
            'question_text' => 'Pasal UUD 1945 yang mengatur kebebasan berserikat dan berkumpul adalah pasal?',
            'difficulty' => 'easy',
            'correct_label' => 'A',
            'options' => [
                ['label' => 'A', 'option_text' => 'Pasal 28'],
                ['label' => 'B', 'option_text' => 'Pasal 30'],
                ['label' => 'C', 'option_text' => 'Pasal 31'],
                ['label' => 'D', 'option_text' => 'Pasal 33'],
                ['label' => 'E', 'option_text' => 'Pasal 34'],
            ],
        ])->assertRedirect();

        $teacherAQuestion = Question::query()->where('created_by', $teacherA->id)->latest('id')->firstOrFail();

        // 1. Admin melihat nama pembuat (Guru A) & bisa filter khusus kontribusi Guru
        $this->actingAs($admin)
            ->get(route('admin.questions.index', ['creator' => 'teachers']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Questions/Index')
                ->where('summary.teacherContributed', 1)
                ->where('questions.data.0.id', $teacherAQuestion->id)
                ->where('questions.data.0.creator_name', $teacherA->name)
                ->where('questions.data.0.creator_role', 'guru')
            );

        // 2. Admin menonaktifkan soal Guru A dalam 1 klik (tercatat di ActivityLog)
        $this->actingAs($admin)
            ->patch(route('admin.questions.toggle-active', $teacherAQuestion))
            ->assertRedirect();

        $this->assertFalse($teacherAQuestion->fresh()->is_active);
        $this->assertTrue(
            ActivityLog::query()
                ->where('action', 'admin.question.toggled')
                ->where('subject_id', $teacherAQuestion->id)
                ->exists(),
        );

        // 3. Guru A mengedit teks soalnya tidak boleh diam-diam mengaktifkan kembali soal yang dinonaktifkan Admin
        $this->actingAs($teacherA)
            ->put(route('teacher.questions.update', $teacherAQuestion), [
                'section_type' => 'TWK',
                'question_category_id' => $twkCat->id,
                'question_text' => 'Pasal UUD 1945 yang mengatur kemerdekaan berserikat dan berkumpul adalah?',
                'difficulty' => 'easy',
                'is_active' => true,
                'correct_label' => 'A',
                'options' => [
                    ['label' => 'A', 'option_text' => 'Pasal 28'],
                    ['label' => 'B', 'option_text' => 'Pasal 30'],
                    ['label' => 'C', 'option_text' => 'Pasal 31'],
                    ['label' => 'D', 'option_text' => 'Pasal 33'],
                    ['label' => 'E', 'option_text' => 'Pasal 34'],
                ],
            ])
            ->assertRedirect();

        $this->assertFalse($teacherAQuestion->fresh()->is_active);

        // 4. Isolasi kepemilikan: Guru B & Guru A tidak bisa mengedit/menghapus soal milik orang lain atau Admin
        $this->actingAs($teacherB)
            ->delete(route('teacher.questions.destroy', $teacherAQuestion))
            ->assertForbidden();

        $this->actingAs($teacherA)
            ->delete(route('teacher.questions.destroy', $adminQuestion))
            ->assertForbidden();

        // 5. Siswa dilarang mengakses Bank Soal SKD Guru
        $this->actingAs($student)
            ->get(route('teacher.questions.index'))
            ->assertForbidden();
    }
}
