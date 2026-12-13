// Netlify Serverless Function: AI Product Analyzer (Groq -> OpenRouter -> Gemini)
// Keeps all AI provider keys server-side and verifies Firebase Admin Auth before executing.

const ALLOWED_CATEGORIES = ['Sarees', 'Lehenga Sarees', 'Suits & Dresses'];

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  };
}

function getAllowedAdminEmails() {
  const raw = process.env.ADMIN_EMAIL || process.env.VITE_ADMIN_EMAIL || '';
  return raw
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

async function verifyFirebaseAdmin(authHeader) {
  const tokenMatch = /^Bearer\s+(.+)$/i.exec(authHeader || '');
  if (!tokenMatch) {
    return { ok: false, status: 401, error: 'Missing Authorization Bearer token.' };
  }

  const idToken = tokenMatch[1].trim();
  const firebaseWebKey = (
    process.env.FIREBASE_WEB_API_KEY ||
    process.env.VITE_FIREBASE_API_KEY ||
    ''
  ).trim();
  if (!firebaseWebKey) {
    return {
      ok: false,
      status: 500,
      error: 'Missing FIREBASE_WEB_API_KEY / VITE_FIREBASE_API_KEY on server.'
    };
  }

  const allowedEmails = getAllowedAdminEmails();
  if (allowedEmails.length === 0) {
    return {
      ok: false,
      status: 500,
      error: 'Missing ADMIN_EMAIL / VITE_ADMIN_EMAIL allowlist on server.'
    };
  }

  const lookupRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseWebKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    }
  );
  const lookupData = await lookupRes.json();
  if (!lookupRes.ok || !Array.isArray(lookupData.users) || lookupData.users.length === 0) {
    return { ok: false, status: 401, error: 'Invalid or expired Firebase Admin token.' };
  }

  const verifiedEmail = String(lookupData.users[0].email || '').toLowerCase();
  if (!verifiedEmail || !allowedEmails.includes(verifiedEmail)) {
    return { ok: false, status: 403, error: 'Account is not authorized for Boutique Admin AI.' };
  }

  return { ok: true, email: verifiedEmail };
}

function isBlockedPrivateHostname(hostname) {
  const host = String(hostname || '').toLowerCase();
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4Match) {
    const [, a, b] = ipv4Match.map(Number);
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  return false;
}

function sanitizeHttpsUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (isBlockedPrivateHostname(parsed.hostname)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function decodeHtmlEntities(str = '') {
  return String(str)
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ');
}

function extractMetaContents(html, attrNames) {
  const values = [];
  const metaTagRegex = /<meta\s+[^>]*>/gi;
  let tagMatch;
  while ((tagMatch = metaTagRegex.exec(html)) !== null) {
    const tag = tagMatch[0];
    const propMatch = /(?:property|name)\s*=\s*["']([^"']+)["']/i.exec(tag);
    const contentMatch = /content\s*=\s*["']([^"']+)["']/i.exec(tag);
    if (propMatch && contentMatch) {
      const prop = propMatch[1].toLowerCase();
      if (attrNames.includes(prop)) {
        values.push(decodeHtmlEntities(contentMatch[1].trim()));
      }
    }
  }
  return values;
}

function extractJsonLdProducts(html) {
  const results = [];
  const scriptRegex =
    /<script[^>]+type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = scriptRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const nodes = Array.isArray(parsed) ? parsed : [parsed];
      for (const node of nodes) {
        const graphNodes = Array.isArray(node?.['@graph']) ? node['@graph'] : [node];
        for (const item of graphNodes) {
          const itemType = Array.isArray(item?.['@type'])
            ? item['@type'].join(',').toLowerCase()
            : String(item?.['@type'] || '').toLowerCase();
          if (itemType.includes('product')) {
            results.push(item);
          }
        }
      }
    } catch {
      // Skip malformed JSON-LD script blocks
    }
  }
  return results;
}

