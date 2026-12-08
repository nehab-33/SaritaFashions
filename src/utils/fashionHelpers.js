export const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export const SIZE_CHEST_MAP = {
  XS: '32"',
  S: '34"',
  M: '36"',
  L: '38"',
  XL: '40"',
  XXL: '42"'
};

export function usesStandardSizes(product) {
  if (!product) return false;
  if (product.sizeType === 'standard') return true;
  if (product.sizeType === 'free') return false;
  if (Array.isArray(product.availableSizes) && product.availableSizes.length > 0) {
    return !(product.availableSizes.length === 1 && product.availableSizes[0] === 'Free Size');
  }
  return product.category === 'Suits & Dresses' || product.category === 'Lehenga Sarees';
}

export function getAvailableSizes(product, stitchedBlouse = false) {
  if (Array.isArray(product?.availableSizes) && product.availableSizes.length > 0) {
    if (
      stitchedBlouse &&
      product.availableSizes.length === 1 &&
      product.availableSizes[0] === 'Free Size'
    ) {
      return STANDARD_SIZES;
    }
    return product.availableSizes;
  }
  if (usesStandardSizes(product) || stitchedBlouse) {
    return STANDARD_SIZES;
  }
  return ['Free Size'];
}

export function getDefaultSizeForProduct(product) {
  const sizes = getAvailableSizes(product, false);
  if (sizes.includes('M')) return 'M';
  return sizes[0] || 'Free Size';
}

export function getItemQuantity(item) {
  return Math.max(1, Number(item?.quantity) || 1);
}

export function getTotalCartUnits(cartItems = []) {
  return cartItems.reduce((sum, item) => sum + getItemQuantity(item), 0);
}

export function getCartItemKey(item) {
  const size = item?.selectedSize || 'Free Size';
  const blouse = item?.addons?.stitchedBlouse ? 'B' : '0';
  const fall = item?.addons?.fallPico ? 'F' : '0';
  return `${item?.id}::${size}::${blouse}${fall}`;
}
