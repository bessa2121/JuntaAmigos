import crypto from 'node:crypto';
import { db, save } from './store.js';
import { fail } from './auth.js';
const MIN = 3;
const members = code => Object.values(db.users).filter(u => u.group === code);
const status = (u, date) => u.days[date] || (u.fixed.some(f => f.day === new Date(date).getUTCDay()) ? 'busy' : null);

export function view(key, month) {
  const u = db.users[key], g = db.groups[u.group];
  const me = { days: u.days, fixed: u.fixed, budget: u.budget };
  if (!g) return { me, group: null };
  const all = members(u.group), open = all.length >= MIN, totals = {};
  if (open && /^\d{4}-\d{2}$/.test(month)) {
    const [y, m] = month.split('-').map(Number);
    for (let d = 1; d <= new Date(y, m, 0).getDate(); d++) {
      const date = `${month}-${String(d).padStart(2, '0')}`;
      const s = all.map(x => status(x, date));
      totals[date] = { free: s.filter(v => v === 'free').length, busy: s.filter(v => v === 'busy').length };
    }
  }
  const budgets = all.map(x => x.budget).filter(b => b !== null);
  const places = g.places.map(p => ({ id: p.id, name: p.name, price: p.price, votes: p.votes.length, mine: p.votes.includes(key) }))
    .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name));
  return { me, group: { code: u.group, name: g.name, size: all.length, open, totals,
    budget: budgets.length >= MIN ? Math.floor(Math.min(...budgets)) : null, places } };
}

export function act(key, action, b) {
  const u = db.users[key], g = db.groups[u.group];
  const text = v => String(v || '').trim().slice(0, 40);
  const money = v => Number.isFinite(+v) && +v >= 0 && +v <= 100000 ? +v : fail('Valor inválido.');
  if (action === 'create') {
    const code = crypto.randomBytes(4).toString('hex');
    db.groups[code] = { name: text(b.name) || 'Nosso rolê', places: [] };
    u.group = code;
  } else if (action === 'join') {
    const code = text(b.code).toLowerCase();
    if (!Object.hasOwn(db.groups, code)) fail('Código não encontrado.');
    u.group = code;
  } else if (action === 'leave') {
    g?.places.forEach(p => p.votes = p.votes.filter(v => v !== key));
    u.group = null;
  } else if (action === 'day') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date)) fail('Data inválida.');
    if (['free', 'busy'].includes(b.status)) u.days[b.date] = b.status; else delete u.days[b.date];
  } else if (action === 'fixed') {
    const day = Number(b.day);
    if (!Number.isInteger(day) || day < 0 || day > 6) fail('Dia inválido.');
    u.fixed = u.fixed.filter(f => f.day !== day);
    if (!b.remove) u.fixed.push({ day, label: text(b.label) || 'Compromisso' });
  } else if (action === 'budget') u.budget = b.value === '' ? null : money(b.value);
  else if (!g) fail('Entre em um grupo primeiro.');
  else if (action === 'place') {
    if (!text(b.name)) fail('Dê um nome ao local.');
    if (g.places.length >= 50) fail('Limite de 50 locais.');
    g.places.push({ id: crypto.randomUUID(), name: text(b.name), price: money(b.price), votes: [] });
  } else if (action === 'vote') {
    const p = g.places.find(p => p.id === b.id) || fail('Local não encontrado.');
    p.votes = p.votes.includes(key) ? p.votes.filter(v => v !== key) : [...p.votes, key];
  } else fail('Ação desconhecida.', 404);
  save();
}
