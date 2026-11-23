<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class QuestionOption extends Model
{
    protected $fillable = [
        'question_id',
        'label',
        'option_text',
        'is_correct',
        'score_weight',
    ];

    protected function casts(): array
    {
        return [
            'is_correct' => 'boolean',
            'score_weight' => 'integer',
        ];
    }

    public function question(): BelongsTo
    {
        return $this->belongsTo(Question::class);
    }
}
