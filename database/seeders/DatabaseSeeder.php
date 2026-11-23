<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RoleSeeder::class,
            SettingSeeder::class,
            UserSeeder::class,
            CategoryAndLmsSeeder::class,
            CatQuestionBankSeeder::class,
            AnnouncementSeeder::class,
            DemoLearningAndCatResultSeeder::class,
        ]);
    }
}
