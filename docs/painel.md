# Painel (administração)

Endereço: https://margo-bolos.vercel.app/admin

## Acesso

- Entra-se com a conta Google. Só os e-mails da lista de administradores (variável `ADMIN_EMAILS`, veja [Parte técnica](tecnico.md#variáveis-de-ambiente)) conseguem abrir o painel.
- Quem entra com outra conta vê "<e-mail> não tem acesso ao painel" e o botão **Entrar com outra conta**.
- Administradores atuais: kleberdavidbaingo@gmail.com, margaretedavid80@gmail.com, baingo.karen@gmail.com, raynarajobs@gmail.com, gabrielbsmmoreira@gmail.com e matheusdemr@gmail.com.
- Para incluir ou tirar alguém, muda-se a lista na Vercel e publica-se o site de novo. Quem já estava logado precisa sair e entrar de novo.

## Menu

- **Computador e tablet:** menu lateral com Início, Pedidos, Entregas, Estoque, Etiquetas, Produtos, Financeiro, Categorias, Configurações e Ver a loja. Embaixo, o nome e o e-mail de quem está logado e o botão de sair.
- **Celular:** barra embaixo com Início, Pedidos, Entregas, Produtos e Financeiro. As outras telas ficam nos atalhos da tela Início. No topo, o botão **Ver loja**.

## Início

- **Abrir/fechar a loja:** cartão "Loja aberta para pedidos" (verde), "Loja fechou sozinha no prazo" ou "Loja fechada", com a entrega e o prazo, e o botão **Fechar loja** / **Abrir loja**. Ao abrir, a loja vende para a próxima entrega e fecha sozinha no prazo (se o fechamento automático estiver ligado em Configurações). Fechada, a loja mostra só os bolos do estoque da próxima entrega e não aceita pedidos. Veja [Loja aberta ou fechada](regras.md#loja-aberta-ou-fechada).
- **Próxima entrega:** é a entrega mais próxima (hoje ou depois) que ainda tem pedido em aberto; sem nenhum, a que está à venda. Assim, na sexta depois das 7h, o painel continua nos pedidos que vão ser entregues no dia. Pedidos e Etiquetas abrem na mesma data. Mostra a data, o botão **Ver pedidos** e três números: pedidos (com o total de unidades), vendido e recebido.
- **Para fazer agora:** lista do que precisa de atenção, cada item com a contagem e o link para a tela certa:
  - clientes que avisaram que pagaram (abre Pedidos já filtrado em "Para conferir");
  - pedidos esperando o Pix;
  - pedidos pagos para entregar (abre Entregas);
  - loja aberta sem estoque: os clientes não conseguem pedir (abre Estoque);
  - bolos com estoque abaixo dos pedidos (abre Estoque).
  
  Sem pendências, aparece "Tudo em dia".
- **Avisos de pedidos:** liga as notificações neste aparelho ("Ativar neste aparelho"). Com isso, o aparelho recebe um aviso quando entra um pedido novo, quando um cliente avisa que pagou ou quando um cliente cancela. No iPhone, primeiro é preciso adicionar o site à Tela de Início e abrir pelo ícone. Cada aparelho é ativado separadamente.
- **Lembrete para o grupo da empresa:** duas mensagens prontas para mandar no WhatsApp, com o link da loja:
  - **Prazo da semana:** "os pedidos para sexta, ... vão até quinta, às ...".
  - **Ainda tem bolo:** "Ainda tem bolo para a entrega de sexta! Dá para pedir até sexta, às 7h, enquanto durar o estoque".
  
  O botão **Enviar no WhatsApp** abre o WhatsApp para escolher o grupo.
- **Atalhos** para todas as telas, só no celular e no tablet (no computador o menu lateral já mostra todas).

## Pedidos

- **Topo:** a data da entrega (dá para trocar quando há pedidos de outras datas) e quatro números: pedidos (com as unidades), vendido, a receber (aguardando Pix ou em análise) e recebido. Cancelados não entram.
- **Aviso azul** quando algum cliente avisou que pagou, com o botão **Ver**.
- **Busca** por nome, setor ou número (ex.: "#4") e **filtros**: Todos, Para conferir (aguardando Pix ou cliente diz que pagou), A entregar, Concluídos e Cancelados e não pagos, com a contagem de cada um. A tela Início pode abrir Pedidos já com um filtro.
- **Ordem:** primeiro os clientes que dizem que pagaram, depois os que aguardam o Pix, os pagos, os concluídos e os cancelados.
- **Lista de produção:** quantas unidades de cada bolo produzir para a entrega (sem os cancelados). No computador fica ao lado dos pedidos; no celular fica recolhida, e abre com um toque.
- **Cada pedido** mostra número, nome, setor, há quanto tempo foi feito, status, itens, observação em destaque e total. Ações:

| Status | Ações |
|---|---|
| Aguardando Pix | **Cobrar Pix** (abre o WhatsApp do cliente com a mensagem pronta lembrando o Pix), **Confirmar pagamento** (gera o código de entrega) e **Cancelar pedido** |
| Cliente diz que pagou | **WhatsApp** (pede o comprovante), **Confirmar pagamento** e **Cancelar pedido** |
| Pago, a entregar | **WhatsApp**, **Entregar com código** (abre Entregas), **Concluir sem código** (pede confirmação) e **Cancelar pedido** |
| Concluído | **WhatsApp** e **Desfazer** (volta para pago, a entregar) |
| Cancelado | **WhatsApp** e **Desfazer** (volta para aguardando Pix, com mais 30 minutos) |
| Não pago (prazo do Pix) | **WhatsApp** e **Confirmar pagamento**, para quando o cliente pagou depois dos 30 minutos |

Depois de cada ação aparece uma mensagem confirmando (ex.: "Pagamento do pedido #2 confirmado. Bruno já vê o código de entrega."). O código de entrega não aparece no painel: ele precisa vir do cliente, na hora da entrega.

## Entregas

- **Topo:** a data da entrega e o andamento ("2 de 4 entregues", com barra de progresso).
- **Código do cliente:** campo grande para os 4 números que o cliente mostra. Ao completar os 4 números, a busca é feita sozinha.
- Se o código bater com um pedido pago, aparece o cartão com nome, setor, itens, observação e valor, e o botão **Confirmar entrega**. O pedido passa para "Concluído" e o campo fica pronto para o próximo código.
- **Faltam entregar:** pedidos pagos que ainda não foram entregues, **separados por setor**, para facilitar a volta pela empresa. Pedidos de entregas anteriores aparecem com a data em destaque. Sem pendências, aparece "Tudo entregue!".

## Estoque

A loja só vende o que está aqui. Veja [Venda pelo estoque](regras.md#venda-pelo-estoque).

- **Topo:** a data da entrega, a situação da loja ("Loja aberta", "Fechou no prazo" ou "Loja fechada") e uma frase explicando: com a loja aberta, os clientes só pedem o que está no estoque, até o prazo; com ela fechada, dá para deixar o estoque pronto (os clientes já veem os bolos, mas só pedem quando a loja abrir). Embaixo, quatro números: **No estoque**, **Pedidos**, **Em sacolas** (separado nas sacolas dos clientes, por até 1 hora) e **Disponíveis**.
- **Aviso de atenção:** se algum bolo tem menos estoque do que pedidos (por exemplo, depois de diminuir o estoque ou de confirmar um pagamento atrasado), aparece o aviso com o botão **Igualar aos pedidos**.
- **Busca e filtros:** campo de busca por nome e os filtros Todos, Precisam de atenção, Com pedidos, Disponíveis e Esgotados, cada um com a contagem.
- **Lista por categoria**, na ordem do cardápio. Cada bolo mostra foto, nome, quantos pedidos tem, quantos estão em sacolas e uma etiqueta de situação:
  - **Fora do estoque:** sem estoque e sem pedidos (não aparece para os clientes).
  - **Informe a produção:** tem pedidos e o estoque está em 0.
  - **Faltam N:** estoque menor que os pedidos.
  - **Esgotado:** tudo vendido ou nas sacolas ("tem bolo em sacolas" quando ainda pode voltar).
  - **Disponíveis N:** o que os clientes ainda podem pedir.
- **Quantidade no estoque:** botões − e + (ou tocar no número e digitar). Quando o estoque está abaixo dos pedidos, aparece o atalho **Colocar N**.
- **Barra de salvar:** mostra quantos bolos foram alterados, com **Desfazer** e **Salvar estoque**; fica presa embaixo da tela enquanto houver mudança. Se tentar sair da página sem salvar, o navegador avisa. Depois de salvar, a loja já mostra as quantidades novas.
- Estoque 0 tira o bolo do estoque. Só aparecem bolos com preço e no cardápio.

## Etiquetas

- Uma etiqueta por pedido, para colar na caixinha: marca, número do pedido, nome, setor, itens, observação e data de entrega.
- **Topo:** a data da entrega, o botão **Imprimir N etiquetas**, a **ordem** (por número ou por setor, para separar as caixinhas na ordem da entrega) e a opção **Incluir pedidos ainda sem pagamento confirmado** (por padrão só saem os pagos e concluídos).
- A impressão abre a janela do navegador, já formatada (dá para escolher "Salvar como PDF").

## Produtos

- **Topo:** quantos bolos estão no cardápio (de quantos cadastrados), a margem média e quantos estão sem custo. Se faltar custo em algum, aparece um aviso com o botão **Ver**.
- **Busca e filtros:** Todos, No cardápio, Fora do cardápio, Sem custo e Margem baixa, com a contagem de cada um.
- **Lista por categoria:** cada bolo com foto, preço, lucro por unidade e a faixa da margem (veja [Margem](regras.md#margem-dos-produtos)). Tocar no bolo abre a tela dele.
- **No cardápio:** interruptor em cada bolo. Desligado, o bolo some da loja (e do estoque), mas o cadastro e as fotos continuam; dá para ligar de novo a qualquer hora. Bolo sem preço fica sempre fora.
- Botão **Novo produto**.
- **Tela do produto** (novo ou editar), com o botão **Produtos** para voltar:
  - **Fotos:** a primeira aparece grande, com o selo "Foto principal" (é a do cardápio). Arraste para mudar a ordem e toque no × para remover. Para enviar, toque na área pontilhada ou arraste as fotos do computador para ela (JPG, PNG, WebP, GIF ou AVIF, até 5 MB cada).
  - **Informações:** nome e descrição (a descrição aparece quando o cliente abre o bolo).
  - **Preço e custo:** preço de venda e custo por unidade (ingredientes, embalagem e o que mais entrar em cada unidade), com o lucro por unidade, a margem e uma barra colorida pela faixa da margem.
  - **Categoria:** em que seção do cardápio o bolo aparece.
  - **Como aparece na loja:** prévia do cartão do bolo no cardápio, que muda enquanto se digita. Avisa se o bolo está sem preço.
  - **No cardápio:** o mesmo interruptor da lista.
  - **Excluir produto** (só ao editar). A tela de excluir mostra o bolo, avisa que não tem volta e sugere **Tirar do cardápio** como alternativa; para apagar, **Excluir de vez**.
  - **Barra de salvar** presa embaixo, com **Cancelar** e **Criar produto** / **Salvar produto**.

## Financeiro

- **Topo:** período (**Semana**, **Mês** ou **Ano**), setas para ir ao período anterior ou ao próximo (e **Voltar para o período atual**) e quatro números: vendas, custo, lucro e margem (com número de pedidos e ticket médio), com a comparação com o período anterior.
- Avisos de quanto ainda falta receber (pedidos aguardando ou em análise) e de vendas de produtos sem custo cadastrado.
- **Vendas por dia/semana/mês:** gráfico de barras, cada barra dividida em custo e lucro. Tocar numa barra mostra os valores.
- **Mais vendidos:** ranking dos bolos do período, ordenado por **Lucro**, **Vendas** ou **Quantidade**, com uma barra para comparar e, embaixo de cada um, quantidade, vendas, lucro e margem.

As regras das contas estão em [Contas do financeiro](regras.md#contas-do-financeiro).

## Categorias

- Cada categoria tem só um nome e vira uma seção do cardápio, em ordem alfabética.
- **Nova categoria:** campo com o nome e o botão **Criar** (até 60 letras).
- **Lista:** cada categoria com a foto de um bolo dela e quantos bolos tem, e os botões **Renomear** (edita o nome ali mesmo) e **Excluir** (pede confirmação).
- Só dá para excluir uma categoria sem bolos: antes, mude os bolos de categoria na tela de cada produto.

## Configurações

- **Loja:** interruptor de loja recebendo pedidos (o mesmo da tela Início; mostra como a loja está de verdade, inclusive "Fechou sozinha no prazo"), nome da loja, empresa atendida e aviso no topo da loja.
- **Entrega e prazo:** dia da entrega, dia limite e horário limite dos pedidos (padrão: sexta, 7h) e o interruptor **Fechar a loja sozinha depois do prazo** (ligado por padrão; desligado, a loja fica aberta direto e os pedidos passam para a semana seguinte). Embaixo, uma frase resume as regras escolhidas ("pedidos até sexta, 7h para a entrega de sexta, ..., só do que estiver no estoque").
- **Pagamento e contato:** WhatsApp que recebe os comprovantes, tipo e chave Pix, nome do recebedor (como aparece no banco) e cidade.
- **Como a loja mostra:** prévia do topo da loja com as configurações digitadas (aberta ou fechada, entrega, prazo e aviso).
- **Testar Pix:** gera um Pix de R$ 1,00 com os dados digitados, antes de salvar. É só ler no app do banco, conferir se aparece o nome certo e cancelar sem pagar. Se a chave não combinar com o tipo, avisa.
- **Barra de salvar** presa embaixo enquanto houver mudança, com quantos campos mudaram, **Desfazer** e **Salvar**. Se tentar sair sem salvar, o navegador avisa.
- O site confere se a chave Pix combina com o tipo e se o WhatsApp tem DDD.
