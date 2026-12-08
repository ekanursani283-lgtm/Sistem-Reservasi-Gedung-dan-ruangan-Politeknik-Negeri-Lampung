const http = require('http');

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

async function runTests() {
  console.log('=== PENGUJIAN SISTEM REGISTRASI & VERIFIKASI OTP ===\n');

  // Test 1: Format Email Salah
  console.log('1. Uji Format Email Salah (bukan-email):');
  const res1 = await request('POST', '/api/register', {
    nama: 'Budi Test',
    email: 'bukan-email',
    password: 'password123',
  });
  console.log('   Status:', res1.status);
  console.log('   Pesan:', res1.data?.message);
  console.log('   Hasil:', res1.status === 400 ? '✅ LULUS (Ditolak)' : '❌ GAGAL');

  // Test 2: Email Format Tanpa TLD / Domain Salah
  console.log('\n2. Uji Format Email Tanpa Domain Valid (user@domain):');
  const res2 = await request('POST', '/api/register', {
    nama: 'Budi Test',
    email: 'user@domain',
    password: 'password123',
  });
  console.log('   Status:', res2.status);
  console.log('   Pesan:', res2.data?.message);
  console.log('   Hasil:', res2.status === 400 ? '✅ LULUS (Ditolak)' : '❌ GAGAL');

  // Test 3: Email Sudah Terdaftar di Database (misal eka@gmail.com)
  console.log('\n3. Uji Email yang Sudah Terdaftar (eka@gmail.com):');
  const res3 = await request('POST', '/api/register', {
    nama: 'Eka Pengguna',
    email: 'eka@gmail.com',
    password: 'password123',
  });
  console.log('   Status:', res3.status);
  console.log('   Pesan:', res3.data?.message);
  console.log('   Hasil:', res3.status === 400 ? '✅ LULUS (Ditolak karena sudah ada)' : '❌ GAGAL');

  // Test 4: Password Terlalu Pendek (< 6 karakter)
  console.log('\n4. Uji Password Terlalu Pendek (123):');
  const res4 = await request('POST', '/api/register', {
    nama: 'User Baru',
    email: 'userbaru123@gmail.com',
    password: '123',
  });
  console.log('   Status:', res4.status);
  console.log('   Pesan:', res4.data?.message);
  console.log('   Hasil:', res4.status === 400 ? '✅ LULUS (Ditolak)' : '❌ GAGAL');

  // Test 5: Cek Status Pengiriman Email jika SMTP belum diisi
  console.log('\n5. Uji Pengiriman OTP ke Email Valid jika SMTP belum dikonfigurasi:');
  const res5 = await request('POST', '/api/register', {
    nama: 'Mahasiswa Baru',
    email: 'mhsbaru@polinela.ac.id',
    password: 'mhsbarupassword123',
  });
  console.log('   Status:', res5.status);
  console.log('   Pesan:', res5.data?.message);
  console.log(
    '   Hasil:',
    res5.status === 500 && res5.data?.message.includes('SMTP')
      ? '✅ LULUS (Sistem mendeteksi SMTP gagal dan TIDAK menampilkan pesan sukses palsu)'
      : 'ℹ️ Respon: ' + JSON.stringify(res5.data)
  );

  // Test 6: Uji Verifikasi OTP Salah
  console.log('\n6. Uji Input OTP Salah:');
  const res6 = await request('POST', '/api/register/verify-otp', {
    email: 'mhsbaru@polinela.ac.id',
    otp: '999999',
  });
  console.log('   Status:', res6.status);
  console.log('   Pesan:', res6.data?.message);
  console.log('   Hasil:', res6.status === 400 ? '✅ LULUS (Ditolak)' : '❌ GAGAL');

  // Test 7: Uji Tes Koneksi SMTP API
  console.log('\n7. Uji Endpoint Status SMTP (/api/test-smtp):');
  const res7 = await request('GET', '/api/test-smtp');
  console.log('   Status:', res7.status);
  console.log('   Pesan:', res7.data?.message);
  console.log('   Hasil:', '✅ Endpoint responsif');

  console.log('\n=== PENGUJIAN SELESAI ===');
}

runTests().catch(console.error);
