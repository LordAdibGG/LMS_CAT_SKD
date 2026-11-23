<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class LearningMaterial extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'category_id',
        'teacher_id',
        'title',
        'slug',
        'summary',
        'content',
        'meet_url',
        'scheduled_at',
        'status',
        'estimated_minutes',
        'sort_order',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'scheduled_at' => 'datetime',
            'published_at' => 'datetime',
            'estimated_minutes' => 'integer',
            'sort_order' => 'integer',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(User::class, 'teacher_id');
    }

    public function files(): HasMany
    {
        return $this->hasMany(MaterialFile::class, 'material_id');
    }

    public function videos(): HasMany
    {
        return $this->hasMany(LearningVideo::class, 'material_id');
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(Assignment::class, 'material_id');
    }

    public function quizzes(): HasMany
    {
        return $this->hasMany(Quiz::class, 'material_id');
    }

    public function progressRecords(): HasMany
    {
        return $this->hasMany(LearningProgress::class, 'material_id');
    }
}
