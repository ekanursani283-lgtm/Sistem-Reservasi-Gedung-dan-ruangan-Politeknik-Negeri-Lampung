const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const { isTestMode, isSmtpConfigured, sendOtpEmail, testSmtpConnection } = require('./services/emailService');
const { isValidEmail, generateOtpCode, hashOtp, verifyOtpHash } = require('./utils/otpUtils');

const app = express();
app.use(cors());
app.use(express.json());

// Serve static assets for images and GeoJSON data
app.use('/img', express.static(path.join(__dirname, 'public/img')));
app.use('/data', express.static(path.join(__dirname, 'public/data')));

// 1. Koneksi ke Database phpMyAdmin / MySQL (Connection Pool dengan Keep-Alive)
const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'reservasi_kampus',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000
});

db.getConnection((err, conn) => {
  if (err) {
    console.error('❌ Gagal konek ke database:', err.message);
  } else {
    console.log('🔥 Berhasil terhubung ke Database MySQL (reservasi_kampus) via Connection Pool!');
    conn.release();
  }
});

db.on('error', (err) => {
  console.error('⚠️ [Database Pool Event Error]:', err.message);
});

// Root & Health Check
app.get('/', (req, res) => {
  res.json({
    status: 200,
    message: '🚀 API Terpadu Reservasi & Peta Kampus Polinela Aktif!',
    endpoints: [
      '/api/gedung',
      '/api/ruangan/:gedung_id',
      '/api/reservasi',
      '/api/stats',
      '/api/peta/gedung-gis'
    ]
  });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

// 2. API untuk Ambil Daftar Gedung (dengan info jumlah ruangan & geojson_id)
app.get('/api/gedung', (req, res) => {
  const query = `
    SELECT g.*, COUNT(r.id) AS total_ruangan 
    FROM gedung g 
    LEFT JOIN ruangan r ON g.id = r.gedung_id 
    GROUP BY g.id
    ORDER BY g.id ASC
  `;
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ message: 'Error database', error: err });
    res.json({
      status: 200,
      message: 'Berhasil mengambil data gedung',
      data: results
    });
  });
});

// API Cari Gedung Berdasarkan GeoJSON ID
app.get('/api/gedung/by-geojson/:geojson_id', (req, res) => {
  const geojsonId = req.params.geojson_id;
  const query = `
    SELECT g.*, 
           COUNT(r.id) AS total_ruangan
    FROM gedung g
    LEFT JOIN ruangan r ON g.id = r.gedung_id
    WHERE g.geojson_id = ?
    GROUP BY g.id
    LIMIT 1
  `;
  db.query(query, [geojsonId], (err, results) => {
    if (err) return res.status(500).json({ message: 'Error database', error: err });
    if (results.length === 0) {
      return res.json({ status: 404, message: 'Gedung belum terdaftar di database', data: null });
    }
    const gedung = results[0];
    db.query('SELECT * FROM ruangan WHERE gedung_id = ?', [gedung.id], (err, ruangan) => {
      if (err) return res.status(500).json({ message: 'Error database', error: err });
      gedung.ruangan = ruangan;
      res.json({ status: 200, message: 'Gedung ditemukan', data: gedung });
    });
  });
});

