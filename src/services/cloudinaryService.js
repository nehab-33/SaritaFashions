// Free Cloudinary Unsigned Upload Helper (Zero server secrets required)
const CLOUD_NAME = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '').trim();
const UPLOAD_PRESET = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim();

export function isCloudinaryConfigured() {
  return Boolean(CLOUD_NAME && UPLOAD_PRESET);
}

/**
 * Inserts automatic WebP/AVIF format & quality optimization into Cloudinary URLs.
 */
export function toOptimizedCloudinaryUrl(url) {
  if (!url || !url.includes('res.cloudinary.com/') || !url.includes('/upload/')) {
    return url;
  }
  if (url.includes('/upload/f_auto') || url.includes('/upload/q_auto')) {
    return url;
  }
  return url.replace('/upload/', '/upload/f_auto,q_auto,w_900/');
}

/**
 * Uploads an image File to Cloudinary using an unsigned upload preset.
 * Returns the optimized HTTPS CDN URL.
 */
export async function uploadImageToCloudinary(file) {
  if (!isCloudinaryConfigured()) {
    throw new Error(
      'Cloudinary is not configured. Add VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET to .env.'
    );
  }

  if (!file || !file.type?.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const maxBytes = 10 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('Image is larger than 10 MB. Please choose a smaller photo.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', UPLOAD_PRESET);
  formData.append('folder', 'sarita-fashions/products');

  const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
    method: 'POST',
    body: formData
  });

  const data = await response.json();
  if (!response.ok || !data?.secure_url) {
    throw new Error(data?.error?.message || 'Cloudinary image upload failed.');
  }

  return toOptimizedCloudinaryUrl(data.secure_url);
}