async function fetchPublicProductMetadata(rawUrl) {
  const safeUrl = sanitizeHttpsUrl(rawUrl);
  if (!safeUrl) {
    return { ok: false, error: 'Please enter a valid public http(s) product link.' };
  }

  const parsedUrl = new URL(safeUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8500);

  try {
    const res = await fetch(safeUrl, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-IN,en;q=0.9'
      }
    });
    clearTimeout(timeout);

    const html = await res.text();
    const lowerHtml = html.toLowerCase();
    const looksLikeBotOrLoginGate =
      res.status === 401 ||
      res.status === 403 ||
      res.status === 429 ||
      res.status === 503 ||
      lowerHtml.includes('enter the characters you see below') ||
      lowerHtml.includes('robot check') ||
      lowerHtml.includes('captcha') ||
      (parsedUrl.hostname.includes('instagram.com') &&
        !lowerHtml.includes('og:image') &&
        (lowerHtml.includes('login') || html.length < 3000));

    const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
    const pageTitle = titleMatch
      ? decodeHtmlEntities(titleMatch[1].replace(/\s+/g, ' ').trim())
      : '';

    const ogTitles = extractMetaContents(html, ['og:title', 'twitter:title']);
    const ogDescriptions = extractMetaContents(html, [
      'og:description',
      'twitter:description',
      'description'
    ]);
    const ogImages = extractMetaContents(html, [
      'og:image:secure_url',
      'og:image',
      'twitter:image'
    ]);
    const ogPrices = extractMetaContents(html, [
      'product:price:amount',
      'og:price:amount',
      'product:sale_price:amount'
    ]);

    const jsonLdProducts = extractJsonLdProducts(html);
    const ldImages = [];
    const ldSummaries = [];

    for (const prod of jsonLdProducts) {
      if (prod.image) {
        const imgs = Array.isArray(prod.image) ? prod.image : [prod.image];
        for (const imgEntry of imgs) {
          const imgUrl = typeof imgEntry === 'string' ? imgEntry : imgEntry?.url;
          if (imgUrl) ldImages.push(imgUrl);
        }
      }
      const offer = Array.isArray(prod.offers) ? prod.offers[0] : prod.offers;
      ldSummaries.push(
        JSON.stringify({
          name: prod.name,
          description: prod.description,
          color: prod.color,
          material: prod.material,
          price: offer?.price || offer?.lowPrice
        })
      );
    }

    const candidateImages = Array.from(
      new Set(
        [...ldImages, ...ogImages]
          .map((u) => {
            try {
              return new URL(u, safeUrl).toString();
            } catch {
              return null;
            }
          })
          .filter((u) => sanitizeHttpsUrl(u))
      )
    ).slice(0, 3);

    const cleanBodyText = decodeHtmlEntities(
      html
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    ).slice(0, 3200);

    const hasUsefulContent = Boolean(
      ogTitles[0] || ogDescriptions[0] || ldSummaries.length > 0 || candidateImages.length > 0
    );

    if (looksLikeBotOrLoginGate && !hasUsefulContent) {
      return {
        ok: false,
        blockedBySite: true,
        host: parsedUrl.hostname,
        error: `${parsedUrl.hostname} blocked automated page fetch (login wall or bot check). Upload a screenshot or paste the product caption/details below.`
      };
    }

    return {
      ok: true,
      host: parsedUrl.hostname,
      url: safeUrl,
      title: ogTitles[0] || pageTitle,
      description: ogDescriptions[0] || '',
      priceHint: ogPrices[0] || '',
      jsonLd: ldSummaries.join('\n').slice(0, 2000),
      bodyText: cleanBodyText,
      images: candidateImages
    };
  } catch (err) {
    clearTimeout(timeout);
    return {
      ok: false,
      blockedBySite: true,
      host: parsedUrl.hostname,
      error: `Could not fetch ${parsedUrl.hostname} directly (${err?.name === 'AbortError' ? 'timed out' : 'network/site restriction'}). Upload a screenshot or paste the listing caption below.`
    };
  }
}

async function fetchImageAsDataUrl(imageUrl) {
  const safeUrl = sanitizeHttpsUrl(imageUrl);
  if (!safeUrl) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(safeUrl, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) return null;
    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.byteLength > 4 * 1024 * 1024) return null;
    return `data:${contentType.split(';')[0]};base64,${buffer.toString('base64')}`;
  } catch {
    clearTimeout(timeout);
    return null;
  }
}

function toOptimizedCloudinaryUrl(url) {
  if (!url || !url.includes('res.cloudinary.com/') || !url.includes('/upload/')) {
    return url;
  }
  if (url.includes('/upload/f_auto') || url.includes('/upload/q_auto')) {
    return url;
  }
  return url.replace('/upload/', '/upload/f_auto,q_auto,w_900/');
}

