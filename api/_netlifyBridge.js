/**
 * Adapts a Netlify Functions handler (`exports / export const handler(event)`)
 * to run natively inside Vercel Node.js Serverless Functions (`(req, res)`).
 */
export function createVercelHandler(netlifyHandler) {
  return async function vercelHandler(req, res) {
    let rawBody = '{}';
    if (typeof req.body === 'string') {
      rawBody = req.body;
    } else if (Buffer.isBuffer(req.body)) {
      rawBody = req.body.toString('utf8');
    } else if (req.body && typeof req.body === 'object') {
      rawBody = JSON.stringify(req.body);
    }

    const result = await netlifyHandler({
      httpMethod: req.method,
      headers: req.headers || {},
      queryStringParameters: req.query || {},
      body: rawBody
    });

    if (result?.headers) {
      for (const [key, value] of Object.entries(result.headers)) {
        res.setHeader(key, value);
      }
    }

    return res.status(result?.statusCode || 200).send(result?.body || '');
  };
}
