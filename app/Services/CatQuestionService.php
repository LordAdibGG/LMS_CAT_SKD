<?php

namespace App\Services;

use App\Enums\QuestionSection;
use App\Models\Question;
use App\Models\QuestionCategory;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Layanan terpusat validasi dan penyimpanan butir soal CAT SKD (TWK, TIU, TKP).
 * Digunakan bersama oleh Administrator dan Guru agar aturan bobot tetap konsisten.
 */
class CatQuestionService
{
    /**
     * @return array<string, mixed>
     */
    public function validatePayload(Request $request): array
    {
        $validated = $request->validate([
            'section_type' => ['required', Rule::in(QuestionSection::values())],
            'question_category_id' => ['required', 'integer', 'exists:question_categories,id'],
            'question_text' => ['required', 'string', 'min:10'],
            'explanation' => ['nullable', 'string'],
            'difficulty' => ['required', Rule::in(['easy', 'medium', 'hard'])],
            'is_active' => ['boolean'],
            'correct_label' => ['nullable', Rule::in(['A', 'B', 'C', 'D', 'E'])],
            'options' => ['required', 'array', 'size:5'],
            'options.*.label' => ['required', Rule::in(['A', 'B', 'C', 'D', 'E'])],
            'options.*.option_text' => ['required', 'string', 'min:1'],
            'options.*.score_weight' => ['nullable', 'integer', 'min:0', 'max:5'],
        ], [
            'question_text.required' => 'Teks pertanyaan wajib diisi.',
            'question_text.min' => 'Teks pertanyaan minimal 10 karakter.',
            'options.size' => 'Setiap soal CAT wajib memiliki tepat 5 pilihan jawaban (A–E).',
            'options.*.option_text.required' => 'Seluruh teks pilihan jawaban A–E wajib diisi.',
        ]);

        $category = QuestionCategory::query()->findOrFail($validated['question_category_id']);
        if ($category->section_type->value !== $validated['section_type']) {
            throw ValidationException::withMessages([
                'question_category_id' => "Kategori soal yang dipilih harus sesuai dengan subtes {$validated['section_type']}.",
            ]);
        }

        $labels = array_column($validated['options'], 'label');
        if (count(array_unique($labels)) !== 5) {
            throw ValidationException::withMessages([
                'options' => 'Label pilihan jawaban harus unik untuk A, B, C, D, dan E.',
            ]);
        }

        if ($validated['section_type'] === QuestionSection::TKP->value) {
            foreach ($validated['options'] as $idx => $opt) {
                $weight = (int) ($opt['score_weight'] ?? 0);
                if ($weight < 1 || $weight > 5) {
                    throw ValidationException::withMessages([
                        "options.{$idx}.score_weight" => 'Bobot nilai soal TKP harus berada di antara 1 sampai 5.',
                    ]);
                }
            }
        } elseif (empty($validated['correct_label'])) {
            throw ValidationException::withMessages([
                'correct_label' => "Pilih satu kunci jawaban benar untuk soal {$validated['section_type']}.",
            ]);
        }

        return $validated;
    }

    /**
     * @param  array<string, mixed>  $validated
     */
    public function create(array $validated, User $actor, ?bool $forceActive = null): Question
    {
        return DB::transaction(function () use ($validated, $actor, $forceActive): Question {
            $question = Question::query()->create([
                'question_category_id' => $validated['question_category_id'],
                'created_by' => $actor->id,
                'section_type' => $validated['section_type'],
                'question_text' => $validated['question_text'],
                'explanation' => $validated['explanation'] ?? null,
                'difficulty' => $validated['difficulty'],
                'is_active' => $forceActive ?? ($validated['is_active'] ?? true),
            ]);

            $this->persistOptions($question, $validated);

            return $question;
        });
    }

    /**
     * @param  array<string, mixed>  $validated
     */
    public function update(Question $question, array $validated, bool $allowToggleActive = true): Question
    {
        return DB::transaction(function () use ($question, $validated, $allowToggleActive): Question {
            $payload = [
                'question_category_id' => $validated['question_category_id'],
                'section_type' => $validated['section_type'],
                'question_text' => $validated['question_text'],
                'explanation' => $validated['explanation'] ?? null,
                'difficulty' => $validated['difficulty'],
            ];

            if ($allowToggleActive) {
                $payload['is_active'] = $validated['is_active'] ?? $question->is_active;
            }

            $question->update($payload);
            $this->persistOptions($question, $validated);

            return $question->fresh();
        });
    }

    /**
     * @param  array<string, mixed>  $validated
     */
    private function persistOptions(Question $question, array $validated): void
    {
        $isTkp = $validated['section_type'] === QuestionSection::TKP->value;

        foreach ($validated['options'] as $opt) {
            $isCorrect = ! $isTkp && $opt['label'] === $validated['correct_label'];
            $weight = $isTkp ? (int) $opt['score_weight'] : ($isCorrect ? 5 : 0);

            $question->options()->updateOrCreate(
                ['label' => $opt['label']],
                [
                    'option_text' => $opt['option_text'],
                    'is_correct' => $isCorrect,
                    'score_weight' => $weight,
                ]
            );
        }
    }
}
