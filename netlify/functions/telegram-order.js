// Serverless Function for Telegram Order Dispatch (Netlify + Vercel compatible)
// Keeps TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID hidden from the browser bundle.

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  };
}

export const handler = async function (event) {
  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'Method Not Allowed' });
  }

  try {
    const { message } = JSON.parse(event.body || '{}');

    // Reads securely from hosting Environment Variables
    const botToken = process.env.TELEGRAM_BOT_TOKEN || process.env.VITE_TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID || process.env.VITE_TELEGRAM_CHAT_ID;

    if (!botToken || !chatId) {
      return jsonResponse(200, {
        status: 'simulated',
        note: 'Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in Netlify/Vercel env settings for live bot alerts'
      });
    }

    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'Markdown'
      })
    });

    const data = await response.json();
    return jsonResponse(200, { success: data.ok, result: data });
  } catch (err) {
    return jsonResponse(500, { error: err.message });
  }
};
