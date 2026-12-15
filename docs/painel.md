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
- **Próxima entrega:** a data, o botão **Ver pedidos** e três números: pedidos (com o total de unidades), vendido e recebido.
- **Para fazer agora:** lista do que precisa de atenção, cada item com a contagem e o link para a tela certa:
  - clientes que avisaram que pagaram (abre Pedidos já filtrado em "Para conferir");
  - pedidos esperando o Pix;
  - pedidos pagos para entregar (abre Entregas);
  - bolos com produção abaixo dos pedidos (abre Estoque).
  
  Sem pendências, aparece "Tudo em dia".
- **Avisos de pedidos:** liga as notificações neste aparelho ("Ativar neste aparelho"). Com isso, o aparelho recebe um aviso quando entra um pedido novo, quando um cliente avisa que pagou ou quando um cliente cancela. No iPhone, primeiro é preciso adicionar o site à Tela de Início e abrir pelo ícone. Cada aparelho é ativado separadamente.
- **Lembrete para o grupo da empresa:** duas mensagens prontas para mandar no WhatsApp, com o link da loja:
  - **Prazo da semana:** "os pedidos para sexta, ... vão até quinta, às ...".
  - **Sobrou estoque:** "Sobraram alguns bolos para a entrega de sexta! Dá para pedir até 7h de sexta, enquanto durar o estoque".
  
  O botão **Enviar no WhatsApp** abre o WhatsApp para escolher o grupo.
- **Atalhos** para todas as telas, só no celular e no tablet (no computador o menu lateral já mostra todas).

## Pedidos

- **Topo:** a data da entrega (dá para trocar quando há pedidos de outras datas) e quatro números: pedidos (com as unidades), vendido, a receber (aguardando Pix ou em análise) e recebido. Cancelados não entram.
- **Aviso azul** quando algum cliente avisou que pagou, com o botão **Ver**.
- **Busca** por nome, setor ou número (ex.: "#4") e **filtros**: Todos, Para conferir (aguardando Pix ou cliente diz que pagou), A entregar, Concluídos e Cancelados, com a contagem de cada um. A tela Início pode abrir Pedidos já com um filtro.
- **Ordem:** primeiro os clientes que dizem que pagaram, depois os que aguardam o Pix, os pagos, os concluídos e os cancelados.
- **Lista de produção:** quantas unidades de cada bolo produzir para a entrega (sem os cancelados). No computador fica ao lado dos pedidos; no celular fica recolhida, e abre com um toque.
- **Cada pedido** mostra número, nome, setor, há quanto tempo foi feito, status, itens, observação em destaque e total. Ações:

| Status | Ações |
|---|---|
| Aguardando Pix | **Cobrar Pix** (abre o WhatsApp do cliente com a mensagem pronta lembrando o Pix), **Confirmar pagamento** (gera o código de entrega) e **Cancelar pedido** |
| Cliente diz que pagou | **WhatsApp** (pede o comprovante), **Confirmar pagamento** e **Cancelar pedido** |
| Pago, a entregar | **WhatsApp**, **Entregar com código** (abre Entregas), **Concluir sem código** (pede confirmação) e **Cancelar pedido** |
| Concluído | **WhatsApp** e **Desfazer** (volta para pago, a entregar) |
| Cancelado | **WhatsApp** e **Desfazer** (volta para aguardando Pix) |

Depois de cada ação aparece uma mensagem confirmando (ex.: "Pagamento do pedido #2 confirmado. Bruno já vê o código de entrega."). O código de entrega não aparece no painel: ele precisa vir do cliente, na hora da entrega.

## Entregas

- **Topo:** a data da entrega e o andamento ("2 de 4 entregues", com barra de progresso).
- **Código do cliente:** campo grande para os 4 números que o cliente mostra. Ao completar os 4 números, a busca é feita sozinha.
- Se o código bater com um pedido pago, aparece o cartão com nome, setor, itens, observação e valor, e o botão **Confirmar entrega**. O pedido passa para "Concluído" e o campo fica pronto para o próximo código.
- **Faltam entregar:** pedidos pagos que ainda não foram entregues, **separados por setor**, para facilitar a volta pela empresa. Pedidos de entregas anteriores aparecem com a data em destaque. Sem pendências, aparece "Tudo entregue!".

## Estoque

