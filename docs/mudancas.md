# Registro de mudanças

Uma linha por PR, do mais novo para o mais antigo: o que entrou, mudou ou saiu. Mudanças feitas direto no banco ou na Vercel, sem PR, ficam na seção do fim.

## PRs

| PR | Data | O que mudou |
|---|---|---|
| #31 | 25/12/2026 | Correção: com a loja fechada, o site mostrava o cardápio inteiro; agora mostra só os bolos do estoque da próxima entrega, sem poder pedir. Também: salvar Configurações não abre mais uma loja que fechou no prazo; no dia da entrega, depois das 7h, Início, Pedidos e Etiquetas continuam nos pedidos do dia; quando o estoque aumenta, a página aberta no celular do cliente já libera a quantidade nova. |
| #28 | 15/12/2026 | Venda só pelo estoque, com reserva. A loja aberta mostra só os bolos do estoque (os que acabam ficam "Esgotado") e não deixa pôr na sacola mais do que tem. O bolo na sacola fica separado por 1 hora; o pedido tem 30 minutos para ser pago, senão vira "Não pago" e os bolos voltam para o estoque. A loja fecha sozinha no prazo (sexta, 7h), com interruptor em Configurações para desligar. Saiu a pronta entrega. Migração `estoque_com_reserva` (tabela `reservas`, status `nao_pago`, colunas `pagar_ate`, `nao_pago_em`, `fechar_sozinha`, `aberta_para`; prazo padrão sexta 7h). Rota `/api/reservas`. |
| #27 | 15/12/2026 | Correção urgente: nenhum pedido era registrado ("Não foi possível registrar o pedido"). A biblioteca de avisos (web-push 4) era importada do jeito antigo e quebrava a criação do pedido sempre que as chaves de aviso estavam configuradas. Agora a importação está certa e uma falha nos avisos nunca impede um pedido. |
| #26 | 15/12/2026 | Loja: busca no cardápio (nome e descrição, sem acentos), seção "Os mais pedidos" com selo nos cartões, sacola conferida com o cardápio atual (nome, preço e foto; aviso e botão para bolo que saiu do cardápio) e WhatsApp formatado enquanto se digita na sacola e no perfil. |
| #25 | 15/12/2026 | Painel de gestão refeito. Produtos: números no topo, busca, filtros, lista por categoria com foto e o novo interruptor "No cardápio" (tira o bolo da loja sem apagar; migração `produtos_ativo`). Tela de excluir sugere tirar do cardápio. Financeiro: período e números no topo e ranking "Mais vendidos" por lucro, vendas ou quantidade. Configurações: blocos, prévia de como a loja mostra, "Testar Pix" com QR de R$ 1,00 e barra de salvar. |
| #24 | 15/12/2026 | Painel do dia a dia refeito. Início: resumo da próxima entrega e lista "Para fazer agora". Pedidos: números no topo, busca, filtros por situação, lista de produção ao lado (recolhida no celular), ordem por prioridade, botão para cobrar o Pix no WhatsApp com mensagem pronta e mensagens de confirmação. Entregas: andamento com barra, busca automática ao digitar o código e pedidos separados por setor. Etiquetas: opções no topo e ordem por setor. Peças visuais em comum em `components/admin/ui.js`. |
| #23 | 15/12/2026 | Categorias simplificadas: só o nome, sem categoria-mãe e sem propriedades (sabor, peso). Nova tela de Categorias com foto, contagem de bolos, renomear e excluir (só sem bolos). A loja deixa de mostrar propriedades na janela do bolo. Migração `categorias_simples`: apagou "Tortas" e "Torta Fit" (sem bolos) e limpou as propriedades, inclusive o "sabor: chocolate" do Bolo de Pote Ninho. |
| #22 | 15/12/2026 | Tela de Estoque refeita: fases da semana, números do dia, filtros, lista por categoria com foto, botões − e +, atalhos para igualar aos pedidos e barra de salvar. Tela do produto refeita: fotos grandes com arrastar e soltar, preço e custo com barra de margem, prévia de como o bolo aparece na loja e barra de salvar. |
| #21 | 11/12/2026 | Documentação completa em `docs/` (loja, painel, regras, parte técnica e este registro), README novo, `CLAUDE.md` com a regra de atualizar a documentação em todo PR, modelo de PR e chaves das notificações no `.env.example`. |
| #20 | 11/12/2026 | Layout revisado em notebook, tablet e celular: janela do produto com foto ao lado no computador e botão de adicionar sempre visível; campos e botões do painel com 44px; estoque e produtos legíveis no celular; categorias, filtro de Pedidos, tela de login e atalhos ajustados; menu da loja sem quebrar no tablet; sacola em duas colunas só em tela grande. |
| #19 | 10/12/2026 | A loja e a sacola se atualizam sozinhas quando a situação muda (pronta entrega, estoque, loja fechada); rota `/api/loja/situacao`; página inicial e sacola sem cache. |
| #18 | 10/12/2026 | Estoque da semana e pronta entrega; avisos de pedido no celular dos administradores (Web Push); etiquetas para imprimir; lembrete pronto para o grupo do WhatsApp; "Pedir de novo". |
| #17 | 10/12/2026 | Custo dos produtos com lucro e margem; painel Financeiro com semana, mês e ano. |
| #16 | 10/12/2026 | Correção: erro no login do cliente quando a busca não achava resultado. |
| #15 | 10/12/2026 | Login opcional do cliente com Google; dados e histórico de pedidos salvos na conta. |
| #14 | 10/12/2026 | Abrir e fechar a loja com um toque; o botão Sair do cliente foi retirado (voltou com o login, no #15). |
| #13 | 10/12/2026 | Nova tela de login do painel e layout para celular e computador (menu lateral no painel, menu no topo da loja). |
| #12 | 08/12/2026 | Cliente avisa que pagou ou cancela; confirmação de pagamento no painel; código de entrega e tela Entregas. |
| #11 | — | Fotos de teste dos bolos. Fechado sem merge (as fotos ficaram para o painel). |
| #10 | 07/12/2026 | Perfil vira área do cliente; o painel vira um botão que só administradores veem. |
| #9 | 07/12/2026 | Aba "Mais" com acesso ao painel só para administradores. |
| #8 | 07/12/2026 | Visual de app de celular na loja, com menu embaixo. |
| #7 | 07/12/2026 | Loja com carrinho e Pix (QR Code), painel de pedidos e configurações. |
| #6 | 07/12/2026 | Correção das fotos, painel restrito a administradores, segredos fora do repositório, banco novo no Supabase. |
| #1–#5 | 05/2023 | Versão inicial do projeto (navegação e cadastro de produtos). |