async function mirrorImageUrlToCloudinary(remoteImageUrl) {
  const cloudName = (
    process.env.CLOUDINARY_CLOUD_NAME ||
    process.env.VITE_CLOUDINARY_CLOUD_NAME ||
    ''
  ).trim();
  const uploadPreset = (
    process.env.CLOUDINARY_UPLOAD_PRESET ||
    process.env.VITE_CLOUDINARY_UPLOAD_PRESET ||
    ''
  ).trim();

  if (!cloudName || !uploadPreset) {
    return { url: remoteImageUrl, mirrored: false };
  }

  // Already on our Cloudinary cloud
  if (remoteImageUrl.includes(`res.cloudinary.com/${cloudName}/`)) {
    return { url: toOptimizedCloudinaryUrl(remoteImageUrl), mirrored: false };
  }

  try {
    const formData = new FormData();
    formData.append('file', remoteImageUrl);
    formData.append('upload_preset', uploadPreset);
    formData.append('folder', 'sarita-fashions/products');

    const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: formData
    });
    const uploadData = await uploadRes.json();
    if (uploadRes.ok && uploadData?.secure_url) {
      return { url: toOptimizedCloudinaryUrl(uploadData.secure_url), mirrored: true };
    }
  } catch {
    // Fall back to remote URL cleanly if mirror fails
  }
  return { url: remoteImageUrl, mirrored: false };
}

function parseAiJson(rawText) {
  const text = String(rawText || '').trim();
  const fencedMatch = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const candidate = fencedMatch ? fencedMatch[1].trim() : text;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  const sliced =
    firstBrace !== -1 && lastBrace > firstBrace
      ? candidate.slice(firstBrace, lastBrace + 1)
      : candidate;
  return JSON.parse(sliced);
}

function sanitizeProductOutput(rawObj) {
  const category = ALLOWED_CATEGORIES.includes(rawObj?.category) ? rawObj.category : 'Sarees';
  const parsedPrice = Number(String(rawObj?.suggestedPrice ?? '').replace(/[^0-9.]/g, ''));
  const parsedOriginal = Number(
    String(rawObj?.suggestedOriginalPrice ?? '').replace(/[^0-9.]/g, '')
  );

  return {
    name: String(rawObj?.name || '').trim(),
    tagline: String(rawObj?.tagline || '').trim(),
    category,
    fabric: String(rawObj?.fabric || '').trim(),
    craft: String(rawObj?.craft || '').trim(),
    color: String(rawObj?.color || '').trim(),
    badge: String(rawObj?.badge || 'New Arrival').trim() || 'New Arrival',
    description: String(rawObj?.description || '').trim(),
    blouseInfo:
      String(rawObj?.blouseInfo || '').trim() || 'Includes matching unstitched blouse piece',
    care: String(rawObj?.care || '').trim() || 'Dry clean only.',
    price: Number.isFinite(parsedPrice) && parsedPrice > 0 ? Math.round(parsedPrice) : null,
    originalPrice:
      Number.isFinite(parsedOriginal) && parsedOriginal > 0 ? Math.round(parsedOriginal) : null
  };
}

