import fs from 'node:fs';
const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const dir = process.env.DATA_DIR || './data', file = dir + '/db.json';
export let db;

async function redis(...command) {
  const r = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: JSON.stringify(command) });
  const data = await r.json();
  if (!r.ok || data.error) throw new Error(data.error || 'Falha no banco');
  return data.result;
}
// grava só se ninguém alterou os dados desde a leitura
const swap = "if (redis.call('get',KEYS[1]) or '') == ARGV[1] then redis.call('set',KEYS[1],ARGV[2]) return 1 end return 0";

export async function transaction(work) {
  if (process.env.VERCEL && !url) throw new Error('Banco Redis não conectado');
  for (let i = 0; i < 8; i++) {
    const old = (url ? await redis('GET', 'junta') : fs.existsSync(file) && fs.readFileSync(file, 'utf8')) || '';
    db = old ? JSON.parse(old) : { users: {}, sessions: {}, groups: {} };
    const result = work(), next = JSON.stringify(db);
    if (next === old) return result;
    if (!url) {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(file, next);
      return result;
    }
    if (await redis('EVAL', swap, 1, 'junta', old, next)) return result;
  }
  throw new Error('Banco ocupado');
}