// 2B. API Monitoring Gedung & Okupansi Berbasis Database Nyata
const GEDUNG_PHOTOS = {
  'NyyPAhErODL55WQEyPafMKpXAGg5NXJi': ['/img/gedung/gedunggkb.jpg', '/img/gedung/gedunggkb2.jpg'],
  'otpXHFFypbUwcUzzKZHZ1Rcgh08ekfKS': ['/img/gedung/gsg.jpg', '/img/gedung/gsg2.jpg'],
  '1bezjQcg3HB8knNv7MXN1ETGDUsROMqi': ['/img/gedung/sfs.jpeg', '/img/gedung/sfs2.jpeg'],
  '0Qd3dDMWCQvyrFEGkOgTNzePWaDauVzo': ['/img/gedung/gedungkhd.jpg'],
  'c35uRKu4l0cX5eldbjsZY9JYZPiSeB34': ['/img/gedung/gedunganalisis.jpg'],
  'aIuYeFbTBeq25R9fbK6ddB59TOc0dZdW': ['/img/gedung/gedungseroja.jpg'],
  'CtplSvOpo3dMVJrbQhTwrFNgOPP8kqz3': ['/img/gedung/perpustakaan.jpg'],
  'xpp3UVYt8osGBGB1ZLtsbPcHXmVIOfD8': ['/img/gedung/gedungsakura.jpg'],
};