function buildBoutiquePrompt({ mode, captionHint, linkMetadata }) {
  const contextParts = [];
  if (mode === 'link' && linkMetadata?.ok) {
    contextParts.push(`Source URL: ${linkMetadata.url}`);
    if (linkMetadata.title) contextParts.push(`Page Title: ${linkMetadata.title}`);
    if (linkMetadata.description)
      contextParts.push(`Meta Description: ${linkMetadata.description}`);
    if (linkMetadata.priceHint) contextParts.push(`Price Tag Hint: ${linkMetadata.priceHint}`);
    if (linkMetadata.jsonLd) contextParts.push(`Structured JSON-LD:\n${linkMetadata.jsonLd}`);
    if (linkMetadata.bodyText) contextParts.push(`Page Snippet:\n${linkMetadata.bodyText}`);
  }
  if (captionHint) {
    contextParts.push(`Boutique Owner Notes / Caption:\n${captionHint}`);
  }

  return `You are an expert Indian ethnic wear catalog merchandiser for "Sarita Fashions | Ethnic Couture".
Analyze the provided product image and/or product metadata carefully and return ONLY valid JSON (no markdown, no explanation outside JSON) with these exact keys:
{
  "name": "Refined boutique outfit title (e.g. Emerald Pattu Silk Temple Border Saree, 4-8 words)",
  "tagline": "Short 1-line highlight of weave/work (max 14 words)",
  "category": "Exactly one of: Sarees | Lehenga Sarees | Suits & Dresses",
  "fabric": "Primary fabric (e.g. Pure Kanjivaram Silk, Organza Silk, Georgette, Micro Velvet)",
  "craft": "Primary craft/work (e.g. Zari Brocade, Hand Chikankari, Zardozi Embroidery, Handloom Weave)",
  "color": "Color palette name (e.g. Rose Gold, Deep Wine Maroon, Emerald Green)",
  "badge": "One short merchandising pill such as: New Arrival, Trending Now, Festive Luxury, Heritage, or Bestseller",
  "description": "2-3 polished luxury boutique sentences describing drape, motifs, pallu/border detailing, and ideal occasions (weddings, festive pujas, receptions).",
  "blouseInfo": "Concise blouse/stitching detail inferred or standard matching unstitched blouse piece",
  "care": "Recommended garment care (e.g. Dry clean only. Store wrapped in muslin cloth.)",
  "suggestedPrice": number in INR if explicitly stated or strongly implied in text/price tags else null,
  "suggestedOriginalPrice": number in INR if MRP/strike price stated else null
}

Rules:
- Never invent a price if no price is present in text/metadata/caption; return null for suggestedPrice/suggestedOriginalPrice instead.
- Never mention competitor marketplace names (Amazon/Flipkart/Meesho/Instagram) in name, tagline, or description.

${contextParts.length > 0 ? contextParts.join('\n\n') : 'Inspect the visual garment texture, embroidery, silhouette, border motifs, and color from the attached image.'}`;
}

async function callOpenAiCompatibleProvider({ endpoint, apiKey, model, prompt, imageDataUrl }) {
  const userContent = imageDataUrl
    ? [
        { type: 'text', text: prompt },
        { type: 'image_url', image_url: { url: imageDataUrl } }
      ]
    : prompt;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://saritafashions.netlify.app',
      'X-Title': 'Sarita Fashions Catalog AI'
    },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      messages: [{ role: 'user', content: userContent }]
    })
  });

  const data = await res.json();
  if (!res.ok || data?.error) {
    throw new Error(data?.error?.message || `HTTP ${res.status} from ${endpoint}`);
  }
  const rawContent = data?.choices?.[0]?.message?.content;
  if (!rawContent) {
    throw new Error('Empty completion content.');
  }
  return { rawText: rawContent, resolvedModel: data?.model || model };
}

async function callGeminiProvider({ apiKey, model, prompt, imageDataUrl }) {
  const parts = [{ text: prompt }];
  if (imageDataUrl) {
    const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/.exec(imageDataUrl);
    if (match) {
      parts.push({
        inlineData: {
          mimeType: match[1],
          data: match[2]
        }
      });
    }
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: 'application/json'
        }
      })
    }
  );

  const data = await res.json();
  if (!res.ok || data?.error) {
    throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
  }
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Gemini returned empty candidates.');
  }
  return { rawText: text, resolvedModel: model };
}

