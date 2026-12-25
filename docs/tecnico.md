# Parte técnica

## Tecnologias

- **Next.js 15** (Pages Router) com React 18. As páginas da loja buscam os dados no servidor a cada acesso (`getServerSideProps`, sem cache).
- **Tailwind CSS 3**, com as fontes Figtree (texto) e Shrikhand (marca).
- **Supabase**: banco Postgres, armazenamento das fotos (bucket `imagens`) e API. Projeto `margo-bolos` (`jbwzbiogviuvwfoxnrxy`, região São Paulo).
- **NextAuth 4** com login Google, para clientes e administradores.
- **Vercel** para hospedar e publicar (região `gru1`, Node 22).
- Bibliotecas: `qrcode` (QR do Pix), `web-push` (notificações), `react-sortablejs` (ordem das fotos), `lucide-react` (ícones do painel), `react-toastify` e `sweetalert2` (mensagens do painel).

## Pastas

```
src/
  pages/              telas e rotas da API
    index.js          cardápio
    carrinho.js       sacola
    pedido/[id].js    tela de um pedido (Pix, código de entrega...)
    pedidos.js        lista de pedidos do cliente
    mais.js           perfil / minha conta
    admin/            telas do painel
    api/              rotas da API (veja abaixo)
  components/
    loja/             peças da loja (AppShell, Carrinho, FotoProduto, Quantidade, status...)
    admin/            peças do painel (ui.js com Topo, Numero, Filtros, Aviso; Notificacoes, Lembrete)
    Layout.js         moldura do painel e tela de login
    adminNav.js       itens do menu do painel
    ProductForm.js    formulário de produto
  lib/                regras e utilitários (entrega, estoque, pix, margem, periodos...)
  styles/globals.css  estilos gerais, do painel e da impressão das etiquetas
public/               ícones, manifest do app e service worker (sw.js) das notificações
supabase/migrations/  histórico das mudanças no banco
docs/                 esta documentação
```

Arquivos de regra mais importantes em `src/lib/`:

| Arquivo | O que faz |
|---|---|
| `entrega.js` | Próxima entrega, entrega da semana, prazo de uma entrega (`limiteDaEntrega`, `prazoPassou`) e formatação de datas/horas/preços (sempre no horário de Brasília) |
| `estoque.js` | Quanto dá para pedir por bolo (estoque − pedidos − reservas de outras sacolas), situação da loja (`aberta` ou `fechada`, com o motivo `painel` ou `prazo` e, em `previa`, os bolos já no estoque da próxima entrega) e `expirarPedidos()`, que passa para `nao_pago` os pedidos com o prazo do Pix vencido. Reserva: 60 min; Pix: 30 min |
| `loja.js` | Lê configurações, cardápio e pedidos para as páginas; `maisPedidos()` conta os bolos mais pedidos nas últimas semanas |
| `telefone.js` | Formata o WhatsApp enquanto se digita |
| `pix.js` | Monta o código Pix (BR Code com CRC16) |
| `codigoEntrega.js` | Gera o código de entrega de 4 números sem repetir |
| `notificacoes.js` | Envia os avisos para os aparelhos dos administradores |
| `margem.js` / `periodos.js` | Contas de margem e períodos do financeiro |
| `clientes.js` / `useConta.js` / `clienteLocal.js` | Conta do cliente (login) e dados guardados no aparelho |
| `situacaoAtual.js` / `useSituacaoAtual.js` | Atualização automática da loja quando a situação muda |
| `adminApi.js` / `adminClient.js` | Proteção das rotas do painel e chamadas a elas |

## Rotas da API

### Públicas (loja)

| Rota | Método | O que faz |
|---|---|---|
| `/api/pedidos` | POST | Cria o pedido com `pagar_ate` (agora + 30 min). Recebe o id da `sacola` para não contar a própria reserva e apaga a reserva depois. Recalcula preços e custos pelo banco, confere loja aberta e estoque, liga à conta se houver login e avisa os administradores |
| `/api/pedidos?ids=` | GET | Resumo dos pedidos cujos ids o aparelho guardou (até 30) |
| `/api/pedidos/[id]` | PATCH | `{acao: "informar_pagamento" \| "cancelar"}`; só funciona com o pedido aguardando Pix |
| `/api/reservas` | GET, PUT | `?sacola=` / `{sacola, itens}`. Reserva os bolos da sacola por 1 hora (o que couber no estoque) e devolve o que ficou, o máximo de cada bolo para essa sacola e `expira_em`. Loja fechada apaga a reserva |
| `/api/loja/situacao` | GET | Assinatura da situação atual da loja, para a página saber se precisa se atualizar |
| `/api/conta` | GET, PUT | Dados do cliente logado |
| `/api/conta/pedidos` | GET, POST | Pedidos da conta; o POST liga à conta os pedidos feitos antes no aparelho |
| `/api/auth/*` | | Login Google (NextAuth) |

### Painel (só administradores)

Todas passam por `adminRoute` (`src/lib/adminApi.js`), que confere a sessão e se o e-mail está em `ADMIN_EMAILS`; senão respondem 401.

