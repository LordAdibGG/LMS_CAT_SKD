<?php

namespace App\Models;

use App\Enums\QuestionSection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class QuestionCategory extends Model
{
    protected $fillable = [
        'parent_id',
        'code',
        'section_type',
        'name',
        'description',
    ];

    protected function casts(): array
    {
        return [
            'section_type' => QuestionSection::class,
        ];
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    public function questions(): HasMany
    {
        return $this->hasMany(Question::class);
    }
}