app.get('/api/monitoring/gedung', (req, res) => {
  // 1. Ambil seluruh data gedung beserta kapasitas aktual dari jumlah kapasitas ruangan
  const queryGedung = `
    SELECT g.*, 
           COUNT(r.id) AS total_ruangan,
           COALESCE(SUM(r.kapasitas), 0) AS kapasitas_maksimal
    FROM gedung g
    LEFT JOIN ruangan r ON g.id = r.gedung_id
    GROUP BY g.id
    ORDER BY g.id ASC
  `;

  // 2. Ambil seluruh data reservasi yang statusnya 'disetujui' (bukan pending atau ditolak)
  const queryReservasi = `
    SELECT 
      res.id AS reservasi_id,
      res.user_id,
      res.ruangan_id,
      res.tanggal,
      res.waktu_mulai,
      res.waktu_selesai,
      res.tujuan,
      res.status,
      r.gedung_id,
      r.nama_ruangan,
      r.kapasitas,
      u.nama AS peminjam
    FROM reservasi res
    JOIN ruangan r ON res.ruangan_id = r.id
    JOIN users u ON res.user_id = u.id
    WHERE res.status = 'disetujui'
    ORDER BY res.tanggal DESC, res.waktu_mulai ASC
  `;

  db.query(queryGedung, (err, gedungResults) => {
    if (err) return res.status(500).json({ message: 'Error database gedung', error: err });

    db.query(queryReservasi, (err, reservasiResults) => {
      if (err) return res.status(500).json({ message: 'Error database reservasi', error: err });

      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const todayStr = `${year}-${month}-${day}`;

      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');
      const currentTimeStr = `${hours}:${minutes}:${seconds}`;

      // Hitung penggunaan gedung aktual dari data riil database
      const gedungMonitoring = gedungResults.map((g) => {
        const maxCap = parseInt(g.kapasitas_maksimal) || 0;

        // Filter semua reservasi disetujui di gedung ini
        const resGedung = reservasiResults.filter((r) => r.gedung_id === g.id);

        // Filter reservasi disetujui hari ini
        const resHariIni = resGedung.filter((r) => {
          const resDate = new Date(r.tanggal).toISOString().split('T')[0];
          return resDate === todayStr;
        });

        // Filter reservasi disetujui yang AKTIF pada jam saat ini
        const resAktifSekarang = resHariIni.filter((r) => {
          return r.waktu_mulai <= currentTimeStr && currentTimeStr <= r.waktu_selesai;
        });

        // Penggunaan aktual dihitung dari total kapasitas ruangan yang sedang aktif digunakan
        const currentPeople = resAktifSekarang.reduce((sum, r) => sum + (parseInt(r.kapasitas) || 0), 0);

        // Persentase okupansi dihitung otomatis secara matematis
        const percentage = maxCap > 0 ? Math.min(100, Math.round((currentPeople / maxCap) * 100)) : 0;

        // Status gedung ditentukan dari hasil perhitungan matematis objektif
        let status = 'Kosong / Tersedia';
        let statusColor = '#059669';
        let statusBadge = 'Tersedia';

        if (maxCap === 0) {
          status = 'Data Belum Tersedia';
          statusColor = '#94a3b8';
          statusBadge = 'Belum Ada Data';
        } else if (percentage >= 100) {
          status = 'Penuh';
          statusColor = '#dc2626';
          statusBadge = 'Penuh';
        } else if (percentage >= 75) {
          status = 'Ramai';
          statusColor = '#d97706';
          statusBadge = 'Ramai';
        } else if (percentage > 40) {
          status = 'Normal';
          statusColor = '#2563eb';
          statusBadge = 'Normal';
        } else if (percentage > 0) {
          status = 'Sepi';
          statusColor = '#059669';
          statusBadge = 'Sepi';
        } else {
          status = 'Kosong / Tersedia';
          statusColor = '#059669';
          statusBadge = 'Tersedia';
        }

        const photos = GEDUNG_PHOTOS[g.geojson_id] || ['/img/gedung/gedunga.jpeg'];

        return {
          id: g.id,
          nama_gedung: g.nama_gedung,
          deskripsi: g.deskripsi,
          jumlah_lantai: g.jumlah_lantai,
          geojson_id: g.geojson_id,
          kategori: g.kategori || 'Fasilitas Akademik',
          total_ruangan: g.total_ruangan,
          kapasitas_maksimal: maxCap,
          terisi_saat_ini: currentPeople,
          persentase: percentage,
          status: status,
          statusColor: statusColor,
          statusBadge: statusBadge,
          total_reservasi_disetujui: resGedung.length,
          total_reservasi_hari_ini: resHariIni.length,
          reservasi_aktif_saat_ini: resAktifSekarang.length,
          ruangan_aktif: resAktifSekarang.map(r => r.nama_ruangan),
          sensor_iot_status: 'Belum Terpasang (Offline)',
          sensor_iot_terdeteksi: null,
          fotos: photos,
          foto_utama: photos[0],
        };
      });

      // Ringkasan Statistik Berdasarkan Data Riil
      const totalGedung = gedungMonitoring.length;
      const totalRuangan = gedungMonitoring.reduce((acc, g) => acc + g.total_ruangan, 0);
      const totalKapasitas = gedungMonitoring.reduce((acc, g) => acc + g.kapasitas_maksimal, 0);
      const totalTerisi = gedungMonitoring.reduce((acc, g) => acc + g.terisi_saat_ini, 0);
      const rataRataOkupansi = totalKapasitas > 0 ? Math.round((totalTerisi / totalKapasitas) * 100) : 0;

      const gedungPenuh = gedungMonitoring.filter((g) => g.status === 'Penuh').length;
      const gedungRamai = gedungMonitoring.filter((g) => g.status === 'Ramai').length;
      const gedungNormal = gedungMonitoring.filter((g) => g.status === 'Normal').length;
      const gedungSepi = gedungMonitoring.filter((g) => g.status === 'Sepi' || g.status === 'Kosong / Tersedia').length;
      const gedungDataKosong = gedungMonitoring.filter((g) => g.status === 'Data Belum Tersedia').length;

      // Grafik Distribusi Waktu Berdasarkan Reservasi Disetujui Riil di Database
      const timeSlots = [
        { jam: '07:00 - 09:00', startH: 7, endH: 9 },
        { jam: '09:00 - 11:00', startH: 9, endH: 11 },
        { jam: '11:00 - 13:00', startH: 11, endH: 13 },
        { jam: '13:00 - 15:00', startH: 13, endH: 15 },
        { jam: '15:00 - 17:00', startH: 15, endH: 17 },
        { jam: '17:00 - 19:00', startH: 17, endH: 19 },
      ];

      const hourlyTrends = timeSlots.map((slot) => {
        const matchingReservations = reservasiResults.filter((r) => {
          const h = parseInt(r.waktu_mulai.split(':')[0]);
          return h >= slot.startH && h < slot.endH;
        });

        const totalKapasitasTerpakai = matchingReservations.reduce((sum, r) => sum + (parseInt(r.kapasitas) || 0), 0);
        const persentase = totalKapasitas > 0 ? Math.round((totalKapasitasTerpakai / totalKapasitas) * 100) : 0;

        return {
          jam: slot.jam,
          total_reservasi: matchingReservations.length,
          persentase: persentase,
          label: matchingReservations.length > 0 ? `${matchingReservations.length} Jadwal Terkonfirmasi` : 'Data Belum Tersedia',
        };
      });

      const options = { timeZone: 'Asia/Jakarta', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' };
      const formattedTimestamp = new Intl.DateTimeFormat('id-ID', options).format(now);

      res.json({
        status: 200,
        message: 'Berhasil mengambil data monitoring gedung berbasis database aktual',
        sumber_data: 'Database MySQL reservasi_kampus (Data Terverifikasi)',
        status_sensor_iot: 'Belum Terpasang (Offline)',
        waktu_pembaruan: formattedTimestamp,
        waktu_iso: now.toISOString(),
        summary: {
          total_gedung: totalGedung,
          total_gedung_kampus: 79,
          total_ruangan: totalRuangan,
          total_kapasitas: totalKapasitas,
          total_terisi: totalTerisi,
          rata_rata_okupansi: rataRataOkupansi,
          gedung_penuh: gedungPenuh,
          gedung_ramai: gedungRamai,
          gedung_normal: gedungNormal,
          gedung_sepi: gedungSepi,
          gedung_tanpa_data: gedungDataKosong,
          total_reservasi_disetujui: reservasiResults.length,
        },
        hourly_trends: hourlyTrends,
        daftar_reservasi_aktif: reservasiResults.map(r => ({
          id: r.reservasi_id,
          gedung_id: r.gedung_id,
          nama_ruangan: r.nama_ruangan,
          tanggal: r.tanggal,
          waktu: `${r.waktu_mulai.substring(0, 5)} - ${r.waktu_selesai.substring(0, 5)}`,
          tujuan: r.tujuan,
          peminjam: r.peminjam,
          kapasitas: r.kapasitas,
          status: r.status,
        })),
        data: gedungMonitoring,
      });
    });
  });
});

// API Statistik Sistem (Dashboard Terpadu)
app.get('/api/stats', (req, res) => {
  const statsQuery = `
    SELECT 
      (SELECT COUNT(*) FROM gedung) AS total_gedung,
      (SELECT COUNT(*) FROM ruangan) AS total_ruangan,
      (SELECT COUNT(*) FROM reservasi) AS total_reservasi,
      (SELECT COUNT(*) FROM reservasi WHERE status = 'menunggu') AS reservasi_menunggu,
      (SELECT COUNT(*) FROM reservasi WHERE status = 'disetujui') AS reservasi_disetujui,
      (SELECT COUNT(*) FROM users WHERE role = 'mahasiswa') AS total_mahasiswa,
      (SELECT COUNT(*) FROM users WHERE role = 'penjaga') AS total_penjaga
  `;
  db.query(statsQuery, (err, results) => {
    if (err) return res.status(500).json({ message: 'Error database', error: err });
    res.json({ status: 200, data: results[0] });
  });
});

// 3. API untuk Login (Mendukung /api/login dan /api/auth/login)
const handleLoginRequest = (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({
      status: 400,
      message: 'Email dan password wajib diisi!'
    });
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const cleanPassword = String(password).trim();

  db.query('SELECT * FROM users WHERE LOWER(TRIM(email)) = ? AND password = ?', [cleanEmail, cleanPassword], (err, results) => {
    if (err) {
      console.error('[AUTH ERROR]', err);
      return res.status(500).json({ message: 'Error database', error: err });
    }

    if (results.length > 0) {
      const u = results[0];
      console.log(`[AUTH SUCCESS] User ${u.email} (Role: ${u.role}) berhasil login.`);
      res.json({
        status: 200,
        message: 'Login Berhasil',
        user: {
          id: u.id,
          nama: u.nama,
          email: u.email,
          role: u.role,
          nim: u.nim || `217530${String(u.id).padStart(2, '0')}`,
          prodi: u.prodi || 'D4 Manajemen Informatika',
          jurusan: u.jurusan || 'Ekonomi dan Bisnis',
          is_verified: u.is_verified
        }
      });
    } else {
      console.warn(`[AUTH FAILED] Percobaan login gagal untuk email: ${cleanEmail}`);
      res.status(401).json({
        status: 401,
        message: 'Email atau password salah!'
      });
    }
  });
};

app.post('/api/login', handleLoginRequest);
app.post('/api/auth/login', handleLoginRequest);

// 4. API untuk Ambil Ruangan Berdasarkan Gedung ID
app.get('/api/ruangan/:gedung_id', (req, res) => {
  const gedungId = req.params.gedung_id;
  db.query('SELECT * FROM ruangan WHERE gedung_id = ?', [gedungId], (err, results) => {
    if (err) return res.status(500).json({ message: 'Error database', error: err });
    res.json({
      status: 200,
      message: 'Berhasil mengambil data ruangan',
      data: results
    });
  });
});

// 4B. API untuk Ambil Seluruh Daftar Ruangan (Semua Gedung untuk Peminjaman Mahasiswa)
app.get('/api/ruangan', (req, res) => {
  const query = `
    SELECT r.*, g.nama_gedung, g.kategori, g.geojson_id 
    FROM ruangan r 
    JOIN gedung g ON r.gedung_id = g.id 
    ORDER BY g.nama_gedung ASC, r.nama_ruangan ASC
  `;
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ message: 'Error database', error: err });
    res.json({
      status: 200,
      message: 'Berhasil mengambil seluruh daftar ruangan',
      data: results
    });
  });
});