| Rota | Métodos | O que faz |
|---|---|---|
| `/api/admin/pedidos` | GET, PUT | Pedidos de uma data de entrega e o nome da loja; muda o status (ao marcar como pago, gera o código de entrega). Não devolve o código de entrega |
| `/api/admin/entregas` | GET, POST, PUT | Pedidos pagos a entregar e o andamento da entrega do dia (entregues de quantos); busca pelo código; conclui se o código bater |
| `/api/admin/estoque` | GET, PUT | Estoque, pedidos, bolos em sacolas e disponível por bolo, com foto e categoria, e o estado da loja; salva as quantidades (0 ou vazio tira do estoque) |
| `/api/admin/products` | POST, PUT, PATCH, DELETE | Cria, edita e exclui produtos (com preço, custo e "no cardápio"); o PATCH só liga ou desliga o "no cardápio" |
| `/api/admin/categories` | POST, PUT, DELETE | Cria, renomeia e exclui categorias (recusa excluir categoria com bolos) |
| `/api/admin/images` | GET, POST, DELETE | Lista as fotos de um produto, gera um link de envio de uso único e apaga fotos |
| `/api/admin/configuracoes` | GET, PUT, PATCH | Lê e salva as configurações (com `estado`: aberta ou fechada e o motivo); o PATCH só abre/fecha a loja. Abrir grava `aberta_para` com a próxima entrega. O PUT só abre a loja se receber `abrir: true` |
| `/api/admin/financeiro` | GET | Totais, fatias do gráfico e vendas por produto de um período |
| `/api/admin/notificacoes` | POST, DELETE | Inscreve ou remove um aparelho dos avisos |
| `/api/admin/pix-teste` | POST | Gera um Pix de R$ 1,00 com os dados digitados nas Configurações, para conferir no banco |

## Banco de dados

| Tabela | O que guarda | Leitura pública? |
|---|---|---|
| `categorias` | Nome (as colunas antigas `parentCategory` e `properties` ficam vazias e não são usadas) | Sim |
| `produtos` | Nome, descrição, preço, custo, fotos (`product_images`, lista de URLs), categoria e se está no cardápio (`ativo`) (a coluna antiga `productProperties` fica vazia e não é usada) | Sim |
| `configuracoes` | Uma linha só: nome da loja, empresa, WhatsApp, Pix, dias e horários, loja aberta, `fechar_sozinha`, `aberta_para` (entrega para a qual a loja foi aberta), aviso. A coluna `estoque_ate` não é mais usada | Sim |
| `pedidos` | Número, cliente, itens (com nome, preço e custo da hora), total, status, data de entrega, código de entrega, datas de cada mudança, `pagar_ate` (prazo do Pix), `nao_pago_em`, conta do cliente | Não |
| `clientes` | E-mail (minúsculo), nome, WhatsApp e setor de quem entrou com Google | Não |
| `estoque_semana` | Quantidade produzida por bolo e data de entrega | Não |
| `reservas` | Bolos separados em cada sacola (`sacola`, `produto_id`, `data_entrega`, `quantidade`, `expira_em`) | Não |
| `notificacoes_inscricoes` | Aparelhos dos administradores inscritos nos avisos | Não |

- **Segurança (RLS):** todas as tabelas têm RLS ligado. A chave pública só lê `categorias`, `produtos` e `configuracoes`. Todo o resto, inclusive qualquer gravação, passa pelo servidor com a chave secreta (`src/lib/supabaseAdmin.js`), que nunca vai para o navegador.
- **Fotos:** bucket público `imagens`, com uma pasta por produto (`<id do produto>/<arquivo>`). O painel lista as fotos pela pasta, então toda foto de um produto precisa estar na pasta dele, senão some ao salvar o produto. O envio usa um link assinado de uso único gerado pelo servidor.
- **Migrações:** cada mudança no banco tem um arquivo em `supabase/migrations/`, já aplicado no projeto. Mudança nova = arquivo novo, nunca editar um antigo.

## Variáveis de ambiente

Configuradas na Vercel (e em `.env.local` para rodar localmente; veja `.env.example`).

| Variável | Pública? | Para quê |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Sim | Endereço do Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sim | Chave pública (só lê o que o RLS permite) |
| `SUPABASE_SECRET_KEY` | Não | Chave secreta do Supabase, só no servidor |
| `GOOGLE_ID`, `GOOGLE_SECRET` | Não | Login Google (Google Cloud Console) |
| `NEXTAUTH_SECRET`, `NEXTAUTH_URL` | Não | Sessões do login |
| `ADMIN_EMAILS` | Não | E-mails do painel, separados por vírgula (maiúsculas não importam) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Pública / não | Chaves das notificações (Web Push) |

Mudar uma variável na Vercel só vale depois de publicar de novo.

## Publicação

- Cada merge no `main` publica sozinho em https://margo-bolos.vercel.app.
- Cada PR ganha um endereço de prévia da Vercel.
- Depois de publicar, vale conferir os logs da Vercel por erros.

## Rodar localmente

1. `npm install`
2. Copiar `.env.example` para `.env.local` e preencher. **Nunca** enviar `.env.local` para o GitHub.
3. `npm run dev` e abrir http://localhost:3000.
4. Antes de abrir um PR: `npm run build` precisa passar.

## Cuidados conhecidos

- **Não usar `maybeSingle()`** do supabase-js: com a versão do PostgREST do projeto, "nenhuma linha" vira erro. Usar `.limit(1)` e ler `data[0]`.
- **Datas e horas** sempre pelas funções de `src/lib/entrega.js` e `src/lib/periodos.js`, que usam o horário de Brasília.
- **Cache:** a loja, a sacola e as rotas de pedidos e da conta respondem com `no-store`, porque mudam a cada minuto (estoque, situação da loja).
- **iPhone:** notificações só funcionam com o site adicionado à Tela de Início.
- **web-push 4** só tem exportações nomeadas: importar com `import * as webpush from "web-push"`. Para testar localmente com os avisos ligados, gere chaves de teste com `generateVAPIDKeys()` e ponha no `.env.local`.
- **Layout:** conferir cada tela em celular pequeno (360px), celular (390px), tablet (820px) e notebook (1366px). No painel, campos e botões têm pelo menos 44px de altura.
