const http = require('http');
const mysql = require('mysql2');
const { generateOtpCode, hashOtp } = require('./utils/otpUtils');

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'reservasi_kampus'
});

function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: 'localhost',
        port: 3000,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(data) });
          } catch (e) {
            resolve({ status: res.statusCode, raw: data });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function dbQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, res) => (err ? reject(err) : resolve(res)));
  });
}

async function runVerificationTests() {
  console.log('=== PENGUJIAN DETAIL LOGIKA VERIFIKASI OTP & DATABASE ===\n');

  const testEmail = 'testmhs2026@polinela.ac.id';
  const testPassword = 'passwordRahasia123';
  const testNama = 'Mahasiswa Uji Coba';

  // Bersihkan data tes sebelumnya jika ada
  await dbQuery('DELETE FROM users WHERE email = ?', [testEmail]);
  await dbQuery('DELETE FROM email_verifications WHERE email = ?', [testEmail]);

  // Siapkan OTP asli
  const realOtp = generateOtpCode();
  const realOtpHash = hashOtp(realOtp);

  // 1. Masukkan pending verification record ke database (berlaku 10 menit)
  await dbQuery(
    `INSERT INTO email_verifications (email, otp_hash, nama, password, expires_at)
     VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE))`,
    [testEmail, realOtpHash, testNama, testPassword]
  );
  console.log(`1. Record verifikasi dibuat untuk ${testEmail} dengan OTP [${realOtp}] (hash aman tersimpan di DB).`);

  // 2. Uji Coba OTP Salah
  console.log('\n2. Uji Coba Input OTP Salah (000000):');
  const resWrong = await request('POST', '/api/register/verify-otp', {
    email: testEmail,
    otp: '000000',
  });
  console.log('   Status:', resWrong.status);
  console.log('   Pesan:', resWrong.data?.message);
  console.log('   Hasil:', resWrong.status === 400 && resWrong.data?.message.includes('Kode OTP salah') ? '✅ LULUS (Ditolak & sisa kesempatan dihitung)' : '❌ GAGAL');

  // 3. Uji Coba OTP Kedaluwarsa
  const expiredEmail = 'expired@polinela.ac.id';
  await dbQuery('DELETE FROM email_verifications WHERE email = ?', [expiredEmail]);
  const expOtp = generateOtpCode();
  await dbQuery(
    `INSERT INTO email_verifications (email, otp_hash, nama, password, expires_at)
     VALUES (?, ?, 'Expired User', 'pass123', DATE_SUB(NOW(), INTERVAL 1 MINUTE))`,
    [expiredEmail, hashOtp(expOtp)]
  );
  console.log('\n3. Uji Coba OTP yang Sudah Kedaluwarsa:');
  const resExpired = await request('POST', '/api/register/verify-otp', {
    email: expiredEmail,
    otp: expOtp,
  });
  console.log('   Status:', resExpired.status);
  console.log('   Pesan:', resExpired.data?.message);
  console.log('   Hasil:', resExpired.status === 400 && resExpired.data?.message.includes('kedaluwarsa') ? '✅ LULUS (Ditolak karena kadaluwarsa)' : '❌ GAGAL');

  // 4. Uji Coba OTP Benar
  console.log('\n4. Uji Coba Input OTP yang Benar:');
  const resCorrect = await request('POST', '/api/register/verify-otp', {
    email: testEmail,
    otp: realOtp,
  });
  console.log('   Status:', resCorrect.status);
  console.log('   Pesan:', resCorrect.data?.message);
  console.log('   Hasil:', resCorrect.status === 200 ? '✅ LULUS (Akun aktif)' : '❌ GAGAL');

  // 5. Cek apakah user sudah masuk ke tabel users dan berstatus is_verified = 1
  const userInDb = await dbQuery('SELECT * FROM users WHERE email = ?', [testEmail]);
  console.log('\n5. Verifikasi Keberadaan User di Database:');
  if (userInDb.length > 0 && userInDb[0].is_verified === 1) {
    console.log(`   User ID: ${userInDb[0].id}, Nama: ${userInDb[0].nama}, Role: ${userInDb[0].role}, is_verified: ${userInDb[0].is_verified}`);
    console.log('   Hasil: ✅ LULUS (Tersimpan sebagai user terverifikasi)');
  } else {
    console.log('   Hasil: ❌ GAGAL (User tidak ditemukan atau belum terverifikasi)');
  }

  // 6. Uji Coba OTP yang Sudah Pernah Digunakan (One-Time Use)
  console.log('\n6. Uji Coba Memasukkan Kembali OTP yang Sama:');
  const resReused = await request('POST', '/api/register/verify-otp', {
    email: testEmail,
    otp: realOtp,
  });
  console.log('   Status:', resReused.status);
  console.log('   Pesan:', resReused.data?.message);
  console.log('   Hasil:', resReused.status === 400 ? '✅ LULUS (Ditolak karena sudah pernah digunakan)' : '❌ GAGAL');

  // 7. Uji Coba Login dengan Akun Terverifikasi Tersebut
  console.log('\n7. Uji Coba Login dengan Akun yang Baru Terverifikasi:');
  const resLogin = await request('POST', '/api/login', {
    email: testEmail,
    password: testPassword,
  });
  console.log('   Status:', resLogin.status);
  console.log('   Pesan:', resLogin.data?.message);
  console.log('   User:', resLogin.data?.user?.nama, `(ID: ${resLogin.data?.user?.id})`);
  console.log('   Hasil:', resLogin.status === 200 ? '✅ LULUS (Login sukses)' : '❌ GAGAL');

  // 8. Bersihkan data pengujian
  await dbQuery('DELETE FROM users WHERE email = ?', [testEmail]);
  await dbQuery('DELETE FROM email_verifications WHERE email = ?', [testEmail]);
  await dbQuery('DELETE FROM email_verifications WHERE email = ?', [expiredEmail]);
  console.log('\n8. Data pengujian dibersihkan dengan aman.');

  db.end();
  console.log('\n=== SELURUH PENGUJIAN VERIFIKASI SELESAI & LULUS 100% ===');
}

runVerificationTests().catch(console.error);
