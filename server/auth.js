import crypto from 'node:crypto';
import { db, save } from './store.js';
const hash = (p, s) => crypto.scryptSync(p, s, 32).toString('hex');
export const fail = (msg, status = 400) => { throw Object.assign(new Error(msg), { status }); };
export function enter({ nick, password, create }) {
  nick = String(nick || '').trim().toLowerCase();
  password = String(password || '');
  if (!/^[a-z0-9_.-]{3,20}$/.test(nick)) fail('Apelido: 3 a 20 letras ou números, sem espaços.');
  if (password.length < 6 || password.length > 100) fail('A senha precisa de 6 a 100 caracteres.');
  const key = 'u:' + nick;
  let u = db.users[key];
  if (create) {
    if (u) fail('Esse apelido já existe.');
    const salt = crypto.randomBytes(16).toString('hex');
    u = db.users[key] = { salt, hash: hash(password, salt), group: null, days: {}, fixed: [], budget: null };
  } else if (!u || hash(password, u.salt) !== u.hash) fail('Apelido ou senha incorretos.', 401);
  const token = crypto.randomBytes(24).toString('hex');
  db.sessions[token] = { key, exp: Date.now() + 2592e6 };
  save();
  return { token };
}
export function auth(header = '') {
  const s = db.sessions[header.replace('Bearer ', '')];
  if (!s || s.exp < Date.now()) fail('Entre novamente.', 401);
  return s.key;
}
