import crypto from 'node:crypto';

const VNPAY_PAYMENT_URL = 'https://pay.vnpay.vn/vpcpay.html';

function hmac(algorithm, secret, value) {
  return crypto.createHmac(algorithm, secret).update(value, 'utf8').digest('hex');
}

function compareNames([left], [right]) {
  return left < right ? -1 : left > right ? 1 : 0;
}

function signatureMatches(expected, actual) {
  if (typeof actual !== 'string' || !/^[a-f\d]+$/i.test(actual) || actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(actual, 'hex'));
}

function vnpaySignableString(params) {
  const entries = Object.entries(params)
    .filter(([key, value]) => key.startsWith('vnp_') && key !== 'vnp_SecureHash' && key !== 'vnp_SecureHashType' && value !== undefined && value !== null && value !== '')
    .sort(compareNames);
  return new URLSearchParams(entries.map(([key, value]) => [key, String(value)])).toString();
}

export function createVnpaySignature(params, secret) {
  return hmac('sha512', secret, vnpaySignableString(params));
}

export function verifyVnpaySignature(params, secret) {
  if (typeof secret !== 'string' || !secret || typeof params?.vnp_SecureHash !== 'string') return false;
  return signatureMatches(createVnpaySignature(params, secret), params.vnp_SecureHash);
}

function providerDate(date) {
  return new Date(date.getTime() + 7 * 60 * 60 * 1000).toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
}

export function createVnpayPaymentUrl({ booking, config, publicUrl, ipAddress }) {
  const params = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: config.tmnCode,
    vnp_Amount: String(booking.total * 100),
    vnp_CurrCode: 'VND',
    vnp_TxnRef: booking.payment.providerOrderId,
    vnp_OrderInfo: `Thanh toan ve Vibe ${booking.reference}`,
    vnp_OrderType: 'other',
    ...(booking.paymentMethod === 'domestic_card' ? { vnp_BankCode: 'VNBANK' } : {}),
    ...(booking.paymentMethod === 'international_card' ? { vnp_BankCode: 'INTCARD' } : {}),
    vnp_Locale: 'vn',
    vnp_ReturnUrl: `${publicUrl}/api/payments/vnpay/return`,
    vnp_IpAddr: ipAddress || '127.0.0.1',
    vnp_CreateDate: providerDate(new Date(booking.createdAt)),
    vnp_ExpireDate: providerDate(new Date(booking.expiresAt)),
  };
  params.vnp_SecureHash = createVnpaySignature(params, config.hashSecret);
  const query = new URLSearchParams(Object.entries(params).filter(([key]) => key !== 'vnp_SecureHash').sort(compareNames));
  query.set('vnp_SecureHash', params.vnp_SecureHash);
  return `${VNPAY_PAYMENT_URL}?${query.toString()}`;
}

