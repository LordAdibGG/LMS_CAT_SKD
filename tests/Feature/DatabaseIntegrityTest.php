<?php

namespace Tests\Feature;

use App\Enums\QuestionSection;
use App\Models\ExamPackage;
use App\Models\Question;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DatabaseIntegrityTest extends TestCase
{
    use RefreshDatabase;

    public function test_database_seeder_populates_complete_115_cat_questions_and_valid_scoring_weights(): void
    {
        $this->seed(DatabaseSeeder::class);

        // Pastikan seeder idempoten saat dijalankan ulang
        $this->seed(DatabaseSeeder::class);

        $this->assertDatabaseCount('roles', 3);
        $this->assertDatabaseCount('users', 8); // 1 Admin + 2 Guru + 5 Siswa

        $twkCount = Question::query()->where('section_type', QuestionSection::TWK->value)->count();
        $tiuCount = Question::query()->where('section_type', QuestionSection::TIU->value)->count();
        $tkpCount = Question::query()->where('section_type', QuestionSection::TKP->value)->count();

        $this->assertSame(35, $twkCount);
        $this->assertSame(35, $tiuCount);
        $this->assertSame(45, $tkpCount);

        // Verifikasi seluruh soal memiliki 5 opsi A-E dengan bobot sesuai aturan TWK/TIU vs TKP
        $questions = Question::query()->with('options')->get();
        foreach ($questions as $question) {
            $this->assertCount(5, $question->options);
            $labels = $question->options->pluck('label')->all();
            $this->assertSame(['A', 'B', 'C', 'D', 'E'], $labels);

            if ($question->section_type === QuestionSection::TKP) {
                $weights = $question->options->pluck('score_weight')->sort()->values()->all();
                $this->assertSame([1, 2, 3, 4, 5], $weights);
                $this->assertSame(0, $question->options->where('is_correct', true)->count());
            } else {
                $this->assertSame(1, $question->options->where('is_correct', true)->count());
                $this->assertSame(1, $question->options->where('score_weight', 5)->count());
                $this->assertSame(4, $question->options->where('score_weight', 0)->count());
            }
        }

        $fullPackage = ExamPackage::query()->withCount('questions')->where('code', 'SKD-FULL-2026')->first();
        $this->assertNotNull($fullPackage);
        $this->assertSame(115, $fullPackage->questions_count);
        $this->assertSame(575, $fullPackage->max_total_score);
    }
}
