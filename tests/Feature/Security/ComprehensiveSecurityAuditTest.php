<?php

namespace Tests\Feature\Security;

use App\Enums\ExamSessionStatus;
use App\Models\Announcement;
use App\Models\Assignment;
use App\Models\Category;
use App\Models\ExamPackage;
use App\Models\ExamResult;
use App\Models\ExamSession;
use App\Models\LearningMaterial;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ComprehensiveSecurityAuditTest extends TestCase
{
    use RefreshDatabase;

    public function test_security_headers_are_present_on_public_and_authenticated_responses(): void
    {
        $this->seed(DatabaseSeeder::class);
        $student = User::query()->where('email', 'siswa@abdipraja.id')->firstOrFail();

        $guestResponse = $this->get('/');
        $guestResponse->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'SAMEORIGIN')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

        $authResponse = $this->actingAs($student)->get(route('student.dashboard'));
        $authResponse->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'SAMEORIGIN')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    }

    public function test_file_uploads_reject_executable_and_disguised_malicious_files(): void
    {
        Storage::fake('local');
        Storage::fake('public');

        $this->seed(DatabaseSeeder::class);
        $teacher = User::query()->where('email', 'guru.twk@abdipraja.id')->firstOrFail();
        $student = User::query()->where('email', 'siswa@abdipraja.id')->firstOrFail();
        $category = Category::query()->firstOrFail();
        $material = LearningMaterial::query()->where('teacher_id', $teacher->id)->firstOrFail();
        $assignment = Assignment::query()->where('is_published', true)->firstOrFail();

        // 1. Teacher Material PDF rejects PHP script
        $phpPayload = UploadedFile::fake()->createWithContent('shell.php', '<?php system($_GET["c"]); ?>');
        $this->actingAs($teacher)->post(route('teacher.materials.store'), [
            'category_id' => $category->id,
            'title' => 'Materi Berbahaya',
            'summary' => 'Ringkasan uji keamanan unggah berkas.',
            'content' => 'Konten uji keamanan unggah berkas PHP.',
            'estimated_minutes' => 15,
            'status' => 'published',
            'pdf_file' => $phpPayload,
        ])->assertSessionHasErrors('pdf_file');

        // 2. Teacher Module PDF rejects HTML/XSS file
        $htmlPayload = UploadedFile::fake()->createWithContent('xss.html', '<script>alert(1)</script>');
        $this->actingAs($teacher)->post(route('teacher.modules.store'), [
            'material_id' => $material->id,
            'title' => 'Modul XSS',
            'source_type' => 'upload',
            'pdf_file' => $htmlPayload,
        ])->assertSessionHasErrors('pdf_file');

        // 3. Student Assignment Submission rejects PHP/JS executable
        $exePayload = UploadedFile::fake()->create('malware.exe', 100, 'application/x-msdownload');
        $this->actingAs($student)->post(route('student.assignments.submit', $assignment), [
            'answer_text' => 'Uji keamanan lampiran tugas.',
            'file' => $exePayload,
        ])->assertSessionHasErrors('file');

        // 4. Student Profile Avatar rejects SVG (potential XSS vector) and PHP
        $svgPayload = UploadedFile::fake()->createWithContent('avatar.svg', '<svg onload="alert(1)"></svg>');
        $this->actingAs($student)->put(route('student.profile.update'), [
            'name' => $student->name,
            'avatar' => $svgPayload,
        ])->assertSessionHasErrors('avatar');
    }

    public function test_admin_csv_export_neutralizes_formula_injection(): void
    {
        $this->seed(DatabaseSeeder::class);
        $admin = User::query()->where('email', 'admin@abdipraja.id')->firstOrFail();
        $student = User::query()->where('email', 'siswa@abdipraja.id')->firstOrFail();
        $package = ExamPackage::query()->where('code', 'SKD-MINI-01')->firstOrFail();

        $student->update(['name' => '=HYPERLINK("https://evil.example","Klik")']);

        $session = ExamSession::query()->create([
            'exam_package_id' => $package->id,
            'student_id' => $student->id,
            'started_at' => now()->subMinutes(10),
            'ends_at' => now()->addMinutes(10),
            'submitted_at' => now(),
            'status' => ExamSessionStatus::Submitted,
            'question_order_map' => [],
        ]);

        ExamResult::query()->create([
            'exam_session_id' => $session->id,
            'exam_package_id' => $package->id,
            'student_id' => $student->id,
            'twk_score' => 25,
            'tiu_score' => 25,
            'tkp_score' => 25,
            'total_score' => 75,
            'twk_passed' => true,
            'tiu_passed' => true,
            'tkp_passed' => true,
            'is_passed' => true,
            'answered_count' => 15,
            'unanswered_count' => 0,
            'duration_used_seconds' => 600,
            'calculated_at' => now(),
        ]);

        $response = $this->actingAs($admin)->get(route('admin.results.export', ['package_id' => $package->id]));
        $response->assertOk();
        $csvContent = $response->streamedContent();

        $this->assertStringContainsString("'=HYPERLINK(", $csvContent);
        $this->assertStringNotContainsString(',=HYPERLINK(', $csvContent);
    }

    public function test_teacher_cannot_escalate_announcement_scope_or_access_official_cat(): void
    {
        $this->seed(DatabaseSeeder::class);
        $teacher = User::query()->where('email', 'guru.twk@abdipraja.id')->firstOrFail();

        // Teacher tries injecting scope=platform & target_role=all
        $this->actingAs($teacher)->post(route('teacher.announcements.store'), [
            'title' => 'Pengumuman Uji Scope Guru',
            'content' => 'Konten pengumuman pembelajaran oleh guru untuk siswa.',
            'scope' => 'platform',
            'target_role' => 'all',
            'is_pinned' => false,
        ])->assertRedirect();

        $created = Announcement::query()->where('title', 'Pengumuman Uji Scope Guru')->firstOrFail();
        $this->assertSame('learning', $created->scope);
        $this->assertSame('siswa', $created->target_role);

        // Teacher forbidden from official CAT & Admin controls
        $this->actingAs($teacher)->get(route('admin.questions.index'))->assertForbidden();
        $this->actingAs($teacher)->get(route('admin.exam-packages.index'))->assertForbidden();
        $this->actingAs($teacher)->get(route('admin.exam-schedules.index'))->assertForbidden();
        $this->actingAs($teacher)->get(route('admin.results.index'))->assertForbidden();
        $this->actingAs($teacher)->get(route('admin.settings.index'))->assertForbidden();
    }

    public function test_deactivated_user_is_immediately_blocked_mid_session(): void
    {
        $this->seed(DatabaseSeeder::class);
        $student = User::query()->where('email', 'siswa@abdipraja.id')->firstOrFail();

        // Active student accesses dashboard cleanly
        $this->actingAs($student)->get(route('student.dashboard'))->assertOk();

        // Admin deactivates account
        $student->update(['is_active' => false]);

        // Next request immediately logs out & redirects to login
        $this->actingAs($student->fresh())
            ->get(route('student.cat.index'))
            ->assertRedirect(route('login'));
        $this->assertGuest();
    }
}