## Mudanças fora do código

| Data | O que mudou |
|---|---|
| 23/12/2026 | matheusdemr@gmail.com incluído como administrador (`ADMIN_EMAILS` na Vercel). |
| 16/12/2026 | gabrielbsmmoreira@gmail.com incluído como administrador (`ADMIN_EMAILS` na Vercel). |
| 15/12/2026 | raynarajobs@gmail.com incluída como administradora (`ADMIN_EMAILS` na Vercel). |
| 11/12/2026 | baingo.karen@gmail.com incluída como administradora (`ADMIN_EMAILS` na Vercel). |
| 11/12/2026 | Ilustrações de teste para os 30 bolos, guardadas na pasta de cada produto no Storage (`<id>/ilustracao.jpg`). Podem ser trocadas por fotos reais no painel. |
| 10/12/2026 | Custos de teste para todos os produtos e histórico de vendas de teste de 2026 (pedidos com a observação `[TESTE] histórico 2026`), para testar o financeiro. |
| 10/12/2026 | margaretedavid80@gmail.com incluída como administradora. |
| 08/12/2026 | Categorias Bolos, Bolo de Pote e Bolo Vulcão com 10 bolos cada. |
| 07/12/2026 | Projeto novo no Supabase (o antigo foi pausado por inatividade), com os dados reais importados do backup de fevereiro de 2024. |
