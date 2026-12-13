# Junta
Rodar: `npm start` e abrir http://localhost:3000 (Node 18+, sem dependências).

Hospedar (Render, Railway, VPS): comando de início `npm start`, com HTTPS e uma única instância.
Os dados ficam em `DATA_DIR/db.json` (padrão `./data`). Aponte DATA_DIR para um disco persistente, senão tudo some a cada deploy.

Estrutura: `server/store.js` (dados), `auth.js` (contas), `group.js` (regras), `index.js` (rotas); `public/` (interface).

Anonimato: a API só devolve totais, e apenas com 3 ou mais pessoas. Quem administra o servidor consegue ler o db.json.
Em grupos muito pequenos, dá para deduzir respostas observando os totais mudarem.
