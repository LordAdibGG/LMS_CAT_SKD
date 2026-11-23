<?php

namespace Database\Seeders;

use App\Enums\SubmissionStatus;
use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\Category;
use App\Models\LearningMaterial;
use App\Models\LearningProgress;
use App\Models\LearningVideo;
use App\Models\MaterialFile;
use App\Models\Quiz;
use App\Models\QuizOption;
use App\Models\QuizQuestion;
use App\Models\User;
use Illuminate\Database\Seeder;

class CategoryAndLmsSeeder extends Seeder
{
    public function run(): void
    {
        $teacherTwk = User::query()->where('email', 'guru.twk@abdipraja.id')->firstOrFail();
        $teacherTiu = User::query()->where('email', 'guru.tiu@abdipraja.id')->firstOrFail();
        $student = User::query()->where('email', 'siswa@abdipraja.id')->firstOrFail();

        $categoriesData = [
            [
                'slug' => 'twk-wawasan-kebangsaan',
                'name' => 'TWK — Wawasan Kebangsaan',
                'type' => 'both',
                'description' => 'Pancasila, UUD NRI Tahun 1945, Bhinneka Tunggal Ika, NKRI, Integritas, dan Bahasa Indonesia.',
                'icon' => 'Landmark',
                'color' => '#0F2942',
                'sort_order' => 1,
            ],
            [
                'slug' => 'tiu-intelegensi-umum',
                'name' => 'TIU — Intelegensi Umum',
                'type' => 'both',
                'description' => 'Kemampuan verbal (analogi, silogisme, analitis), numerik (berhitung, deret, soal cerita), dan figural.',
                'icon' => 'BrainCircuit',
                'color' => '#157F56',
                'sort_order' => 2,
            ],
            [
                'slug' => 'tkp-karakteristik-pribadi',
                'name' => 'TKP — Karakteristik Pribadi',
                'type' => 'both',
                'description' => 'Pelayanan publik, jejaring kerja, sosial budaya, TIK, profesionalisme, dan anti radikalisme.',
                'icon' => 'HeartHandshake',
                'color' => '#B83B2A',
                'sort_order' => 3,
            ],
            [
                'slug' => 'strategi-skd-cpns',
                'name' => 'Strategi & Manajemen Waktu SKD',
                'type' => 'lms',
                'description' => 'Teknik pemetaan soal, pengelolaan waktu 100 menit untuk 115 soal, serta evaluasi hasil tryout.',
                'icon' => 'Target',
                'color' => '#C58B2A',
                'sort_order' => 4,
            ],
        ];

        $categories = [];
        foreach ($categoriesData as $cat) {
            $categories[$cat['slug']] = Category::query()->updateOrCreate(
                ['slug' => $cat['slug']],
                [...$cat, 'is_active' => true]
            );
        }

        $materialsData = [
            [
                'slug' => 'implementasi-nilai-pancasila-dan-uud-1945-dalam-birokrasi',
                'category_id' => $categories['twk-wawasan-kebangsaan']->id,
                'teacher_id' => $teacherTwk->id,
                'title' => 'Implementasi Nilai Pancasila & Pasal Strategis UUD 1945 dalam Birokrasi',
                'summary' => 'Membedah perbedaan pengamalan sila-sila Pancasila serta pasal-pasal UUD 1945 yang paling sering diujikan dalam SKD CPNS.',
                'content' => "## 1. Kedudukan Pancasila dalam Ketatanegaraan\nPancasila berkedudukan sebagai dasar negara sekaligus ideologi terbuka. Dalam soal TWK modern berbasis penalaran (HOTS), peserta dituntut mengidentifikasi wujud konkret pengamalan sila ke-1 hingga sila ke-5 dalam dilema keseharian ASN.\n\n## 2. Peta Pasal UUD 1945 yang Sering Muncul\n- **Pasal 27–34**: Hak dan kewajiban warga negara, HAM, pertahanan negara, pendidikan, dan perekonomian nasional.\n- **Pasal 4–17**: Kekuasaan pemerintahan negara dan kewenangan Presiden.\n- **Pasal 24**: Kekuasaan kehakiman (MA, MK, dan KY).\n\n## 3. Strategi Analisis Soal HOTS TWK\nFokus pada kata kunci tindakan utama dalam studi kasus: toleransi lintas keyakinan (Sila 1), kemanusiaan & empati (Sila 2), mengutamakan kepentingan bangsa (Sila 3), musyawarah mufakat (Sila 4), serta keseimbangan hak-kewajiban & keadilan sosial (Sila 5).",
                'meet_url' => 'https://meet.google.com/abp-twk-0101',
                'scheduled_at' => now()->addDays(2)->setTime(19, 30),
                'status' => 'published',
                'estimated_minutes' => 40,
                'sort_order' => 1,
                'published_at' => now()->subDays(3),
            ],
            [
                'slug' => 'mastering-silogisme-dan-deret-angka-tiu',
                'category_id' => $categories['tiu-intelegensi-umum']->id,
                'teacher_id' => $teacherTiu->id,
                'title' => 'Mastering Silogisme, Penalaran Analitis, dan Pola Deret Angka TIU',
                'summary' => 'Panduan sistematis menarik kesimpulan valid dengan hukum ekuivalensi logika serta mengenali pola deret bertingkat dalam waktu di bawah 40 detik.',
                'content' => "## 1. Hukum Dasar Penarikan Kesimpulan\n1. **Modus Ponens**: Jika P → Q, dan P benar, maka Q benar.\n2. **Modus Tollens**: Jika P → Q, dan ~Q benar, maka ~P benar.\n3. **Silogisme Hipotetis**: Jika P → Q dan Q → R, maka P → R.\n\n## 2. Aturan Kuantor (Semua & Sebagian)\n- Premis universal + premis partikular selalu menghasilkan kesimpulan partikular (sebagian/beberapa).\n- Jangan pernah menarik kesimpulan yang memperluas cakupan di luar premis.\n\n## 3. Teknik Cepat Deret Angka\nPeriksa secara berurutan: (1) selisih satu tingkat, (2) selisih dua tingkat, (3) pola lompat 1 atau 2 larik, dan (4) pola Fibonacci atau perkalian bertingkat.",
                'meet_url' => 'https://meet.google.com/abp-tiu-0202',
                'scheduled_at' => now()->addDays(3)->setTime(19, 30),
                'status' => 'published',
                'estimated_minutes' => 45,
                'sort_order' => 2,
                'published_at' => now()->subDays(2),
            ],
            [
                'slug' => 'strategi-skor-maksimal-tkp-berbasis-core-values-berakhlak',
                'category_id' => $categories['tkp-karakteristik-pribadi']->id,
                'teacher_id' => $teacherTwk->id,
                'title' => 'Strategi Skor Maksimal TKP Berbasis Core Values ASN BerAKHLAK',
                'summary' => 'Memahami rubrik bobot 1–5 pada subtes TKP dengan kerangka Berorientasi Pelayanan, Akuntabel, Kompeten, Harmonis, Loyal, Adaptif, dan Kolaboratif.',
                'content' => "## 1. Karakteristik Penilaian TKP\nBerbeda dengan TWK dan TIU, tidak ada jawaban bernilai 0 pada soal yang dijawab di TKP. Setiap opsi A–E memiliki bobot 1 sampai 5 poin. Kunci lolos passing grade 166 adalah konsisten meraih poin 4 atau 5 pada minimal 38 dari 45 soal.\n\n## 2. Indikator Pilihan Bernilai 5\n- **Pelayanan Publik**: Responsif, solutif, prosedural, ramah, tanpa diskriminasi.\n- **Jejaring Kerja**: Proaktif berkolaborasi, terbuka pada masukan lintas unit.\n- **Teknologi Informasi**: Adaptif mempelajari sistem digital dan menjaga keamanan data.\n- **Anti Radikalisme**: Tegas menolak intoleransi sekaligus melakukan pendekatan edukatif sesuai aturan.",
                'meet_url' => null,
                'scheduled_at' => null,
                'status' => 'published',
                'estimated_minutes' => 35,
                'sort_order' => 3,
                'published_at' => now()->subDay(),
            ],
            [
                'slug' => 'manajemen-waktu-100-menit-menaklukkan-115-soal-cat',
                'category_id' => $categories['strategi-skd-cpns']->id,
                'teacher_id' => $teacherTiu->id,
                'title' => 'Manajemen Waktu 100 Menit untuk 115 Soal CAT SKD CPNS',
                'summary' => 'Pembagian alokasi detik per soal, urutan pengerjaan optimal, dan teknik memanfaatkan fitur Ragu-ragu tanpa panik.',
                'content' => "## Alokasi Waktu Ideal\nDengan 100 menit (6.000 detik) untuk 115 soal, rata-rata waktu per soal adalah **52 detik**.\n\n- **TKP (45 soal)**: target 35 menit — kerjakan saat pikiran masih segar untuk membaca studi kasus panjang.\n- **TWK (35 soal)**: target 25 menit — analisis cepat berbasis konsep utama.\n- **TIU (35 soal)**: target 32 menit — kerjakan soal verbal dan deret terlebih dahulu, tandai soal hitungan rumit sebagai *Ragu-ragu*.\n- **Review Akhir**: 8 menit terakhir untuk menuntaskan soal ragu-ragu dan memastikan tidak ada soal kosong.",
                'meet_url' => null,
                'scheduled_at' => null,
                'status' => 'published',
                'estimated_minutes' => 20,
                'sort_order' => 4,
                'published_at' => now()->subHours(12),
            ],
        ];

        $materials = [];
        foreach ($materialsData as $item) {
            $materials[$item['slug']] = LearningMaterial::query()->updateOrCreate(
                ['slug' => $item['slug']],
                $item
            );
        }

        // Video pembelajaran
        LearningVideo::query()->updateOrCreate(
            ['title' => 'Bedah Kisi-Kisi TWK HOTS & Pilar Kebangsaan'],
            [
                'material_id' => $materials['implementasi-nilai-pancasila-dan-uud-1945-dalam-birokrasi']->id,
                'category_id' => $categories['twk-wawasan-kebangsaan']->id,
                'teacher_id' => $teacherTwk->id,
                'description' => 'Pembahasan mendalam pola soal TWK berbasis penalaran studi kasus nasionalisme dan integritas.',
                'video_url' => 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                'provider' => 'youtube',
                'duration_seconds' => 1440,
                'sort_order' => 1,
                'is_published' => true,
            ]
        );

        LearningVideo::query()->updateOrCreate(
            ['title' => 'Trik Cepat Silogisme & Deret Angka TIU di Bawah 40 Detik'],
            [
                'material_id' => $materials['mastering-silogisme-dan-deret-angka-tiu']->id,
                'category_id' => $categories['tiu-intelegensi-umum']->id,
                'teacher_id' => $teacherTiu->id,
                'description' => 'Contoh langkah demi langkah menyelesaikan soal penarikan kesimpulan dan deret bertingkat.',
                'video_url' => 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
                'provider' => 'youtube',
                'duration_seconds' => 1680,
                'sort_order' => 2,
                'is_published' => true,
            ]
        );

        // Modul PDF / Google Drive
        MaterialFile::query()->updateOrCreate(
            ['title' => 'Modul Ringkasan UUD 1945 & Amandemen I–IV (PDF Google Drive)'],
            [
                'material_id' => $materials['implementasi-nilai-pancasila-dan-uud-1945-dalam-birokrasi']->id,
                'category_id' => $categories['twk-wawasan-kebangsaan']->id,
                'uploaded_by' => $teacherTwk->id,
                'description' => 'Referensi ringkas pasal-pasal strategis UUD 1945 beserta matriks kewenangan lembaga negara.',
                'source_type' => 'google_drive',
                'external_url' => 'https://drive.google.com/file/d/abdipraja-modul-uud1945/view',
            ]
        );

        MaterialFile::query()->updateOrCreate(
            ['title' => 'Handbook Rumus Cepat Aritmetika & Logika TIU'],
            [
                'material_id' => $materials['mastering-silogisme-dan-deret-angka-tiu']->id,
                'category_id' => $categories['tiu-intelegensi-umum']->id,
                'uploaded_by' => $teacherTiu->id,
                'description' => 'Kumpulan rumus perbandingan senilai/berbalik nilai, kecepatan, peluang, dan diagram Venn.',
                'source_type' => 'google_drive',
                'external_url' => 'https://drive.google.com/file/d/abdipraja-modul-tiu/view',
            ]
        );

        // Tugas Pembelajaran
        $assignment = Assignment::query()->updateOrCreate(
            ['title' => 'Analisis Studi Kasus Integritas & Pelayanan Publik ASN'],
            [
                'category_id' => $categories['twk-wawasan-kebangsaan']->id,
                'material_id' => $materials['implementasi-nilai-pancasila-dan-uud-1945-dalam-birokrasi']->id,
                'teacher_id' => $teacherTwk->id,
                'description' => 'Tuliskan analisis minimal 300 kata mengenai dilema konflik kepentingan seorang ASN saat menerima gratifikasi dari rekanan proyek, lalu kaitkan dengan sila Pancasila dan nilai BerAKHLAK.',
                'google_form_url' => 'https://docs.google.com/forms/d/e/abdipraja-refleksi-integritas/viewform',
                'due_at' => now()->addDays(5)->setTime(23, 59),
                'max_score' => 100,
                'is_published' => true,
            ]
        );

        AssignmentSubmission::query()->updateOrCreate(
            [
                'assignment_id' => $assignment->id,
                'student_id' => $student->id,
            ],
            [
                'answer_text' => 'Penolakan gratifikasi merupakan wujud nyata integritas ASN yang selaras dengan Sila ke-2 dan Sila ke-5 Pancasila serta core value Akuntabel. Apabila menerima pemberian terkait jabatan, ASN wajib menolak secara sopan dan melaporkan melalui Unit Pengendalian Gratifikasi (UPG) atau aplikasi GOL KPK paling lambat 30 hari kerja.',
                'submitted_at' => now()->subHours(6),
                'status' => SubmissionStatus::Submitted->value,
            ]
        );

        // Kuis Latihan LMS
        $quiz = Quiz::query()->updateOrCreate(
            ['title' => 'Kuis Pemantapan Dasar TWK & Silogisme TIU'],
            [
                'category_id' => $categories['tiu-intelegensi-umum']->id,
                'material_id' => $materials['mastering-silogisme-dan-deret-angka-tiu']->id,
                'teacher_id' => $teacherTiu->id,
                'description' => 'Latihan pemanasan 5 soal untuk mengukur pemahaman konsep dasar sebelum mengikuti simulasi CAT resmi.',
                'quiz_type' => 'practice',
                'duration_minutes' => 15,
                'max_attempts' => 3,
                'passing_score' => 70,
                'show_explanation' => true,
                'is_published' => true,
            ]
        );

        $quizQuestions = [
            [
                'sort_order' => 1,
                'question_text' => 'Semua peserta seleksi CPNS wajib mengikuti SKD. Sebagian pelamar di instansi X adalah peserta seleksi CPNS. Kesimpulan yang paling tepat adalah...',
                'explanation' => 'Premis universal (Semua A adalah B) digabung premis partikular (Sebagian C adalah A) menghasilkan kesimpulan partikular: Sebagian pelamar di instansi X wajib mengikuti SKD.',
                'options' => [
                    ['A', 'Semua pelamar di instansi X wajib mengikuti SKD.', false],
                    ['B', 'Sebagian pelamar di instansi X wajib mengikuti SKD.', true],
                    ['C', 'Tidak ada pelamar di instansi X yang mengikuti SKD.', false],
                    ['D', 'Semua peserta SKD melamar di instansi X.', false],
                    ['E', 'Sebagian peserta SKD bukan pelamar di instansi X.', false],
                ],
            ],
            [
                'sort_order' => 2,
                'question_text' => 'Lanjutkan pola deret angka berikut: 4, 7, 13, 22, 34, ...',
                'explanation' => 'Selisih antar suku berturut-turut adalah +3, +6, +9, +12 (kelipatan 3), sehingga suku berikutnya adalah 34 + 15 = 49.',
                'options' => [
                    ['A', '46', false],
                    ['B', '48', false],
                    ['C', '49', true],
                    ['D', '51', false],
                    ['E', '52', false],
                ],
            ],
            [
                'sort_order' => 3,
                'question_text' => 'Lembaga negara yang berwenang memutus sengketa kewenangan lembaga negara yang kewenangannya diberikan oleh UUD NRI Tahun 1945 adalah...',
                'explanation' => 'Berdasarkan Pasal 24C ayat (1) UUD NRI Tahun 1945, Mahkamah Konstitusi berwenang memutus sengketa kewenangan lembaga negara yang kewenangannya diberikan oleh UUD.',
                'options' => [
                    ['A', 'Mahkamah Agung', false],
                    ['B', 'Mahkamah Konstitusi', true],
                    ['C', 'Komisi Yudisial', false],
                    ['D', 'Majelis Permusyawaratan Rakyat', false],
                    ['E', 'Dewan Perwakilan Rakyat', false],
                ],
            ],
        ];

        foreach ($quizQuestions as $qData) {
            $question = QuizQuestion::query()->updateOrCreate(
                ['quiz_id' => $quiz->id, 'sort_order' => $qData['sort_order']],
                [
                    'question_text' => $qData['question_text'],
                    'explanation' => $qData['explanation'],
                    'points' => 20,
                ]
            );

            foreach ($qData['options'] as [$label, $text, $isCorrect]) {
                QuizOption::query()->updateOrCreate(
                    ['quiz_question_id' => $question->id, 'label' => $label],
                    ['option_text' => $text, 'is_correct' => $isCorrect]
                );
            }
        }

        // Progress awal siswa contoh
        LearningProgress::query()->updateOrCreate(
            [
                'student_id' => $student->id,
                'material_id' => $materials['implementasi-nilai-pancasila-dan-uud-1945-dalam-birokrasi']->id,
            ],
            [
                'status' => 'completed',
                'progress_percent' => 100,
                'first_opened_at' => now()->subDays(2),
                'completed_at' => now()->subDay(),
                'last_accessed_at' => now()->subDay(),
            ]
        );
    }
}