// 4C. API Profil Pengguna Lengkap
app.get('/api/user-profile/:id', (req, res) => {
  db.query('SELECT id, nama, email, role, nim, prodi, jurusan, is_verified, created_at FROM users WHERE id = ?', [req.params.id], (err, results) => {
    if (err) return res.status(500).json({ message: 'Error database', error: err });
    if (results.length === 0) return res.status(404).json({ message: 'User tidak ditemukan' });
    const u = results[0];
    res.json({
      status: 200,
      data: {
        id: u.id,
        nama: u.nama,
        email: u.email,
        role: u.role,
        nim: u.nim || `217530${String(u.id).padStart(2, '0')}`,
        prodi: u.prodi || 'D4 Manajemen Informatika',
        jurusan: u.jurusan || 'Ekonomi dan Bisnis',
        is_verified: u.is_verified,
        created_at: u.created_at
      }
    });
  });
});

// 5. API untuk Simpan Reservasi Baru
app.post('/api/reservasi', (req, res) => {
  const { user_id, ruangan_id, tanggal, waktu_mulai, waktu_selesai, tujuan } = req.body;

  const query = `INSERT INTO reservasi (user_id, ruangan_id, tanggal, waktu_mulai, waktu_selesai, tujuan, status) VALUES (?, ?, ?, ?, ?, ?, 'menunggu')`;

  db.query(query, [user_id, ruangan_id, tanggal, waktu_mulai, waktu_selesai, tujuan], (err, results) => {
    if (err) return res.status(500).json({ message: 'Gagal menyimpan reservasi', error: err });
    res.json({
      status: 200,
      message: 'Reservasi berhasil diajukan!',
      data: results
    });
  });
});

