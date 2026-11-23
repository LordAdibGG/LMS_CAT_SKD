<?php

namespace Tests\Feature\Cat;

use App\Enums\ExamSessionStatus;
use App\Enums\QuestionSection;
use App\Models\ExamPackage;
use App\Models\ExamResult;
use App\Models\ExamSchedule;
use App\Models\ExamSession;
use App\Models\Question;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CatExamEngineTest extends TestCase
{
    use RefreshDatabase;

    private User $student;

    private User $otherStudent;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        $this->student = User::query()->where('email', 'rizky.fauzan@abdipraja.id')->firstOrFail();
        $this->otherStudent = User::query()->where('email', 'nadia.putri@abdipraja.id')->firstOrFail();
    }

    public function test_full_cat_lifecycle_autosave_reload_persistence_server_scoring_and_duplicate_guard(): void
    {
        $miniPackage = ExamPackage::query()
            ->with(['questions.options'])
            ->where('code', 'SKD-MINI-01')
            ->firstOrFail();

        // 1. Katalog & Instruksi
        $this->actingAs($this->student)
            ->get(route('student.cat.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Student/Cat/Catalog'));

        $this->actingAs($this->student)
            ->get(route('student.cat.instructions', $miniPackage))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Student/Cat/Instructions'));

        // 2. Mulai ujian -> membentuk sesi server-timed
        $this->actingAs($this->student)
            ->post(route('student.cat.start', $miniPackage))
            ->assertRedirect();

        $session = ExamSession::query()
            ->where('student_id', $this->student->id)
            ->where('exam_package_id', $miniPackage->id)
            ->firstOrFail();

        $this->assertSame(ExamSessionStatus::InProgress, $session->status);
        $this->assertCount(15, $session->question_order_map);

        // 3. Halaman ujian TIDAK BOLEH membocorkan kunci jawaban/bobot/pembahasan
        $this->actingAs($this->student)
            ->get(route('student.cat.exam', $session))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Student/Cat/Exam')
                ->has('questions', 15)
                ->missing('questions.0.explanation')
                ->missing('questions.0.options.0.is_correct')
                ->missing('questions.0.options.0.score_weight')
            );

        // 4. Autosave jawaban terkontrol:
        // TWK: 4 benar (+20), 1 salah (0) -> PG 15 (Lulus)
        // TIU: 3 benar (+15), 2 salah (0) -> PG 15 (Lulus)
        // TKP: bobot [5, 4, 4, 3, 5] = 21 -> PG 18 (Lulus)
        // Total = 56
        $questions = Question::query()
            ->with('options')
            ->whereIn('id', $session->question_order_map)
            ->get()
            ->keyBy('id');

        $twkIdx = 0;
        $tiuIdx = 0;
        $tkpTargets = [5, 4, 4, 3, 5];
        $tkpIdx = 0;
        $doubtfulQuestionId = null;

        foreach ($session->question_order_map as $qId) {
            $q = $questions->get($qId);
            $chosenOption = null;

            if ($q->section_type === QuestionSection::TWK) {
                $chosenOption = $twkIdx < 4
                    ? $q->options->firstWhere('is_correct', true)
                    : $q->options->firstWhere('is_correct', false);
                $twkIdx++;
            } elseif ($q->section_type === QuestionSection::TIU) {
                $chosenOption = $tiuIdx < 3
                    ? $q->options->firstWhere('is_correct', true)
                    : $q->options->firstWhere('is_correct', false);
                $tiuIdx++;
            } else {
                $targetWeight = $tkpTargets[$tkpIdx++];
                $chosenOption = $q->options->firstWhere('score_weight', $targetWeight);
            }

            $markDoubtful = ($doubtfulQuestionId === null);
            if ($markDoubtful) {
                $doubtfulQuestionId = $q->id;
            }

            $this->actingAs($this->student)
                ->postJson(route('student.cat.answer', $session), [
                    'question_id' => $q->id,
                    'question_option_id' => $chosenOption->id,
                    'is_doubtful' => $markDoubtful,
                ])
                ->assertOk()
                ->assertJson(['ok' => true, 'question_id' => $q->id, 'option_id' => $chosenOption->id]);
        }

        // 5. Reload halaman ujian -> seluruh 15 jawaban + status ragu-ragu pulih utuh dari MySQL
        $this->actingAs($this->student)
            ->get(route('student.cat.exam', $session))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Student/Cat/Exam')
                ->where("savedAnswers.{$doubtfulQuestionId}.is_doubtful", true)
            );

        // 6. Kirim ujian sambil mencoba menyisipkan skor palsu dari frontend (wajib diabaikan backend!)
        $this->actingAs($this->student)
            ->post(route('student.cat.submit', $session), [
                'twk_score' => 175,
                'tiu_score' => 175,
                'tkp_score' => 225,
                'total_score' => 575,
            ])
            ->assertRedirect(route('student.cat.result', $session));

        $session->refresh();
        $result = $session->result()->with('details')->firstOrFail();

        $this->assertSame(ExamSessionStatus::Submitted, $session->status);
        $this->assertSame(20, $result->twk_score);
        $this->assertSame(15, $result->tiu_score);
        $this->assertSame(21, $result->tkp_score);
        $this->assertSame(56, $result->total_score);
        $this->assertTrue($result->twk_passed);
        $this->assertTrue($result->tiu_passed);
        $this->assertTrue($result->tkp_passed);
        $this->assertTrue($result->is_passed);
        $this->assertCount(3, $result->details);

        // 7. Anti-duplicate submit: kirim ulang tidak membuat baris ganda
        $this->actingAs($this->student)
            ->post(route('student.cat.submit', $session))
            ->assertRedirect(route('student.cat.result', $session));

        $this->assertSame(1, ExamResult::query()->where('exam_session_id', $session->id)->count());

        // 8. Halaman Hasil, Riwayat & Peringkat tampil akurat
        $this->actingAs($this->student)
            ->get(route('student.cat.result', $session))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Student/Cat/Result')
                ->where('canShowScore', true)
                ->where('result.total_score', 56)
                ->where('result.is_passed', true)
                ->has('review', 15)
            );

        $this->actingAs($this->student)
            ->get(route('student.cat.history'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Student/Cat/History')->has('results.data', 1));

        $this->actingAs($this->student)
            ->get(route('student.cat.ranking', ['package_id' => $miniPackage->id]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Student/Cat/Ranking')->where('myRank', 1));
    }

    public function test_expired_server_timer_blocks_late_answers_and_auto_submits(): void
    {
        $miniPackage = ExamPackage::query()->with('questions.options')->where('code', 'SKD-MINI-01')->firstOrFail();

        $this->actingAs($this->student)
            ->post(route('student.cat.start', $miniPackage))
            ->assertRedirect();

        $session = ExamSession::query()
            ->where('student_id', $this->student->id)
            ->latest('id')
            ->firstOrFail();

        // Simulasikan jam server melewati batas akhir ujian
        $session->update(['ends_at' => now()->subSeconds(30)]);

        $qId = $session->question_order_map[0];
        $optId = Question::query()->with('options')->findOrFail($qId)->options->first()->id;

        // Autosave terlambat wajib ditolak 409 dan langsung auto-submit
        $this->actingAs($this->student)
            ->postJson(route('student.cat.answer', $session), [
                'question_id' => $qId,
                'question_option_id' => $optId,
            ])
            ->assertStatus(409)
            ->assertJson(['expired' => true]);

        $session->refresh();
        $this->assertSame(ExamSessionStatus::AutoSubmitted, $session->status);
        $this->assertNotNull($session->result);
    }

    public function test_cat_security_enforces_token_option_ownership_idor_and_hidden_results(): void
    {
        $miniPackage = ExamPackage::query()->with('questions.options')->where('code', 'SKD-MINI-01')->firstOrFail();
        $admin = User::query()->where('email', 'admin@abdipraja.id')->firstOrFail();

        // Jadwal bertoken akses
        $tokenSchedule = ExamSchedule::query()->create([
            'exam_package_id' => $miniPackage->id,
            'created_by' => $admin->id,
            'title' => 'Ujian Khusus Bertoken',
            'start_at' => now()->subMinutes(5),
            'end_at' => now()->addHours(2),
            'enrollment_type' => 'open',
            'access_token' => 'ABDI2026',
            'status' => 'ongoing',
        ]);

        // Token salah ditolak
        $this->actingAs($this->student)
            ->post(route('student.cat.start', $miniPackage), [
                'schedule_id' => $tokenSchedule->id,
                'access_token' => 'SALAH',
            ])
            ->assertSessionHasErrors('access_token');

        // Token benar diterima
        $this->actingAs($this->student)
            ->post(route('student.cat.start', $miniPackage), [
                'schedule_id' => $tokenSchedule->id,
                'access_token' => 'ABDI2026',
            ])
            ->assertRedirect();

        $session = ExamSession::query()->where('exam_schedule_id', $tokenSchedule->id)->firstOrFail();

        // Menolak option_id milik soal lain (anti-payload tampering)
        $q1 = Question::query()->with('options')->findOrFail($session->question_order_map[0]);
        $q2 = Question::query()->with('options')->findOrFail($session->question_order_map[1]);

        $this->actingAs($this->student)
            ->postJson(route('student.cat.answer', $session), [
                'question_id' => $q1->id,
                'question_option_id' => $q2->options->first()->id,
            ])
            ->assertStatus(422);

        // Anti-IDOR: siswa lain tidak boleh melihat, menjawab, atau mengumpulkan sesi milik peserta lain
        $this->actingAs($this->otherStudent)->get(route('student.cat.exam', $session))->assertForbidden();
        $this->actingAs($this->otherStudent)->postJson(route('student.cat.answer', $session), [
            'question_id' => $q1->id,
            'question_option_id' => $q1->options->first()->id,
        ])->assertForbidden();
        $this->actingAs($this->otherStudent)->post(route('student.cat.submit', $session))->assertForbidden();

        // Jika Admin menonaktifkan show_result_immediately, skor tidak boleh dikirim ke halaman hasil
        $miniPackage->update(['show_result_immediately' => false]);
        $this->actingAs($this->student)->post(route('student.cat.submit', $session))->assertRedirect();

        $this->actingAs($this->student)
            ->get(route('student.cat.result', $session))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Student/Cat/Result')
                ->where('canShowScore', false)
                ->where('result', null)
            );
    }
}
