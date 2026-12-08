const nodemailer = require('nodemailer');
const path = require('path');
const dotenv = require('dotenv');

const ENV_PATH = path.join(__dirname, '../.env');
dotenv.config({ path: ENV_PATH });

/**
 * Cek apakah sistem berjalan dalam MODE TESTING
 */
function isTestMode() {
  dotenv.config({ path: ENV_PATH, override: true });
  return process.env.OTP_TEST_MODE === 'true';
}

/**
 * Cek apakah kredensial SMTP institusi telah dikonfigurasi di environment variables
 */
function isSmtpConfigured() {
  dotenv.config({ path: ENV_PATH, override: true });
  // Jika Mode Testing aktif, sistem diizinkan membuat OTP tanpa koneksi SMTP
  if (process.env.OTP_TEST_MODE === 'true') {
    return true;
  }
  const user = process.env.SMTP_USER ? process.env.SMTP_USER.trim() : '';
  const pass = process.env.SMTP_PASS ? process.env.SMTP_PASS.trim() : '';
  return Boolean(user && pass);
}

/**
 * Buat reusable transporter untuk mengirim email via SMTP Institusi / Kampus
 */
function getTransporter() {
  dotenv.config({ path: ENV_PATH, override: true });
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const user = process.env.SMTP_USER ? process.env.SMTP_USER.trim() : '';
  const pass = process.env.SMTP_PASS ? process.env.SMTP_PASS.trim() : '';

  if (!user || !pass) {
    throw new Error(
      'Layanan email institusi belum dikonfigurasi. Kredensial SMTP resmi kampus (SMTP_USER & SMTP_PASS) belum diisi di file .env.'
    );
  }

  // Jika menggunakan Google Workspace / Gmail App Password, bersihkan spasi
  const cleanPass = host.includes('gmail') ? pass.replace(/\s+/g, '') : pass;

  const rejectUnauthorized = process.env.SMTP_TLS_REJECT_UNAUTHORIZED !== 'false';

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass: cleanPass,
    },
    tls: {
      rejectUnauthorized,
    },
  });
}

/**
 * Format template email HTML modern dengan identitas resmi POLINELA
 */
function generateEmailHtml(otpCode, recipientName) {
  return `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Kode Verifikasi Akun POLINELA</title>
  </head>
  <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f1f5f9; padding: 30px 15px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" style="max-width: 540px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
            
            <!-- Header POLINELA -->
            <tr>
              <td style="background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%); padding: 32px 24px; text-align: center;">
                <h1 style="margin: 0; color: #ffffff; font-size: 22px; font-weight: 800; letter-spacing: 0.5px;">POLITEKNIK NEGERI LAMPUNG</h1>
                <p style="margin: 6px 0 0; color: #bfdbfe; font-size: 13px; font-weight: 500;">Sistem Monitoring Gedung & Reservasi Kampus</p>
              </td>
            </tr>

            <!-- Content Body -->
            <tr>
              <td style="padding: 32px 28px;">
                <p style="margin: 0 0 16px; font-size: 16px; color: #1e293b; font-weight: 600;">
                  Halo, ${recipientName || 'Civitas Akademika'}!
                </p>
                <p style="margin: 0 0 24px; font-size: 14px; color: #475569; line-height: 1.6;">
                  Terima kasih telah mendaftar di <strong>POLINELA Monitoring Gedung</strong>. Untuk memastikan keabsahan akun Anda, silakan gunakan kode OTP (One-Time Password) di bawah ini:
                </p>

                <!-- OTP Code Box -->
                <div style="background-color: #f8fafc; border: 2px dashed #3b82f6; border-radius: 12px; padding: 22px; text-align: center; margin: 24px 0;">
                  <span style="display: block; font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px;">Kode Verifikasi Anda</span>
                  <div style="font-size: 34px; font-weight: 800; letter-spacing: 8px; color: #1e3a8a; font-family: 'Courier New', Courier, monospace;">
                    ${otpCode}
                  </div>
                </div>

                <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px 14px; border-radius: 6px; margin: 20px 0;">
                  <p style="margin: 0; font-size: 13px; color: #92400e; line-height: 1.5;">
                    ⚠️ <strong>Perhatian:</strong> Kode ini berlaku selama <strong>10 menit</strong> dan hanya dapat digunakan 1 kali. Jangan bagikan kode ini kepada siapapun demi keamanan akun Anda.
                  </p>
                </div>

                <p style="margin: 24px 0 0; font-size: 13px; color: #64748b; line-height: 1.5;">
                  Jika Anda tidak merasa melakukan pendaftaran akun di platform POLINELA, silakan abaikan email ini.
                </p>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 24px; text-align: center;">
                <p style="margin: 0; font-size: 12px; color: #94a3b8; line-height: 1.4;">
                  © ${new Date().getFullYear()} Politeknik Negeri Lampung. Seluruh hak cipta dilindungi undang-undang.<br>
                  Jl. Soekarno Hatta No. 10, Rajabasa, Bandar Lampung
                </p>
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>
  `;
}

