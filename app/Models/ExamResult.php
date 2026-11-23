<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ExamResult extends Model
{
    protected $fillable = [
        'exam_session_id',
        'exam_package_id',
        'exam_schedule_id',
        'student_id',
        'twk_score',
        'tiu_score',
        'tkp_score',
        'total_score',
        'twk_passed',
        'tiu_passed',
        'tkp_passed',
        'is_passed',
        'answered_count',
        'unanswered_count',
        'duration_used_seconds',
        'calculated_at',
    ];

    protected function casts(): array
    {
        return [
            'twk_score' => 'integer',
            'tiu_score' => 'integer',
            'tkp_score' => 'integer',
            'total_score' => 'integer',
            'twk_passed' => 'boolean',
            'tiu_passed' => 'boolean',
            'tkp_passed' => 'boolean',
            'is_passed' => 'boolean',
            'answered_count' => 'integer',
            'unanswered_count' => 'integer',
            'duration_used_seconds' => 'integer',
            'calculated_at' => 'datetime',
        ];
    }

    public function session(): BelongsTo
    {
        return $this->belongsTo(ExamSession::class, 'exam_session_id');
    }

    public function package(): BelongsTo
    {
        return $this->belongsTo(ExamPackage::class, 'exam_package_id');
    }

    public function schedule(): BelongsTo
    {
        return $this->belongsTo(ExamSchedule::class, 'exam_schedule_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    public function details(): HasMany
    {
        return $this->hasMany(ExamResultDetail::class);
    }
}