// 6. API Ambil Reservasi Untuk Penjaga Tertentu
app.get('/api/reservasi-penjaga/:penjaga_id', (req, res) => {
  const penjagaId = req.params.penjaga_id;
  const query = `
    SELECT r.*, u.nama AS nama_mahasiswa, ru.nama_ruangan, g.nama_gedung 
    FROM reservasi r
    JOIN users u ON r.user_id = u.id
    JOIN ruangan ru ON r.ruangan_id = ru.id
    JOIN gedung g ON ru.gedung_id = g.id
    WHERE g.penjaga_id = ? ORDER BY r.created_at DESC
  `;

  db.query(query, [penjagaId], (err, results) => {
    if (err) return res.status(500).json({ message: 'Error database', error: err });
    res.json({ status: 200, data: results });
  });
});

// 7. API Update Status Reservasi (Setujui / Tolak)
app.put('/api/reservasi/:id/status', (req, res) => {
  const { status, alasan_penolakan } = req.body;
  db.query('UPDATE reservasi SET status = ?, alasan_penolakan = ? WHERE id = ?', [status, alasan_penolakan || null, req.params.id], (err, results) => {
    if (err) return res.status(500).json({ message: 'Error database', error: err });
    res.json({ status: 200, message: `Reservasi berhasil di-${status}` });
  });
});

