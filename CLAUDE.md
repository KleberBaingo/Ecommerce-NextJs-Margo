# Instruções do projeto Margo Bolos

Loja de bolos da Margo (Next.js + Supabase + Vercel). A documentação completa está em [`docs/`](docs/README.md): leia antes de mudar uma funcionalidade.

## Regra principal: documentação junto com o código

Todo PR que inclui, altera ou remove uma funcionalidade **atualiza a documentação no mesmo PR**:

- `docs/loja.md`: o que o cliente vê e faz.
- `docs/painel.md`: telas e ações do painel.
- `docs/regras.md`: prazos, status, estoque, Pix, contas do financeiro e outras regras.
- `docs/tecnico.md`: pastas, rotas da API, tabelas, variáveis de ambiente, cuidados.
- `docs/mudancas.md`: **sempre** uma linha nova no topo da tabela de PRs. Mudanças feitas direto no banco ou na Vercel vão na seção "Mudanças fora do código".

Antes de abrir o PR, confira se algum texto da documentação ficou desatualizado (nomes de botões, valores padrão, telas). A documentação descreve o que o site faz **hoje**.

## Combinados com o dono do projeto

- Escrever em português do Brasil, com palavras simples, sem jargão.
- **Merge só com aprovação explícita** do dono para cada PR ("Posso fazer o merge do PR #N?").
- Nunca manusear senhas nem chaves secretas do dono (Google, Supabase). Ele mesmo cadastra na Vercel.
- Nunca enviar `.env` ou `.env.local` para o GitHub.
- Depois de cada merge, conferir a publicação e os logs da Vercel.

## Cuidados técnicos

- Não usar `maybeSingle()` do supabase-js: use `.limit(1)` e `data[0]`.
- Gravações no banco só pelo servidor, com `src/lib/supabaseAdmin.js`. A chave pública só lê `produtos`, `categorias` e `configuracoes`.
- Mudança no banco = arquivo novo em `supabase/migrations/`.
- Fotos de um produto ficam na pasta do produto no bucket `imagens` (`<id do produto>/<arquivo>`); fora dela, o painel apaga a foto ao salvar o produto.
- Datas e horas pelas funções de `src/lib/entrega.js` e `src/lib/periodos.js` (horário de Brasília).
- Conferir telas em 360px, 390px, 820px e 1366px de largura; no painel, campos e botões com pelo menos 44px de altura.
- `npm run build` precisa passar antes do PR.