export const handler = async function (event) {
  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { ok: false, error: 'Method Not Allowed' });
  }

  try {
    const authCheck = await verifyFirebaseAdmin(
      event.headers?.authorization || event.headers?.Authorization
    );
    if (!authCheck.ok) {
      return jsonResponse(authCheck.status, { ok: false, error: authCheck.error });
    }

    const body = JSON.parse(event.body || '{}');
    const mode = body.mode === 'link' ? 'link' : 'photo';
    const captionHint = String(body.captionHint || '').trim();
    const incomingBase64 = String(body.imageBase64 || '').trim();
    const incomingImageUrl = sanitizeHttpsUrl(body.imageUrl);

    let linkMetadata = null;
    if (mode === 'link' && body.productUrl) {
      linkMetadata = await fetchPublicProductMetadata(body.productUrl);
      if (!linkMetadata.ok && !captionHint && !incomingBase64 && !incomingImageUrl) {
        return jsonResponse(200, {
          ok: false,
          blockedBySite: Boolean(linkMetadata.blockedBySite),
          error: linkMetadata.error
        });
      }
    }

    const extractedRemoteImages = Array.isArray(linkMetadata?.images) ? linkMetadata.images : [];
    const primaryImageUrl = incomingImageUrl || extractedRemoteImages[0] || '';

    let imageDataUrl = incomingBase64.startsWith('data:image/') ? incomingBase64 : '';
    if (!imageDataUrl && primaryImageUrl) {
      imageDataUrl = (await fetchImageAsDataUrl(primaryImageUrl)) || '';
    }

    if (!imageDataUrl && !captionHint && !linkMetadata?.ok) {
      return jsonResponse(400, {
        ok: false,
        error: 'Provide an outfit photo, product link, or caption notes to analyze.'
      });
    }

    const prompt = buildBoutiquePrompt({ mode, captionHint, linkMetadata });

    const groqKey = (process.env.GROQ_API_KEY || '').trim();
    const openRouterKey = (process.env.OPENROUTER_API_KEY || '').trim();
    const geminiKey = (process.env.GEMINI_API_KEY || '').trim();

    if (!groqKey && !openRouterKey && !geminiKey) {
      return jsonResponse(500, {
        ok: false,
        error:
          'No AI provider API keys configured on server. Add GROQ_API_KEY, OPENROUTER_API_KEY, or GEMINI_API_KEY in Netlify Environment Variables.'
      });
    }

    const providers = [];
    if (groqKey) {
      providers.push({
        name: 'Groq',
        run: () =>
          callOpenAiCompatibleProvider({
            endpoint: 'https://api.groq.com/openai/v1/chat/completions',
            apiKey: groqKey,
            model:
              (process.env.GROQ_MODEL || '').trim() ||
              (imageDataUrl ? 'qwen/qwen3.8-27b' : 'openai/gpt-oss-120b'),
            prompt,
            imageDataUrl
          })
      });
    }
    if (openRouterKey) {
      providers.push({
        name: 'OpenRouter',
        run: () =>
          callOpenAiCompatibleProvider({
            endpoint: 'https://openrouter.ai/api/v1/chat/completions',
            apiKey: openRouterKey,
            model: (process.env.OPENROUTER_MODEL || '').trim() || 'openrouter/free',
            prompt,
            imageDataUrl
          })
      });
    }
    if (geminiKey) {
      providers.push({
        name: 'Gemini',
        run: () =>
          callGeminiProvider({
            apiKey: geminiKey,
            model: (process.env.GEMINI_MODEL || '').trim() || 'gemini-3.8-flash',
            prompt,
            imageDataUrl
          })
      });
    }

    let aiResult = null;
    let providerUsed = '';
    let modelUsed = '';
    const attemptErrors = [];

    for (const provider of providers) {
      try {
        const res = await provider.run();
        const parsed = parseAiJson(res.rawText);
        aiResult = sanitizeProductOutput(parsed);
        providerUsed = provider.name;
        modelUsed = res.resolvedModel;
        break;
      } catch (err) {
        attemptErrors.push(`${provider.name}: ${err?.message || 'failed'}`);
      }
    }

    if (!aiResult) {
      return jsonResponse(502, {
        ok: false,
        error: `All AI providers failed (${attemptErrors.join(' | ')}).`
      });
    }

    // Mirror extracted link photos to Cloudinary so third-party / Instagram URLs don't expire
    const finalImages = [];
    let mirroredCount = 0;
    if (mode === 'link' && extractedRemoteImages.length > 0 && body.mirrorToCloudinary !== false) {
      for (const remoteUrl of extractedRemoteImages) {
        const mirrored = await mirrorImageUrlToCloudinary(remoteUrl);
        if (mirrored.url) finalImages.push(mirrored.url);
        if (mirrored.mirrored) mirroredCount += 1;
      }
    }

    return jsonResponse(200, {
      ok: true,
      providerUsed,
      modelUsed,
      product: aiResult,
      extractedImages: finalImages,
      mirroredCount,
      warnings: attemptErrors
    });
  } catch (err) {
    console.error('analyze-product failure:', err);
    return jsonResponse(500, {
      ok: false,
      error: err?.message || 'Unexpected error analyzing outfit.'
    });
  }
};