// 8. API Ambil Riwayat Reservasi Mahasiswa
app.get('/api/reservasi-mahasiswa/:user_id', (req, res) => {
  const query = `
    SELECT r.*, ru.nama_ruangan, ru.lantai, ru.kapasitas, g.nama_gedung, g.kategori 
    FROM reservasi r
    JOIN ruangan ru ON r.ruangan_id = ru.id
    JOIN gedung g ON ru.gedung_id = g.id
    WHERE r.user_id = ? ORDER BY r.created_at DESC
  `;
  db.query(query, [req.params.user_id], (err, results) => {
    if (err) return res.status(500).json({ message: 'Error', error: err });
    res.json({ status: 200, data: results });
  });
});

// 8B. API Statistik Dashboard Mahasiswa
app.get('/api/stats-mahasiswa/:user_id', (req, res) => {
  const userId = req.params.user_id;
  const statsQuery = `
    SELECT 
      COUNT(*) AS total_pengajuan,
      SUM(CASE WHEN status = 'menunggu' THEN 1 ELSE 0 END) AS menunggu,
      SUM(CASE WHEN status = 'disetujui' THEN 1 ELSE 0 END) AS disetujui,
      SUM(CASE WHEN status = 'ditolak' THEN 1 ELSE 0 END) AS ditolak
    FROM reservasi 
    WHERE user_id = ?
  `;

  const recentQuery = `
    SELECT r.*, ru.nama_ruangan, ru.lantai, ru.kapasitas, g.nama_gedung 
    FROM reservasi r
    JOIN ruangan ru ON r.ruangan_id = ru.id
    JOIN gedung g ON ru.gedung_id = g.id
    WHERE r.user_id = ? 
    ORDER BY r.created_at DESC 
    LIMIT 3
  `;

  db.query(statsQuery, [userId], (err, statsResult) => {
    if (err) return res.status(500).json({ message: 'Error stats', error: err });
    db.query(recentQuery, [userId], (err2, recentResult) => {
      if (err2) return res.status(500).json({ message: 'Error recent', error: err2 });
      res.json({
        status: 200,
        summary: statsResult[0] || { total_pengajuan: 0, menunggu: 0, disetujui: 0, ditolak: 0 },
        recent: recentResult || []
      });
    });
  });
});

// 10. API Ambil Gedung Berdasarkan ID Penjaga
app.get('/api/gedung-penjaga/:penjaga_id', (req, res) => {
  db.query('SELECT g.*, COUNT(r.id) AS total_ruangan FROM gedung g LEFT JOIN ruangan r ON g.id = r.gedung_id WHERE g.penjaga_id = ? GROUP BY g.id', [req.params.penjaga_id], (err, results) => {
    if (err) return res.status(500).json({ message: 'Error', error: err });
    res.json({ status: 200, data: results });
  });
});

