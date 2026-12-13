import { getAdminIdToken } from './firebase';
import { postServerlessJson } from './serverlessClient';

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
 * Calls the admin-authenticated serverless AI endpoint (`Groq -> OpenRouter -> Gemini`)
 * across both Netlify Functions and Vercel `/api` routes.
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
  const result = await postServerlessJson(
    'analyze-product',
    {
      mode,
      imageBase64,
      imageUrl,
      productUrl,
      captionHint,
      mirrorToCloudinary
    },
    { Authorization: `Bearer ${idToken}` }
  );

  if (!result.found) {
    if (result.lastStatus === 404 || result.lastStatus === 200) {
      throw new Error(
        'AI serverless endpoint not active here. Run `npx netlify dev` or `npx vercel dev` locally, or test on your Netlify/Vercel deployment.'
      );
    }
    throw new Error(`Unexpected response from AI endpoint (HTTP ${result.lastStatus}).`);
  }

  if (!result.res.ok) {
    throw new Error(result.data?.error || `AI analysis failed (HTTP ${result.res.status}).`);
  }
  return result.data;
}
