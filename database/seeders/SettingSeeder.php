<?php

namespace Database\Seeders;

use App\Models\Setting;
use Illuminate\Database\Seeder;

class SettingSeeder extends Seeder
{
    public function run(): void
    {
        $settings = [
            ['group' => 'general', 'key' => 'app_name', 'value' => 'AbdiPraja', 'type' => 'string'],
            ['group' => 'general', 'key' => 'app_tagline', 'value' => 'Platform Pembelajaran & Simulasi CAT CPNS Terpadu', 'type' => 'string'],
            ['group' => 'general', 'key' => 'institution_name', 'value' => 'Lembaga Persiapan ASN AbdiPraja', 'type' => 'string'],
            ['group' => 'general', 'key' => 'support_email', 'value' => 'dukungan@abdipraja.id', 'type' => 'string'],
            ['group' => 'general', 'key' => 'timezone', 'value' => 'Asia/Jakarta', 'type' => 'string'],
            ['group' => 'exam', 'key' => 'default_duration_minutes', 'value' => '100', 'type' => 'integer'],
            ['group' => 'exam', 'key' => 'default_twk_count', 'value' => '35', 'type' => 'integer'],
            ['group' => 'exam', 'key' => 'default_tiu_count', 'value' => '35', 'type' => 'integer'],
            ['group' => 'exam', 'key' => 'default_tkp_count', 'value' => '45', 'type' => 'integer'],
            ['group' => 'exam', 'key' => 'default_twk_passing_grade', 'value' => '65', 'type' => 'integer'],
            ['group' => 'exam', 'key' => 'default_tiu_passing_grade', 'value' => '80', 'type' => 'integer'],
            ['group' => 'exam', 'key' => 'default_tkp_passing_grade', 'value' => '166', 'type' => 'integer'],
            ['group' => 'exam', 'key' => 'allow_student_registration', 'value' => 'true', 'type' => 'boolean'],
            ['group' => 'exam', 'key' => 'default_show_ranking', 'value' => 'true', 'type' => 'boolean'],
            ['group' => 'google', 'key' => 'google_oauth_enabled', 'value' => 'true', 'type' => 'boolean'],
        ];

        foreach ($settings as $item) {
            Setting::query()->updateOrCreate(
                ['key' => $item['key']],
                [
                    'group' => $item['group'],
                    'value' => $item['value'],
                    'type' => $item['type'],
                ]
            );
        }
    }
}