// 11. API Tambah Gedung Baru (dengan dukungan geojson_id & kategori)
app.post('/api/gedung', (req, res) => {
  const { nama_gedung, deskripsi, jumlah_lantai, penjaga_id, geojson_id, kategori } = req.body;
  db.query('INSERT INTO gedung (nama_gedung, deskripsi, jumlah_lantai, penjaga_id, geojson_id, kategori) VALUES (?, ?, ?, ?, ?, ?)',
    [nama_gedung, deskripsi, jumlah_lantai, penjaga_id || null, geojson_id || null, kategori || null], (err, results) => {
      if (err) {
        console.log("Error DB:", err);
        return res.status(500).json({ message: 'Gagal tambah gedung', error: err.message });
      }
      res.json({ status: 200, message: 'Gedung berhasil ditambahkan!', id: results.insertId });
    });
});

// API Update Gedung
app.put('/api/gedung/:id', (req, res) => {
  const { nama_gedung, deskripsi, jumlah_lantai, penjaga_id, geojson_id, kategori } = req.body;
  db.query('UPDATE gedung SET nama_gedung = ?, deskripsi = ?, jumlah_lantai = ?, penjaga_id = ?, geojson_id = ?, kategori = ? WHERE id = ?',
    [nama_gedung, deskripsi, jumlah_lantai, penjaga_id, geojson_id, kategori, req.params.id], (err, results) => {
      if (err) return res.status(500).json({ message: 'Gagal update gedung', error: err.message });
      res.json({ status: 200, message: 'Gedung berhasil diperbarui!' });
    });
});

// 12. API Tambah Ruangan Baru
app.post('/api/ruangan', (req, res) => {
  const { gedung_id, nama_ruangan, lantai, kapasitas } = req.body;
  db.query('INSERT INTO ruangan (gedung_id, nama_ruangan, lantai, kapasitas) VALUES (?, ?, ?, ?)',
    [gedung_id, nama_ruangan, lantai, kapasitas], (err, results) => {
      if (err) return res.status(500).json({ message: 'Gagal tambah ruangan', error: err });
      res.json({ status: 200, message: 'Ruangan berhasil ditambahkan!' });
    });
});

// 13. API Edit Ruangan
app.put('/api/ruangan/:id', (req, res) => {
  const { nama_ruangan, lantai, kapasitas } = req.body;
  db.query('UPDATE ruangan SET nama_ruangan = ?, lantai = ?, kapasitas = ? WHERE id = ?',
    [nama_ruangan, lantai, kapasitas, req.params.id], (err, results) => {
      if (err) return res.status(500).json({ message: 'Gagal edit ruangan', error: err.message });
      res.json({ status: 200, message: 'Ruangan berhasil diupdate!' });
    });
});

// 14. API Hapus Ruangan
app.delete('/api/ruangan/:id', (req, res) => {
  db.query('DELETE FROM ruangan WHERE id = ?', [req.params.id], (err, results) => {
    if (err) return res.status(500).json({ message: 'Gagal hapus ruangan', error: err.message });
    res.json({ status: 200, message: 'Ruangan berhasil dihapus!' });
  });
});

// 15. API Registrasi (Daftar Akun Baru)
app.post('/api/register', (req, res) => {
  const { nama, email, password } = req.body;

  if (!nama || !email || !password) {
    return res.status(400).json({ status: 400, message: 'Semua kolom harus diisi!' });
  }

  const cleanEmail = email.trim().toLowerCase();

  db.query('SELECT * FROM users WHERE email = ?', [cleanEmail], (err, results) => {
    if (err) return res.status(500).json({ message: 'Error database', error: err });

    if (results.length > 0) {
      return res.status(400).json({ message: 'Email sudah digunakan!' });
    }

    db.query('INSERT INTO users (nama, email, password, role, is_verified) VALUES (?, ?, ?, "mahasiswa", 1)',
      [nama.trim(), cleanEmail, password], (err, results) => {
        if (err) return res.status(500).json({ message: 'Gagal mendaftar', error: err });
        res.json({ status: 200, message: 'Registrasi berhasil! Silakan login.' });
      });
  });
});

