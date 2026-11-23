<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $adminRole = Role::findByEnum(UserRole::Admin);
        $teacherRole = Role::findByEnum(UserRole::Guru);
        $studentRole = Role::findByEnum(UserRole::Siswa);

        $admin = User::query()->updateOrCreate(
            ['email' => 'admin@abdipraja.id'],
            [
                'role_id' => $adminRole->id,
                'name' => 'Administrator AbdiPraja',
                'password' => 'Admin1234!',
                'email_verified_at' => now(),
                'is_active' => true,
            ]
        );
        $admin->profile()->updateOrCreate(
            ['user_id' => $admin->id],
            [
                'phone' => '081100001001',
                'nik_or_nip' => '198804122015031001',
                'gender' => 'L',
                'specialization' => 'Manajemen Sistem & CAT Nasional',
                'bio' => 'Pengelola utama platform pembelajaran dan evaluasi seleksi CPNS AbdiPraja.',
            ]
        );

        $teachers = [
            [
                'email' => 'guru.twk@abdipraja.id',
                'name' => 'Drs. Hendra Wijaya, M.Si',
                'phone' => '081234560001',
                'nip' => '198207192009021004',
                'gender' => 'L',
                'specialization' => 'TWK (Pancasila, UUD 1945) & TKP BerAKHLAK',
                'bio' => 'Pengajar senior bidang wawasan kebangsaan, ketatanegaraan, dan etika pelayanan publik ASN.',
            ],
            [
                'email' => 'guru.tiu@abdipraja.id',
                'name' => 'Rina Kusuma, M.Pd',
                'phone' => '081234560002',
                'nip' => '198911032014042002',
                'gender' => 'P',
                'specialization' => 'TIU (Verbal, Numerik & Penalaran Logis)',
                'bio' => 'Pembimbing intensif penalaran kuantitatif, silogisme, dan strategi pengerjaan cepat SKD.',
            ],
        ];

        $teacherModels = [];
        foreach ($teachers as $item) {
            $teacher = User::query()->updateOrCreate(
                ['email' => $item['email']],
                [
                    'role_id' => $teacherRole->id,
                    'name' => $item['name'],
                    'password' => 'Guru1234!',
                    'email_verified_at' => now(),
                    'is_active' => true,
                ]
            );
            $teacher->profile()->updateOrCreate(
                ['user_id' => $teacher->id],
                [
                    'phone' => $item['phone'],
                    'nik_or_nip' => $item['nip'],
                    'gender' => $item['gender'],
                    'specialization' => $item['specialization'],
                    'bio' => $item['bio'],
                ]
            );
            $teacherModels[] = $teacher;
        }

        $students = [
            [
                'email' => 'siswa@abdipraja.id',
                'name' => 'Budi Santoso',
                'phone' => '085211002201',
                'gender' => 'L',
                'target_instansi' => 'Kementerian Keuangan RI',
            ],
            [
                'email' => 'nadia.putri@abdipraja.id',
                'name' => 'Nadia Putri Rahmawati',
                'phone' => '085211002202',
                'gender' => 'P',
                'target_instansi' => 'Badan Kepegawaian Negara (BKN)',
            ],
            [
                'email' => 'dimas.pratama@abdipraja.id',
                'name' => 'Dimas Pratama',
                'phone' => '085211002203',
                'gender' => 'L',
                'target_instansi' => 'Kementerian Hukum dan HAM',
            ],
            [
                'email' => 'siti.aisyah@abdipraja.id',
                'name' => 'Siti Aisyah Nurhaliza',
                'phone' => '085211002204',
                'gender' => 'P',
                'target_instansi' => 'Pemerintah Provinsi DKI Jakarta',
            ],
            [
                'email' => 'rizky.fauzan@abdipraja.id',
                'name' => 'Rizky Fauzan',
                'phone' => '085211002205',
                'gender' => 'L',
                'target_instansi' => 'Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi',
            ],
        ];

        $studentIds = [];
        foreach ($students as $item) {
            $student = User::query()->updateOrCreate(
                ['email' => $item['email']],
                [
                    'role_id' => $studentRole->id,
                    'name' => $item['name'],
                    'password' => 'Siswa1234!',
                    'email_verified_at' => now(),
                    'is_active' => true,
                ]
            );
            $student->profile()->updateOrCreate(
                ['user_id' => $student->id],
                [
                    'phone' => $item['phone'],
                    'gender' => $item['gender'],
                    'target_instansi' => $item['target_instansi'],
                ]
            );
            $studentIds[] = $student->id;
        }

        foreach ($teacherModels as $teacher) {
            $teacher->assignedStudents()->syncWithoutDetaching($studentIds);
        }
    }
}
