/**
 * Posts JSON to a serverless function across both Netlify (`/.netlify/functions/<name>`)
 * and Vercel (`/api/<name>`), skipping HTML SPA fallback responses seamlessly.
 */
export async function postServerlessJson(functionName, payload, extraHeaders = {}) {
  const endpoints = [
    { platform: 'netlify', url: `/.netlify/functions/${functionName}` },
    { platform: 'vercel', url: `/api/${functionName}` }
  ];

  let lastStatus = 404;

  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...extraHeaders
        },
        body: JSON.stringify(payload)
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        // SPA fallback (index.html) or platform 404 HTML means this route doesn't exist here
        lastStatus = res.status;
        continue;
      }

      const data = await res.json();
      return { found: true, platform: endpoint.platform, res, data };
    } catch {
      // Network/local proxy failure on this endpoint — try next platform route
    }
  }

  return { found: false, lastStatus };
}