Para a pronta entrega: depois do prazo normal, a loja vende o que sobrou da produção. Veja [Pronta entrega](regras.md#pronta-entrega).

- **Topo:** a data da entrega, a situação agora ("Recebendo pedidos" ou "Pronta entrega agora") e as duas fases da semana (pedidos normais e pronta entrega), com a fase atual marcada. Embaixo, três números: unidades **pedidas**, **produzidas** e **sobrando**.
- **Aviso de atenção:** se algum bolo tem menos produção do que pedidos, aparece o aviso com o botão **Igualar aos pedidos**, que põe em cada um desses bolos a mesma quantidade dos pedidos.
- **Busca e filtros:** campo de busca por nome e os filtros Todos, Precisam de atenção, Com pedidos e Sobrando, cada um com a contagem.
- **Lista por categoria**, na ordem do cardápio. Cada bolo mostra foto, nome, quantos pedidos tem e uma etiqueta de situação:
  - **Fora do estoque:** sem produção e sem pedidos.
  - **Informe a produção:** tem pedidos e a produção ainda está em 0.
  - **Faltam N:** produção menor que os pedidos.
  - **Tudo vendido:** produção igual aos pedidos.
  - **Sobram N:** o que vai para a pronta entrega.
- **Quantidade produzida:** botões − e + (ou tocar no número e digitar). Quando a produção está abaixo dos pedidos, aparece o atalho **Colocar N**, com N igual aos pedidos.
- **Barra de salvar:** mostra quantos bolos foram alterados, com **Desfazer** e **Salvar estoque**; fica presa embaixo da tela enquanto houver mudança. Se tentar sair da página sem salvar, o navegador avisa.
- Produção 0 tira o bolo do estoque. Só aparecem bolos com preço.

## Etiquetas

- Uma etiqueta por pedido, para colar na caixinha: marca, número do pedido, nome, setor, itens, observação e data de entrega.
- **Topo:** a data da entrega, o botão **Imprimir N etiquetas**, a **ordem** (por número ou por setor, para separar as caixinhas na ordem da entrega) e a opção **Incluir pedidos ainda sem pagamento confirmado** (por padrão só saem os pagos e concluídos).
- A impressão abre a janela do navegador, já formatada (dá para escolher "Salvar como PDF").

## Produtos

- Aviso de quantos produtos estão sem custo cadastrado (sem custo, o lucro deles não entra no financeiro).
- Lista com nome, preço, custo, lucro por unidade e a margem com uma faixa de leitura rápida (veja [Margem](regras.md#margem-dos-produtos)). No celular cada produto é um cartão.
- **Adicionar produto**, **Editar** e **Excluir** (pede confirmação).
- **Tela do produto** (novo ou editar), com o botão **Produtos** para voltar:
  - **Fotos:** a primeira aparece grande, com o selo "Foto principal" (é a do cardápio). Arraste para mudar a ordem e toque no × para remover. Para enviar, toque na área pontilhada ou arraste as fotos do computador para ela (JPG, PNG, WebP, GIF ou AVIF, até 5 MB cada).
  - **Informações:** nome e descrição (a descrição aparece quando o cliente abre o bolo).
  - **Preço e custo:** preço de venda e custo por unidade (ingredientes, embalagem e o que mais entrar em cada unidade), com o lucro por unidade, a margem e uma barra colorida pela faixa da margem.
  - **Categoria:** em que seção do cardápio o bolo aparece.
  - **Como aparece na loja:** prévia do cartão do bolo no cardápio, que muda enquanto se digita. Avisa se o bolo está sem preço.
  - **Excluir produto** (só ao editar).
  - **Barra de salvar** presa embaixo, com **Cancelar** e **Criar produto** / **Salvar produto**.
- Produto sem preço não aparece na loja.

## Financeiro

- Abas **Semana**, **Mês** e **Ano**, com setas para ir ao período anterior ou ao próximo.
- **Cartões:** vendas, custo, lucro e margem (com número de pedidos e ticket médio) e a comparação com o período anterior.
- Avisos de quanto ainda falta receber (pedidos aguardando ou em análise) e de vendas de produtos sem custo cadastrado.
- **Gráfico de barras:** vendas de cada fatia do período, divididas em custo e lucro (por dia na semana, por semana no mês, por mês no ano). Tocar numa barra mostra os valores.
- **Por produto:** quantidade, vendas, custo, lucro e margem de cada bolo no período.

As regras das contas estão em [Contas do financeiro](regras.md#contas-do-financeiro).

## Categorias

- Cada categoria tem só um nome e vira uma seção do cardápio, em ordem alfabética.
- **Nova categoria:** campo com o nome e o botão **Criar** (até 60 letras).
- **Lista:** cada categoria com a foto de um bolo dela e quantos bolos tem, e os botões **Renomear** (edita o nome ali mesmo) e **Excluir** (pede confirmação).
- Só dá para excluir uma categoria sem bolos: antes, mude os bolos de categoria na tela de cada produto.

## Configurações

- **Loja:** loja recebendo pedidos (o mesmo interruptor da tela Início), nome da loja, empresa atendida e aviso no topo da loja.
- **Entrega e prazo:** dia da entrega, dia limite e horário limite dos pedidos normais, e até que horas do dia da entrega vale a pronta entrega. Embaixo, a frase com a próxima entrega calculada.
- **Pagamento e contato:** WhatsApp que recebe os comprovantes, tipo e chave Pix, nome do recebedor (como aparece no banco) e cidade.
- O site confere se a chave Pix combina com o tipo e se o WhatsApp tem DDD. Depois de salvar, vale fazer um pedido de teste e conferir se o banco mostra o nome certo ao ler o QR Code.
