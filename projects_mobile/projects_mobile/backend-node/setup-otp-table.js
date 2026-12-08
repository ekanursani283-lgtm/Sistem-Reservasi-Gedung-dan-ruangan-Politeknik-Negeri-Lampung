const mysql = require('mysql2');

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'reservasi_kampus'
});

db.connect((err) => {
  if (err) {
    console.error('❌ Gagal konek DB:', err);
    process.exit(1);
  }
  console.log('✅ Terhubung ke database MySQL');

  // Buat tabel email_verifications jika belum ada
  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS email_verifications (
      id INT AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(100) NOT NULL,
      otp_hash VARCHAR(255) NOT NULL,
      nama VARCHAR(100) NOT NULL,
      password VARCHAR(255) NOT NULL,
      expires_at DATETIME NOT NULL,
      attempts INT DEFAULT 0,
      is_used TINYINT(1) DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_email_active (email, is_used, expires_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
  `;

  db.query(createTableQuery, (err, res) => {
    if (err) {
      console.error('❌ Gagal membuat tabel email_verifications:', err);
      process.exit(1);
    }
    console.log('✅ Tabel email_verifications siap digunakan!');

    // Cek kolom di tabel users apakah ada is_verified
    db.query("SHOW COLUMNS FROM users LIKE 'is_verified'", (err, columns) => {
      if (err) {
        console.error('❌ Gagal cek kolom users:', err);
        process.exit(1);
      }
      if (columns.length === 0) {
        console.log('Menambahkan kolom is_verified ke tabel users...');
        db.query("ALTER TABLE users ADD COLUMN is_verified TINYINT(1) DEFAULT 1 AFTER role", (err) => {
          if (err) {
            console.error('❌ Gagal tambah kolom is_verified:', err);
          } else {
            console.log('✅ Kolom is_verified berhasil ditambahkan ke tabel users!');
          }
          db.end();
        });
      } else {
        console.log('✅ Kolom is_verified sudah ada di tabel users.');
        db.end();
      }
    });
  });
});
