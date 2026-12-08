# 🏛️🗺️ PLATFORM TERPADU: PETA SPASIAL & RESERVASI KAMPUS POLINELA

Aplikasi Mobile Terpadu Berbasis **React Native (Expo SDK 58)**, **Node.js/Express**, dan **MySQL** yang mengintegrasikan secara native Sistem Informasi Geografis (SIG) Kampus Politeknik Negeri Lampung (POLINELA) dengan Sistem Layanan Reservasi Ruangan Kampus.

---

## 🌟 Fitur Utama Platform Terpadu

### 1. 🗺️ Sistem Informasi Geografis (SIG) & Peta Interaktif Kampus
- **Denah Kawasan Spasial**: Visualisasi batas resmi kampus POLINELA (`polinela.geojson`) dengan masking area sekitar.
- **79 Gedung & Fasilitas Kampus**: Layer interaktif gedung (`gedung.geojson`) dengan highlight warna saat disentuh atau dicari.
- **25 Lahan & Area Praktik Pertanian**: Visualisasi lahan perkebunan, floriculture farm, persawahan, dsb. (`lahan.geojson`).
- **Jaringan Jalan Visual & Aspal**: Visualisasi jalur lintasan jalan kampus (`jalan.geojson`).
- **Mode Peta Ganda**: Pilihan **Mode Satelit** (High-Resolution World Imagery Esri) dan **Mode Jalan** (OpenStreetMap) dengan satu ketukan.
- **Pencarian Cepat & Autocomplete**: Filter pencarian instan berdasarkan nama gedung/fasilitas dan filter kategori (*Semua, Fasilitas Akademik, Laboratorium, Gerbang, Masjid, Kantin, Kandang, Area Parkir*).
- **Galeri Dokumentasi Asli**: Carousel foto gedung dan fasilitas asli kampus POLINELA.

### 2. 🚶 Navigasi & Kalkulasi Rute Terpendek (Pathfinder)
- **Algoritma Jalur Terpendek**: Menggunakan `geojson-path-finder` dan `@turf/turf` berbasis jaringan graf jalan kampus (`line.geojson`).
- **Vertex Snapping**: Penentuan titik simpul terdekat pada jaringan jalan secara otomatis untuk menghindari rute terputus.
- **Informasi Jarak & Estimasi Waktu**: Menampilkan jarak tempuh dalam meter dan perkiraan durasi jalan kaki secara real-time.
- **Visualisasi Garis Rute**: Garis rute berwarna biru elektrik beranimasi dengan pin penanda titik awal (hijau) dan tujuan (merah).

### 3. 🔑 Sistem Reservasi Ruangan Kampus Terpadu
- **Integrasi Dua Arah Peta & Reservasi**:
  - Saat memilih gedung di peta, sistem mendeteksi apakah gedung terdaftar di database MySQL dan menampilkan tombol **"Reservasi Ruangan di Gedung Ini"**.
  - Pada daftar gedung reservasi, terdapat tombol **"Lihat di Peta"** yang langsung memfokuskan kamera peta ke gedung bersangkutan.
- **Manajemen Ruangan**: Pilihan ruangan berdasarkan lantai, kapasitas tempat duduk, dan ketersediaan.
- **Formulir Pengajuan Cerdas**: Pemilihan tanggal, jam mulai, jam selesai, dan tujuan kegiatan dengan validasi jam otomatis.
- **Status & Riwayat Real-Time**: Status pengajuan terpantau jelas: *Menunggu Persetujuan*, *Disetujui*, atau *Ditolak* (disertai alasan penolakan).

### 4. 👥 Manajemen Akses Berbasis Role (RBAC)
- **Mahasiswa**: Eksplorasi peta interaktif, navigasi rute, peminjaman ruangan, dan pantau riwayat.
- **Penjaga Gedung**: Verifikasi pengajuan reservasi (setujui/tolak dengan catatan), kelola gedung binaan, dan kelola ruangan.
- **Administrator**: Dashboard pemantauan statistik kampus, manajemen seluruh akun pengguna, master gedung, dan rekapitulasi semua reservasi.

### 5. 📖 Informasi & Panduan Profil POLINELA
- Panduan terstruktur 4 langkah mudah penggunaan platform terpadu.
- Sejarah pendirian Politeknik Negeri Lampung sejak SK 1984 hingga kemandirian PTN vokasi.
- Informasi kontak dan lokasi kampus.

---

## 🏗️ Arsitektur Teknologi

| Komponen | Teknologi | Keterangan |
| :--- | :--- | :--- |
| **Mobile Core** | React Native 0.88 + Expo SDK 58 | Native Mobile Application Foundation |
| **Routing** | Expo Router v4 (File-based Routing) | Deep Linking & Nested Navigation Tabs |
| **Map Rendering** | Leaflet + React Native WebView | High-performance interactive GIS Canvas |
| **Spatial Engine** | `@turf/turf` + `geojson-path-finder` | Algoritma Graf Jaringan & Geometri Spasial |
| **Backend API** | Node.js + Express.js | RESTful API & Static Asset Server |
| **Database** | MySQL (MariaDB) | Database Relasional (`reservasi_kampus`) |
| **Network Client**| Axios + Dynamic Host IP Detection | Otomatis menyesuaikan IP LAN WiFi & Localhost |

