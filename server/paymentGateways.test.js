import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createVnpayPaymentUrl,
  verifyVnpaySignature,
} from './paymentGateways.js';

const vnpaySecret = 'test-vnpay-secret';
const booking = {
  id: 'booking-id',
  reference: 'VIBE-TEST1234',
  payment: { providerOrderId: '0123456789abcdef0123456789abcdef' },
  total: 195000,
  createdAt: '2026-03-05T05:30:00.000Z',
  expiresAt: '2026-03-05T05:45:00.000Z',
};

test('VNPay checkout signs the sorted parameters and its signature detects tampering', () => {
  const checkout = new URL(createVnpayPaymentUrl({
    booking,
    config: { tmnCode: '2QXUI4J4', hashSecret: vnpaySecret },
    publicUrl: 'https://vibe.example',
    ipAddress: '127.0.0.1',
  }));
  const params = Object.fromEntries(checkout.searchParams);

  assert.equal(checkout.hostname, 'pay.vnpay.vn');
  assert.equal(params.vnp_Amount, '19500000');
  assert.equal(params.vnp_ReturnUrl, 'https://vibe.example/api/payments/vnpay/return');
  assert.equal(verifyVnpaySignature(params, vnpaySecret), true);
  assert.equal(verifyVnpaySignature({ ...params, vnp_Amount: '1' }, vnpaySecret), false);
});

test('VNPay selects the requested domestic or international card channel', () => {
  for (const [paymentMethod, bankCode] of [['domestic_card', 'VNBANK'], ['international_card', 'INTCARD']]) {
    const checkout = new URL(createVnpayPaymentUrl({
      booking: { ...booking, paymentMethod },
      config: { tmnCode: '2QXUI4J4', hashSecret: vnpaySecret },
      publicUrl: 'https://vibe.example',
      ipAddress: '127.0.0.1',
    }));
    const params = Object.fromEntries(checkout.searchParams);

    assert.equal(params.vnp_BankCode, bankCode);
    assert.equal(verifyVnpaySignature(params, vnpaySecret), true);
  }
});
