export const paymentMethods = [
  { id: 'qr', label: 'Mã QR', logo: 'qr', image: '/images/payments/vietqr.png', available: true },
  { id: 'domestic_card', label: 'Thẻ nội địa', logo: 'card', detail: 'Thanh toán bảo mật qua VNPay', available: true },
  { id: 'international_card', label: 'Thẻ quốc tế', logo: 'card', detail: 'Thanh toán bảo mật qua VNPay', available: true },
  { id: 'shopeepay', label: 'Ví ShopeePay', logo: 'shopeepay', logoText: 'S Pay', image: '/images/payments/shopeepay.png', available: true },
  { id: 'momo', label: 'Ví MoMo', logo: 'momo', logoText: 'MoMo', image: '/images/payments/momo.png', available: true },
  { id: 'zalopay', label: 'Ví ZaloPay', logo: 'zalopay', logoText: 'ZaloPay', image: '/images/payments/zalopay.png', available: true },
];

export const supportedPaymentMethodIds = paymentMethods
  .filter((method) => method.available)
  .map((method) => method.id);

const legacyPaymentMethodLabels = {
  cinema: 'Thanh toán tại rạp',
  bank_transfer: 'Chuyển khoản theo hướng dẫn của Admin',
};

export function paymentMethodLabel(id) {
  return paymentMethods.find((method) => method.id === id)?.label
    ?? legacyPaymentMethodLabels[id]
    ?? 'Chưa xác định';
}
