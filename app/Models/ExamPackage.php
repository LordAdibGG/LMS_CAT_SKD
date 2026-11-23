<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class ExamPackage extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'created_by',
        'code',
        'title',
        'description',
        'instructions',
        'duration_minutes',
        'twk_count',
        'tiu_count',
        'tkp_count',
        'twk_passing_grade',
        'tiu_passing_grade',
        'tkp_passing_grade',
        'show_result_immediately',
        'show_ranking',
        'show_explanation',
        'randomize_questions',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'duration_minutes' => 'integer',
            'twk_count' => 'integer',
            'tiu_count' => 'integer',
            'tkp_count' => 'integer',
            'twk_passing_grade' => 'integer',
            'tiu_passing_grade' => 'integer',
            'tkp_passing_grade' => 'integer',
            'show_result_immediately' => 'boolean',
            'show_ranking' => 'boolean',
            'show_explanation' => 'boolean',
            'randomize_questions' => 'boolean',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function questions(): BelongsToMany
    {
        return $this->belongsToMany(Question::class, 'exam_package_questions')
            ->withPivot('question_order')
            ->orderByPivot('question_order')
            ->withTimestamps();
    }

    public function schedules(): HasMany
    {
        return $this->hasMany(ExamSchedule::class);
    }

    public function sessions(): HasMany
    {
        return $this->hasMany(ExamSession::class);
    }

    public function results(): HasMany
    {
        return $this->hasMany(ExamResult::class);
    }

    public function getTotalQuestionsAttribute(): int
    {
        return $this->twk_count + $this->tiu_count + $this->tkp_count;
    }

    public function getMaxTotalScoreAttribute(): int
    {
        return ($this->twk_count + $this->tiu_count + $this->tkp_count) * 5;
    }
}
