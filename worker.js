// Cloudflare Worker entry: serves public/ as static assets and /api/ledger from D1.
// The API logic lives in functions/api/ledger.js (also usable as a Pages Function).
import { onRequestGet, onRequestPost } from './functions/api/ledger.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/ledger') {
      if (request.method === 'GET') return onRequestGet({ request, env });
      if (request.method === 'POST') return onRequestPost({ request, env });
      return new Response('Method Not Allowed', { status: 405, headers: { allow: 'GET, POST' } });
    }
    return env.ASSETS.fetch(request);
  },
};
