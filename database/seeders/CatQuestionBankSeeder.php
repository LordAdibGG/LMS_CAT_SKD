<?php

namespace Database\Seeders;

use App\Enums\QuestionSection;
use App\Models\ExamPackage;
use App\Models\ExamSchedule;
use App\Models\Question;
use App\Models\QuestionCategory;
use App\Models\QuestionOption;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CatQuestionBankSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::query()->where('email', 'admin@abdipraja.id')->firstOrFail();

        // Guard idempoten agar seeder tidak menggandakan 115 soal jika dijalankan ulang
        if (ExamPackage::query()->where('code', 'SKD-FULL-2026')->exists()) {
            return;
        }

        DB::transaction(function () use ($admin): void {
            $categories = $this->seedCategories();

            $twkIds = $this->seedTwkQuestions($admin->id, $categories);
            $tiuIds = $this->seedTiuQuestions($admin->id, $categories);
            $tkpIds = $this->seedTkpQuestions($admin->id, $categories);

            // Paket 1: Standar Full SKD CPNS 115 Soal (35 TWK + 35 TIU + 45 TKP)
            $fullPackage = ExamPackage::query()->create([
                'created_by' => $admin->id,
                'code' => 'SKD-FULL-2026',
                'title' => 'Tryout Nasional SKD CPNS — Paket Standar 115 Soal',
                'description' => 'Simulasi penuh Seleksi Kompetensi Dasar (SKD) CPNS sesuai standar CAT dengan komposisi 35 TWK, 35 TIU, dan 45 TKP.',
                'instructions' => "1. Pastikan koneksi internet dalam keadaan stabil selama pengerjaan.\n2. Total soal adalah 115 butir (35 TWK, 35 TIU, 45 TKP) dengan durasi 100 menit berbasis waktu server (WIB).\n3. TWK & TIU: jawaban benar bernilai 5, salah atau tidak dijawab bernilai 0.\n4. TKP: setiap pilihan jawaban A–E memiliki bobot nilai 1 sampai 5, tidak dijawab bernilai 0.\n5. Jawaban tersimpan otomatis ke server setiap kali Anda memilih opsi atau menandai Ragu-ragu.\n6. Ujian akan berakhir dan terkumpul otomatis apabila waktu habis.",
                'duration_minutes' => 100,
                'twk_count' => 35,
                'tiu_count' => 35,
                'tkp_count' => 45,
                'twk_passing_grade' => 65,
                'tiu_passing_grade' => 80,
                'tkp_passing_grade' => 166,
                'show_result_immediately' => true,
                'show_ranking' => true,
                'show_explanation' => true,
                'randomize_questions' => false,
                'status' => 'published',
            ]);

            $order = 1;
            $pivotFull = [];
            foreach ([...$twkIds, ...$tiuIds, ...$tkpIds] as $questionId) {
                $pivotFull[$questionId] = ['question_order' => $order++];
            }
            $fullPackage->questions()->sync($pivotFull);

            // Paket 2: Simulasi Cepat 15 Soal (5 TWK + 5 TIU + 5 TKP)
            $miniPackage = ExamPackage::query()->create([
                'created_by' => $admin->id,
                'code' => 'SKD-MINI-01',
                'title' => 'Simulasi Cepat CAT SKD — Paket Pemanasan 15 Soal',
                'description' => 'Latihan pemanasan berformat CAT dengan 5 TWK, 5 TIU, dan 5 TKP untuk adaptasi antarmuka dan ritme waktu.',
                'instructions' => "1. Paket ini terdiri dari 15 soal (5 TWK, 5 TIU, 5 TKP) dengan waktu 15 menit.\n2. Passing grade paket pemanasan: TWK 15, TIU 15, TKP 18.\n3. Seluruh jawaban tersimpan otomatis di server.",
                'duration_minutes' => 15,
                'twk_count' => 5,
                'tiu_count' => 5,
                'tkp_count' => 5,
                'twk_passing_grade' => 15,
                'tiu_passing_grade' => 15,
                'tkp_passing_grade' => 18,
                'show_result_immediately' => true,
                'show_ranking' => true,
                'show_explanation' => true,
                'randomize_questions' => false,
                'status' => 'published',
            ]);

            $orderMini = 1;
            $pivotMini = [];
            $miniIds = [
                ...array_slice($twkIds, 0, 5),
                ...array_slice($tiuIds, 0, 5),
                ...array_slice($tkpIds, 0, 5),
            ];
            foreach ($miniIds as $questionId) {
                $pivotMini[$questionId] = ['question_order' => $orderMini++];
            }
            $miniPackage->questions()->sync($pivotMini);

            // Jadwal Ujian CAT Aktif
            ExamSchedule::query()->create([
                'exam_package_id' => $fullPackage->id,
                'created_by' => $admin->id,
                'title' => 'Sesi Tryout Nasional SKD Batch 1 (Terbuka)',
                'description' => 'Sesi simulasi resmi SKD 115 soal terbuka bagi seluruh peserta aktif AbdiPraja.',
                'start_at' => now()->subHour(),
                'end_at' => now()->addDays(14),
                'max_participants' => 500,
                'enrollment_type' => 'open',
                'meet_url' => 'https://meet.google.com/abp-briefing-skd1',
                'status' => 'ongoing',
            ]);

            ExamSchedule::query()->create([
                'exam_package_id' => $miniPackage->id,
                'created_by' => $admin->id,
                'title' => 'Sesi Pemanasan CAT Harian (15 Menit)',
                'description' => 'Sesi latihan singkat untuk mengenal navigasi soal, timer server, dan perhitungan passing grade.',
                'start_at' => now()->subHour(),
                'end_at' => now()->addDays(30),
                'max_participants' => null,
                'enrollment_type' => 'open',
                'status' => 'ongoing',
            ]);
        });
    }

    /**
     * @return array<string, QuestionCategory>
     */
    private function seedCategories(): array
    {
        $defs = [
            ['TWK-PANCASILA', QuestionSection::TWK, 'Pancasila & Ideologi Negara'],
            ['TWK-UUD', QuestionSection::TWK, 'UUD NRI Tahun 1945 & Ketatanegaraan'],
            ['TWK-NKRI', QuestionSection::TWK, 'NKRI, Bela Negara & Pilar Kebangsaan'],
            ['TWK-INTEGRITAS', QuestionSection::TWK, 'Integritas & Etika Kebangsaan'],
            ['TWK-BAHASA', QuestionSection::TWK, 'Bahasa Indonesia Baku & Penalaran Teks'],
            ['TIU-VERBAL', QuestionSection::TIU, 'Kemampuan Verbal (Analogi & Silogisme)'],
            ['TIU-NUMERIK', QuestionSection::TIU, 'Kemampuan Numerik & Aritmetika'],
            ['TIU-LOGIKA', QuestionSection::TIU, 'Penalaran Logis & Analitis'],
            ['TKP-PELAYANAN', QuestionSection::TKP, 'Pelayanan Publik'],
            ['TKP-JEJARING', QuestionSection::TKP, 'Jejaring Kerja & Kolaborasi'],
            ['TKP-SOSBUD', QuestionSection::TKP, 'Sosial Budaya'],
            ['TKP-TIK', QuestionSection::TKP, 'Teknologi Informasi dan Komunikasi'],
            ['TKP-PROF', QuestionSection::TKP, 'Profesionalisme ASN'],
            ['TKP-ANTIRAD', QuestionSection::TKP, 'Anti Radikalisme'],
        ];

        $map = [];
        foreach ($defs as [$code, $section, $name]) {
            $map[$code] = QuestionCategory::query()->updateOrCreate(
                ['code' => $code],
                [
                    'section_type' => $section->value,
                    'name' => $name,
                    'description' => "Subkategori {$section->value}: {$name}.",
                ]
            );
        }

        return $map;
    }

    /**
     * @param  array<string, QuestionCategory>  $categories
     * @return list<int>
     */
    private function seedTwkQuestions(int $adminId, array $categories): array
    {
        $items = [
            [
                'cat' => 'TWK-PANCASILA',
                'text' => 'Seorang kepala desa memfasilitasi musyawarah lintas dusun untuk menentukan lokasi pembangunan embung air agar manfaatnya dirasakan secara merata oleh seluruh petani, meskipun usulan pribadinya tidak terpilih. Tindakan tersebut paling tepat mencerminkan pengamalan Pancasila sila ke-...',
                'options' => ['Pertama', 'Kedua', 'Ketiga', 'Keempat', 'Kelima'],
                'correct' => 3,
                'explanation' => 'Mengutamakan musyawarah untuk mufakat dan menerima keputusan bersama dengan lapang dada merupakan inti pengamalan Sila ke-4 Pancasila.',
            ],
            [
                'cat' => 'TWK-UUD',
                'text' => 'Menurut Pasal 24C ayat (1) UUD NRI Tahun 1945, kewenangan menguji undang-undang terhadap Undang-Undang Dasar merupakan kewenangan dari...',
                'options' => ['Mahkamah Agung', 'Mahkamah Konstitusi', 'Komisi Yudisial', 'Majelis Permusyawaratan Rakyat', 'Dewan Perwakilan Rakyat'],
                'correct' => 1,
                'explanation' => 'Mahkamah Konstitusi berwenang mengadili pada tingkat pertama dan terakhir untuk menguji undang-undang terhadap UUD.',
            ],
            [
                'cat' => 'TWK-NKRI',
                'text' => 'Semboyan Bhinneka Tunggal Ika yang tercantum pada lambang negara Garuda Pancasila berasal dari kitab Sutasoma karangan...',
                'options' => ['Mpu Prapanca', 'Mpu Tantular', 'Mpu Sedah', 'Mpu Panuluh', 'Mpu Gandring'],
                'correct' => 1,
                'explanation' => 'Kakawin Sutasoma ditulis oleh Mpu Tantular pada masa Kerajaan Majapahit.',
            ],
            [
                'cat' => 'TWK-INTEGRITAS',
                'text' => 'Bentuk konkret integritas seorang ASN ketika mengetahui rekan kerjanya memanipulasi laporan perjalanan dinas adalah...',
                'options' => ['Membiarkannya demi menjaga keharmonisan tim', 'Menyebarkannya di media sosial agar viral', 'Menegur secara profesional dan melaporkan melalui mekanisme pengawasan internal yang sah', 'Ikut membuat laporan serupa karena dianggap lumrah', 'Meminta bagian kompensasi agar tidak melapor'],
                'correct' => 2,
                'explanation' => 'Integritas menuntut keberanian bertindak jujur dan menempuh jalur pelaporan resmi (whistleblowing system/inspektorat).',
            ],
            [
                'cat' => 'TWK-BAHASA',
                'text' => 'Manakah penulisan kata baku yang seluruhnya sesuai dengan KBBI dan EYD V?',
                'options' => ['Apotik, aktifitas, analisis', 'Apotek, aktivitas, analisa', 'Apotek, aktivitas, analisis', 'Apotik, aktivitas, analisis', 'Apotek, aktifitas, analisis'],
                'correct' => 2,
                'explanation' => 'Bentuk baku menurut KBBI adalah apotek, aktivitas, dan analisis.',
            ],
            [
                'cat' => 'TWK-UUD',
                'text' => 'Berdasarkan Pasal 1 ayat (2) UUD NRI Tahun 1945 hasil amandemen, kedaulatan berada di tangan rakyat dan dilaksanakan menurut...',
                'options' => ['Ketetapan MPR', 'Undang-Undang Dasar', 'Peraturan Presiden', 'Konvensi Ketatanegaraan', 'Undang-Undang Pemilu'],
                'correct' => 1,
                'explanation' => 'Pasal 1 ayat (2) UUD 1945 amandemen menegaskan kedaulatan berada di tangan rakyat dan dilaksanakan menurut Undang-Undang Dasar.',
            ],
            [
                'cat' => 'TWK-PANCASILA',
                'text' => 'Pancasila sebagai ideologi terbuka memiliki tiga dimensi utama, yaitu dimensi idealisme, dimensi normatif, dan dimensi...',
                'options' => ['Ekonomi', 'Realitas', 'Struktural', 'Pragmatis', 'Tradisional'],
                'correct' => 1,
                'explanation' => 'Menurut Alfian, ideologi terbuka mengandung dimensi idealisme, normatif, dan realitas.',
            ],
            [
                'cat' => 'TWK-NKRI',
                'text' => 'Keikutsertaan warga negara dalam upaya bela negara melalui pengabdian sesuai profesi yang dilakukan seorang guru di daerah 3T mencerminkan implementasi UUD 1945 Pasal...',
                'options' => ['Pasal 27 ayat (3)', 'Pasal 28A', 'Pasal 29 ayat (2)', 'Pasal 33 ayat (1)', 'Pasal 34 ayat (2)'],
                'correct' => 0,
                'explanation' => 'Pasal 27 ayat (3) menyatakan setiap warga negara berhak dan wajib ikut serta dalam upaya pembelaan negara.',
            ],
            [
                'cat' => 'TWK-UUD',
                'text' => 'Dalam memberikan grasi dan rehabilitasi, Presiden wajib memperhatikan pertimbangan dari...',
                'options' => ['Dewan Perwakilan Rakyat', 'Mahkamah Agung', 'Mahkamah Konstitusi', 'Jaksa Agung', 'Komisi Yudisial'],
                'correct' => 1,
                'explanation' => 'Pasal 14 ayat (1) UUD 1945: Presiden memberi grasi dan rehabilitasi dengan memperhatikan pertimbangan Mahkamah Agung.',
            ],
            [
                'cat' => 'TWK-UUD',
                'text' => 'Sedangkan dalam memberikan amnesti dan abolisi, Presiden memperhatikan pertimbangan dari...',
                'options' => ['Mahkamah Agung', 'Dewan Perwakilan Rakyat', 'Majelis Permusyawaratan Rakyat', 'Mahkamah Konstitusi', 'Dewan Perwakilan Daerah'],
                'correct' => 1,
                'explanation' => 'Pasal 14 ayat (2) UUD 1945: Presiden memberi amnesti dan abolisi dengan memperhatikan pertimbangan DPR.',
            ],
            [
                'cat' => 'TWK-NKRI',
                'text' => 'Organisasi pergerakan nasional pertama yang menandai Hari Kebangkitan Nasional pada 20 Mei 1908 adalah...',
                'options' => ['Sarekat Islam', 'Indische Partij', 'Budi Utomo', 'Perhimpunan Indonesia', 'Taman Siswa'],
                'correct' => 2,
                'explanation' => 'Budi Utomo didirikan pada 20 Mei 1908 oleh dr. Sutomo dan para mahasiswa STOVIA.',
            ],
            [
                'cat' => 'TWK-NKRI',
                'text' => 'Sumpah Pemuda yang diikrarkan pada 28 Oktober 1928 merupakan hasil dari...',
                'options' => ['Kongres Pemuda I', 'Kongres Pemuda II', 'Sidang BPUPKI I', 'Sidang PPKI I', 'Konferensi Meja Bundar'],
                'correct' => 1,
                'explanation' => 'Sumpah Pemuda dirumuskan dan diikrarkan pada penutupan Kongres Pemuda II tanggal 28 Oktober 1928 di Batavia.',
            ],
            [
                'cat' => 'TWK-PANCASILA',
                'text' => 'Sidang BPUPKI pertama (29 Mei–1 Juni 1945) secara khusus membahas agenda mengenai...',
                'options' => ['Rancangan UUD dan bentuk pemerintahan', 'Rumusan dasar negara Indonesia merdeka', 'Pembentukan kabinet pertama', 'Pembagian wilayah provinsi', 'Pembentukan Tentara Keamanan Rakyat'],
                'correct' => 1,
                'explanation' => 'Sidang BPUPKI I fokus merumuskan dasar negara (usulan Moh. Yamin, Soepomo, dan Soekarno).',
            ],
            [
                'cat' => 'TWK-UUD',
                'text' => 'Lembaga negara yang bertugas memeriksa pengelolaan dan tanggung jawab keuangan negara secara bebas dan mandiri adalah...',
                'options' => ['BPKP', 'Kementerian Keuangan', 'Badan Pemeriksa Keuangan (BPK)', 'Komisi Pemberantasan Korupsi', 'Otoritas Jasa Keuangan'],
                'correct' => 2,
                'explanation' => 'Pasal 23E ayat (1) UUD 1945 menetapkan BPK sebagai lembaga bebas dan mandiri pemeriksa keuangan negara.',
            ],
            [
                'cat' => 'TWK-INTEGRITAS',
                'text' => 'Menurut UU Tipikor, penerimaan hadiah atau fasilitas oleh pegawai negeri yang berhubungan dengan jabatan dan berlawanan dengan kewajibannya disebut...',
                'options' => ['Retribusi', 'Gratifikasi yang dianggap suap', 'Kompensasi jabatan', 'Tunjangan kinerja', 'Hibah operasional'],
                'correct' => 1,
                'explanation' => 'Pasal 12B UU No. 20 Tahun 2001 mengatur gratifikasi terkait jabatan dan berlawanan kewajiban dianggap suap kecuali dilaporkan ke KPK dalam 30 hari kerja.',
            ],
            [
                'cat' => 'TWK-BAHASA',
                'text' => 'Perhatikan kalimat: "Bagi para peserta yang terlambat tidak diperkenankan memasuki ruang ujian." Perbaikan kalimat efektif yang tepat adalah...',
                'options' => ['Menambahkan kata "maka" sebelum "tidak"', 'Menghilangkan kata "Bagi" di awal kalimat', 'Mengganti "memasuki" menjadi "masuk ke dalam"', 'Mengganti "para peserta" menjadi "seluruh para peserta"', 'Menambahkan tanda koma setelah "terlambat"'],
                'correct' => 1,
                'explanation' => 'Penggunaan preposisi "Bagi" di awal kalimat menghilangkan fungsi subjek; menghapusnya menjadikan "Para peserta yang terlambat" sebagai subjek yang jelas.',
            ],
            [
                'cat' => 'TWK-PANCASILA',
                'text' => 'Menghormati hak beribadah pemeluk agama lain dan tidak memaksakan suatu keyakinan kepada orang lain merupakan perwujudan nilai...',
                'options' => ['Kemanusiaan yang Adil dan Beradab', 'Ketuhanan Yang Maha Esa', 'Persatuan Indonesia', 'Kerakyatan yang Dipimpin Hikmat Kebijaksanaan', 'Keadilan Sosial bagi Seluruh Rakyat Indonesia'],
                'correct' => 1,
                'explanation' => 'Toleransi antarumat beragama dan kebebasan beribadah tanpa paksaan adalah inti Sila ke-1.',
            ],
            [
                'cat' => 'TWK-PANCASILA',
                'text' => 'Menggalang bantuan kemanusiaan untuk korban bencana alam tanpa membedakan suku, agama, atau latar belakang sosial paling tepat mengamalkan sila...',
                'options' => ['Pertama', 'Kedua', 'Ketiga', 'Keempat', 'Kelima'],
                'correct' => 1,
                'explanation' => 'Mengakui persamaan derajat, empati, dan kegiatan kemanusiaan merupakan pengamalan Sila ke-2.',
            ],
            [
                'cat' => 'TWK-NKRI',
                'text' => 'Wawasan Nusantara memandang wilayah Indonesia beserta seluruh isinya sebagai satu kesatuan politik, ekonomi, sosial budaya, serta...',
                'options' => ['Hukum internasional', 'Pertahanan dan keamanan', 'Perdagangan bebas', 'Moneter regional', 'Administrasi lokal'],
                'correct' => 1,
                'explanation' => 'Wawasan Nusantara mencakup empat kesatuan: POLEKSOSBUD dan HANKAM (Pertahanan dan Keamanan).',
            ],
            [
                'cat' => 'TWK-UUD',
                'text' => 'Berdasarkan Pasal 7 UUD NRI Tahun 1945 hasil amandemen, masa jabatan Presiden dan Wakil Presiden adalah lima tahun dan sesudahnya dapat dipilih kembali dalam jabatan yang sama hanya untuk...',
                'options' => ['Dua kali masa jabatan lagi', 'Satu kali masa jabatan saja', 'Tidak terbatas sepanjang dipilih rakyat', 'Tiga kali masa jabatan berturut-turut', 'Satu periode tambahan atas persetujuan MPR'],
                'correct' => 1,
                'explanation' => 'Pasal 7 UUD 1945 membatasi Presiden dan Wakil Presiden maksimal dua periode (5 tahun + dapat dipilih kembali hanya 1 kali masa jabatan).',
            ],
            [
                'cat' => 'TWK-UUD',
                'text' => 'Perekonomian disusun sebagai usaha bersama berdasar atas asas kekeluargaan. Ketentuan tersebut tercantum dalam UUD 1945 Pasal...',
                'options' => ['Pasal 31 ayat (1)', 'Pasal 32 ayat (1)', 'Pasal 33 ayat (1)', 'Pasal 34 ayat (1)', 'Pasal 35'],
                'correct' => 2,
                'explanation' => 'Pasal 33 ayat (1) UUD 1945 memuat prinsip demokrasi ekonomi berasaskan kekeluargaan.',
            ],
            [
                'cat' => 'TWK-NKRI',
                'text' => 'Deklarasi Djuanda tanggal 13 Desember 1957 memiliki arti strategis bagi Indonesia karena...',
                'options' => ['Menetapkan sistem pemerintahan presidensial', 'Menyatakan laut antarpulau Indonesia sebagai bagian tak terpisahkan dari wilayah NKRI (negara kepulauan)', 'Mengakhiri Agresi Militer Belanda II', 'Membentuk Dewan Pertimbangan Agung', 'Menetapkan Jakarta sebagai ibu kota negara'],
                'correct' => 1,
                'explanation' => 'Deklarasi Djuanda menjadi tonggak konsep Negara Kepulauan (Archipelagic State) yang kemudian diakui UNCLOS 1982.',
            ],
            [
                'cat' => 'TWK-INTEGRITAS',
                'text' => 'Dalam UU ASN, asas netralitas mewajibkan setiap pegawai ASN untuk...',
                'options' => ['Menolak seluruh kerja sama dengan instansi daerah', 'Tidak berpihak dari segala bentuk pengaruh manapun dan tidak memihak kepada kepentingan siapa pun termasuk partai politik', 'Tidak menggunakan hak pilih pada pemilihan umum', 'Menghindari keanggotaan organisasi profesi', 'Menjalankan seluruh perintah atasan tanpa memeriksa regulasi'],
                'correct' => 1,
                'explanation' => 'Asas netralitas ASN menjaga profesionalisme pelayanan publik agar bebas dari intervensi politik maupun kepentingan golongan.',
            ],
            [
                'cat' => 'TWK-BAHASA',
                'text' => 'Penggunaan tanda baca koma yang tepat pada kalimat majemuk bertingkat terdapat pada...',
                'options' => ['Peserta ujian wajib hadir tepat waktu, karena sistem akan terkunci otomatis.', 'Karena sistem akan terkunci otomatis, peserta ujian wajib hadir tepat waktu.', 'Peserta ujian yang terlambat, tidak dapat mengikuti sesi pertama.', 'Panitia mengumumkan, bahwa hasil CAT dapat dilihat segera.', 'Meskipun hujan deras namun, peserta tetap datang ke lokasi ujian.'],
                'correct' => 1,
                'explanation' => 'Tanda koma dipakai memisahkan anak kalimat yang mendahului induk kalimatnya.',
            ],
            [
                'cat' => 'TWK-PANCASILA',
                'text' => 'Upaya menjaga keseimbangan antara hak dan kewajiban serta menghindari gaya hidup boros dan pamer kekayaan sebagai pejabat publik merupakan cerminan sila ke-...',
                'options' => ['Satu', 'Dua', 'Tiga', 'Empat', 'Lima'],
                'correct' => 4,
                'explanation' => 'Sila ke-5 (Keadilan Sosial) menekankan kesederhanaan, tidak bergaya hidup mewah, dan keseimbangan hak-kewajiban.',
            ],
            [
                'cat' => 'TWK-UUD',
                'text' => 'Amandemen UUD NRI Tahun 1945 telah dilaksanakan sebanyak empat kali pada kurun waktu...',
                'options' => ['1998–2001', '1999–2002', '2000–2003', '1999–2004', '1997–2000'],
                'correct' => 1,
                'explanation' => 'Amandemen UUD 1945 dilakukan bertahap pada Sidang MPR tahun 1999, 2000, 2001, dan 2002.',
            ],
            [
                'cat' => 'TWK-NKRI',
                'text' => 'Tiga tokoh utama pendiri Indische Partij yang dikenal sebagai Tiga Serangkai adalah...',
                'options' => ['Soekarno, Hatta, Sjahrir', 'Douwes Dekker, Tjipto Mangoenkoesoemo, Suwardi Suryaningrat', 'Sutomo, Wahidin Sudirohusodo, Gunawan', 'H.O.S. Tjokroaminoto, Samanhudi, Agus Salim', 'Mohammad Yamin, Soepomo, Ahmad Subardjo'],
                'correct' => 1,
                'explanation' => 'Tiga Serangkai pendiri Indische Partij (1912) adalah Ernest Douwes Dekker, dr. Tjipto Mangoenkoesoemo, dan Ki Hajar Dewantara (Suwardi Suryaningrat).',
            ],
            [
                'cat' => 'TWK-INTEGRITAS',
                'text' => 'Nilai dasar ASN "Akuntabel" menuntut pegawai untuk melaksanakan tugas dengan jujur, bertanggung jawab, cermat, disiplin, dan...',
                'options' => ['Berintegritas tinggi serta menggunakan kekayaan negara secara efektif dan efisien', 'Menghindari semua bentuk perubahan teknologi', 'Mengutamakan kecepatan meski mengabaikan prosedur hukum', 'Bekerja secara individual tanpa koordinasi', 'Menyimpan seluruh informasi publik secara tertutup'],
                'correct' => 0,
                'explanation' => 'Panduan perilaku Akuntabel dalam BerAKHLAK meliputi tanggung jawab, cermat, disiplin, berintegritas tinggi, dan pemanfaatan BMN secara efisien.',
            ],
            [
                'cat' => 'TWK-BAHASA',
                'text' => 'Kalimat yang menggunakan kata berimbuhan secara tepat adalah...',
                'options' => ['Tim panitia mensosialisasikan jadwal CAT terbaru.', 'Tim panitia menyosialisasikan jadwal CAT terbaru.', 'Pimpinan mempesona para hadirin dengan pidatonya.', 'Instansi itu menterjemahkan dokumen kerja sama.', 'Petugas mengkaji ulang dan merubah jadwal ujian.'],
                'correct' => 1,
                'explanation' => 'Fonem awal /s/ pada kata dasar "sosialisasi" luluh ketika mendapat awalan meN-, sehingga bentuk bakunya adalah "menyosialisasikan".',
            ],
            [
                'cat' => 'TWK-UUD',
                'text' => 'Anggaran Pendapatan dan Belanja Negara (APBN) ditetapkan setiap tahun dengan undang-undang dan dilaksanakan secara terbuka dan bertanggung jawab untuk sebesar-besarnya kemakmuran rakyat. Hal ini diatur pada Pasal...',
                'options' => ['Pasal 23 ayat (1)', 'Pasal 24 ayat (1)', 'Pasal 25A', 'Pasal 26 ayat (1)', 'Pasal 30 ayat (1)'],
                'correct' => 0,
                'explanation' => 'Pasal 23 ayat (1) UUD NRI Tahun 1945 mengatur penetapan dan prinsip pengelolaan APBN.',
            ],
            [
                'cat' => 'TWK-NKRI',
                'text' => 'Dalam sistem pertahanan dan keamanan rakyat semesta (Sishankamrata) menurut Pasal 30 ayat (2) UUD 1945, kekuatan utama pertahanan dan keamanan adalah...',
                'options' => ['Rakyat terlatih dan Linmas', 'TNI dan Kepolisian Negara Republik Indonesia', 'Kementerian Pertahanan dan MPR', 'Satpol PP dan Kejaksaan', 'DPR dan Dewan Ketahanan Nasional'],
                'correct' => 1,
                'explanation' => 'Pasal 30 ayat (2) menetapkan TNI dan Polri sebagai kekuatan utama, sedangkan rakyat sebagai kekuatan pendukung.',
            ],
            [
                'cat' => 'TWK-PANCASILA',
                'text' => 'Mengutamakan penggunaan produk dalam negeri buatan UMKM lokal demi memperkuat kemandirian ekonomi nasional merupakan cerminan semangat...',
                'options' => ['Chauvinisme', 'Nasionalisme konstruktif', 'Etnosentrisme', 'Primordialisme', 'Eksklusivisme'],
                'correct' => 1,
                'explanation' => 'Mencintai dan memajukan produk bangsa sendiri tanpa merendahkan bangsa lain adalah wujud nasionalisme positif/konstruktif.',
            ],
            [
                'cat' => 'TWK-INTEGRITAS',
                'text' => 'Prinsip tata kelola pemerintahan yang baik (Good Governance) yang mewajibkan instansi membuka informasi anggaran dan standar pelayanan kepada masyarakat disebut...',
                'options' => ['Sentralisasi', 'Transparansi', 'Diskresi tertutup', 'Birokratisasi', 'Eksklusivitas'],
                'correct' => 1,
                'explanation' => 'Transparansi menjamin keterbukaan informasi publik agar masyarakat dapat memantau dan mengevaluasi kinerja pemerintah.',
            ],
            [
                'cat' => 'TWK-BAHASA',
                'text' => 'Ide pokok sebuah paragraf deduktif terletak pada bagian...',
                'options' => ['Akhir paragraf', 'Awal paragraf', 'Tengah paragraf', 'Awal dan akhir paragraf sekaligus', 'Tersirat di seluruh kalimat tanpa kalimat utama'],
                'correct' => 1,
                'explanation' => 'Paragraf deduktif menyajikan pernyataan umum/kalimat utama di awal paragraf lalu diikuti kalimat penjelas.',
            ],
            [
                'cat' => 'TWK-UUD',
                'text' => 'Dalam tata urutan peraturan perundang-undangan Indonesia menurut UU No. 12 Tahun 2011 (sebagaimana diubah), peraturan yang berada tepat satu tingkat di bawah Undang-Undang / Perppu adalah...',
                'options' => ['Ketetapan MPR', 'Peraturan Pemerintah', 'Peraturan Presiden', 'Peraturan Daerah Provinsi', 'Peraturan Menteri'],
                'correct' => 1,
                'explanation' => 'Hierarki Pasal 7 ayat (1): UUD 1945 → Tap MPR → UU/Perppu → Peraturan Pemerintah (PP) → Perpres → Perda Provinsi → Perda Kab/Kota.',
            ],
        ];

        return $this->insertScoredQuestions($adminId, QuestionSection::TWK, $items, $categories);
    }

    /**
     * @param  array<string, QuestionCategory>  $categories
     * @return list<int>
     */
    private function seedTiuQuestions(int $adminId, array $categories): array
    {
        $items = [
            [
                'cat' => 'TIU-VERBAL',
                'text' => 'DOKTER : STETOSKOP = ... : ...',
                'options' => ['Guru : Sekolah', 'Arsitek : Jangka', 'Petani : Padi', 'Hakim : Terdakwa', 'Penulis : Penerbit'],
                'correct' => 1,
                'explanation' => 'Hubungan profesi dengan alat kerja khasnya: Dokter menggunakan stetoskop, Arsitek menggunakan jangka.',
            ],
            [
                'cat' => 'TIU-VERBAL',
                'text' => 'Semua pegawai di Divisi A menguasai analisis data. Sebagian peserta pelatihan hari ini adalah pegawai Divisi A. Kesimpulan yang sah adalah...',
                'options' => ['Semua peserta pelatihan hari ini menguasai analisis data.', 'Sebagian peserta pelatihan hari ini menguasai analisis data.', 'Tidak ada peserta pelatihan yang menguasai analisis data.', 'Semua orang yang menguasai analisis data adalah pegawai Divisi A.', 'Sebagian pegawai Divisi A tidak menguasai analisis data.'],
                'correct' => 1,
                'explanation' => 'Premis universal + premis partikular menghasilkan kesimpulan partikular: sebagian peserta pelatihan menguasai analisis data.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Tentukan angka selanjutnya pada deret: 3, 6, 11, 18, 27, ...',
                'options' => ['36', '38', '40', '42', '44'],
                'correct' => 1,
                'explanation' => 'Selisih antar suku adalah +3, +5, +7, +9 (bilangan ganjil berurutan), sehingga berikutnya 27 + 11 = 38.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Sebuah proyek rehabilitasi gedung dapat diselesaikan oleh 12 pekerja dalam waktu 20 hari. Jika proyek harus selesai dalam 15 hari, berapa total pekerja yang dibutuhkan?',
                'options' => ['14 pekerja', '15 pekerja', '16 pekerja', '18 pekerja', '20 pekerja'],
                'correct' => 2,
                'explanation' => 'Perbandingan berbalik nilai: 12 × 20 = x × 15 → 240 / 15 = 16 pekerja.',
            ],
            [
                'cat' => 'TIU-LOGIKA',
                'text' => 'Jika hari ini hujan, maka upacara dilaksanakan di aula. Upacara tidak dilaksanakan di aula. Kesimpulan yang paling tepat adalah...',
                'options' => ['Hari ini hujan deras', 'Hari ini tidak hujan', 'Aula sedang direnovasi', 'Upacara dibatalkan', 'Tidak dapat disimpulkan'],
                'correct' => 1,
                'explanation' => 'Menggunakan Modus Tollens (P → Q, ~Q, maka ~P): Hari ini tidak hujan.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Hasil dari 25% × 480 + 15% × 200 adalah...',
                'options' => ['135', '140', '145', '150', '160'],
                'correct' => 3,
                'explanation' => '25% × 480 = 120 dan 15% × 200 = 30, sehingga 120 + 30 = 150.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Sebuah mobil dinas menempuh jarak 180 km dengan kecepatan rata-rata 60 km/jam. Jika berangkat pukul 07.45 WIB tanpa berhenti, pukul berapa mobil tiba di tujuan?',
                'options' => ['10.15 WIB', '10.30 WIB', '10.45 WIB', '11.00 WIB', '11.15 WIB'],
                'correct' => 2,
                'explanation' => 'Waktu tempuh = 180 / 60 = 3 jam. 07.45 + 3 jam = 10.45 WIB.',
            ],
            [
                'cat' => 'TIU-VERBAL',
                'text' => 'PENA : TINTA = LAMPU : ...',
                'options' => ['Kaca', 'Ruangan', 'Listrik', 'Terang', 'Malam'],
                'correct' => 2,
                'explanation' => 'Pena membutuhkan tinta agar dapat berfungsi, sebagaimana lampu membutuhkan listrik sebagai sumber energi.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Lanjutkan deret berikut: 2, 4, 8, 16, 32, ...',
                'options' => ['48', '56', '60', '64', '72'],
                'correct' => 3,
                'explanation' => 'Deret geometri dengan rasio ×2, sehingga 32 × 2 = 64.',
            ],
            [
                'cat' => 'TIU-LOGIKA',
                'text' => 'Lima peserta (Ani, Budi, Citra, Dodi, Eka) duduk berderet. Budi duduk tepat di sebelah kiri Citra. Dodi duduk di ujung paling kanan. Ani di ujung paling kiri. Jika Eka di antara Citra dan Dodi, siapa yang duduk di posisi ketiga dari kiri?',
                'options' => ['Ani', 'Budi', 'Citra', 'Dodi', 'Eka'],
                'correct' => 2,
                'explanation' => 'Urutan dari kiri ke kanan: Ani (1), Budi (2), Citra (3), Eka (4), Dodi (5). Posisi ketiga adalah Citra.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Harga sebuah buku panduan CPNS adalah Rp120.000. Karena diskon 20%, berapa harga yang harus dibayar peserta?',
                'options' => ['Rp90.000', 'Rp92.000', 'Rp96.000', 'Rp100.000', 'Rp104.000'],
                'correct' => 2,
                'explanation' => 'Diskon = 20% × 120.000 = 24.000. Harga bayar = 120.000 - 24.000 = Rp96.000.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Rata-rata nilai 4 kali tryout adalah 380. Agar rata-rata setelah tryout ke-5 menjadi 400, berapa nilai minimal yang harus diperoleh pada tryout ke-5?',
                'options' => ['440', '460', '470', '480', '490'],
                'correct' => 3,
                'explanation' => 'Total 4 tryout = 4 × 380 = 1.520. Total target 5 tryout = 5 × 400 = 2.000. Nilai ke-5 = 2.000 - 1.520 = 480.',
            ],
            [
                'cat' => 'TIU-VERBAL',
                'text' => 'Semua pelamar yang lulus administrasi memperoleh kartu ujian. Raka tidak memperoleh kartu ujian. Kesimpulan yang valid adalah...',
                'options' => ['Raka lulus administrasi', 'Raka tidak lulus administrasi', 'Raka lupa mencetak kartu ujian', 'Sebagian pelamar tidak lulus administrasi', 'Kartu ujian Raka hilang'],
                'correct' => 1,
                'explanation' => 'Modus Tollens: Lulus → Kartu ujian; Tidak dapat kartu ujian → Tidak lulus administrasi.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Tentukan suku berikutnya: 100, 95, 85, 70, 50, ...',
                'options' => ['20', '25', '30', '35', '40'],
                'correct' => 1,
                'explanation' => 'Pola pengurangan bertingkat: -5, -10, -15, -20, berikutnya -25 → 50 - 25 = 25.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Jika 3x + 7 = 28, maka nilai dari 5x - 4 adalah...',
                'options' => ['27', '29', '31', '33', '35'],
                'correct' => 2,
                'explanation' => '3x = 21 → x = 7. Maka 5(7) - 4 = 35 - 4 = 31.',
            ],
            [
                'cat' => 'TIU-LOGIKA',
                'text' => 'Nilai TWK Farhan lebih tinggi daripada Gilang, tetapi lebih rendah daripada Hana. Nilai Intan lebih tinggi daripada Hana. Siapakah yang memperoleh nilai TWK tertinggi?',
                'options' => ['Farhan', 'Gilang', 'Hana', 'Intan', 'Farhan dan Hana sama'],
                'correct' => 3,
                'explanation' => 'Urutan dari tertinggi: Intan > Hana > Farhan > Gilang. Tertinggi adalah Intan.',
            ],
            [
                'cat' => 'TIU-VERBAL',
                'text' => 'API : PANAS = ES : ...',
                'options' => ['Air', 'Putih', 'Dingin', 'Beku', 'Salju'],
                'correct' => 2,
                'explanation' => 'Sifat suhu khas dari api adalah panas, sedangkan sifat suhu khas dari es adalah dingin.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Perbandingan jumlah pelamar pria dan wanita di suatu formasi adalah 3 : 5. Jika total pelamar adalah 240 orang, berapa jumlah pelamar wanita?',
                'options' => ['90 orang', '120 orang', '140 orang', '150 orang', '160 orang'],
                'correct' => 3,
                'explanation' => 'Jumlah wanita = (5 / (3 + 5)) × 240 = (5/8) × 240 = 150 orang.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Tentukan angka yang tepat: 5, 10, 8, 16, 14, 28, ...',
                'options' => ['24', '26', '30', '32', '56'],
                'correct' => 1,
                'explanation' => 'Pola bergantian ×2 lalu -2: 5×2=10, 10-2=8, 8×2=16, 16-2=14, 14×2=28, 28-2=26.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Sebuah ruangan berbentuk persegi panjang berukuran panjang 12 m dan lebar 8 m. Jika setiap 4 m² dapat menampung 1 meja komputer CAT, maksimal berapa meja yang muat?',
                'options' => ['20 meja', '22 meja', '24 meja', '26 meja', '28 meja'],
                'correct' => 2,
                'explanation' => 'Luas ruangan = 12 × 8 = 96 m². Jumlah meja = 96 / 4 = 24 meja.',
            ],
            [
                'cat' => 'TIU-VERBAL',
                'text' => 'KUMAN : PENYAKIT = API : ...',
                'options' => ['Asap', 'Kebakaran', 'Kayu', 'Korek', 'Kompor'],
                'correct' => 1,
                'explanation' => 'Hubungan sebab-akibat negatif: Kuman menyebabkan penyakit, api menyebabkan kebakaran.',
            ],
            [
                'cat' => 'TIU-LOGIKA',
                'text' => 'Jika seorang peserta lolos SKD, ia berhak mengikuti SKB. Jika mengikuti SKB, ia wajib membawa kartu identitas asli. Kesimpulan yang valid adalah...',
                'options' => ['Peserta yang membawa kartu identitas asli pasti lolos SKD.', 'Jika seorang peserta lolos SKD, ia wajib membawa kartu identitas asli.', 'Semua peserta SKD langsung mengikuti SKB.', 'Peserta yang tidak lolos SKD tetap mengikuti SKB.', 'Kartu identitas tidak diperlukan pada SKB.'],
                'correct' => 1,
                'explanation' => 'Silogisme hipotetis (P → Q dan Q → R menghasilkan P → R).',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Nilai dari (3/4 + 2/5) × 20 adalah...',
                'options' => ['21', '22', '23', '24', '25'],
                'correct' => 2,
                'explanation' => '(3/4)×20 + (2/5)×20 = 15 + 8 = 23.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Sebuah printer mencetak 45 lembar soal dalam 3 menit. Berapa lembar yang dapat dicetak dalam 12 menit dengan kecepatan sama?',
                'options' => ['150 lembar', '165 lembar', '180 lembar', '195 lembar', '210 lembar'],
                'correct' => 2,
                'explanation' => 'Kecepatan = 15 lembar/menit. Dalam 12 menit = 15 × 12 = 180 lembar.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Lanjutkan pola bilangan Fibonacci berikut: 2, 3, 5, 8, 13, 21, ...',
                'options' => ['29', '32', '34', '36', '38'],
                'correct' => 2,
                'explanation' => 'Setiap suku merupakan jumlah dua suku sebelumnya: 13 + 21 = 34.',
            ],
            [
                'cat' => 'TIU-LOGIKA',
                'text' => 'Negasi (ingkaran) dari pernyataan "Semua peserta CAT datang tepat waktu" adalah...',
                'options' => ['Semua peserta CAT datang terlambat', 'Tidak ada peserta CAT yang datang tepat waktu', 'Ada peserta CAT yang tidak datang tepat waktu', 'Sebagian peserta CAT datang tepat waktu', 'Semua peserta tidak mengikuti CAT'],
                'correct' => 2,
                'explanation' => 'Ingkaran dari "Semua P adalah Q" adalah "Ada/beberapa P yang bukan Q".',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Dalam sebuah kotak terdapat 4 kartu merah, 6 kartu biru, dan 10 kartu hijau. Jika diambil 1 kartu secara acak, peluang terambil kartu biru adalah...',
                'options' => ['0,20', '0,25', '0,30', '0,40', '0,50'],
                'correct' => 2,
                'explanation' => 'Total kartu = 20. Peluang biru = 6/20 = 0,30.',
            ],
            [
                'cat' => 'TIU-VERBAL',
                'text' => 'BUKU : PERPUSTAKAAN = LUKISAN : ...',
                'options' => ['Kuas', 'Kanvas', 'Galeri', 'Pelukis', 'Bingkai'],
                'correct' => 2,
                'explanation' => 'Buku dikoleksi dan dipajang di perpustakaan; lukisan dikoleksi dan dipajang di galeri.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Jika a = 4 dan b = 3, maka nilai dari a² + 2ab + b² adalah...',
                'options' => ['36', '42', '49', '56', '64'],
                'correct' => 2,
                'explanation' => 'a² + 2ab + b² = (a + b)² = (4 + 3)² = 7² = 49.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Suatu instansi membeli 8 unit komputer dengan total harga Rp56.000.000. Berapa total harga untuk 11 unit komputer sejenis?',
                'options' => ['Rp72.000.000', 'Rp75.000.000', 'Rp77.000.000', 'Rp79.000.000', 'Rp81.000.000'],
                'correct' => 2,
                'explanation' => 'Harga 1 unit = 56.000.000 / 8 = Rp7.000.000. Untuk 11 unit = 11 × 7.000.000 = Rp77.000.000.',
            ],
            [
                'cat' => 'TIU-LOGIKA',
                'text' => 'Di sebuah loket pelayanan, antrean A dilayani sebelum B. C dilayani setelah B tetapi sebelum D. E dilayani tepat sebelum A. Siapakah yang dilayani paling pertama?',
                'options' => ['A', 'B', 'C', 'D', 'E'],
                'correct' => 4,
                'explanation' => 'Urutan pelayanan: E → A → B → C → D. Paling pertama adalah E.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Tentukan angka selanjutnya pada deret dua larik: 10, 20, 13, 18, 16, 16, 19, ...',
                'options' => ['12', '14', '15', '21', '22'],
                'correct' => 1,
                'explanation' => 'Larik ganjil (+3): 10, 13, 16, 19. Larik genap (-2): 20, 18, 16, 14.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Usia Andi sekarang 24 tahun dan usia adiknya 16 tahun. Berapa tahun lagi perbandingan usia mereka menjadi 4 : 3?',
                'options' => ['4 tahun', '6 tahun', '8 tahun', '10 tahun', '12 tahun'],
                'correct' => 2,
                'explanation' => '(24 + t)/(16 + t) = 4/3 → 72 + 3t = 64 + 4t → t = 8 tahun (32 : 24 = 4 : 3).',
            ],
            [
                'cat' => 'TIU-VERBAL',
                'text' => 'HAKIM : PENGADILAN = ... : ...',
                'options' => ['Nelayan : Ikan', 'Koki : Dapur', 'Supir : Roda', 'Pilot : Tiket', 'Siswa : Nilai'],
                'correct' => 1,
                'explanation' => 'Hubungan profesi dengan tempat kerjanya: Hakim bekerja di pengadilan, Koki bekerja di dapur.',
            ],
            [
                'cat' => 'TIU-NUMERIK',
                'text' => 'Sebuah kelas bimbingan terdiri dari 40 siswa. Sebanyak 28 siswa mengikuti tryout TWK, 25 siswa mengikuti tryout TIU, dan 3 siswa belum mengikuti keduanya. Berapa siswa yang mengikuti keduanya?',
                'options' => ['12 siswa', '14 siswa', '16 siswa', '18 siswa', '20 siswa'],
                'correct' => 2,
                'explanation' => 'Yang mengikuti minimal satu = 40 - 3 = 37. Irisan = (28 + 25) - 37 = 53 - 37 = 16 siswa.',
            ],
        ];

        return $this->insertScoredQuestions($adminId, QuestionSection::TIU, $items, $categories);
    }

    /**
     * @param  array<string, QuestionCategory>  $categories
     * @return list<int>
     */
    private function seedTkpQuestions(int $adminId, array $categories): array
    {
        $tkpScenarios = [
            // 1-8 Pelayanan Publik
            [
                'cat' => 'TKP-PELAYANAN',
                'text' => 'Menjelang jam istirahat siang, seorang warga lansia datang ke loket pelayanan dengan berkas yang kurang satu lampiran fotokopi dan tampak kebingungan. Sikap Anda adalah...',
                'weighted' => [
                    [5, 'Menyapa dengan ramah, membantu menjelaskan kekurangan berkas secara perlahan, dan mengarahkan tempat fotokopi terdekat sambil memastikan antreannya tetap terlayani.'],
                    [4, 'Menjelaskan kekurangan berkas dengan sopan dan memintanya kembali setelah melengkapi dokumen.'],
                    [3, 'Memberikan daftar persyaratan tercetak agar ia dapat membacanya sendiri.'],
                    [2, 'Memintanya datang kembali besok pagi karena jam istirahat hampir tiba.'],
                    [1, 'Mengabaikannya dan segera menutup loket sebelum jam istirahat dimulai.'],
                ],
                'explanation' => 'Pelayanan publik prima (skor 5) ditunjukkan melalui sikap proaktif, empatik, ramah, dan solutif bagi kelompok rentan/lansia.',
            ],
            [
                'cat' => 'TKP-PELAYANAN',
                'text' => 'Sistem antrean daring di unit pelayanan Anda mengalami gangguan selama 15 menit sehingga warga mulai mengeluh di ruang tunggu. Tindakan pertama Anda adalah...',
                'weighted' => [
                    [5, 'Segera menginformasikan kendala secara transparan, memohon maaf, berkoordinasi dengan tim IT, dan menyiapkan pencatatan antrean manual sementara agar layanan tetap berjalan.'],
                    [4, 'Menjelaskan kepada warga bahwa sistem sedang gangguan dan meminta mereka menunggu tim IT selesai memperbaiki.'],
                    [3, 'Menghubungi tim IT dan menunggu di balik meja hingga sistem kembali normal.'],
                    [2, 'Meminta warga pulang terlebih dahulu dan mendaftar ulang esok hari.'],
                    [1, 'Menyalahkan penyedia jaringan di depan warga agar mereka tidak memarahi petugas.'],
                ],
                'explanation' => 'Komunikasi proaktif disertai solusi darurat menjaga kontinuitas layanan publik dan meredam ketegangan.',
            ],
            [
                'cat' => 'TKP-PELAYANAN',
                'text' => 'Seorang kenalan dekat meminta Anda mempercepat pengurusan izinnya dengan melewati antrean warga lain yang sudah menunggu sejak pagi. Sikap Anda...',
                'weighted' => [
                    [5, 'Menolak dengan sopan namun tegas, menjelaskan bahwa seluruh pemohon berhak atas pelayanan yang adil sesuai urutan antrean, lalu membantunya memahami prosedur standar.'],
                    [4, 'Menolak permintaannya karena takut melanggar aturan antrean kantor.'],
                    [3, 'Menyarankannya mendaftar melalui jalur daring untuk kunjungan berikutnya tanpa menegurnya.'],
                    [2, 'Memintanya menunggu di ruang lain agar bisa dibantu diam-diam saat loket sepi.'],
                    [1, 'Langsung memproses berkasnya lebih dulu demi menjaga hubungan pertemanan.'],
                ],
                'explanation' => 'Pelayanan non-diskriminatif dan berintegritas adalah pilar utama pelayanan publik ASN.',
            ],
            [
                'cat' => 'TKP-PELAYANAN',
                'text' => 'Warga memberikan keluhan keras di media sosial mengenai lambatnya penerbitan dokumen di instansi Anda. Sebagai staf humas dan layanan, Anda akan...',
                'weighted' => [
                    [5, 'Merespons dengan tenang dan sopan, menelusuri nomor berkas warga tersebut secara internal, memberikan kepastian tindak lanjut, serta menjadikannya bahan evaluasi SOP.'],
                    [4, 'Membalas komentar dengan permintaan maaf dan nomor kontak pengaduan resmi instansi.'],
                    [3, 'Melaporkan unggahan tersebut kepada atasan dan menunggu instruksi tanpa menelusuri berkas.'],
                    [2, 'Membela kinerja instansi di kolom komentar bahwa warga sering kurang teliti melengkapi berkas.'],
                    [1, 'Menghapus komentar warga agar citra instansi terlihat tetap baik.'],
                ],
                'explanation' => 'Respons solutif, berbasis fakta, dan berorientasi perbaikan berkelanjutan memperoleh bobot maksimal.',
            ],
            [
                'cat' => 'TKP-PELAYANAN',
                'text' => 'Seorang penyandang disabilitas tunanetra datang mengurus surat keterangan di kantor Anda. Langkah pelayanan terbaik adalah...',
                'weighted' => [
                    [5, 'Menyambut hangat, menawarkan pendampingan mengisi formulir sesuai keinginannya, membacakan ulang isian untuk konfirmasi, dan memprioritaskan akses layanan ramah disabilitas.'],
                    [4, 'Membantu mengarahkannya ke loket prioritas dan menjelaskan persyaratan secara lisan.'],
                    [3, 'Meminta petugas keamanan mendampinginya di ruang tunggu.'],
                    [2, 'Menanyakan mengapa ia datang sendiri tanpa pendamping keluarga.'],
                    [1, 'Memintanya mengantre seperti biasa karena seluruh pemohon dianggap sama.'],
                ],
                'explanation' => 'Pelayanan inklusif dan akomodatif bagi penyandang disabilitas merupakan kewajiban pelayanan publik.',
            ],
            [
                'cat' => 'TKP-PELAYANAN',
                'text' => 'Anda melihat tumpukan formulir permohonan tidak tertata di meja informasi sehingga pemohon kesulitan memilih formulir yang tepat. Anda akan...',
                'weighted' => [
                    [5, 'Merapikan formulir tersebut, memberi label penanda yang jelas per jenis layanan, dan mengusulkan panduan alur ringkas di dekat meja informasi.'],
                    [4, 'Merapikan tumpukan formulir sesuai jenisnya agar mudah diambil pemohon.'],
                    [3, 'Memberi tahu petugas piket meja informasi agar segera merapikannya.'],
                    [2, 'Membiarkannya karena bukan tugas pokok unit Anda.'],
                    [1, 'Menyingkirkan formulir tersebut ke dalam laci agar meja tampak kosong.'],
                ],
                'explanation' => 'Inisiatif meningkatkan kemudahan akses layanan publik mencerminkan orientasi pelayanan tinggi.',
            ],
            [
                'cat' => 'TKP-PELAYANAN',
                'text' => 'Seorang pemohon salah memahami persyaratan sehingga marah di depan loket. Cara komunikasi yang paling tepat adalah...',
                'weighted' => [
                    [5, 'Mendengarkan keluhannya dengan empati tanpa memotong, meredakan emosi dengan nada tenang, lalu menjelaskan dasar aturan secara jelas beserta opsi solusi yang tersedia.'],
                    [4, 'Menjelaskan aturan yang benar dengan sopan setelah ia selesai berbicara.'],
                    [3, 'Menunjukkan papan pengumuman persyaratan agar ia membacanya sendiri.'],
                    [2, 'Membalas dengan suara tinggi agar ia memahami bahwa kesalahannya sendiri.'],
                    [1, 'Memintanya segera meninggalkan loket karena mengganggu kenyamanan petugas.'],
                ],
                'explanation' => 'Pengendalian diri, empati, dan kejelasan solusi menjadi kunci penanganan komplain publik.',
            ],
            [
                'cat' => 'TKP-PELAYANAN',
                'text' => 'Setelah layanan selesai, seorang pemohon menyelipkan amplop berisi uang sebagai "tanda terima kasih". Tindakan Anda adalah...',
                'weighted' => [
                    [5, 'Mengembalikan amplop secara santun, mengucapkan terima kasih atas apresiasinya, dan menegaskan bahwa seluruh layanan ASN gratis serta merupakan kewajiban negara.'],
                    [4, 'Menolak amplop tersebut dengan tegas karena dilarang oleh peraturan kantor.'],
                    [3, 'Memintanya memasukkan uang tersebut ke kotak amal masjid terdekat saja.'],
                    [2, 'Menerimanya demi tidak menyinggung perasaan pemohon lalu membaginya ke rekan kerja.'],
                    [1, 'Menerimanya secara diam-diam karena merasa sudah bekerja keras.'],
                ],
                'explanation' => 'Menolak gratifikasi secara santun sekaligus mengedukasi masyarakat memperkuat budaya pelayanan bersih.',
            ],

            // 9-16 Jejaring Kerja
            [
                'cat' => 'TKP-JEJARING',
                'text' => 'Anda ditunjuk memimpin rapat koordinasi lintas bidang untuk program percepatan digitalisasi arsip, namun dua bidang berbeda pendapat soal jadwal migrasi. Langkah Anda...',
                'weighted' => [
                    [5, 'Memfasilitasi diskusi terbuka berbasis data beban kerja masing-masing bidang untuk menyusun jadwal bertahap yang disepakati bersama.'],
                    [4, 'Mendengarkan pendapat kedua bidang lalu menawarkan jalan tengah jadwal kompromi.'],
                    [3, 'Meminta masing-masing bidang mengirimkan usulan tertulis untuk diputuskan pimpinan.'],
                    [2, 'Menetapkan jadwal sepihak agar rapat cepat selesai.'],
                    [1, 'Menunda rapat tanpa batas waktu sampai kedua bidang berdamai sendiri.'],
                ],
                'explanation' => 'Kolaborasi lintas unit dibangun melalui fasilitasi berbasis data dan kesepakatan bersama.',
            ],
            [
                'cat' => 'TKP-JEJARING',
                'text' => 'Rekan satu tim Anda mengalami kesulitan menyelesaikan bagian analisis datanya menjelang tenggat, sementara bagian Anda sudah selesai lebih awal. Anda akan...',
                'weighted' => [
                    [5, 'Menawarkan bantuan secara aktif, berbagi metode pengolahan data yang lebih cepat, dan memastikan target tim tercapai tepat waktu tanpa mengambil alih kreditnya.'],
                    [4, 'Membantu menyelesaikan sebagian pekerjaannya jika ia meminta.'],
                    [3, 'Memberikan tautan tutorial pengolahan data agar ia mempelajarinya sendiri.'],
                    [2, 'Melaporkan kepada atasan bahwa rekan tersebut bekerja terlalu lambat.'],
                    [1, 'Membiarkannya karena bagian tugas Anda sendiri sudah beres.'],
                ],
                'explanation' => 'Sinergi tim yang sehat mengutamakan keberhasilan kolektif dan transfer pengetahuan.',
            ],
            [
                'cat' => 'TKP-JEJARING',
                'text' => 'Anda baru saja dimutasi ke unit kerja baru yang memiliki ritme dan kebiasaan komunikasi berbeda dari unit lama. Cara terbaik membangun jejaring kerja adalah...',
                'weighted' => [
                    [5, 'Proaktif memperkenalkan diri, mempelajari budaya kerja dan alur tugas unit baru, serta menjalin komunikasi hangat dengan seluruh rekan lintas jabatan.'],
                    [4, 'Berkenalan dengan rekan satu ruangan dan mengikuti arahan atasan langsung.'],
                    [3, 'Menunggu rekan lain mengajak berbicara terlebih dahulu agar tidak terkesan terlalu agresif.'],
                    [2, 'Hanya berkomunikasi dengan rekan dari unit lama saat jam istirahat.'],
                    [1, 'Membanding-bandingkan unit baru dengan unit lama yang menurut Anda lebih baik.'],
                ],
                'explanation' => 'Proaktif beradaptasi dan membuka relasi lintas peran mempercepat efektivitas jejaring kerja.',
            ],
            [
                'cat' => 'TKP-JEJARING',
                'text' => 'Dalam sebuah forum koordinasi dengan instansi daerah, peserta dari dinas lain memberikan kritik tajam terhadap rancangan sistem yang Anda susun. Sikap Anda...',
                'weighted' => [
                    [5, 'Menerima kritik dengan terbuka, mencatat poin teknis yang relevan, berterima kasih atas perspektif lapangan mereka, dan mengajak kolaborasi penyempurnaan.'],
                    [4, 'Mendengarkan masukannya dengan sopan dan berjanji akan meninjau kembali rancangan.'],
                    [3, 'Menjelaskan alasan rancangan Anda tanpa menanggapi kritiknya lebih jauh.'],
                    [2, 'Memotong pembicaraannya karena merasa ia tidak memahami kompleksitas sistem pusat.'],
                    [1, 'Mengabaikan kritiknya dan tetap menjalankan rancangan awal tanpa perubahan.'],
                ],
                'explanation' => 'Keterbukaan terhadap umpan balik mitra memperkuat kualitas kolaborasi antarinstansi.',
            ],
            [
                'cat' => 'TKP-JEJARING',
                'text' => 'Atasan menugaskan Anda bekerja sama dengan rekan yang sebelumnya pernah berbeda pandangan dengan Anda. Sikap profesional Anda adalah...',
                'weighted' => [
                    [5, 'Mengesampingkan perbedaan masa lalu, menyepakati pembagian peran yang objektif sejak awal, dan menjaga komunikasi profesional demi keberhasilan tugas.'],
                    [4, 'Bekerja sama sebatas urusan formal pekerjaan agar tidak memicu konflik baru.'],
                    [3, 'Mengerjakan bagian masing-masing secara terpisah lalu menggabungkannya di akhir.'],
                    [2, 'Meminta atasan mengganti rekan tim karena khawatir tidak cocok.'],
                    [1, 'Menolak penugasan tersebut secara halus.'],
                ],
                'explanation' => 'Kedewasaan profesional dalam jejaring kerja ditandai oleh kemampuan kolaborasi lintas perbedaan pribadi.',
            ],
            [
                'cat' => 'TKP-JEJARING',
                'text' => 'Anda diminta mewakili unit dalam lokakarya nasional antar-kementerian. Selain menyimak materi, apa yang sebaiknya Anda lakukan?',
                'weighted' => [
                    [5, 'Berpartisipasi aktif dalam diskusi, bertukar kontak dan praktik baik dengan perwakilan instansi lain, lalu membagikan rangkuman manfaatnya ke tim di kantor.'],
                    [4, 'Mencatat materi penting dengan lengkap untuk dilaporkan kepada atasan.'],
                    [3, 'Mengikuti sesi hingga selesai dan mengambil sertifikat kehadiran.'],
                    [2, 'Hanya duduk bersama rekan yang sudah dikenal sebelumnya.'],
                    [1, 'Meninggalkan acara lebih awal setelah mengisi daftar hadir.'],
                ],
                'explanation' => 'Memanfaatkan forum untuk memperluas jejaring kelembagaan dan menyebarkan pengetahuan bernilai paling tinggi.',
            ],
            [
                'cat' => 'TKP-JEJARING',
                'text' => 'Terjadi miskomunikasi antaranggota tim sehingga dua orang mengerjakan laporan yang sama secara ganda. Langkah Anda sebagai koordinator adalah...',
                'weighted' => [
                    [5, 'Mengajak kedua rekan berdiskusi tenang, menggabungkan bagian terbaik dari kedua draf, lalu membuat matriks pembagian tugas transparan agar tidak terulang.'],
                    [4, 'Memilih salah satu laporan yang paling lengkap dan meminta yang lain beralih ke tugas berikutnya.'],
                    [3, 'Meminta maaf atas miskomunikasi tanpa mengubah cara koordinasi tim.'],
                    [2, 'Menyalahkan anggota yang dianggap tidak membaca pesan grup dengan teliti.'],
                    [1, 'Membiarkan mereka menyelesaikan konflik sendiri.'],
                ],
                'explanation' => 'Menghargai usaha tim sekaligus memperbaiki sistem koordinasi adalah kepemimpinan kolaboratif terbaik.',
            ],
            [
                'cat' => 'TKP-JEJARING',
                'text' => 'Saat tim Anda meraih penghargaan kinerja terbaik, rekan-rekan memuji peran Anda sebagai inisiator utama. Respons Anda adalah...',
                'weighted' => [
                    [5, 'Mengapresiasi kontribusi spesifik setiap anggota tim dan menekankan bahwa capaian tersebut merupakan hasil kolaborasi bersama serta dukungan mitra terkait.'],
                    [4, 'Mengucapkan terima kasih dan menyebut bahwa tim memang bekerja kompak.'],
                    [3, 'Tersenyum merendah tanpa berkomentar banyak.'],
                    [2, 'Menjelaskan betapa beratnya ide awal yang Anda rancang seorang diri.'],
                    [1, 'Merasa penghargaan tersebut memang layak sepenuhnya atas kerja keras Anda sendiri.'],
                ],
                'explanation' => 'Pengakuan atas kontribusi kolektif memperkuat kepercayaan dan kohesi jejaring kerja.',
            ],

            // 17-24 Sosial Budaya
            [
                'cat' => 'TKP-SOSBUD',
                'text' => 'Anda ditugaskan selama enam bulan di daerah terpencil dengan adat istiadat dan bahasa daerah yang sangat berbeda dari asal Anda. Langkah adaptasi terbaik adalah...',
                'weighted' => [
                    [5, 'Mempelajari tata krama dan kearifan lokal setempat, menghormati adat masyarakat, serta berkomunikasi dengan rendah hati sambil tetap menjalankan tugas ASN profesional.'],
                    [4, 'Menghormati adat istiadat warga setempat dan menjaga sikap sopan saat berinteraksi.'],
                    [3, 'Berinteraksi secukupnya dalam urusan dinas dan lebih banyak menghabiskan waktu di mes.'],
                    [2, 'Meminta warga menyesuaikan diri dengan gaya komunikasi perkotaan agar pekerjaan cepat.'],
                    [1, 'Mengajukan permohonan pindah tugas sebelum masa penugasan dimulai.'],
                ],
                'explanation' => 'Kepekaan dan adaptasi aktif terhadap keragaman budaya lokal adalah inti kompetensi sosial budaya ASN.',
            ],
            [
                'cat' => 'TKP-SOSBUD',
                'text' => 'Di lingkungan kantor yang majemuk, terdapat rekan kerja yang melontarkan candaan bernada stereotip terhadap suku rekan lainnya. Tindakan Anda...',
                'weighted' => [
                    [5, 'Mengingatkan secara bijak dan santun bahwa candaan berbasis stereotip suku dapat melukai perasaan serta tidak sesuai nilai kebhinekaan, lalu mengarahkan suasana kembali akrab.'],
                    [4, 'Menegurnya secara pribadi seusai percakapan agar tidak mengulangi candaan tersebut.'],
                    [3, 'Tidak ikut tertawa dan mengalihkan topik pembicaraan ke pekerjaan.'],
                    [2, 'Diam saja karena menganggap itu sekadar gurauan biasa antarrekan.'],
                    [1, 'Ikut menimpali candaan tersebut agar suasana tetap cair.'],
                ],
                'explanation' => 'Menjaga ruang kerja inklusif dengan teguran persuasif dan beradab bernilai maksimal.',
            ],
            [
                'cat' => 'TKP-SOSBUD',
                'text' => 'Rapat penting tim dijadwalkan bertepatan dengan waktu ibadah utama sebagian anggota tim yang berbeda agama. Sebagai penyelenggara rapat, Anda...',
                'weighted' => [
                    [5, 'Menyesuaikan jadwal rapat atau menyediakan jeda waktu yang cukup agar seluruh anggota tim dapat menunaikan ibadah dengan tenang tanpa menghambat agenda kerja.'],
                    [4, 'Memberikan izin kepada anggota terkait untuk meninggalkan rapat sementara saat waktu ibadah.'],
                    [3, 'Menanyakan kepada peserta apakah mereka keberatan jika rapat tetap berjalan.'],
                    [2, 'Tetap menjalankan rapat tanpa jeda karena agenda dinilai mendesak.'],
                    [1, 'Tidak mengundang anggota yang sedang memiliki jadwal ibadah tersebut.'],
                ],
                'explanation' => 'Akomodasi jadwal yang menghormati hak beribadah seluruh rekan mencerminkan toleransi nyata.',
            ],
            [
                'cat' => 'TKP-SOSBUD',
                'text' => 'Warga di desa binaan Anda awalnya menolak program digitalisasi posyandu karena terbiasa pencatatan manual dan khawatir rumit. Pendekatan Anda...',
                'weighted' => [
                    [5, 'Mendekati tokoh masyarakat dan kader setempat dengan bahasa sederhana, mendengarkan kekhawatiran mereka, lalu mendampingi praktik langsung secara bertahap.'],
                    [4, 'Mengadakan sosialisasi ulang mengenai manfaat program digitalisasi bagi warga desa.'],
                    [3, 'Memberikan buku panduan bergambar agar kader dapat belajar mandiri.'],
                    [2, 'Mewajibkan penggunaan aplikasi dengan ancaman penundaan insentif kader.'],
                    [1, 'Melaporkan bahwa desa tersebut belum siap dan mengalihkan program ke tempat lain.'],
                ],
                'explanation' => 'Pendekatan partisipatif yang melibatkan tokoh lokal dan empati kultural paling efektif diterima masyarakat.',
            ],
            [
                'cat' => 'TKP-SOSBUD',
                'text' => 'Pada perayaan hari besar keagamaan di lingkungan kerja, panitia mengajak seluruh pegawai lintas keyakinan berpartisipasi pada sesi bakti sosial. Sikap Anda...',
                'weighted' => [
                    [5, 'Berpartisipasi aktif membantu kegiatan bakti sosial sebagai wujud solidaritas kemanusiaan dan kerukunan antarpegawai tanpa mengorbankan keyakinan pribadi.'],
                    [4, 'Turut menyumbang dana atau logistik untuk kegiatan bakti sosial tersebut.'],
                    [3, 'Menghadiri pembukaan acara sebentar sebagai bentuk penghormatan formal.'],
                    [2, 'Tidak ikut serta karena merasa acara tersebut milik kelompok tertentu saja.'],
                    [1, 'Menolak gagasan bakti sosial lintas agama di lingkungan kantor.'],
                ],
                'explanation' => 'Kerja sama sosial kemanusiaan lintas latar belakang memperkuat persatuan dan keharmonisan.',
            ],
            [
                'cat' => 'TKP-SOSBUD',
                'text' => 'Tim Anda terdiri dari pegawai senior lintas generasi dan pegawai muda CPNS baru sehingga sering terjadi perbedaan gaya kerja. Peran Anda...',
                'weighted' => [
                    [5, 'Menjembatani komunikasi kedua generasi dengan memadukan pengalaman bijak pegawai senior dan kecakapan teknologi pegawai muda demi produktivitas bersama.'],
                    [4, 'Menghormati gaya kerja masing-masing selama hasil pekerjaan tetap sesuai target.'],
                    [3, 'Mengikuti arahan pegawai senior sepenuhnya agar tidak menimbulkan gesekan.'],
                    [2, 'Membentuk kelompok kerja terpisah antara pegawai muda dan pegawai senior.'],
                    [1, 'Mengkritik pegawai senior yang lambat beradaptasi di depan tim.'],
                ],
                'explanation' => 'Menghargai keberagaman generasi dan menyinergikan keunggulan masing-masing mencerminkan kematangan sosial.',
            ],
            [
                'cat' => 'TKP-SOSBUD',
                'text' => 'Saat melaksanakan survei lapangan, Anda disuguhi makanan tradisional setempat yang rasanya kurang akrab bagi Anda. Sikap sopan Anda...',
                'weighted' => [
                    [5, 'Menerima dengan ramah, mencicipinya sebagai wujud penghargaan atas keramahan tuan rumah, dan mengucapkan terima kasih dengan tulus.'],
                    [4, 'Mengucapkan terima kasih dan mencicipi sedikit saja sambil tetap tersenyum.'],
                    [3, 'Menolak secara halus dengan alasan masih kenyang.'],
                    [2, 'Membiarkan suguhan tidak tersentuh tanpa memberi komentar.'],
                    [1, 'Mengatakan secara langsung bahwa Anda tidak menyukai aroma makanan daerah tersebut.'],
                ],
                'explanation' => 'Menghargai keramahan lokal membangun kepercayaan dan hubungan harmonis dengan masyarakat.',
            ],
            [
                'cat' => 'TKP-SOSBUD',
                'text' => 'Anda melihat dua rekan kerja berdebat panas mengenai perbedaan tradisi daerah masing-masing saat istirahat siang. Anda akan...',
                'weighted' => [
                    [5, 'Menengahi dengan tenang, mengajak keduanya melihat kekayaan budaya Nusantara yang saling melengkapi, dan mengembalikan suasana kerja yang harmonis.'],
                    [4, 'Mengingatkan keduanya agar tidak berdebat keras di ruang kerja.'],
                    [3, 'Mengalihkan pembicaraan mereka ke topik pekerjaan siang itu.'],
                    [2, 'Memilih pergi meninggalkan ruangan agar tidak ikut terlibat.'],
                    [1, 'Memihak salah satu rekan yang budayanya lebih dekat dengan Anda.'],
                ],
                'explanation' => 'Peran aktif sebagai perekat persatuan bangsa merupakan fungsi vital ASN.',
            ],

            // 25-32 Teknologi Informasi & Komunikasi (TIK)
            [
                'cat' => 'TKP-TIK',
                'text' => 'Instansi Anda meluncurkan aplikasi tata naskah dinas elektronik baru untuk menggantikan surat kertas, tetapi banyak pegawai merasa canggung menggunakannya. Sikap Anda...',
                'weighted' => [
                    [5, 'Segera mempelajari seluruh fitur aplikasi melalui panduan resmi, menerapkannya secara konsisten, dan membantu rekan yang masih mengalami kendala teknis.'],
                    [4, 'Mempelajari aplikasi tersebut agar pekerjaan pribadi segera beralih ke sistem baru.'],
                    [3, 'Menunggu jadwal pelatihan tatap muka dari kantor sebelum mulai mencobanya.'],
                    [2, 'Tetap menggunakan surat kertas selama pimpinan belum memberikan sanksi.'],
                    [1, 'Mengeluhkan bahwa sistem baru hanya menambah beban kerja pegawai.'],
                ],
                'explanation' => 'Adaptif terhadap transformasi digital sekaligus berbagi kemampuan TIK bernilai 5.',
            ],
            [
                'cat' => 'TKP-TIK',
                'text' => 'Anda menerima surel berlogo instansi yang meminta Anda mengklik tautan dan memasukkan kata sandi akun kepegawaian dalam waktu 1 jam agar akun tidak diblokir. Tindakan Anda...',
                'weighted' => [
                    [5, 'Tidak mengklik tautan tersebut, memeriksa keaslian alamat pengirim, melaporkannya sebagai indikasi phishing ke tim keamanan siber/IT, dan mengingatkan rekan kerja agar waspada.'],
                    [4, 'Langsung menghapus surel tersebut karena curiga sebagai penipuan phishing.'],
                    [3, 'Membiarkannya di kotak masuk tanpa melakukan tindakan apa pun.'],
                    [2, 'Meneruskan surel tersebut ke grup kantor tanpa peringatan untuk menanyakan kebenarannya.'],
                    [1, 'Segera mengklik tautan dan memasukkan kata sandi karena takut akun terblokir.'],
                ],
                'explanation' => 'Literasi keamanan siber meliputi verifikasi, pelaporan insiden ke tim IT, dan perlindungan kolektif.',
            ],
            [
                'cat' => 'TKP-TIK',
                'text' => 'Data rekapitulasi kependudukan bersifat rahasia perlu dikirimkan ke kantor pusat. Cara pengiriman digital yang paling tepat adalah...',
                'weighted' => [
                    [5, 'Menggunakan portal resmi instansi yang terenkripsi atau dokumen terproteksi kata sandi yang dikirim melalui kanal terpisah sesuai standar keamanan informasi.'],
                    [4, 'Mengirimkannya melalui email dinas resmi instansi dengan lampiran terkompresi.'],
                    [3, 'Mengunggahnya ke folder Google Drive pribadi yang tautannya dibatasi.'],
                    [2, 'Mengirimkannya langsung melalui grup pesan instan agar lebih cepat diterima.'],
                    [1, 'Mengunggahnya ke tautan publik terbuka agar siapa saja di kantor pusat mudah mengunduh.'],
                ],
                'explanation' => 'Perlindungan data sensitif melalui kanal resmi terenkripsi wajib dijunjung tinggi oleh ASN.',
            ],
            [
                'cat' => 'TKP-TIK',
                'text' => 'Anda melihat tugas rekap laporan mingguan di tim memakan waktu 4 jam secara manual karena dilakukan salin-tempel berulang. Inisiatif TIK yang paling tepat adalah...',
                'weighted' => [
                    [5, 'Merancang templat otomatisasi formula/validasi spreadsheet, mengujinya agar bebas kesalahan, lalu mengusulkannya kepada atasan untuk dipakai bersama tim.'],
                    [4, 'Membuat rumus cepat untuk mempercepat bagian pekerjaan Anda sendiri.'],
                    [3, 'Mencari aplikasi berbayar di internet tanpa berkonsultasi dengan tim IT.'],
                    [2, 'Tetap mengerjakannya secara manual karena sudah terbiasa sejak dulu.'],
                    [1, 'Mengurangi sebagian kolom laporan agar pengerjaan selesai lebih cepat.'],
                ],
                'explanation' => 'Pemanfaatan teknologi untuk efisiensi terukur dan dapat direplikasi tim menunjukkan inovasi adaptif.',
            ],
            [
                'cat' => 'TKP-TIK',
                'text' => 'Rapat daring melalui Google Meet mengalami gangguan audio pada perangkat Anda tepat sebelum giliran presentasi. Langkah cepat Anda...',
                'weighted' => [
                    [5, 'Segera menginformasikan lewat kolom chat, beralih ke perangkat cadangan atau koneksi alternatif yang telah disiapkan, dan meminta izin moderator agar presentasi tetap lancar.'],
                    [4, 'Meminta moderator menggeser giliran Anda beberapa menit sambil memperbaiki audio.'],
                    [3, 'Meminta rekan setim membacakan seluruh salindia presentasi Anda.'],
                    [2, 'Langsung keluar dari ruang rapat tanpa memberi kabar karena panik.'],
                    [1, 'Tetap berbicara meski tahu peserta lain tidak dapat mendengar suara Anda.'],
                ],
                'explanation' => 'Kesiapan teknis cadangan dan komunikasi cepat mencerminkan penguasaan kerja digital.',
            ],
            [
                'cat' => 'TKP-TIK',
                'text' => 'Di grup WhatsApp alumni beredar pesan berantai mengenai perubahan aturan CPNS yang belum jelas sumbernya. Sikap literasi digital Anda...',
                'weighted' => [
                    [5, 'Memverifikasi informasi melalui kanal resmi BKN/KemenPANRB terlebih dahulu, lalu membagikan klarifikasi beserta tautan resminya agar anggota grup tidak terkecoh hoaks.'],
                    [4, 'Tidak meneruskan pesan tersebut sebelum ada pengumuman resmi dari instansi berwenang.'],
                    [3, 'Menanyakan di grup apakah informasi tersebut benar atau hoaks.'],
                    [2, 'Membagikannya ke rekan dekat dengan tambahan catatan "belum pasti benar".'],
                    [1, 'Langsung meneruskannya ke semua grup agar menjadi orang pertama yang memberi kabar.'],
                ],
                'explanation' => 'Verifikasi sumber resmi dan edukasi anti-hoaks mencerminkan kecakapan komunikasi digital ASN.',
            ],
            [
                'cat' => 'TKP-TIK',
                'text' => 'Komputer kantor Anda terhubung ke sistem database pelayanan, dan Anda harus meninggalkan meja selama 10 menit untuk mengambil berkas. Kebiasaan keamanan TIK yang tepat adalah...',
                'weighted' => [
                    [5, 'Mengunci layar komputer (Win+L) atau keluar dari sesi aplikasi sebelum meninggalkan meja serta memastikan dokumen rahasia tidak terbuka di meja.'],
                    [4, 'Meminimalkan jendela aplikasi pelayanan agar tidak terlihat langsung oleh orang lewat.'],
                    [3, 'Meminta rekan di sebelah untuk sesekali memperhatikan komputer Anda.'],
                    [2, 'Membiarkannya menyala karena merasa lingkungan kantor aman.'],
                    [1, 'Menempelkan catatan kata sandi di monitor agar rekan bisa membantu jika ada pemohon.'],
                ],
                'explanation' => 'Disiplin keamanan perangkat (clean desk & screen lock) mencegah kebocoran data pelayanan.',
            ],
            [
                'cat' => 'TKP-TIK',
                'text' => 'Atasan meminta laporan tren capaian bulanan yang mudah dipahami pimpinan pada rapat besok pagi. Cara penyajian berbasis TIK yang paling efektif adalah...',
                'weighted' => [
                    [5, 'Menyusun ringkasan eksekutif dengan visualisasi grafik tren yang akurat, indikator capaian kunci, dan catatan anomali berbasis data terverifikasi.'],
                    [4, 'Membuat tabel perbandingan angka bulan ini dan bulan sebelumnya secara rapi.'],
                    [3, 'Mengirimkan file mentah seluruh transaksi harian agar pimpinan bisa melihat sendiri.'],
                    [2, 'Menuliskan narasi panjang tanpa data angka pendukung.'],
                    [1, 'Menggunakan angka perkiraan karena belum sempat menarik data terbaru dari sistem.'],
                ],
                'explanation' => 'Visualisasi data yang akurat dan ringkas membantu pengambilan keputusan berbasis bukti.',
            ],

            // 33-39 Profesionalisme
            [
                'cat' => 'TKP-PROF',
                'text' => 'Anda menemukan kekeliruan perhitungan angka pada laporan yang sudah Anda kirimkan ke atasan 30 menit lalu sebelum rapat pimpinan dimulai. Sikap Anda...',
                'weighted' => [
                    [5, 'Segera menghubungi atasan untuk mengakui kekeliruan secara jujur, mengirimkan revisi data yang telah diverifikasi ulang, dan memastikan penyebab kesalahan diperbaiki.'],
                    [4, 'Langsung mengirimkan email revisi dengan subjek perbaikan tanpa menjelaskan detail kesalahan.'],
                    [3, 'Menyiapkan data koreksi di catatan pribadi dan baru menyampaikannya jika atasan bertanya.'],
                    [2, 'Berharap atasan tidak menyadari selisih angka kecil tersebut.'],
                    [1, 'Menyalahkan staf pengumpul data awal ketika kesalahan itu terungkap di rapat.'],
                ],
                'explanation' => 'Profesionalisme dan akuntabilitas diukur dari keberanian mengoreksi kesalahan secara cepat dan transparan.',
            ],
            [
                'cat' => 'TKP-PROF',
                'text' => 'Pada hari yang sama, Anda menerima dua tugas mendesak dengan tenggat berdekatan dan keduanya membutuhkan ketelitian tinggi. Langkah terbaik Anda...',
                'weighted' => [
                    [5, 'Memetakan tingkat urgensi dan dampak keduanya, menyusun jadwal kerja terfokus, dan mengomunikasikan prioritas penyelesaiannya secara transparan kepada atasan.'],
                    [4, 'Mengerjakan tugas yang paling cepat selesai lebih dulu lalu melanjutkan tugas kedua.'],
                    [3, 'Mengerjakan keduanya secara bersamaan bergantian agar tampak sama-sama berjalan.'],
                    [2, 'Meminta perpanjangan waktu untuk kedua tugas sebelum mencoba menyusun rencana kerja.'],
                    [1, 'Mengabaikan salah satu tugas karena merasa beban kerja tidak masuk akal.'],
                ],
                'explanation' => 'Manajemen prioritas terukur disertai komunikasi proaktif menunjukkan kematangan profesional.',
            ],
            [
                'cat' => 'TKP-PROF',
                'text' => 'Atasan memberikan target baru yang menuntut keterampilan analisis kebijakan yang belum pernah Anda kuasai sebelumnya. Sikap Anda...',
                'weighted' => [
                    [5, 'Menerima tantangan dengan antusias, segera mempelajari pedoman dan referensi terkait, berdiskusi dengan mentor berpengalaman, serta menyusun rencana kerja terukur.'],
                    [4, 'Menerima tugas tersebut dan berusaha mempelajarinya sambil berjalan.'],
                    [3, 'Meminta atasan menugaskan rekan lain yang lebih berpengalaman sebagai pendamping utama.'],
                    [2, 'Mengerjakannya seadanya karena merasa belum pernah mengikuti diklat bidang tersebut.'],
                    [1, 'Menolak tugas tersebut karena berada di luar zona nyaman pengalaman Anda.'],
                ],
                'explanation' => 'Semangat belajar berkelanjutan (Kompeten) adalah karakter utama ASN profesional.',
            ],
            [
                'cat' => 'TKP-PROF',
                'text' => 'Saat bekerja dari rumah (WFA) sesuai jadwal resmi kantor, anggota keluarga mengajak Anda pergi ke pusat perbelanjaan pada jam kerja produktif. Sikap Anda...',
                'weighted' => [
                    [5, 'Menolak ajakan tersebut secara halus dengan menjelaskan komitmen jam kerja dinas, menyelesaikan target harian secara penuh, dan menawarkan pergi bersama di akhir pekan.'],
                    [4, 'Menolak pergi dan tetap berada di depan komputer hingga jam kerja berakhir.'],
                    [3, 'Ikut pergi sebentar sambil sesekali membalas pesan kantor dari ponsel.'],
                    [2, 'Ikut pergi dan berencana mengganti pekerjaan pada malam hari tanpa izin atasan.'],
                    [1, 'Langsung ikut pergi karena merasa tidak ada pengawasan langsung dari pimpinan.'],
                ],
                'explanation' => 'Disiplin kerja mandiri tanpa perlu diawasi mencerminkan integritas profesional sejati.',
            ],
            [
                'cat' => 'TKP-PROF',
                'text' => 'Anda mendengar informasi rahasia mengenai rencana mutasi internal dari dokumen yang tidak sengaja tertinggal di mesin cetak. Tindakan Anda...',
                'weighted' => [
                    [5, 'Segera mengamankan dokumen tersebut, menyerahkannya langsung kepada pejabat yang berwenang, dan menjaga kerahasiaan isinya sepenuhnya.'],
                    [4, 'Meletakkannya kembali secara tertutup di meja bagian kepegawaian tanpa membacanya lebih lanjut.'],
                    [3, 'Membiarkannya di mesin cetak agar pemiliknya sendiri yang mengambil.'],
                    [2, 'Memberi tahu satu teman dekat saja agar ia bisa bersiap-siap.'],
                    [1, 'Memfoto dokumen tersebut dan membagikannya ke grup obrolan pegawai.'],
                ],
                'explanation' => 'Menjaga kerahasiaan jabatan dan informasi negara adalah kewajiban mutlak ASN.',
            ],
            [
                'cat' => 'TKP-PROF',
                'text' => 'Evaluasi kinerja semester menunjukkan ketepatan waktu laporan Anda sudah sangat baik, namun kualitas kedalaman analisis masih perlu ditingkatkan. Respons Anda...',
                'weighted' => [
                    [5, 'Menerima hasil evaluasi dengan lapang dada, meminta umpan balik konkret indikator analisis yang diharapkan, dan menyusun target peningkatan kompetensi semester berikutnya.'],
                    [4, 'Menerima catatan evaluasi dan berjanji akan lebih teliti pada laporan mendatang.'],
                    [3, 'Merasa cukup puas karena nilai ketepatan waktu sudah tinggi.'],
                    [2, 'Membandingkan penilaian Anda dengan rekan lain yang nilainya lebih rendah.'],
                    [1, 'Beranggapan penilai kurang objektif terhadap kerja keras Anda.'],
                ],
                'explanation' => 'Orientasi pertumbuhan (growth mindset) dan penerimaan evaluasi objektif bernilai 5.',
            ],
            [
                'cat' => 'TKP-PROF',
                'text' => 'Pekerjaan tim telah selesai lebih cepat dari jadwal, namun masih terdapat beberapa kesalahan minor pada format penomoran dan tata letak laporan resmi. Anda akan...',
                'weighted' => [
                    [5, 'Memanfaatkan sisa waktu untuk melakukan pemeriksaan menyeluruh terhadap format, data, dan ejaan agar laporan yang diserahkan memenuhi standar mutu terbaik.'],
                    [4, 'Memperbaiki bagian yang terlihat paling mencolok saja lalu segera menyerahkannya.'],
                    [3, 'Menyerahkannya langsung kepada atasan dengan catatan format akan dirapikan jika diminta.'],
                    [2, 'Membiarkannya karena isi substansi dianggap sudah cukup jelas.'],
                    [1, 'Menganggap kesalahan tata letak tidak penting selama tepat waktu.'],
                ],
                'explanation' => 'Komitmen terhadap kualitas mutu dan kecermatan mencerminkan profesionalisme tinggi.',
            ],

            // 40-45 Anti Radikalisme
            [
                'cat' => 'TKP-ANTIRAD',
                'text' => 'Anda mengetahui seorang rekan kerja mulai aktif menyebarkan narasi yang menolak Pancasila dan mengajak pegawai lain memboikot upacara bendera. Langkah tepat Anda adalah...',
                'weighted' => [
                    [5, 'Tetap tenang, menolak ajakannya secara tegas berlandaskan sumpah setia ASN pada Pancasila dan UUD 1945, serta melaporkannya melalui saluran pembinaan resmi pimpinan agar ditangani secara tepat.'],
                    [4, 'Menolak ajakannya dan menasihatinya secara pribadi agar tidak menyebarkan paham yang bertentangan dengan dasar negara.'],
                    [3, 'Menghindari interaksi dengannya agar tidak ikut terpengaruh.'],
                    [2, 'Membiarkannya karena menganggap itu bagian dari kebebasan berpendapat pribadi.'],
                    [1, 'Ikut menyebarkan materinya karena merasa penasaran dengan sudut pandangnya.'],
                ],
                'explanation' => 'Ketegasan ideologis yang diikuti mekanisme pelaporan dan pembinaan resmi adalah sikap Anti Radikalisme paling tepat bagi ASN.',
            ],
            [
                'cat' => 'TKP-ANTIRAD',
                'text' => 'Di sebuah grup diskusi pegawai, seseorang mengunggah konten provokatif yang menyudutkan kelompok agama tertentu dan memicu perpecahan. Sebagai anggota grup, Anda...',
                'weighted' => [
                    [5, 'Mengingatkan secara santun dan objektif tentang etika bermedia sosial ASN dan nilai persatuan, meminta admin menertibkan konten provokatif, serta tidak ikut menyebarkan ujaran kebencian.'],
                    [4, 'Melaporkan unggahan tersebut kepada admin grup agar segera dihapus.'],
                    [3, 'Keluar dari grup secara diam-diam agar tidak terlibat perdebatan.'],
                    [2, 'Membiarkan perdebatan berlangsung karena bukan urusan pekerjaan langsung.'],
                    [1, 'Membalas dengan ujaran kebencian serupa terhadap kelompok lain.'],
                ],
                'explanation' => 'Moderasi, ketegasan menolak provokasi SARA, dan mendorong penertiban menjaga kondusivitas ruang digital.',
            ],
            [
                'cat' => 'TKP-ANTIRAD',
                'text' => 'Seorang warga di lingkungan tempat tinggal Anda mengajak warga lain membentuk kelompok eksklusif yang menolak berinteraksi dengan tetangga berbeda keyakinan. Peran Anda sebagai ASN di masyarakat...',
                'weighted' => [
                    [5, 'Menolak ajakan tersebut secara bijak, mengajak tokoh RT/RW memperkuat kegiatan gotong royong lintas warga, dan mengedukasi pentingnya kerukunan berbangsa.'],
                    [4, 'Menolak bergabung dan tetap menjaga hubungan baik dengan semua tetangga.'],
                    [3, 'Tidak menanggapi ajakan tersebut dan fokus pada urusan keluarga sendiri.'],
                    [2, 'Hanya menyimak pertemuan mereka tanpa ikut berkomentar.'],
                    [1, 'Mendukung ide tersebut demi kenyamanan kelompok sendiri.'],
                ],
                'explanation' => 'ASN berperan sebagai teladan moderasi dan perekat sosial di tengah masyarakat.',
            ],
            [
                'cat' => 'TKP-ANTIRAD',
                'text' => 'Instansi menyelenggarakan seminar penguatan wawasan kebangsaan dan pencegahan ekstremisme berbasis kekerasan. Sikap Anda...',
                'weighted' => [
                    [5, 'Mengikuti seminar secara aktif, menyerap indikator deteksi dini radikalisme, serta menerapkan nilai moderasi dan inklusivitas dalam lingkungan kerja sehari-hari.'],
                    [4, 'Hadir penuh dan menyimak seluruh pemaparan narasumber dengan baik.'],
                    [3, 'Hadir hanya karena kewajiban absensi pegawai.'],
                    [2, 'Mewakilkan kehadiran kepada rekan lain karena merasa sudah paham Pancasila.'],
                    [1, 'Menganggap kegiatan tersebut tidak relevan dengan tugas teknis instansi.'],
                ],
                'explanation' => 'Komitmen aktif memperkuat literasi kebangsaan dan pencegahan dini mencerminkan kesiapan menjaga NKRI.',
            ],
            [
                'cat' => 'TKP-ANTIRAD',
                'text' => 'Anda menerima brosur digital dari organisasi terlarang yang mengajak melakukan aksi inkonstitusional terhadap pemerintahan yang sah. Sikap Anda...',
                'weighted' => [
                    [5, 'Menolak keras ajakan tersebut, tidak menyebarluaskan brosur, menyimpan bukti tangkapan layar, dan melaporkannya kepada pejabat pengawas/berwenang sesuai prosedur.'],
                    [4, 'Segera menghapus pesan tersebut dan memblokir nomor pengirimnya.'],
                    [3, 'Mengabaikannya begitu saja tanpa menghapus atau melaporkannya.'],
                    [2, 'Membagikannya ke beberapa rekan untuk bahan perbincangan santai.'],
                    [1, 'Mencari tahu jadwal aksi tersebut karena tertarik mengikuti.'],
                ],
                'explanation' => 'Kesetiaan pada konstitusi diwujudkan dengan penolakan tegas dan pelaporan prosedural terhadap ancaman inkonstitusional.',
            ],
            [
                'cat' => 'TKP-ANTIRAD',
                'text' => 'Dalam seleksi kepanitiaan acara instansi, ada usulan tidak resmi agar kandidat tertentu dicoret semata-mata karena berbeda latar belakang agama/suku. Sikap Anda sebagai anggota tim seleksi...',
                'weighted' => [
                    [5, 'Menolak usulan diskriminatif tersebut secara tegas dan objektif, serta memastikan pemilihan panitia murni berdasarkan kompetensi, rekam jejak, dan integritas.'],
                    [4, 'Menyatakan ketidaksetujuan dan meminta panitia tetap menggunakan kriteria profesional.'],
                    [3, 'Memilih abstain saat pemungutan suara agar tidak berkonflik dengan pengusul.'],
                    [2, 'Mengikuti keputusan mayoritas meskipun mengetahui ada unsur diskriminasi.'],
                    [1, 'Menyetujui usulan tersebut agar susunan panitia lebih homogen.'],
                ],
                'explanation' => 'Menolak intoleransi dan menegakkan sistem merit tanpa diskriminasi adalah wujud nyata anti radikalisme di birokrasi.',
            ],
        ];

        $labels = ['A', 'B', 'C', 'D', 'E'];
        $ids = [];

        foreach ($tkpScenarios as $index => $item) {
            $question = Question::query()->create([
                'question_category_id' => $categories[$item['cat']]->id,
                'created_by' => $adminId,
                'section_type' => QuestionSection::TKP->value,
                'question_text' => $item['text'],
                'explanation' => $item['explanation'],
                'difficulty' => $index % 3 === 0 ? 'hard' : ($index % 2 === 0 ? 'medium' : 'easy'),
                'is_active' => true,
            ]);

            // Rotasi deterministik urutan bobot 5..1 agar opsi terbaik tidak selalu di A
            $shift = ($index * 2 + 1) % 5;
            $rotated = [];
            for ($i = 0; $i < 5; $i++) {
                $rotated[] = $item['weighted'][($i + $shift) % 5];
            }

            foreach ($rotated as $optIdx => [$weight, $optionText]) {
                QuestionOption::query()->create([
                    'question_id' => $question->id,
                    'label' => $labels[$optIdx],
                    'option_text' => $optionText,
                    'is_correct' => false, // TKP tidak menggunakan sistem benar/salah biner
                    'score_weight' => $weight,
                ]);
            }

            $ids[] = $question->id;
        }

        return $ids;
    }

    /**
     * @param  list<array{cat:string,text:string,options:list<string>,correct:int,explanation:string}>  $items
     * @param  array<string, QuestionCategory>  $categories
     * @return list<int>
     */
    private function insertScoredQuestions(
        int $adminId,
        QuestionSection $section,
        array $items,
        array $categories,
    ): array {
        $labels = ['A', 'B', 'C', 'D', 'E'];
        $ids = [];

        foreach ($items as $index => $item) {
            $question = Question::query()->create([
                'question_category_id' => $categories[$item['cat']]->id,
                'created_by' => $adminId,
                'section_type' => $section->value,
                'question_text' => $item['text'],
                'explanation' => $item['explanation'],
                'difficulty' => $index % 3 === 0 ? 'hard' : ($index % 2 === 0 ? 'medium' : 'easy'),
                'is_active' => true,
            ]);

            foreach ($item['options'] as $optIdx => $optionText) {
                $isCorrect = $optIdx === $item['correct'];
                QuestionOption::query()->create([
                    'question_id' => $question->id,
                    'label' => $labels[$optIdx],
                    'option_text' => $optionText,
                    'is_correct' => $isCorrect,
                    'score_weight' => $isCorrect ? 5 : 0,
                ]);
            }

            $ids[] = $question->id;
        }

        return $ids;
    }
}
