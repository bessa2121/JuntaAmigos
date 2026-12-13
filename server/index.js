import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { enter, auth, fail } from './auth.js';
import { view, act } from './group.js';
const root = fileURLToPath(new URL('../public', import.meta.url));
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const hits = new Map();
setInterval(() => hits.clear(), 60000).unref();

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const json = (code, data) => res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(data));
  try {
    if (!url.pathname.startsWith('/api/')) {
      const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] + '; charset=utf-8' });
      return fs.createReadStream(file).pipe(res);
    }
    let raw = '';
    for await (const c of req) if ((raw += c).length > 5000) fail('Pedido grande demais.', 413);
    const body = JSON.parse(raw || '{}'), route = url.pathname.slice(5), month = url.searchParams.get('month');
    if (route === 'enter' || route === 'join') {
      const ip = req.socket.remoteAddress, n = (hits.get(ip) || 0) + 1;
      hits.set(ip, n);
      if (n > 60) fail('Muitas tentativas. Espere um minuto.', 429);
    }
    if (route === 'enter') return json(200, enter(body));
    const key = auth(req.headers.authorization);
    if (req.method === 'POST') act(key, route, body);
    json(200, view(key, month));
  } catch (e) {
    json(e.status || 500, { error: e.status ? e.message : 'Algo falhou. Tente de novo.' });
  }
}).listen(process.env.PORT || 3000);
