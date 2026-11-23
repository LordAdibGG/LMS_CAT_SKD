<?php

namespace Tests\Feature\Integration;

use App\Models\Assignment;
use App\Models\Category;
use App\Models\ExamPackage;
use App\Models\ExamSchedule;
use App\Models\ExamSession;
use App\Models\LearningMaterial;
use App\Models\Question;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class EndToEndPlatformFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_full_three_actor_integration_from_admin_setup_to_teacher_lms_to_student_cat_and_reporting(): void
    {
        $this->seed(DatabaseSeeder::class);

        $admin = User::query()->where('email', 'admin@abdipraja.id')->firstOrFail();
        $teacher = User::query()->where('email', 'guru.twk@abdipraja.id')->firstOrFail();
        $student = User::query()->where('email', 'siswa@abdipraja.id')->firstOrFail();

        // ============================================================
        // 1. ADMIN: Create Learning Category, CAT Package, Autofill & Schedule
        // ============================================================
        $this->actingAs($admin)->post(route('admin.categories.learning.store'), [
            'name' => 'TWK Integrasi 2026',
            'type' => 'lms',
            'description' => 'Kategori integrasi lintas modul.',
            'sort_order' => 9,
            'is_active' => true,
        ])->assertRedirect()->assertSessionHasNoErrors();

        $category = Category::query()->where('name', 'TWK Integrasi 2026')->firstOrFail();

        $this->actingAs($admin)->post(route('admin.exam-packages.store'), [
            'code' => 'SKD-E2E-01',
            'title' => 'Tryout Integrasi SKD Mini',
            'description' => 'Paket ujian E2E untuk verifikasi lintas aktor.',
            'duration_minutes' => 20,
            'twk_count' => 2,
            'tiu_count' => 2,
            'tkp_count' => 2,
            'twk_passing_grade' => 5,
            'tiu_passing_grade' => 5,
            'tkp_passing_grade' => 5,
            'randomize_questions' => false,
            'show_result_immediately' => true,
            'show_explanation' => true,
            'show_ranking' => true,
            'status' => 'published',
        ])->assertRedirect();

        $package = ExamPackage::query()->where('code', 'SKD-E2E-01')->firstOrFail();

        $this->actingAs($admin)
            ->post(route('admin.exam-packages.autofill', $package))
            ->assertRedirect();
        $this->assertSame(6, $package->questions()->count());

        $this->actingAs($admin)->post(route('admin.exam-schedules.store'), [
            'exam_package_id' => $package->id,
            'title' => 'Sesi Tryout E2E Nasional',
            'start_at' => now()->subMinutes(5)->format('Y-m-d H:i:s'),
            'end_at' => now()->addHours(2)->format('Y-m-d H:i:s'),
            'enrollment_type' => 'open',
            'status' => 'ongoing',
            'max_participants' => 100,
            'meet_url' => 'https://meet.google.com/e2e-cpns-test',
        ])->assertRedirect()->assertSessionHasNoErrors();

        $schedule = ExamSchedule::query()->where('title', 'Sesi Tryout E2E Nasional')->firstOrFail();

        // ============================================================
        // 2. TEACHER: Create Material, Assignment, and Quiz in Admin's Category
        // ============================================================
        $this->actingAs($teacher)->post(route('teacher.materials.store'), [
            'category_id' => $category->id,
            'title' => 'Materi Pilar Kebangsaan E2E',
            'summary' => 'Pembahasan Pancasila dan UUD 1945 terstruktur.',
            'content' => 'Materi mendalam tentang empat pilar kebangsaan Indonesia.',
            'estimated_minutes' => 25,
            'status' => 'published',
            'meet_url' => 'https://meet.google.com/abc-defg-hij',
            'scheduled_at' => now()->addDay()->format('Y-m-d H:i:s'),
        ])->assertRedirect();

        $material = LearningMaterial::query()->where('title', 'Materi Pilar Kebangsaan E2E')->firstOrFail();

        $this->actingAs($teacher)->post(route('teacher.assignments.store'), [
            'category_id' => $category->id,
            'material_id' => $material->id,
            'title' => 'Esai Integritas ASN E2E',
            'description' => 'Tuliskan analisis studi kasus bela negara.',
            'due_at' => now()->addDays(3)->format('Y-m-d H:i:s'),
            'max_score' => 100,
            'is_published' => true,
        ])->assertRedirect();

        $assignment = Assignment::query()->where('title', 'Esai Integritas ASN E2E')->firstOrFail();

        $this->actingAs($teacher)->post(route('teacher.quizzes.store'), [
            'category_id' => $category->id,
            'material_id' => $material->id,
            'title' => 'Kuis Cepat Pilar E2E',
            'quiz_type' => 'quiz',
            'duration_minutes' => 10,
            'max_attempts' => 3,
            'passing_score' => 70,
            'show_explanation' => true,
            'is_published' => true,
        ])->assertRedirect()->assertSessionHasNoErrors();

        $quiz = Quiz::query()->where('title', 'Kuis Cepat Pilar E2E')->firstOrFail();

        $this->actingAs($teacher)->post(route('teacher.quizzes.questions.store', $quiz), [
            'question_text' => 'Dasar negara Republik Indonesia adalah?',
            'explanation' => 'Pancasila ditetapkan sebagai dasar negara pada 18 Agustus 1945.',
            'points' => 10,
            'correct_label' => 'A',
            'options' => [
                ['label' => 'A', 'option_text' => 'Pancasila'],
                ['label' => 'B', 'option_text' => 'Trias Politika'],
                ['label' => 'C', 'option_text' => 'Piagam PBB'],
                ['label' => 'D', 'option_text' => 'Deklarasi Juanda'],
                ['label' => 'E', 'option_text' => 'Wawasan Nusantara'],
            ],
        ])->assertRedirect()->assertSessionHasNoErrors();

        // ============================================================
        // 3. STUDENT: Learn Material, Submit Assignment, Complete Quiz, Take CAT Exam
        // ============================================================
        $this->actingAs($student)->get(route('student.materials.show', $material))->assertOk();
        $this->actingAs($student)->post(route('student.materials.complete', $material))->assertRedirect();

        $this->actingAs($student)->post(route('student.assignments.submit', $assignment), [
            'answer_text' => 'ASN wajib menjaga netralitas dan mengamalkan nilai Pancasila dalam pelayanan publik.',
        ])->assertRedirect()->assertSessionHasNoErrors();

        $this->actingAs($student)->post(route('student.quizzes.start', $quiz))->assertRedirect();
        $attempt = QuizAttempt::query()->where('quiz_id', $quiz->id)->where('student_id', $student->id)->firstOrFail();
        $quizQuestion = $quiz->questions()->with('options')->firstOrFail();
        $correctQuizOption = $quizQuestion->options->firstWhere('is_correct', true);

        $this->actingAs($student)->post(route('student.quizzes.submit', [$quiz, $attempt]), [
            'answers' => [$quizQuestion->id => $correctQuizOption->id],
        ])->assertRedirect(route('student.quizzes.result', [$quiz, $attempt]));
        $this->assertEquals(100.0, (float) $attempt->fresh()->score);

        // Start & complete CAT Exam
        $this->actingAs($student)->post(route('student.cat.start', $package), [
            'schedule_id' => $schedule->id,
        ])->assertRedirect();

        $session = ExamSession::query()
            ->where('student_id', $student->id)
            ->where('exam_package_id', $package->id)
            ->firstOrFail();

        $questions = Question::query()
            ->with('options')
            ->whereIn('id', $session->question_order_map)
            ->get();

        foreach ($questions as $q) {
            $bestOpt = $q->options->sortByDesc('score_weight')->first();
            $this->actingAs($student)->postJson(route('student.cat.answer', $session), [
                'question_id' => $q->id,
                'question_option_id' => $bestOpt->id,
                'is_doubtful' => false,
            ])->assertOk();
        }

        $this->actingAs($student)
            ->post(route('student.cat.submit', $session))
            ->assertRedirect(route('student.cat.result', $session));

        // ============================================================
        // 4. TEACHER: Grade Student Assignment & Inspect Progress
        // ============================================================
        $submission = $assignment->submissions()->where('student_id', $student->id)->firstOrFail();

        $this->actingAs($teacher)->put(route('teacher.assignments.submissions.grade', [$assignment, $submission]), [
            'score' => 92,
            'feedback' => 'Analisis sangat tajam dan relevan dengan Core Values BerAKHLAK.',
            'status' => 'graded',
        ])->assertRedirect()->assertSessionHasNoErrors();

        $this->actingAs($teacher)->get(route('teacher.students.index'))->assertOk();

        // ============================================================
        // 5. ADMIN: Inspect Results, Export CSV & Audit Activity Logs
        // ============================================================
        $this->actingAs($admin)
            ->get(route('admin.results.index', ['package_id' => $package->id]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Results/Index')
                ->where('results.data.0.total', 30)
                ->where('results.data.0.isPassed', true)
            );

        $this->actingAs($admin)->get(route('admin.activity-logs.index'))->assertOk();

        // ============================================================
        // 6. STUDENT: Verify Graded Assignment, CAT Result, History & Ranking
        // ============================================================
        $this->actingAs($student)
            ->get(route('student.assignments.show', $assignment))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('submission.score', 92)
                ->where('submission.status', 'graded')
            );

        $this->actingAs($student)
            ->get(route('student.cat.result', $session))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('result.twk_score', 10)
                ->where('result.tiu_score', 10)
                ->where('result.tkp_score', 10)
                ->where('result.total_score', 30)
                ->where('result.is_passed', true)
            );

        $this->actingAs($student)
            ->get(route('student.cat.ranking', ['package_id' => $package->id]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('rankings.0.student_name', $student->name)
                ->where('rankings.0.rank', 1)
            );
    }
}
