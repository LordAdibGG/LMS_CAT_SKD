<?php

namespace App\Enums;

enum SubmissionStatus: string
{
    case Submitted = 'submitted';
    case Late = 'late';
    case Graded = 'graded';
    case Returned = 'returned';

    public function label(): string
    {
        return match ($this) {
            self::Submitted => 'Dikumpulkan',
            self::Late => 'Terlambat',
            self::Graded => 'Sudah Dinilai',
            self::Returned => 'Dikembalikan',
        };
    }
}
