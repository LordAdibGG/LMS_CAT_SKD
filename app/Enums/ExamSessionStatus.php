<?php

namespace App\Enums;

enum ExamSessionStatus: string
{
    case InProgress = 'in_progress';
    case Submitted = 'submitted';
    case AutoSubmitted = 'auto_submitted';
    case Disqualified = 'disqualified';

    public function label(): string
    {
        return match ($this) {
            self::InProgress => 'Sedang Mengerjakan',
            self::Submitted => 'Selesai Dikumpulkan',
            self::AutoSubmitted => 'Selesai Otomatis (Waktu Habis)',
            self::Disqualified => 'Didiskualifikasi',
        };
    }

    public function isFinished(): bool
    {
        return $this !== self::InProgress;
    }
}
