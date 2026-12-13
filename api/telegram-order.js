import { handler as netlifyHandler } from '../netlify/functions/telegram-order.js';
import { createVercelHandler } from './_netlifyBridge.js';

export default createVercelHandler(netlifyHandler);
