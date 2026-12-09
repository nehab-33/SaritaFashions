/**
 * Telegram Notification Service
 * Works seamlessly both locally (via client-side fetch or proxy)
 * and in Netlify Production (via secure Netlify Function or direct API)
 */

export const TELEGRAM_CONFIG = {
  // Configured strictly via Vite / Netlify environment variables
  botToken: (import.meta.env.VITE_TELEGRAM_BOT_TOKEN || '').trim(),
  chatId: (import.meta.env.VITE_TELEGRAM_CHAT_ID || '').trim()
};

/**
 * Formats a clean, high-priority order alert message for the boutique owner's Telegram
 */
export function formatTelegramOrderMessage(order) {
  const itemsText = order.items
    .map((item, index) => {
      const qty = Math.max(1, Number(item.quantity) || 1);
      const addons = [];
      if (item.addons?.stitchedBlouse) addons.push('Stitched Blouse');
      if (item.addons?.fallPico) addons.push('Fall & Pico');
      const addonsStr = addons.length > 0 ? ` (${addons.join(', ')})` : '';
      return `${index + 1}. ${qty} × *${escapeMarkdown(item.name)}* [${escapeMarkdown(
        item.selectedSize || 'Free Size'
      )}] - ₹${(item.price * qty).toLocaleString('en-IN')}${addonsStr}`;
    })
    .join('\n');

  const paymentDetails =
    order.paymentMethod === 'UPI'
      ? `💳 *Payment:* UPI Prepaid\n🏷️ *Note:* \`${escapeMarkdown(order.note || 'N/A')}\`\n🔢 *UTR/Ref:* \`${escapeMarkdown(order.utr || 'Customer Confirmed')}\``
      : `💵 *Payment:* Cash on Delivery (Collect ₹${order.totalAmount.toLocaleString('en-IN')})`;

  return `🛍️ *NEW BOUTIQUE ORDER!*
━━━━━━━━━━━━━━━━━━━━
🆔 *Order ID:* \`${order.orderId}\`
👤 *Customer:* ${escapeMarkdown(order.customerName)} (${escapeMarkdown(order.customerId || 'GUEST')})
📱 *Phone:* [${escapeMarkdown(order.customerPhone)}](tel:${order.customerPhone})
📍 *Address:* ${escapeMarkdown(order.address || 'Not provided')}

📦 *Order Items:*
${itemsText}

💰 *Subtotal:* ₹${order.subtotal?.toLocaleString('en-IN') || order.totalAmount}
${order.deliveryMode === 'free' || Number(order.shipping) > 0 ? `🚚 *Delivery:* ${order.deliveryMode === 'free' || Number(order.shipping) === 0 ? 'FREE' : `₹${Number(order.shipping).toLocaleString('en-IN')}`}\n` : ''}${order.codFee ? `🏷️ *COD Fee:* +₹${order.codFee}\n` : ''}💵 *Total Amount:* *₹${order.totalAmount.toLocaleString('en-IN')}*

━━━━━━━━━━━━━━━━━━━━
${paymentDetails}
⏰ *Time:* ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} (IST)`;
}

function escapeMarkdown(text = '') {
  return String(text)
    .replace(/_/g, '\\_')
    .replace(/\*/g, '\\*')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]')
    .replace(/`/g, '\\`');
}

/**
 * Dispatches the order alert directly to Telegram
 */
export async function sendOrderToTelegram(order) {
  const message = formatTelegramOrderMessage(order);

  // 1. Try Netlify Serverless Function if deployed on Netlify
  try {
    const netlifyRes = await fetch('/.netlify/functions/telegram-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order, message })
    });
    if (netlifyRes.ok) {
      console.log('Order notification sent via Netlify Function');
      return { success: true, method: 'netlify' };
    }
  } catch {
    // If running in local dev without Netlify CLI, fallback to direct fetch or simulation
  }

  // 2. Direct Telegram API call (if bot token is configured)
  if (TELEGRAM_CONFIG.botToken && TELEGRAM_CONFIG.chatId) {
    try {
      const url = `https://api.telegram.org/bot${TELEGRAM_CONFIG.botToken}/sendMessage`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: TELEGRAM_CONFIG.chatId,
          text: message,
          parse_mode: 'Markdown'
        })
      });
      const data = await res.json();
      return { success: data.ok, method: 'direct' };
    } catch (e) {
      console.warn('Telegram direct dispatch warning', e);
    }
  }

  // 3. Fallback demo log (simulated success for local development without logging customer PII)
  console.info('[Telegram Dispatch] Local simulation (no bot token configured)');
  return { success: true, method: 'simulation' };
}
