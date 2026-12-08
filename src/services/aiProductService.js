import { getAdminIdToken } from './firebase';

/**
 * Compresses an image File in browser canvas to keep serverless AI vision payloads fast (<250KB).
 */
export async function compressImageForAi(file, maxDimension = 1024, quality = 0.82) {
  if (!file || !file.type?.startsWith('image/')) {
    throw new Error('Please select a valid image file (JPG, PNG, or WebP).');
  }

  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Calls the admin-authenticated Netlify Function (`Groq -> OpenRouter -> Gemini`)
 * to extract product details from a photo or product URL + optional caption hint.
 */
export async function analyzeProductWithAi({
  mode = 'photo',
  imageBase64 = '',
  imageUrl = '',
  productUrl = '',
  captionHint = '',
  mirrorToCloudinary = true
}) {
  const idToken = await getAdminIdToken();
  const res = await fetch('/.netlify/functions/analyze-product', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`
    },
    body: JSON.stringify({
      mode,
      imageBase64,
      imageUrl,
      productUrl,
      captionHint,
      mirrorToCloudinary
    })
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (res.status === 404) {
      throw new Error(
        'AI serverless endpoint not active here. Run `npx netlify dev` locally or test on your Netlify deployment.'
      );
    }
    throw new Error(`Unexpected response from AI endpoint (HTTP ${res.status}).`);
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `AI analysis failed (HTTP ${res.status}).`);
  }
  return data;
}
