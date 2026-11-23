<?php

namespace App\Enums;

enum QuestionSection: string
{
    case TWK = 'TWK';
    case TIU = 'TIU';
    case TKP = 'TKP';

    public function label(): string
    {
        return match ($this) {
            self::TWK => 'Tes Wawasan Kebangsaan',
            self::TIU => 'Tes Intelegensi Umum',
            self::TKP => 'Tes Karakteristik Pribadi',
        };
    }

    public function defaultQuestionCount(): int
    {
        return match ($this) {
            self::TWK => 35,
            self::TIU => 35,
            self::TKP => 45,
        };
    }

    public function maxPointPerQuestion(): int
    {
        return 5;
    }

    public function defaultPassingGrade(): int
    {
        return match ($this) {
            self::TWK => 65,
            self::TIU => 80,
            self::TKP => 166,
        };
    }

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
