/**
 * Centralized store defaults resolved strictly from environment variables.
 * Never hardcode real phone numbers, UPI VPAs, or admin credentials in source.
 */
export function getDefaultStoreSettings() {
  return {
    upiId: (import.meta.env.VITE_BOUTIQUE_UPI_ID || '').trim(),
    merchantName: (import.meta.env.VITE_BOUTIQUE_MERCHANT_NAME || 'Sarita Fashions').trim(),
    whatsappPhone: (import.meta.env.VITE_BOUTIQUE_PHONE || '').replace(/\D/g, ''),
    deliveryMode: 'not_set',
    deliveryCharge: 0
  };
}

/**
 * Builds a WhatsApp click-to-chat URL if a valid number is configured, else returns null.
 */
export function buildWhatsAppUrl(phone, message) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 10) return null;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
