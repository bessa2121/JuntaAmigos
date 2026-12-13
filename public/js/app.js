import { api, token } from './api.js';
import { icon, logo } from './icons.js';
const app = document.querySelector('#app');
const week = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const brl = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
let data, tab = 'cal', month = new Date(), mode = 'free';
const ym = () => `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;

function toast(msg) {
  const t = document.querySelector('#toast');
  t.textContent = msg; t.className = 'on';
  setTimeout(() => t.className = '', 2600);
}
async function run(route, body) {
  try {
    data = await api(`${route || 'me'}?month=${ym()}`, body);
    render();
  } catch (e) {
    if (e.status === 401) { token.set(null); login(); }
    toast(e.message);
  }
}
const field = (label, name, type = 'text', extra = '') => `<label>${label}<input name="${name}" type="${type}" ${extra} required></label>`;
const screens = {
  login: ['Entrar', 'current-password', 'Senha'],
  create: ['Criar conta', 'new-password', 'Senha (6 ou mais caracteres)'],
  recover: ['Redefinir senha', 'new-password', 'Nova senha']
};
function login(mode = 'login') {
  const [action, auto, label] = screens[mode];
  app.innerHTML = `<section class="login">${logo}<h1>Junta</h1>
  <p>${mode === 'recover' ? 'Use o código que você guardou ao criar a conta.' : 'O dia, o lugar e o preço que cabem pra todo mundo.'}</p>
  ${mode === 'recover' ? '' : `<div class="switch">${['login', 'create'].map(k => `<button class="${k === mode ? 'sel' : ''}" data-screen="${k}">${screens[k][0]}</button>`).join('')}</div>`}
  <form data-form="enter" data-kind="${mode}">${field('Apelido', 'nick', 'text', 'autocomplete="username" autocapitalize="none"')}
  ${mode === 'recover' ? field('Código de recuperação', 'code', 'text', 'autocapitalize="none"') : ''}
  ${field(label, 'password', 'password', `autocomplete="${auto}" minlength="6"`)}
  ${mode === 'login' ? '' : field('Repita a senha', 'confirm', 'password', 'autocomplete="new-password"')}
  <button type="button" class="link" data-show="1">Mostrar senha</button><button>${action}</button></form>
  <button class="link" data-screen="${mode === 'recover' ? 'login' : 'recover'}">${mode === 'recover' ? 'Voltar para Entrar' : 'Esqueci minha senha'}</button></section>`;
}
function saveCode(code) {
  app.innerHTML = `<section class="login">${logo}<h2>Guarde seu código</h2>
  <p>É o único jeito de recuperar a conta. Ele não será mostrado de novo.</p>
  <p class="code">${code}</p><button class="ghost" data-copy="${code}">Copiar código</button>
  <button data-act="continue">Já guardei, continuar</button></section>`;
}
function calendar() {
  const g = data.group, y = month.getFullYear(), m = month.getMonth();
  const first = new Date(y, m, 1).getDay(), total = new Date(y, m + 1, 0).getDate();
  const today = new Date().toLocaleDateString('sv');
  let cells = '<i></i>'.repeat(first);
  for (let d = 1; d <= total; d++) {
    const date = `${ym()}-${String(d).padStart(2, '0')}`, t = g.totals[date];
    const fixed = data.me.fixed.some(f => f.day === new Date(y, m, d).getDay());
    const mine = data.me.days[date] || (fixed ? 'busy' : '');
    cells += `<button class="day ${mine}" style="--heat:${t ? t.free / g.size : 0}" data-date="${date}" ${date < today ? 'disabled' : ''}
      aria-label="Dia ${d}${mine ? (mine === 'free' ? ', você está livre' : ', você está ocupado') : ''}">${d}<small>${t ? `${t.free}/${g.size}` : ''}</small></button>`;
  }
  const best = Object.entries(g.totals).filter(([d, t]) => d >= today && t.free)
    .sort((a, b) => b[1].free - a[1].free || a[1].busy - b[1].busy).slice(0, 3);
  return `<section class="panel"><header><button class="round" data-month="-1" aria-label="Mês anterior">${icon('left')}</button>
  <h2>${month.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</h2>
  <button class="round" data-month="1" aria-label="Próximo mês">${icon('right')}</button></header>
  <div class="switch">${[['free', 'Marcar livre'], ['busy', 'Marcar ocupado']].map(([v, l]) => `<button class="${mode === v ? 'sel ' + v : ''}" data-mode="${v}">${l}</button>`).join('')}</div>
  <div class="grid">${[...'DSTQQSS'].map(l => `<b>${l}</b>`).join('')}${cells}</div></section>
  <aside class="panel dark"><h2>Melhores dias</h2>${best.map(([d, t]) => `<p class="row"><span>${new Date(d + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'short' })}</span><strong>${t.free} de ${g.size}</strong></p>`).join('')
    || `<p>${g.open ? 'Ninguém marcou dia livre neste mês ainda.' : 'Os totais aparecem quando o grupo tiver 3 pessoas. Convide com o código ' + g.code + '.'}</p>`}
  <h2>Teto do rolê</h2><p class="big">${g.budget === null ? 'Aguardando 3 respostas' : brl(g.budget)}</p></aside>`;
}
function places() {
  const g = data.group;
  return `<section class="panel"><h2>Sugerir um lugar</h2><form data-form="place">
  <label>Local<input name="name" maxlength="40" required></label><label>Gasto por pessoa (R$)<input name="price" type="number" min="0" step="any" required></label>
  <button>Sugerir local</button></form></section><section class="panel"><h2>Sugestões</h2>${g.places.map(p => `<div class="row"><span><strong>${esc(p.name)}</strong><br>${brl(p.price)}
  ${g.budget === null ? '' : `<em class="${p.price <= g.budget ? 'ok' : 'no'}">${p.price <= g.budget ? 'cabe pra todos' : 'acima do teto'}</em>`}</span>
  <button class="vote ${p.mine ? 'sel' : ''}" data-vote="${p.id}" aria-pressed="${p.mine}" aria-label="Votar">${icon('heart')}${p.votes}</button></div>`).join('') || '<p>Sugira o primeiro lugar.</p>'}</section>`;
}
function profile() {
  const me = data.me, g = data.group;
  return `<section class="panel"><h2>Compromissos fixos</h2><p>Contam como ocupado toda semana. Só você vê o nome.</p>
  <form data-form="fixed"><label>Dia<select name="day">${week.map((d, i) => `<option value="${i}">${d}</option>`).join('')}</select></label>
  <label>O que é<input name="label" maxlength="40"></label><button>Salvar compromisso</button></form>
  ${me.fixed.map(f => `<p class="row"><span>${week[f.day]}: ${esc(f.label)}</span><button class="ghost" data-remove="${f.day}">Remover</button></p>`).join('')}</section>
  <section class="panel"><h2>Meu máximo por rolê</h2><form data-form="budget"><label>Valor (R$)<input name="value" type="number" min="0" step="any" value="${me.budget ?? ''}"></label><button>Salvar valor</button></form>
  <h2>Grupo</h2><p>${esc(g.name)}, ${g.size} pessoa(s). Código de convite: <strong>${g.code}</strong></p>
  <button class="ghost" data-act="leave">Sair do grupo</button> <button class="ghost" data-act="logout">Sair da conta</button></section>`;
}
function render() {
  if (!data.group) return app.innerHTML = `<section class="login">${logo}<h1>Sua turma</h1>
    <form data-form="create"><label>Nome do novo grupo<input name="name" maxlength="40" required></label><button>Criar grupo</button></form>
    <form data-form="join"><label>Código de convite<input name="code" required></label><button class="ghost">Entrar no grupo</button></form><button class="link" data-act="logout">Sair da conta</button></section>`;
  app.innerHTML = `<nav>${[['cal', 'Agenda'], ['pin', 'Lugares'], ['user', 'Eu']].map(([k, l]) => `<button class="${tab === k ? 'sel' : ''}" data-tab="${k}">${icon(k)}${l}</button>`).join('')}</nav>
  <h1>${esc(data.group.name)}</h1><div class="view">${{ cal: calendar, pin: places, user: profile }[tab]()}</div>`;
}
app.addEventListener('submit', async e => {
  e.preventDefault();
  const kind = e.target.dataset.form, body = Object.fromEntries(new FormData(e.target, e.submitter));
  if (kind !== 'enter') return run(kind, body);
  const mode = e.target.dataset.kind;
  if (mode !== 'login' && body.password !== body.confirm) return toast('As senhas não são iguais.');
  const button = e.submitter || e.target.querySelector('button:not([type])');
  button.disabled = true;
  try {
    const r = await api('enter', { ...body, mode });
    token.set(r.token);
    r.recovery ? saveCode(r.recovery) : run();
  } catch (err) { toast(err.message); button.disabled = false; }
});
app.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.screen) login(d.screen);
  if (d.show) {
    const show = b.textContent === 'Mostrar senha';
    app.querySelectorAll('[name=password],[name=confirm]').forEach(i => i.type = show ? 'text' : 'password');
    b.textContent = show ? 'Ocultar senha' : 'Mostrar senha';
  }
  if (d.copy) navigator.clipboard.writeText(d.copy).then(() => toast('Código copiado.'), () => toast('Anote o código.'));
  if (d.act === 'continue') run();
  if (d.tab) { tab = d.tab; run(); }
  if (d.month) { month = new Date(month.getFullYear(), month.getMonth() + +d.month, 1); run(); }
  if (d.mode) { mode = d.mode; render(); }
  if (d.date) run('day', { date: d.date, status: data.me.days[d.date] === mode ? null : mode });
  if (d.vote) run('vote', { id: d.vote });
  if (d.remove) run('fixed', { day: d.remove, remove: true });
  if (d.act === 'leave') run('leave', {});
  if (d.act === 'logout') api('logout', {}).catch(() => {}).finally(() => { token.set(null); tab = 'cal'; login(); });
});
token.get() ? run() : login();