---

## 📁 Struktur Direktori

\`\`\`text
Maps Kampus/
├── backend-node/                        # Backend REST API Server
│   ├── index.js                         # Express Server & Endpoint Database
│   ├── public/
│   │   ├── img/                         # Asset 120+ Foto Gedung & Lahan Polinela
│   │   └── data/                        # GeoJSON Spasial Kampus
│   └── package.json
│
├── reservasi-kampus/                    # Aplikasi Mobile Utama (Expo)
│   ├── assets/
│   │   ├── data/                        # Bundled Offline GeoJSON (gedung, lahan, line, dsb.)
│   │   └── img/                         # Logo & Icon Resmi Polinela
│   ├── src/
│   │   ├── api/
│   │   │   └── axios.js                 # HTTP Client dengan auto-detection IP host
│   │   ├── app/
│   │   │   ├── (tabs)/                  # Bottom Tab Navigator
│   │   │   │   ├── home.tsx             # Dashboard Mahasiswa Terpadu
│   │   │   │   ├── gedung.tsx           # Katalog Gedung & Tombol Spasial
│   │   │   │   ├── peta.tsx             # Peta Interaktif & Navigasi Rute
│   │   │   │   └── riwayat.tsx          # Riwayat Pengajuan Reservasi
│   │   │   ├── (penjaga)/               # Panel Khusus Penjaga Gedung
│   │   │   ├── dashboard-admin.tsx      # Dashboard Manajemen Administrator
│   │   │   ├── data-gedung-admin.tsx    # Master Data Gedung Admin
│   │   │   ├── kelola-ruangan.tsx       # CRUD Ruangan Kampus
│   │   │   ├── kelola-user.tsx          # Manajemen Akun Pengguna
│   │   │   ├── tentang-kampus.tsx       # Panduan & Profil Sejarah Polinela
│   │   │   ├── pilih-ruangan.tsx        # Pemilihan Ruangan Berdasarkan Gedung
│   │   │   ├── detail-gedung.tsx        # Formulir Pengajuan Reservasi
│   │   │   ├── index.tsx                # Halaman Login Multi-Role
│   │   │   └── register.tsx             # Pendaftaran Akun Mahasiswa
│   │   ├── components/
│   │   │   ├── CampusMap.tsx            # Komponen Wrapper Peta GIS
│   │   │   ├── MapSearchBar.tsx         # Search Autocomplete & Category Pills
│   │   │   ├── BuildingDetailSheet.tsx  # Bottom Sheet Detail & Booking Ruangan
│   │   │   └── mapHtml.ts               # Template Leaflet & Layer Spasial
│   │   └── utils/
│   │       └── navigation.ts            # Logika Algoritma Pathfinder & Turf GIS
│   └── package.json
│
└── reservasi_kampus.sql                 # Skema Basis Data MySQL
\`\`\`

---

## 🚀 Panduan Menjalankan Sistem

### 1. Database MySQL
Pastikan layanan MySQL aktif (melalui XAMPP atau MySQL Service). Database `reservasi_kampus` telah diisi tabel:
- `users`: Mahasiswa, Penjaga, Admin
- `gedung`: 8 Gedung terdaftar lengkap dengan `geojson_id` keterhubungan peta
- `ruangan`: 18 Ruangan aktif
- `reservasi`: Catatan transaksi peminjaman

### 2. Menjalankan Backend API
\`\`\`bash
cd "Maps Kampus/projects_mobile/projects_mobile/backend-node"
node index.js
\`\`\`
Server aktif di: `http://localhost:3000` atau `http://192.168.18.52:3000`

### 3. Menjalankan Aplikasi Mobile Terpadu
\`\`\`bash
cd "Maps Kampus/projects_mobile/projects_mobile/reservasi-kampus"

# Menjalankan di Web Browser
npx expo start --web

# Menjalankan di Ponsel Android / iOS (via Expo Go atau Dev Client)
npx expo start
\`\`\`

---

## 🔑 Akun Demo Pengujian

| Role | Email | Password | Hak Akses |
| :--- | :--- | :--- | :--- |
| **Mahasiswa** | `eka@gmail.com` | `123` | Akses Peta, Reservasi Ruangan, Riwayat Saya |
| **Penjaga** | `joko@polinela.ac.id` | `123` | Verifikasi Pengajuan, Kelola Gedung Binaan, Peta |
| **Admin** | `admin@polinela.ac.id` | `admin123` | Master Data, Kelola Akun, Semua Reservasi, Peta |
