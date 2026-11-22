// ═══════════════════════════════════════════════════════════════════════════
// API mínima só para o site standalone do TEAP.
// Uma única rota: recebe o resultado do simulado (enviado pelo index.html)
// e grava na base "TEAP Resultados (HTML)" no Notion.
// ═══════════════════════════════════════════════════════════════════════════

const NOTION_API = 'https://api.notion.com/v1';
const TEAP_HTML_RESULTADOS_DB = 'eed121bb-badb-4f31-a9c4-e74c31254476'; // TEAP Resultados (HTML)
const TEAP_ALUNOS_DB = '419628bb-387c-8197-b0ca-e4515c1ebad4'; // TEAP Alunos (Login Google)
const TOKEN = () => process.env.NOTION_TOKEN || '';

const nHeaders = () => ({
  'Authorization': `Bearer ${TOKEN()}`,
  'Notion-Version': '2022-06-28',
  'Content-Type': 'application/json',
});

const cors = (res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
};

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();

  let body = {};
  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    body = JSON.parse(Buffer.concat(chunks).toString() || '{}');
  } catch {}

  const route = req.query?.route || new URL(req.url, 'http://x').searchParams.get('route');

  try {
    if (route === 'teap-login') {
      const { credential } = body;
      if (!credential) return res.status(400).json({ error: 'Missing credential' });

      // 1) Confere com o Google que o token é verdadeiro e foi emitido para ESTE site
      const gRes = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential));
      if (!gRes.ok) return res.status(401).json({ error: 'Token Google inválido' });
      const g = await gRes.json();
      const expected = process.env.GOOGLE_CLIENT_ID || '';
      if (!expected || g.aud !== expected) return res.status(401).json({ error: 'Client ID não confere' });
      if (String(g.email_verified) !== 'true') return res.status(401).json({ error: 'E-mail não verificado' });

      const email = String(g.email).toLowerCase();
      const nome = g.name || email.split('@')[0];
      const hoje = new Date().toISOString();

      // 2) Procura o aluno na base; se existir atualiza, senão cria
      const qRes = await fetch(`${NOTION_API}/databases/${TEAP_ALUNOS_DB}/query`, {
        method: 'POST', headers: nHeaders(),
        body: JSON.stringify({ filter: { property: 'E-mail', email: { equals: email } }, page_size: 1 }),
      });
      if (!qRes.ok) {
        const err = await qRes.json();
        return res.status(500).json({ error: err?.message || 'Erro ao consultar Notion' });
      }
      const found = (await qRes.json()).results?.[0];

      let saveRes;
      if (found) {
        const acessos = (found.properties?.['Acessos']?.number || 0) + 1;
        saveRes = await fetch(`${NOTION_API}/pages/${found.id}`, {
          method: 'PATCH', headers: nHeaders(),
          body: JSON.stringify({ properties: {
            'Nome': { title: [{ text: { content: nome } }] },
            'Último Acesso': { date: { start: hoje } },
            'Acessos': { number: acessos },
          } }),
        });
      } else {
        saveRes = await fetch(`${NOTION_API}/pages`, {
          method: 'POST', headers: nHeaders(),
          body: JSON.stringify({
            parent: { database_id: TEAP_ALUNOS_DB },
            properties: {
              'Nome': { title: [{ text: { content: nome } }] },
              'E-mail': { email },
              'Primeiro Acesso': { date: { start: hoje } },
              'Último Acesso': { date: { start: hoje } },
              'Acessos': { number: 1 },
            },
          }),
        });
      }
      if (!saveRes.ok) {
        const err = await saveRes.json();
        return res.status(500).json({ error: err?.message || 'Erro ao salvar aluno no Notion' });
      }
      return res.json({ ok: true, nome, email });
    }

    if (route === 'teap-html-submit') {
      const { aluno, email, simulado, nota, acertos, total, categoriasErradas } = body;
      if (!aluno || !simulado) return res.status(400).json({ error: 'Missing fields' });

      const createRes = await fetch(`${NOTION_API}/pages`, {
        method: 'POST', headers: nHeaders(),
        body: JSON.stringify({
          parent: { database_id: TEAP_HTML_RESULTADOS_DB },
          properties: {
            'Aluno': { title: [{ text: { content: aluno } }] },
            'Simulado': { rich_text: [{ text: { content: simulado } }] },
            'Data': { date: { start: new Date().toISOString().slice(0, 10) } },
            'Nota': { number: Number(nota) || 0 },
            'Acertos': { number: Number(acertos) || 0 },
            'Total': { number: Number(total) || 0 },
            'Categorias Erradas': { rich_text: [{ text: { content: JSON.stringify(categoriasErradas || {}) } }] },
            ...(email ? { 'E-mail': { email: String(email).toLowerCase() } } : {}),
          },
        }),
      });
      if (!createRes.ok) {
        const err = await createRes.json();
        return res.status(500).json({ error: err?.message || 'Erro ao salvar no Notion' });
      }
      return res.json({ ok: true });
    }

    return res.status(404).json({ error: `Unknown route: ${route}` });
  } catch (err) {
    console.error('[API Error]', route, err.message);
    return res.status(500).json({ error: err.message });
  }
}