// 16. API Tambah Akun Penjaga (Khusus Admin)
app.post('/api/tambah-penjaga', (req, res) => {
  const { nama, email, password } = req.body;

  db.query('SELECT * FROM users WHERE email = ?', [email], (err, results) => {
    if (err) return res.status(500).json({ message: 'Error database', error: err });
    if (results.length > 0) return res.status(400).json({ message: 'Email sudah digunakan!' });

    db.query('INSERT INTO users (nama, email, password, role) VALUES (?, ?, ?, "penjaga")',
      [nama, email, password], (err, results) => {
        if (err) return res.status(500).json({ message: 'Gagal menambah penjaga', error: err });
        res.json({ status: 200, message: 'Akun Penjaga berhasil dibuat!' });
      });
  });
});

// 17. API Ambil Semua Users (Khusus Admin)
app.get('/api/users', (req, res) => {
  db.query('SELECT id, nama, email, role FROM users ORDER BY id DESC', (err, results) => {
    if (err) return res.status(500).json({ message: 'Error', error: err });
    res.json({ status: 200, data: results });
  });
});

// 18. API Hapus User (Khusus Admin)
app.delete('/api/users/:id', (req, res) => {
  const userId = req.params.id;
  db.query('DELETE FROM users WHERE id = ?', [userId], (err, results) => {
    if (err) return res.status(500).json({ message: 'Gagal hapus user', error: err });
    res.json({ status: 200, message: 'Akun berhasil dihapus!' });
  });
});

// 21. API Edit User (Khusus Admin)
app.put('/api/users/:id', (req, res) => {
  const { nama, email, password } = req.body;
  const userId = req.params.id;

  if (password) {
    db.query('UPDATE users SET nama = ?, email = ?, password = ? WHERE id = ?',
      [nama, email, password, userId], (err, results) => {
        if (err) return res.status(500).json({ message: 'Gagal edit user', error: err });
        res.json({ status: 200, message: 'Akun dan password berhasil diperbarui!' });
      });
  } else {
    db.query('UPDATE users SET nama = ?, email = ? WHERE id = ?',
      [nama, email, userId], (err, results) => {
        if (err) return res.status(500).json({ message: 'Gagal edit user', error: err });
        res.json({ status: 200, message: 'Akun berhasil diperbarui!' });
      });
  }
});

// 19. API Ambil SEMUA Gedung (Khusus Admin)
app.get('/api/semua-gedung', (req, res) => {
  const query = `
    SELECT g.*, u.nama AS nama_penjaga, COUNT(r.id) AS total_ruangan 
    FROM gedung g 
    LEFT JOIN users u ON g.penjaga_id = u.id
    LEFT JOIN ruangan r ON g.id = r.gedung_id
    GROUP BY g.id
    ORDER BY g.id ASC
  `;
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ message: 'Error', error: err });
    res.json({ status: 200, data: results });
  });
});

// 20. API Ambil SEMUA Reservasi (Khusus Admin)
app.get('/api/semua-reservasi', (req, res) => {
  const query = `
    SELECT r.*, u.nama AS nama_mahasiswa, ru.nama_ruangan, g.nama_gedung 
    FROM reservasi r
    JOIN users u ON r.user_id = u.id
    JOIN ruangan ru ON r.ruangan_id = ru.id
    JOIN gedung g ON ru.gedung_id = g.id
    ORDER BY r.created_at DESC
  `;
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ message: 'Error', error: err });
    res.json({ status: 200, data: results });
  });
});

// 22. Jalankan Server
const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server Node.js berjalan di http://localhost:${PORT}`);
  console.log(`🌐 Server dapat diakses dari jaringan lokal di port ${PORT}`);
});
