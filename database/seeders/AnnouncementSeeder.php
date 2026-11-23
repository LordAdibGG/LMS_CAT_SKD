<?php

namespace Database\Seeders;

use App\Models\Announcement;
use App\Models\User;
use Illuminate\Database\Seeder;

class AnnouncementSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::query()->where('email', 'admin@abdipraja.id')->firstOrFail();
        $teacher = User::query()->where('email', 'guru.twk@abdipraja.id')->firstOrFail();

        Announcement::query()->updateOrCreate(
            ['title' => 'Pembukaan Tryout Nasional SKD CPNS Batch 1 (115 Soal)'],
            [
                'author_id' => $admin->id,
                'content' => 'Simulasi CAT SKD CPNS Batch 1 dengan struktur standar 35 TWK, 35 TIU, dan 45 TKP (durasi 100 menit, waktu WIB) telah dibuka. Pastikan koneksi internet stabil dan baca petunjuk ujian sebelum menekan tombol Mulai Ujian.',
                'target_role' => 'all',
                'scope' => 'platform',
                'is_pinned' => true,
                'published_at' => now()->subHours(5),
                'expires_at' => now()->addDays(14),
            ]
        );

        Announcement::query()->updateOrCreate(
            ['title' => 'Jadwal Kelas Daring Bedah Soal TWK HOTS via Google Meet'],
            [
                'author_id' => $teacher->id,
                'content' => 'Seluruh peserta bimbingan diharapkan telah membaca modul Implementasi Nilai Pancasila & UUD 1945 sebelum sesi diskusi interaktif melalui tautan Google Meet yang tertera pada halaman materi.',
                'target_role' => 'siswa',
                'scope' => 'learning',
                'is_pinned' => false,
                'published_at' => now()->subHours(2),
                'expires_at' => now()->addDays(7),
            ]
        );
    }
}
