# AbdiPraja — Platform LMS & CAT CPNS Online

Platform full-stack **Learning Management System (LMS)** dan **Computer Assisted Test (CAT) CPNS Online** terintegrasi dalam satu arsitektur modern berbasis **Laravel 13 + React 19 + TypeScript + Inertia.js v3 + Tailwind CSS v4 + shadcn/ui + MySQL 8**.

---

## Fitur Utama Berdasarkan 3 Aktor (Strict RBAC)

### 1. Administrator (`/admin/*`)
- Dashboard analitik real-time (KPI platform, tren 7 hari, grafik rata-rata SKD vs Passing Grade).
- Manajemen pengguna (Admin, Guru, Siswa), aktivasi/nonaktif akun, serta pemetaan Siswa–Guru.
- Manajemen kategori pembelajaran LMS dan subkategori bank soal CAT (TWK, TIU, TKP).
- Bank soal CAT resmi (pilihan A–E, validasi bobot TKP 1–5 & TWK/TIU +5/0, pembahasan).
- Manajemen paket ujian CAT (durasi, komposisi soal, passing grade dinamis per paket, auto-fill).
- Manajemen jadwal & sesi ujian (kuota, token akses, penugasan peserta, Google Meet briefing).
- **Live Monitoring Ujian** (pantau peserta aktif & aksi *Force Finish* dengan kalkulasi server).
- Laporan hasil, pemeringkatan standar BKN, dan ekspor CSV aman (UTF-8 BOM + proteksi CSV injection).
- Pengumuman platform, audit **Activity Logs**, dan pengaturan sistem.

### 2. Guru / Pengajar (`/guru/*`)
- Dashboard pengajar terisolasi (jumlah siswa diampu, grafik ketuntasan materi, kelas Google Meet, antrean penilaian).
- Manajemen materi pembelajaran (+ unggah PDF privat & jadwal Google Meet), video pembelajaran, dan modul PDF / Google Drive.
- Manajemen tugas (lampiran, referensi Google Forms), pemeriksaan jawaban, nilai, dan feedback.
- Manajemen kuis & latihan soal LMS (terpisah penuh dari bank soal & hasil CAT resmi Admin).
- Pemantauan progres belajar siswa & pengumuman pembelajaran (`scope = learning`).

### 3. Siswa / Peserta (`/siswa/*`)
- Registrasi mandiri, login aman (rate-limited), lupa/reset password, dan **Google OAuth** (Laravel Socialite).
- Dashboard kesiapan SKD (progres kurikulum, profil skor TWK/TIU/TKP vs Passing Grade, jadwal CAT + Google Calendar).
- Pembelajaran LMS: katalog & pembaca materi dengan pelacakan progres otomatis, perpustakaan video & modul PDF, pengumpulan tugas, serta kuis latihan dengan penilaian server & pembahasan.
- **Mesin Ujian CAT CPNS Online**:
  - Mode ujian fokus (*distraction-free*) responsif Desktop & Mobile.
  - Timer tersinkronisasi jam server (`Asia/Jakarta`) dengan heartbeat anti-drift & penutupan otomatis via scheduler.
  - Autosave jawaban idempoten + antrean offline (`localStorage`) + pemulihan penuh saat halaman di-reload.
  - Palet navigasi cepat hingga 115 nomor soal (filter TWK/TIU/TKP), penanda ragu-ragu, dan pintasan keyboard (`A–E`, `←/→`, `R`).
  - Zero answer-key leak di payload ujian, anti-manipulasi skor/opsi, anti-IDOR, rapor rinci, riwayat, dan papan peringkat BKN.
- Pengelolaan profil pribadi, unggah avatar, dan ubah kata sandi.

---

## Tech Stack
- **Backend**: Laravel 13, PHP 8.3+, Eloquent ORM, Middleware, Policies & Gates, Laravel Socialite, Tightenco Ziggy
- **Frontend**: React 19, TypeScript, Inertia.js v3, Tailwind CSS v4, shadcn/ui (Radix UI), Lucide Icons, Framer Motion, Recharts
- **Database**: MySQL 8.x (`Asia/Jakarta`)
- **Build & QA**: Vite 7, PHPUnit (MySQL), Laravel Pint

---

## Instalasi Lokal (Development)

```bash
# 1. Instal dependensi PHP & Frontend
composer install
npm install

# 2. Salin konfigurasi environment & buat APP_KEY
cp .env.example .env
php artisan key:generate

# 3. Pastikan database MySQL `abdipraja_lms_cat` & `abdipraja_lms_cat_testing` tersedia, lalu migrasi + seed
php artisan migrate --seed
php artisan storage:link

# 4. Build aset atau jalankan mode dev
npm run build
php artisan serve
```

### Akun Demo (Hasil `DatabaseSeeder`)
| Peran | Email | Kata Sandi |
| :--- | :--- | :--- |
| **Admin** | `admin@abdipraja.id` | `Admin1234!` |
| **Guru TWK** | `guru.twk@abdipraja.id` | `Guru1234!` |
| **Guru TIU** | `guru.tiu@abdipraja.id` | `Guru1234!` |
| **Siswa** | `siswa@abdipraja.id` | `Siswa1234!` |

---

## Pengujian & Verifikasi Kualitas

```bash
# TypeScript typecheck
npm run typecheck

# Production build Vite
npm run build

# Pengujian lengkap PHPUnit terhadap MySQL 8
php artisan test

# Format kode PHP
./vendor/bin/pint --test
```

---

## Deployment Production (VPS Ubuntu)
Seluruh konfigurasi siap pakai tersedia di direktori [`deploy/`](./deploy/):
- [`deploy/VPS_DEPLOYMENT_GUIDE.md`](./deploy/VPS_DEPLOYMENT_GUIDE.md) — Panduan langkah demi langkah instalasi VPS Ubuntu 24.04 + HTTPS
- [`deploy/.env.production.example`](./deploy/.env.production.example) — Template environment production teramankan
- [`deploy/nginx.conf`](./deploy/nginx.conf) — Server block Nginx + PHP 8.3-FPM + SSL + security headers + Vite caching
- [`deploy/supervisor-worker.conf`](./deploy/supervisor-worker.conf) — Konfigurasi Supervisor untuk Laravel Queue Worker
- [`deploy/deploy.sh`](./deploy/deploy.sh) — Skrip deployment otomatis production
- [`deploy/backup-mysql.sh`](./deploy/backup-mysql.sh) — Skrip backup harian MySQL terkompresi (retensi 14 hari)