/**
 * Kirim email OTP dengan penanganan Mode Testing & SMTP Nyata
 */
async function sendOtpEmail(toEmail, otpCode, recipientName) {
  // 1. Jika dalam MODE TESTING: cetak OTP ke terminal backend secara jelas
  if (isTestMode()) {
    const now = new Date();
    const expireTime = new Date(now.getTime() + 10 * 60 * 1000).toLocaleTimeString('id-ID');

    console.log('');
    console.log('╔══════════════════════════════════════════════════════════════════════╗');
    console.log('║               🟡 [MODE TESTING AKTIF] KODE OTP POLINELA              ║');
    console.log('╠══════════════════════════════════════════════════════════════════════╣');
    console.log(`║  Penerima    : ${recipientName} (${toEmail})`.padEnd(71) + '║');
    console.log(`║  KODE OTP    : >>>  ${otpCode}  <<<`.padEnd(71) + '║');
    console.log(`║  Masa Berlaku: 10 Menit (Hingga ${expireTime})`.padEnd(71) + '║');
    console.log('║  Keamanan    : Terenkripsi HMAC-SHA256 di Database (One-Time Use)    ║');
    console.log('║  Status      : Akun hanya aktif setelah kode OTP di atas dimasukkan  ║');
    console.log('║  Catatan     : Ubah OTP_TEST_MODE=false di .env untuk mode produksi  ║');
    console.log('╚══════════════════════════════════════════════════════════════════════╝');
    console.log('');

    return {
      testMode: true,
      messageId: 'test-otp-' + Date.now(),
      response: 'OTP logged to backend terminal (MODE TESTING)'
    };
  }

  // 2. Mode Produksi: Kirimkan email sungguhan via SMTP
  const transporter = getTransporter();

  const fromName = process.env.SMTP_FROM_NAME || 'POLINELA Monitoring Gedung';
  const fromEmail = process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER;

  const mailOptions = {
    from: `"${fromName}" <${fromEmail}>`,
    to: toEmail,
    subject: `${otpCode} adalah Kode Verifikasi Pendaftaran POLINELA Anda`,
    text: `Halo ${recipientName},\n\nKode verifikasi akun POLINELA Anda adalah: ${otpCode}\n\nKode ini hanya berlaku selama 10 menit. Jangan berikan kode ini kepada siapapun.`,
    html: generateEmailHtml(otpCode, recipientName),
  };

  const info = await transporter.sendMail(mailOptions);
  return info;
}

/**
 * Tes koneksi SMTP Institusi
 */
async function testSmtpConnection() {
  if (isTestMode()) {
    return true;
  }
  const transporter = getTransporter();
  return await transporter.verify();
}

module.exports = {
  isTestMode,
  isSmtpConfigured,
  sendOtpEmail,
  testSmtpConnection,
};
