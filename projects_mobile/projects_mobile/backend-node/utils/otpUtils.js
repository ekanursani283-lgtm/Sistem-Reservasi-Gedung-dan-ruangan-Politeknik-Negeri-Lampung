const crypto = require('crypto');

const OTP_SECRET = process.env.OTP_SECRET || 'polinela-super-secure-otp-secret-key-2026';

/**
 * Validasi ketat format email RFC 5322
 */
function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const clean = email.trim();
  if (clean.length < 5 || clean.length > 100) return false;

  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  if (!emailRegex.test(clean)) return false;

  // Pastikan domain memiliki ekstensi yang valid
  const parts = clean.split('@');
  if (parts.length !== 2) return false;
  const domain = parts[1];
  const domainParts = domain.split('.');
  if (domainParts.length < 2) return false;
  const tld = domainParts[domainParts.length - 1];
  if (tld.length < 2) return false;

  return true;
}

/**
 * Hasilkan kode OTP 6 digit acak yang aman
 */
function generateOtpCode() {
  return crypto.randomInt(100000, 1000000).toString();
}

/**
 * Hash kode OTP menggunakan HMAC-SHA256 agar tidak tersimpan sebagai plaintext di database
 */
function hashOtp(otp) {
  return crypto.createHmac('sha256', OTP_SECRET).update(otp.trim()).digest('hex');
}

/**
 * Verifikasi kode OTP dengan aman (timing-safe)
 */
function verifyOtpHash(inputOtp, storedHash) {
  try {
    const inputHash = hashOtp(inputOtp);
    return crypto.timingSafeEqual(Buffer.from(inputHash, 'utf8'), Buffer.from(storedHash, 'utf8'));
  } catch (err) {
    return false;
  }
}

module.exports = {
  isValidEmail,
  generateOtpCode,
  hashOtp,
  verifyOtpHash,
};
