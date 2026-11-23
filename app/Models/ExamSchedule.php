<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ExamSchedule extends Model
{
    protected $fillable = [
        'exam_package_id',
        'created_by',
        'title',
        'description',
        'start_at',
        'end_at',
        'max_participants',
        'enrollment_type',
        'access_token',
        'meet_url',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'start_at' => 'datetime',
            'end_at' => 'datetime',
            'max_participants' => 'integer',
        ];
    }

    public function package(): BelongsTo
    {
        return $this->belongsTo(ExamPackage::class, 'exam_package_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function participants(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'exam_schedule_participants', 'exam_schedule_id', 'student_id')
            ->withPivot('enrolled_at')
            ->withTimestamps();
    }

    public function sessions(): HasMany
    {
        return $this->hasMany(ExamSession::class);
    }

    public function isCurrentlyOpen(): bool
    {
        $now = now();

        return in_array($this->status, ['scheduled', 'ongoing'], true)
            && $now->betweenIncluded($this->start_at, $this->end_at);
    }
}
