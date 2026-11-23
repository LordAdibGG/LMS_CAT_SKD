<?php

namespace App\Models;

use App\Enums\QuestionSection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExamResultDetail extends Model
{
    protected $fillable = [
        'exam_result_id',
        'section_type',
        'total_questions',
        'answered_questions',
        'correct_answers',
        'score',
        'max_score',
        'passing_grade',
        'is_passed',
    ];

    protected function casts(): array
    {
        return [
            'section_type' => QuestionSection::class,
            'total_questions' => 'integer',
            'answered_questions' => 'integer',
            'correct_answers' => 'integer',
            'score' => 'integer',
            'max_score' => 'integer',
            'passing_grade' => 'integer',
            'is_passed' => 'boolean',
        ];
    }

    public function result(): BelongsTo
    {
        return $this->belongsTo(ExamResult::class, 'exam_result_id');
    }
}
