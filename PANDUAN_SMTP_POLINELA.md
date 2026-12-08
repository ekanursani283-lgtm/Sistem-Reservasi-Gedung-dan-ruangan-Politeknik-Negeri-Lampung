# 📧 Panduan Integrasi SMTP & Verifikasi Email Institusi POLINELA

Dokumentasi ini disusun sebagai panduan teknis bagi **Pengelola Sistem / Tim IT / UPT TIK Politeknik Negeri Lampung (POLINELA)** untuk mengonfigurasi dan mengaktifkan layanan pengiriman email resmi kampus pada sistem **Monitoring Gedung & Reservasi Kampus**.

---

## 1. Ikhtisar Arsitektur Verifikasi Email OTP

Sistem pendaftaran akun pada platform ini telah dilengkapi dengan verifikasi email aktif sungguhan untuk mencegah penggunaan email fiktif, email asal-asalan, maupun pendaftaran tidak sah:

1. **Alur Dua Tahap (Two-Factor Registration):**
   - Calon pengguna mengisi data diri (Nama, Email Resmi, Password, dan Konfirmasi Password).
   - Sistem memeriksa format email, ketersediaan di database, dan memicu pengiriman kode **OTP 6 Digit** ke alamat email tersebut.
   - Data akun **belum diaktifkan** dan belum dimasukkan ke tabel pengguna utama (`users`) sebelum kode OTP berhasil diverifikasi.
   - Pengguna memasukkan kode OTP pada antarmuka web/mobile. Setelah cocok dan belum kedaluwarsa, akun langsung diaktifkan dengan role `mahasiswa` dan status `is_verified = 1`.

2. **Standar Keamanan Tingkat Tinggi:**
   - **Enkripsi Hash (Anti-Plaintext):** Kode OTP dienkripsi menggunakan algoritma `HMAC-SHA256` dengan *secret key* sebelum disimpan ke basis data. Teks asli kode OTP tidak pernah disimpan di database.
   - **Masa Kedaluwarsa:** Kode OTP hanya berlaku selama **10 menit**.
   - **One-Time Use:** Setelah berhasil diverifikasi, kode langsung ditandai `is_used = 1` dan tidak dapat dipakai ulang.
   - **Batas Percobaan:** Maksimal **5 kali percobaan salah** sebelum kode dibatalkan.
   - **Rate Limiting / Anti-Spam:** Jeda waktu pengiriman ulang kode (*cooldown*) minimal **60 detik**, dan maksimal **5 permintaan OTP per email dalam 1 jam**.
   - **Pencegahan Kegagalan Palsu:** Jika layanan SMTP belum aktif atau koneksi gagal, sistem **tidak akan mengklaim email berhasil terkiril**, melainkan menampilkan pemberitahuan bahwa layanan email kampus belum dikonfigurasi.

---

## 2. Lokasi File Konfigurasi

Seluruh konfigurasi pengiriman email telah dipisahkan secara murni dari kode sumber aplikasi (*zero code modification*). Pengelola kampus cukup mengedit file *environment variables* berikut:

```text
📁 projects_mobile/projects_mobile/backend-node/.env
```

---

## 3. Opsi Konfigurasi SMTP Institusi POLINELA

Pengelola kampus dapat memilih salah satu opsi penyedia email resmi yang digunakan oleh POLINELA:

### Opsi A: Google Workspace for Education POLINELA (`@polinela.ac.id`)
Jika kampus POLINELA menggunakan layanan Google Workspace for Education:
1. Masuk ke akun email sistem institusi (contoh: `sistem.monitoring@polinela.ac.id` atau `noreply@polinela.ac.id`).
2. Aktifkan **Verifikasi 2 Langkah (2-Step Verification)** pada Google Account institusi.
3. Buka [https://myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) dan buat **Sandi Aplikasi (App Password)** 16 digit.
4. Masukkan ke file `.env`:
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=sistem.monitoring@polinela.ac.id
   SMTP_PASS=ISI_APP_PASSWORD_DI_ENV
   SMTP_FROM_NAME="POLINELA Monitoring Gedung"
   SMTP_FROM_EMAIL=sistem.monitoring@polinela.ac.id
   ```

### Opsi B: Server Email Mandiri Kampus (`mail.polinela.ac.id`)
Jika kampus memiliki Mail Server internal (Postfix / Exim / Zimbra):
```env
SMTP_HOST=mail.polinela.ac.id
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=notifikasi@polinela.ac.id
SMTP_PASS=PasswordAkunMailKampus
SMTP_FROM_NAME="POLINELA Monitoring Gedung"
SMTP_FROM_EMAIL=notifikasi@polinela.ac.id
SMTP_TLS_REJECT_UNAUTHORIZED=true
```
*(Catatan: Jika server internal kampus menggunakan sertifikat self-signed internal, ubah `SMTP_TLS_REJECT_UNAUTHORIZED=false`).*

### Opsi C: Microsoft 365 / Exchange Online Institusi
Jika POLINELA menggunakan ekosistem Microsoft 365 Education:
```env
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=monitoring@polinela.ac.id
SMTP_PASS=PasswordAkunOffice365
SMTP_FROM_NAME="POLINELA Monitoring Gedung"
SMTP_FROM_EMAIL=monitoring@polinela.ac.id
```

---

## 4. Perintah Uji Coba Pengiriman Email (Diagnostik)

Setelah pengelola kampus memasukkan kredensial resmi pada file `.env`, pengujian pengiriman email dapat dilakukan langsung dari terminal tanpa harus mendaftar akun baru:

```bash
cd "projects_mobile/projects_mobile/backend-node"
node test-send-real-email.js alamat-tujuan@polinela.ac.id
```

Skrip uji coba ini akan:
1. Memeriksa sintaks parameter SMTP pada `.env`.
2. Melakukan *handshake* dan autentikasi ke server SMTP institusi (`verify()`).
3. Mengirimkan email uji coba berformat resmi POLINELA ke alamat email tujuan.
4. Menampilkan status `Message ID` dan pesan keberhasilan/kegagalan secara terperinci.

Selain itu, status layanan SMTP dapat dipantau melalui endpoint API:
- **`GET /api/smtp-status`**: Menampilkan status konfigurasi tanpa membocorkan kata sandi.
- **`GET /api/test-smtp`**: Menguji koneksi langsung ke server SMTP.

---

## 5. Struktur Tabel Basis Data MySQL

Sistem menggunakan tabel terdedikasi `email_verifications` pada database `reservasi_kampus`:

```sql
CREATE TABLE IF NOT EXISTS `email_verifications` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `email` VARCHAR(100) NOT NULL,
  `otp_hash` VARCHAR(255) NOT NULL,
  `nama` VARCHAR(100) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `attempts` INT DEFAULT 0,
  `is_used` TINYINT(1) DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_email_active (`email`, `is_used`, `expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
```

Dan penambahan kolom verifikasi pada tabel pengguna:
```sql
ALTER TABLE `users` ADD COLUMN `is_verified` TINYINT(1) DEFAULT 1 AFTER `role`;
```
*(Catatan: Akun bawaan yang sudah ada otomatis bernilai `is_verified = 1` sehingga seluruh data historis dan akun pengelola sebelumnya tetap dapat digunakan tanpa gangguan).*
