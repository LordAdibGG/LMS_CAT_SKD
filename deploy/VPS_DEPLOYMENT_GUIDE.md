# Panduan Deployment VPS Production — AbdiPraja LMS & CAT CPNS Online

Panduan teknis lengkap untuk men-deploy aplikasi **AbdiPraja** (Laravel 13 + React 19 + TypeScript + Inertia.js v3 + Tailwind CSS v4 + MySQL 8) pada **Ubuntu 24.04 LTS VPS** dengan HTTPS, Queue Worker, Scheduler otomatis, dan Backup Harian.

---

## 1. Spesifikasi Minimum VPS
- **OS**: Ubuntu 24.04 LTS (64-bit)
- **CPU / RAM**: Minimal 2 vCPU, 2 GB RAM (disarankan 4 vCPU / 4 GB RAM untuk simulasi CAT serentak >200 peserta)
- **Storage**: Minimal 25 GB SSD/NVMe
- **Domain**: Arahkan A-Record domain Anda (mis. `abdipraja.domainanda.id`) ke IP publik VPS.

---

## 2. Pengaturan Awal Server & Firewall (UFW)
```bash
sudo apt update && sudo apt upgrade -y
sudo timedatectl set-timezone Asia/Jakarta

# Aktifkan Firewall UFW (hanya SSH, HTTP, HTTPS)
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

---

## 3. Instalasi Stack (Nginx, PHP 8.3, MySQL 8, Composer, Node.js 22, Supervisor)
```bash
# Nginx, Supervisor, Certbot, Unzip, Git
sudo apt install -y nginx supervisor certbot python3-certbot-nginx git curl unzip

# PHP 8.3 & ekstensi wajib Laravel 13
sudo apt install -y php8.3-fpm php8.3-cli php8.3-mysql php8.3-mbstring \
    php8.3-xml php8.3-bcmath php8.3-curl php8.3-zip php8.3-gd php8.3-intl php8.3-opcache

# MySQL 8 Server
sudo apt install -y mysql-server

# Composer 2
curl -sS https://getcomposer.org/installer | php
sudo mv composer.phar /usr/local/bin/composer

# Node.js 22 LTS
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
```

### Optimasi PHP-FPM (`php.ini`)
Edit `/etc/php/8.3/fpm/php.ini`:
```ini
upload_max_filesize = 12M
post_max_size = 15M
memory_limit = 256M
max_execution_time = 60
date.timezone = Asia/Jakarta
expose_php = Off
opcache.enable = 1
opcache.memory_consumption = 128
opcache.validate_timestamps = 0
```
Lalu muat ulang: `sudo systemctl restart php8.3-fpm`.

---

## 4. Konfigurasi Database MySQL 8
Amankan instalasi MySQL dan buat user khusus berizin terbatas (jangan gunakan `root`):
```bash
sudo mysql_secure_installation
sudo mysql
```
Di dalam prompt MySQL:
```sql
CREATE DATABASE abdipraja_production CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'abdipraja_user'@'127.0.0.1' IDENTIFIED BY 'GANTI_DENGAN_PASSWORD_KUAT_32_KARAKTER';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, INDEX, ALTER, REFERENCES, LOCK TABLES
    ON abdipraja_production.* TO 'abdipraja_user'@'127.0.0.1';
FLUSH PRIVILEGES;
EXIT;
```

---

## 5. Clone Repositori & Setup Aplikasi
```bash
sudo mkdir -p /var/www/abdipraja
sudo chown -R $USER:www-data /var/www/abdipraja
git clone <URL_REPO_GITHUB_ANDA> /var/www/abdipraja
cd /var/www/abdipraja

# Salin template .env production
cp deploy/.env.production.example .env
nano .env
```
Pastikan nilai berikut pada `.env` sudah diisi dengan benar:
- `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://abdipraja.domainanda.id`
- `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`
- `SESSION_SECURE_COOKIE=true`, `SESSION_DOMAIN=.domainanda.id`
- `MAIL_*` (SMTP untuk reset password)
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`

Instalasi dependensi, migrasi, seeding awal, dan build aset:
```bash
composer install --no-dev --optimize-autoloader
php artisan key:generate --force
npm ci
npm run build

# Jalankan migrasi tabel (39 tabel termasuk 30 tabel domain)
php artisan migrate --force

# (Opsional — untuk setup awal data role, pengaturan, & akun Admin)
php artisan db:seed --class=RoleSeeder --force
php artisan db:seed --class=SettingSeeder --force
# Untuk instalasi demo lengkap 115 soal SKD: php artisan db:seed --force

