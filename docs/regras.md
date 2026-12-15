# Regras de funcionamento

Todos os horários são de Brasília, seja qual for o lugar onde o servidor roda.

## Entrega e prazo

- A loja entrega uma vez por semana, no **dia da entrega** (padrão: sexta).
- Os pedidos normais vão até o **dia limite** no **horário limite** (hoje: quinta, às 15h30). Tudo isso muda em Configurações.
- **Próxima entrega:** é a primeira data do dia de entrega cujo prazo ainda não passou. Exemplo: numa quinta às 16h, a próxima entrega já é a sexta da semana seguinte.
- Cada pedido é gravado com a data de entrega que valia no momento em que foi feito.

## Pronta entrega

É a venda do que sobrou da produção, depois que os pedidos normais fecham.

- **Quando vale:** do horário limite (quinta, 15h30) até o horário "pronta entrega até" no dia da entrega (padrão: 7h de sexta).
- **Só vale se houver estoque:** a Margo informa na tela Estoque quantas unidades fez de cada bolo (de preferência até quinta às 19h). O que sobra é **produzidos − pedidos não cancelados** daquela entrega.
- **Durante a janela:** a loja mostra só os bolos com sobra, com "Restam N unidades", e o pedido vai para a entrega da semana (a sexta seguinte ao prazo).
- **Se não houver estoque ou ele acabar:** a loja volta para os pedidos normais da semana seguinte.
- **Proteção contra vender demais:** o servidor confere o estoque ao receber o pedido e de novo logo depois de gravar. Se dois clientes pedirem a última unidade ao mesmo tempo, o segundo pedido é desfeito e o cliente vê "Acabou o estoque de algum bolo enquanto você pedia. Revise a sacola."

## Bolo fora do cardápio

- Um bolo pode sair do cardápio sem ser apagado (interruptor "No cardápio" em Produtos). Fora do cardápio, ele não aparece na loja nem no estoque, o servidor recusa pedidos com ele e o "Pedir de novo" deixa ele de fora.
- Bolo sem preço também fica fora do cardápio.

## Loja aberta ou fechada

- Com a loja **fechada** (pela tela Início ou por Configurações), o cardápio continua visível, mas o botão de pedir some e o servidor recusa novos pedidos.
- A loja não fecha sozinha: abrir e fechar é sempre manual.

## Status do pedido

```
Aguardando Pix ──"Já paguei"──▶ Pagamento em análise ──Confirmar pagamento──▶ Pagamento confirmado ──código──▶ Concluído
      │                                                                            ▲
      └───────────── Confirmar pagamento (painel) ─────────────────────────────────┘
Qualquer um, menos Concluído ──Cancelar──▶ Cancelado
```

| Status (no banco) | Para o cliente | No painel | Quem muda |
|---|---|---|---|
| `aguardando_pagamento` | Aguardando Pix | Aguardando Pix | Ao criar o pedido |
| `pagamento_informado` | Pagamento em análise | Cliente diz que pagou | O cliente, com "Já paguei o Pix" |
| `pago` | Pagamento confirmado | Pago, a entregar | A loja, com "Confirmar pagamento" |
| `entregue` | Concluído | Concluído | A loja, com o código de entrega ou "Concluir sem código" |
| `cancelado` | Cancelado | Cancelado | O cliente (só enquanto aguarda o Pix) ou a loja |

- O cliente só consegue avisar que pagou ou cancelar enquanto o pedido está "Aguardando Pix". Depois disso, a tela orienta a falar com a loja pelo WhatsApp.
- A loja pode **desfazer**: um cancelado volta para aguardando pagamento e um concluído volta para pagamento confirmado.
- O pedido guarda quando cada coisa aconteceu (pagamento informado, pago, entregue, cancelado) e quem cancelou (cliente ou loja).

## Código de entrega

- É gerado quando a loja confirma o pagamento: 4 números, que não se repetem entre os pedidos da mesma entrega.
- O cliente vê o código na tela do pedido e na lista de pedidos, só enquanto o pedido está pago e não entregue.
- O código não aparece no painel. Quem entrega pede ao cliente e digita na tela Entregas; o pedido só é concluído se o código bater com um pedido pago.

## Pix

- O QR Code e o código copia e cola seguem o padrão do Banco Central (BR Code), com o valor do pedido, a chave, o nome e a cidade do recebedor cadastrados em Configurações.
- O pagamento não é conferido automaticamente: o cliente manda o comprovante pelo WhatsApp e a loja confirma no painel.

## Preços e valores do pedido

- O servidor sempre recalcula o preço de cada bolo pelo cadastro, sem confiar no valor que vem do navegador.
- O pedido guarda o nome, o preço e o custo de cada bolo no momento da compra. Mudar o preço ou o custo depois não altera pedidos antigos.
- Máximo de 50 unidades de cada bolo por pedido. A entrega é grátis.

## Avisos para os administradores

Os aparelhos com notificações ativadas recebem um aviso quando:

- entra um pedido novo (número, total, nome, setor e itens);
- um cliente toca em "Já paguei o Pix";
- um cliente cancela o pedido.

Tocar no aviso abre a tela Pedidos do painel.

## Margem dos produtos

- **Lucro por unidade** = preço − custo. **Margem** = lucro ÷ preço.
- Faixas: **Prejuízo** (margem negativa), **Margem baixa** (abaixo de 30%), **Margem boa** (30% ou mais) e **Sem custo** (custo não cadastrado).

## Contas do financeiro

- Contam como venda só os pedidos **pagos** e **concluídos**, pela **data de entrega** (não pela data em que o pedido foi feito).
- Pedidos aguardando pagamento ou em análise aparecem à parte, como "ainda a receber".
- O custo de cada item é o custo guardado no pedido. Para pedidos antigos sem custo guardado, usa-se o custo atual do produto.
- Vendas de produtos sem nenhum custo cadastrado entram nas vendas, mas ficam fora do custo, do lucro e da margem, com um aviso.
- Semana vai de segunda a domingo. No mês, as barras são semanas cortadas no mês; no ano, são os meses.
- A comparação é sempre com o período anterior do mesmo tipo (semana, mês ou ano).

## Dados do cliente

- **Sem login:** a sacola, os dados (nome, WhatsApp, setor) e a lista de pedidos ficam guardados no próprio aparelho. Qualquer pessoa com o link de um pedido consegue vê-lo; o link tem um código longo e difícil de adivinhar.
- **Com login Google:** os dados ficam na conta, os pedidos ficam ligados a ela e aparecem em qualquer aparelho. Ao entrar, os pedidos feitos antes no aparelho passam para a conta.
