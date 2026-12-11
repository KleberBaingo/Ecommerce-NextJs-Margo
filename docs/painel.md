# Painel (administração)

Endereço: https://margo-bolos.vercel.app/admin

## Acesso

- Entra-se com a conta Google. Só os e-mails da lista de administradores (variável `ADMIN_EMAILS`, veja [Parte técnica](tecnico.md#variáveis-de-ambiente)) conseguem abrir o painel.
- Quem entra com outra conta vê "<e-mail> não tem acesso ao painel" e o botão **Entrar com outra conta**.
- Administradores atuais: kleberdavidbaingo@gmail.com, margaretedavid80@gmail.com e baingo.karen@gmail.com.
- Para incluir ou tirar alguém, muda-se a lista na Vercel e publica-se o site de novo. Quem já estava logado precisa sair e entrar de novo.

## Menu

- **Computador e tablet:** menu lateral com Início, Pedidos, Entregas, Estoque, Etiquetas, Produtos, Financeiro, Categorias, Configurações e Ver a loja. Embaixo, o nome e o e-mail de quem está logado e o botão de sair.
- **Celular:** barra embaixo com Início, Pedidos, Entregas, Produtos e Financeiro. As outras telas ficam nos atalhos da tela Início. No topo, o botão **Ver loja**.

## Início

- **Abrir/fechar a loja:** cartão "Loja aberta para pedidos" (verde) ou "Loja fechada", com a próxima entrega e o prazo, e o botão **Fechar loja** / **Abrir loja**. Fechada, a loja mostra o cardápio mas não aceita pedidos. Veja [Loja aberta ou fechada](regras.md#loja-aberta-ou-fechada).
- **Avisos de pedidos:** liga as notificações neste aparelho ("Ativar neste aparelho"). Com isso, o aparelho recebe um aviso quando entra um pedido novo, quando um cliente avisa que pagou ou quando um cliente cancela. No iPhone, primeiro é preciso adicionar o site à Tela de Início e abrir pelo ícone. Cada aparelho é ativado separadamente.
- **Atalhos** para todas as telas, com uma linha explicando cada uma.
- **Lembrete para o grupo da empresa:** duas mensagens prontas para mandar no WhatsApp, com o link da loja:
  - **Prazo da semana:** "os pedidos para sexta, ... vão até quinta, às ...".
  - **Sobrou estoque:** "Sobraram alguns bolos para a entrega de sexta! Dá para pedir até 7h de sexta, enquanto durar o estoque".
  
  O botão **Enviar no WhatsApp** abre o WhatsApp para escolher o grupo.

## Pedidos

- **Entrega:** seletor da data de entrega (abre na próxima entrega).
- **Resumo:** número de pedidos (com quantos aguardam pagamento e quantos têm Pix para conferir), total vendido e quanto já foi pago. Pedidos cancelados não entram.
- **Lista de produção:** quantas unidades de cada bolo produzir para aquela entrega (todos os pedidos não cancelados).
- **Pedidos da entrega:** cada pedido com número, nome, setor, WhatsApp (toque para abrir), status, itens, observação e total. Ações conforme o status:

| Status | Ações |
|---|---|
| Aguardando pagamento / Cliente diz que pagou | **Confirmar pagamento** (gera o código de entrega do cliente) e **Cancelar** |
| Pagamento confirmado | **Entregar com código** (abre a tela Entregas), **Concluir sem código** (pede confirmação) e **Cancelar** |
| Concluído | **Desfazer** (volta para pagamento confirmado) |
| Cancelado | **Desfazer** (volta para aguardando pagamento) |

O código de entrega não aparece no painel: ele precisa vir do cliente, na hora da entrega.

## Entregas

- Campo para digitar o **código de 4 números** que o cliente mostra e botão **Buscar**.
- Se o código bater com um pedido pago, aparecem o nome, o setor e os itens, com o botão **Confirmar entrega e concluir pedido**. O pedido passa para "Concluído".
- **Faltam entregar:** lista dos pedidos pagos da entrega (e de entregas anteriores) que ainda não foram concluídos.

## Estoque

Para a pronta entrega: depois do prazo normal, a loja vende o que sobrou da produção. Veja [Pronta entrega](regras.md#pronta-entrega).

- Mostra a entrega da semana (ex.: "Entrega sexta, 11 de dezembro"), a explicação das regras e quanto está sobrando no total.
- Campo de busca por nome.
- Tabela com cada bolo: **Produzidos** (a Margo digita quantos fez), **Pedidos** (quantos já foram pedidos para essa entrega) e **Sobra** (produzidos − pedidos). Se os pedidos passarem do produzido, aparece "faltam N" em vermelho. No celular, pedidos e sobra aparecem embaixo do nome.
- **Salvar estoque.** Deixar o campo vazio tira o bolo do estoque.
- Só aparecem bolos com preço.

## Etiquetas

- Uma etiqueta por pedido, para colar na caixinha: marca, número do pedido, nome, setor, itens, observação e data de entrega.
- Seletor da data de entrega e a opção **Incluir pedidos ainda sem pagamento confirmado** (por padrão só saem os pagos e concluídos).
- **Imprimir N etiquetas** abre a impressão do navegador, já formatada (dá para escolher "Salvar como PDF").

## Produtos

- Aviso de quantos produtos estão sem custo cadastrado (sem custo, o lucro deles não entra no financeiro).
- Lista com nome, preço, custo, lucro por unidade e a margem com uma faixa de leitura rápida (veja [Margem](regras.md#margem-dos-produtos)). No celular cada produto é um cartão.
- **Adicionar produto**, **Editar** e **Excluir** (pede confirmação).
- **Formulário do produto:**
  - Nome, categoria, descrição, preço de venda e custo por unidade (ingredientes, embalagem e o que mais entrar em cada unidade).
  - Propriedades da categoria (ex.: peso, sabor), se a categoria ou a categoria-mãe tiverem.
  - **Fotos:** botão para enviar fotos (até 5 MB cada: PNG, JPG, WebP, GIF ou AVIF), arrastar para mudar a ordem (a primeira é a foto principal) e remover.
- Produto sem preço não aparece na loja.

## Financeiro

- Abas **Semana**, **Mês** e **Ano**, com setas para ir ao período anterior ou ao próximo.
- **Cartões:** vendas, custo, lucro e margem (com número de pedidos e ticket médio) e a comparação com o período anterior.
- Avisos de quanto ainda falta receber (pedidos aguardando ou em análise) e de vendas de produtos sem custo cadastrado.
- **Gráfico de barras:** vendas de cada fatia do período, divididas em custo e lucro (por dia na semana, por semana no mês, por mês no ano). Tocar numa barra mostra os valores.
- **Por produto:** quantidade, vendas, custo, lucro e margem de cada bolo no período.

As regras das contas estão em [Contas do financeiro](regras.md#contas-do-financeiro).

## Categorias

- Criar, editar e excluir categorias.
- Cada categoria pode ter uma **categoria-mãe** (ex.: "Bolo de Pote" dentro de "Bolos") e **propriedades** com valores (ex.: sabor: morango, chocolate). As propriedades aparecem no formulário dos produtos daquela categoria.
- Na loja, cada categoria principal vira uma seção do cardápio, e as subcategorias entram nela.

## Configurações

- **Loja:** loja recebendo pedidos (o mesmo interruptor da tela Início), nome da loja, empresa atendida e aviso no topo da loja.
- **Entrega e prazo:** dia da entrega, dia limite e horário limite dos pedidos normais, e até que horas do dia da entrega vale a pronta entrega. Embaixo, a frase com a próxima entrega calculada.
- **Pagamento e contato:** WhatsApp que recebe os comprovantes, tipo e chave Pix, nome do recebedor (como aparece no banco) e cidade.
- O site confere se a chave Pix combina com o tipo e se o WhatsApp tem DDD. Depois de salvar, vale fazer um pedido de teste e conferir se o banco mostra o nome certo ao ler o QR Code.