php artisan storage:link
php artisan optimize

sudo chown -R www-data:www-data /var/www/abdipraja/storage /var/www/abdipraja/bootstrap/cache
sudo chmod -R ug+rwx /var/www/abdipraja/storage /var/www/abdipraja/bootstrap/cache
```

> **Penting (Keamanan Akun):** Jika Anda menjalankan seeder demo (`UserSeeder`), segera ubah kata sandi akun `admin@abdipraja.id` dan nonaktifkan akun demo yang tidak diperlukan.

---

## 6. Konfigurasi Nginx & SSL HTTPS (Certbot)
```bash
sudo cp /var/www/abdipraja/deploy/nginx.conf /etc/nginx/sites-available/abdipraja
sudo nano /etc/nginx/sites-available/abdipraja   # Ganti abdipraja.domainanda.id
sudo ln -s /etc/nginx/sites-available/abdipraja /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# Terbitkan sertifikat HTTPS gratis via Let's Encrypt
sudo certbot --nginx -d abdipraja.domainanda.id
sudo nginx -t && sudo systemctl reload nginx
```

---

## 7. Queue Worker (Supervisor) & Cron Scheduler
### A. Supervisor Queue Worker
```bash
sudo cp /var/www/abdipraja/deploy/supervisor-worker.conf /etc/supervisor/conf.d/abdipraja-worker.conf
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl status abdipraja-worker:*
```

### B. Laravel Scheduler (Penutup Sesi CAT Otomatis & Sinkronisasi Jadwal)
Jalankan `sudo crontab -u www-data -e` dan tambahkan:
```cron
* * * * * cd /var/www/abdipraja && php artisan schedule:run >> /dev/null 2>&1
```
Perintah ini menjalankan `php artisan cat:close-expired-sessions` setiap menit untuk:
1. Menutup & menghitung nilai otomatis sesi ujian CAT yang melewati `ends_at` (bahkan jika peserta menutup browser).
2. Mengubah status jadwal ujian secara otomatis (`scheduled` → `ongoing` → `completed`) berdasarkan jam server `Asia/Jakarta`.

### C. Backup Otomatis MySQL Harian (02:00 WIB)
```bash
sudo chmod +x /var/www/abdipraja/deploy/backup-mysql.sh
sudo crontab -e
```
Tambahkan baris berikut:
```cron
0 2 * * * /var/www/abdipraja/deploy/backup-mysql.sh >> /var/log/abdipraja-backup.log 2>&1
```

---

## 8. Konfigurasi Google OAuth 2.0 (Production)
1. Buka **Google Cloud Console** → **APIs & Services** → **Credentials**.
2. Buat **OAuth 2.0 Client ID** tipe *Web application*.
3. Pada **Authorized JavaScript origins**, masukkan: `https://abdipraja.domainanda.id`
4. Pada **Authorized redirect URIs**, masukkan: `https://abdipraja.domainanda.id/auth/google/callback`
5. Salin **Client ID** & **Client Secret** ke `.env`, lalu jalankan `php artisan config:cache`.

---

## 9. Deployment Pembaruan Berikutnya (Zero-Friction)
Setiap kali terdapat pembaruan di branch `main`:
```bash
cd /var/www/abdipraja
bash deploy/deploy.sh
```
Skrip otomatis menjalankan `git pull`, `composer install --no-dev`, `npm ci && npm run build`, `migrate --force`, `php artisan optimize`, restart queue worker, reload PHP-FPM, dan verifikasi endpoint `/up`.

---

## 10. Checklist Verifikasi Pasca-Deploy
- [ ] `https://abdipraja.domainanda.id/up` mengembalikan HTTP `200 OK`
- [ ] Redirect `http://` otomatis mengarah ke `https://`
- [ ] `APP_DEBUG=false` (halaman error tidak menampilkan stack trace)
- [ ] Login Admin, Guru, Siswa, dan tombol Google OAuth berjalan normal
- [ ] Unggah modul PDF (tersimpan di `storage/app/private/modules`, tidak dapat diakses publik tanpa login) & avatar (tampil via `/storage/...`) berfungsi
- [ ] `sudo supervisorctl status` menunjukkan `abdipraja-worker` dalam status `RUNNING`
- [ ] Uji manual `sudo -u www-data php artisan cat:close-expired-sessions` sukses tanpa error
