<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\Role;
use Illuminate\Database\Seeder;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            [
                'name' => UserRole::Admin->value,
                'label' => UserRole::Admin->label(),
                'description' => 'Mengelola seluruh sistem, akun, bank soal CAT resmi, paket & jadwal ujian, serta konfigurasi platform.',
            ],
            [
                'name' => UserRole::Guru->value,
                'label' => UserRole::Guru->label(),
                'description' => 'Mengelola materi LMS, video, modul PDF, tugas, penilaian, kuis latihan, dan memantau progres siswa.',
            ],
            [
                'name' => UserRole::Siswa->value,
                'label' => UserRole::Siswa->label(),
                'description' => 'Mengikuti pembelajaran LMS, mengerjakan tugas dan kuis, serta mengikuti simulasi ujian CAT CPNS.',
            ],
        ];

        foreach ($roles as $role) {
            Role::query()->updateOrCreate(
                ['name' => $role['name']],
                ['label' => $role['label'], 'description' => $role['description']]
            );
        }
    }
}
