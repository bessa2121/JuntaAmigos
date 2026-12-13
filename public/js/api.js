export const token = {
  get: () => localStorage.getItem('junta'),
  set: t => t ? localStorage.setItem('junta', t) : localStorage.removeItem('junta')
};
export async function api(route, body) {
  const r = await fetch('/api/' + route, { method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token.get() }, body: body && JSON.stringify(body) });
  const data = await r.json();
  if (!r.ok) throw Object.assign(new Error(data.error), { status: r.status });
  return data;
}
