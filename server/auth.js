import crypto from 'node:crypto';
import { db } from './store.js';
const hash = (p, s) => crypto.scryptSync(p, s, 32).toString('hex');
export const fail = (msg, status = 400) => { throw Object.assign(new Error(msg), { status }); };
const random = n => crypto.randomBytes(n).toString('hex');
export function enter({ mode, nick, password, code }) {
  nick = String(nick || '').trim().toLowerCase();
  password = String(password || '');
  if (!/^[a-z0-9_.-]{3,20}$/.test(nick)) fail('Apelido: 3 a 20 letras ou números, sem espaços.');
  if (password.length < 6 || password.length > 100) fail('A senha precisa de 6 a 100 caracteres.');
  const key = 'u:' + nick;
  let u = db.users[key], recovery;
  if (mode === 'create') {
    if (u) fail('Esse apelido já existe. Escolha outro.');
    u = db.users[key] = { group: null, days: {}, fixed: [], budget: null };
  } else if (mode === 'recover') {
    code = String(code || '').trim().toLowerCase();
    if (!u?.recovery || hash(code, u.salt) !== u.recovery) fail('Apelido ou código de recuperação incorretos.', 401);
    for (const [t, s] of Object.entries(db.sessions)) if (s.key === key) delete db.sessions[t];
  } else if (!u || hash(password, u.salt) !== u.hash) fail('Apelido ou senha incorretos.', 401);
  if (mode === 'create' || mode === 'recover') {
    recovery = random(8);
    u.salt = random(16);
    u.hash = hash(password, u.salt);
    u.recovery = hash(recovery, u.salt);
  }
  const token = random(24);
  db.sessions[token] = { key, exp: Date.now() + 2592e6 };
  return { token, recovery };
}
export function logout(header = '') {
  delete db.sessions[header.replace('Bearer ', '')];
  return {};
}
export function auth(header = '') {
  const s = db.sessions[header.replace('Bearer ', '')];
  if (!s || s.exp < Date.now()) fail('Entre novamente.', 401);
  return s.key;
}
