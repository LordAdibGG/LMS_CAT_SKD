<?php

namespace App\Models;

use App\Enums\QuestionSection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Question extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'question_category_id',
        'created_by',
        'section_type',
        'question_text',
        'image_path',
        'explanation',
        'difficulty',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'section_type' => QuestionSection::class,
            'is_active' => 'boolean',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(QuestionCategory::class, 'question_category_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function options(): HasMany
    {
        return $this->hasMany(QuestionOption::class)->orderBy('label');
    }

    public function examPackages(): BelongsToMany
    {
        return $this->belongsToMany(ExamPackage::class, 'exam_package_questions')
            ->withPivot('question_order')
            ->withTimestamps();
    }
}
