require('dotenv').config();
const { sendOtpEmail, testSmtpConnection } = require('./services/emailService');

async function main() {
  console.log('=== TES PENGIRIMAN EMAIL SUNGGUHAN VIA GMAIL SMTP ===\n');

  console.log('Konfigurasi SMTP yang dibaca dari .env:');
  console.log('• SMTP_HOST   :', process.env.SMTP_HOST || 'smtp.gmail.com');
  console.log('• SMTP_PORT   :', process.env.SMTP_PORT || '587');
  console.log('• SMTP_SECURE :', process.env.SMTP_SECURE || 'false');
  console.log('• SMTP_USER   :', process.env.SMTP_USER || '(belum diisi)');
  console.log('• SMTP_PASS   :', process.env.SMTP_PASS ? '******** (terisi ' + process.env.SMTP_PASS.replace(/\s+/g, '').length + ' karakter)' : '(belum diisi)');
  console.log('');

  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.error('❌ Kredensial belum diisi di backend-node/.env!');
    console.error('Silakan buka file backend-node/.env dan masukkan:');
    console.error('SMTP_USER=emailanda@gmail.com');
    console.error('SMTP_PASS=app_password_16_digit');
    process.exit(1);
  }

  // 1. Verifikasi koneksi ke Google SMTP server
  console.log('1. Menghubungi server smtp.gmail.com...');
  try {
    await testSmtpConnection();
    console.log('✅ Koneksi & Autentikasi ke Gmail SMTP Berhasil!\n');
  } catch (err) {
    console.error('❌ Gagal terhubung ke Gmail SMTP:', err.message);
    if (err.message.includes('Username and Password not accepted') || err.message.includes('BadCredentials')) {
      console.error('\n⚠️ Kemungkinan penyebab:');
      console.error('1. Anda menggunakan password akun biasa, bukan "App Password".');
      console.error('2. Verifikasi 2 Langkah (2-Step Verification) belum aktif di akun Google Anda.');
      console.error('3. App Password yang dimasukkan salah ketik.');
    }
    process.exit(1);
  }

  // 2. Kirim email uji coba
  const targetEmail = process.argv[2] || process.env.SMTP_USER;
  const testOtp = Math.floor(100000 + Math.random() * 900000).toString();

  console.log(`2. Mengirimkan email verifikasi uji coba ke: ${targetEmail}...`);
  try {
    const info = await sendOtpEmail(targetEmail, testOtp, 'Pengguna POLINELA');
    console.log('✅ EMAIL BERHASIL DIKIRIM!');
    console.log('• Message ID :', info.messageId);
    console.log('• Response   :', info.response);
    console.log('• Kode OTP   :', testOtp);
    console.log('\nSilakan periksa kotak masuk (Inbox) atau folder Spam pada email:', targetEmail);
  } catch (err) {
    console.error('❌ Gagal mengirimkan email:', err.message);
    process.exit(1);
  }
}

main();
