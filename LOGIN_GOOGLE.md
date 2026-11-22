# Login com Google — passo a passo (uma vez só)

Cada aluno entra com a conta Google e aparece na base **TEAP Alunos (Login Google)** no Notion
(nome, e-mail, primeiro acesso, último acesso, nº de acessos). O e-mail também vai junto em cada
resultado de simulado.

## 1. Criar o ID do cliente no Google
1. Abra https://console.cloud.google.com e entre com o seu Gmail.
2. Topo da página → seletor de projeto → **Novo projeto** → nome: `TEAP English With Denise` → Criar.
3. Menu ☰ → **APIs e serviços → Tela de permissão OAuth** (ou "Google Auth Platform").
   - Tipo de usuário: **Externo** → Criar.
   - Nome do app: `TEAP - English With Denise`; e-mail de suporte: o seu; e-mail do desenvolvedor: o seu → Salvar.
   - **Publicar o app** (botão "Publicar app" / "Em produção"). Sem isso só e-mails de teste conseguem entrar.
4. Menu ☰ → **APIs e serviços → Credenciais → Criar credenciais → ID do cliente OAuth**.
   - Tipo: **Aplicativo da Web**.
   - Em **Origens JavaScript autorizadas** clique em Adicionar URI e coloque a URL do seu site na Vercel,
     por exemplo `https://teap-english-with-denise.vercel.app` (sem "/" no final).
   - Criar. Copie o **ID do cliente** (termina com `.apps.googleusercontent.com`).

## 2. Colocar o ID em dois lugares
1. **Vercel** → seu projeto TEAP → Settings → Environment Variables → adicione
   `GOOGLE_CLIENT_ID` = o ID copiado. (Garanta também que `NOTION_TOKEN` está lá.)
2. **index.html** → procure a linha `const GOOGLE_CLIENT_ID = '';` e cole o ID entre as aspas.
   (Ou me mande o ID aqui no chat que eu coloco e devolvo o arquivo pronto.)

## 3. Publicar
Suba o `index.html` e o `api/index.js` novos no GitHub (substituindo os antigos).
A Vercel faz o deploy sozinha. Se você mexeu em variável de ambiente, vá em Deployments → ⋯ → **Redeploy**.

## 4. Notion
Na página **TEAP** → ⋯ → **Conexões** → confirme que a sua integração está conectada
(isso libera as bases novas, inclusive "TEAP Alunos (Login Google)").

## Teste
Abra o site, clique em "Fazer login com o Google". Deve aparecer uma linha nova em
**TEAP Alunos (Login Google)**. Se aparecer, o token do Notion também está certo.
