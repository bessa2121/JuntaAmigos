# Junta
Rodar: `npm start` e abrir http://localhost:3000 (Node 18+, sem dependências).

Vercel: importe o repositório, conecte um Redis da Upstash em Storage e faça Redeploy.
Outro servidor Node: use `npm start`, com HTTPS e uma única instância.
Sem Redis, os dados ficam em `DATA_DIR/db.json`.

Estrutura: `api/` (entrada da Vercel), `server/store.js` (dados), `auth.js` (contas), `group.js` (regras), `index.js` (rotas); `public/` (interface).

Anonimato: a API só devolve totais, e apenas com 3 ou mais pessoas. Quem administra o servidor consegue ler o db.json.
Em grupos muito pequenos, dá para deduzir respostas observando os totais mudarem.
