import { handler as netlifyHandler } from '../netlify/functions/analyze-product.js';
import { createVercelHandler } from './_netlifyBridge.js';

export default createVercelHandler(netlifyHandler);
