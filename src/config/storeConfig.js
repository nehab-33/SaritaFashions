/**
 * Shared charge policy metadata for admin settings and storefront pricing.
 */
export const STORE_CHARGE_FIELDS = [
  {
    key: 'delivery',
    modeKey: 'deliveryMode',
    amountKey: 'deliveryCharge',
    label: 'Delivery Charges Policy',
    overviewLabel: 'Delivery Charges',
    amountLabel: 'Fixed Delivery Fee (₹)',
    placeholder: 'e.g. 120',
    notSetOption: 'Not Set (Do not show delivery charges)',
    freeOption: 'Free Delivery (Show FREE in checkout)',
    paidOption: 'Fixed Delivery Charge (₹)',
    freeBadge: 'FREE Delivery',
    helperText: "When Not Set, shoppers won't see any delivery line or free-shipping promise."
  },
  {
    key: 'cod',
    modeKey: 'codMode',
    amountKey: 'codFee',
    label: 'Cash on Delivery (COD) Policy',
    overviewLabel: 'Cash on Delivery',
    amountLabel: 'COD Handling Fee (₹)',
    placeholder: 'e.g. 60',
    notSetOption: 'Disabled / Not Set (UPI / QR Pay only)',
    freeOption: 'Enabled — No Extra Fee (₹0)',
    paidOption: 'Enabled — Fixed Handling Fee (₹)',
    freeBadge: 'Enabled (No Extra Fee)',
    helperText: 'When Disabled, checkout accepts UPI / QR Pay only without mentioning COD.'
  },
  {
    key: 'fallPico',
    modeKey: 'fallPicoMode',
    amountKey: 'fallPicoFee',
    label: 'Saree Fall, Edging & Pico Add-On',
    overviewLabel: 'Fall & Pico Add-On',
    amountLabel: 'Fall & Pico Fee (₹)',
    placeholder: 'e.g. 199',
    notSetOption: 'Not Offered / Hidden',
    freeOption: 'Complimentary (Free / ₹0)',
    paidOption: 'Custom Fee (₹)',
    freeBadge: 'Complimentary (₹0)',
    helperText: 'Opt-in finishing checkbox on sarees (hidden when Not Offered).'
  },
  {
    key: 'stitchedBlouse',
    modeKey: 'stitchedBlouseMode',
    amountKey: 'stitchedBlouseFee',
    label: 'Custom Blouse Stitching Add-On',
    overviewLabel: 'Blouse Stitching',
    amountLabel: 'Custom Stitching Fee (₹)',
    placeholder: 'e.g. 899',
    notSetOption: 'Not Offered / Hidden',
    freeOption: 'Complimentary (Free / ₹0)',
    paidOption: 'Custom Fee (₹)',
    freeBadge: 'Complimentary (₹0)',
    helperText:
      'Opt-in bespoke blouse stitching checkbox on product pages (hidden when Not Offered).'
  }
];

/**
 * Resolves a stored charge policy ('not_set' | 'free' | 'paid') into { mode, enabled, fee }.
 */
export function resolveFeePolicy(mode, amount) {
  const normalizedMode = mode === 'free' || mode === 'paid' ? mode : 'not_set';
  const parsedAmount = Math.max(0, Math.round(Number(amount) || 0));
  if (normalizedMode === 'paid' && parsedAmount > 0) {
    return { mode: 'paid', enabled: true, fee: parsedAmount };
  }
  if (normalizedMode === 'free') {
    return { mode: 'free', enabled: true, fee: 0 };
  }
  return { mode: 'not_set', enabled: false, fee: 0 };
}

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
    deliveryCharge: 0,
    codMode: 'not_set',
    codFee: 0,
    fallPicoMode: 'not_set',
    fallPicoFee: 0,
    stitchedBlouseMode: 'not_set',
    stitchedBlouseFee: 0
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
