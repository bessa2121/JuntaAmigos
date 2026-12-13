import { enter, auth, logout, fail } from './auth.js';
import { view, act } from './group.js';
import { transaction } from './store.js';
const hits = new Map();
setInterval(() => hits.clear(), 60000).unref();

export async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  const json = (code, data) => res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(data));
  try {
    let body = req.body;
    if (body === undefined) {
      body = '';
      for await (const c of req) if ((body += c).length > 5000) fail('Pedido grande demais.', 413);
    }
    if (typeof body !== 'object' || Buffer.isBuffer(body)) body = JSON.parse(String(body) || '{}');
    if (JSON.stringify(body).length > 5000) fail('Pedido grande demais.', 413);
    const route = url.searchParams.get('route') || url.pathname.slice(5), month = url.searchParams.get('month');
    if (route === 'enter' || route === 'join') {
      const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress, n = (hits.get(ip) || 0) + 1;
      hits.set(ip, n);
      if (n > 30) fail('Muitas tentativas. Espere um minuto.', 429);
    }
    const data = await transaction(() => {
      if (route === 'enter') return enter(body);
      if (route === 'logout') return logout(req.headers.authorization);
      const key = auth(req.headers.authorization);
      if (req.method === 'POST') act(key, route, body);
      return view(key, month);
    });
    json(200, data);
  } catch (e) {
    if (!e.status) console.error(e);
    json(e.status || 500, { error: e.status ? e.message : 'Algo falhou. Tente de novo.' });
  }
}
