# Regras de funcionamento

Todos os horários são de Brasília, seja qual for o lugar onde o servidor roda.

## Entrega e prazo

- A loja entrega uma vez por semana, no **dia da entrega** (padrão: sexta).
- Os pedidos vão até o **dia limite** no **horário limite** (padrão: sexta, às 7h, no próprio dia da entrega). Tudo isso muda em Configurações.
- **Próxima entrega:** é a primeira data do dia de entrega cujo prazo ainda não passou. Exemplo: numa sexta às 8h, a próxima entrega já é a sexta da semana seguinte.
- Cada pedido é gravado com a data de entrega que valia no momento em que foi feito.

## Venda pelo estoque

A loja só vende o que a Margo cadastrou no estoque da semana.

- **Como funciona a semana:** a Margo abre a loja (segunda, terça ou quarta) e cadastra na tela Estoque quantas unidades tem de cada bolo. A partir daí, os clientes pedem até o prazo (sexta, 7h).
- **Só aparece o que está no estoque:** com a loja aberta, o cardápio mostra só os bolos cadastrados no estoque. Bolo que acabou continua na tela como **Esgotado**, sem botão de adicionar. Sem nenhum bolo no estoque, a loja mostra "O cardápio da semana está sendo preparado".
- **Quanto dá para pedir:** estoque − pedidos que seguram estoque − bolos nas sacolas de outras pessoas. Seguram estoque os pedidos aguardando Pix (dentro dos 30 minutos), com pagamento em análise, pagos e concluídos. Cancelados e não pagos devolvem os bolos.
- **Proteção contra vender demais:** o servidor confere o estoque ao receber o pedido e de novo logo depois de gravar. Se dois clientes pedirem a última unidade ao mesmo tempo, o segundo pedido é desfeito e o cliente vê o aviso para revisar a sacola.

## Reserva na sacola (1 hora)

- Quando o cliente coloca um bolo na sacola, ele fica **separado** para essa sacola por **1 hora**. Nesse tempo, outra pessoa não consegue colocar as mesmas unidades na sacola: para ela, o bolo aparece com menos unidades ou como Esgotado.
- A hora conta a partir do primeiro bolo colocado; mudar a quantidade não renova o prazo.
- Se a pessoa pedir mais do que tem, a sacola é ajustada sozinha para o que sobrou, com o aviso "Acabou o estoque de alguns bolos e sua sacola foi ajustada".
- Passada a hora sem fazer o pedido, a reserva acaba e os bolos voltam para o estoque. A sacola continua no aparelho; o botão **Separar de novo** tenta reservar de novo (se ainda tiver).
- Ao fazer o pedido, a reserva vira o pedido.

## Prazo para pagar (30 minutos)

- Depois de fazer o pedido, o cliente tem **30 minutos** para pagar o Pix e tocar em **Já paguei o Pix**. A tela do pedido mostra a contagem regressiva.
- Se o prazo acabar com o pedido ainda aguardando Pix, ele passa para **Não pago** e os bolos voltam para o estoque.
- Se o cliente pagou mesmo assim, ele fala com a loja pelo WhatsApp e a Margo pode **Confirmar pagamento** no painel (se o bolo já tiver sido vendido para outra pessoa, o estoque mostra "Faltam N").
- A mudança para Não pago acontece sozinha sempre que alguém abre a loja, a sacola, a tela do pedido ou o painel; não precisa de nenhum robô rodando.

## Bolo fora do cardápio

- Um bolo pode sair do cardápio sem ser apagado (interruptor "No cardápio" em Produtos). Fora do cardápio, ele não aparece na loja nem no estoque, o servidor recusa pedidos com ele e o "Pedir de novo" deixa ele de fora.
- Bolo sem preço também fica fora do cardápio.

## Loja aberta ou fechada

- Com a loja **fechada** (pela tela Início ou por Configurações), aparecem só os bolos que já estão no estoque da próxima entrega, sem quantidade e sem botão de pedir, e o servidor recusa novos pedidos. Sem nada no estoque, aparece "A loja está fechada". O cardápio completo nunca aparece para o cliente.
- **Só o interruptor abre a loja:** salvar outra coisa em Configurações (o Pix, por exemplo) com a loja fechada não abre a loja.
- **Fecha sozinha no prazo:** ao abrir a loja, ela fica aberta para a próxima entrega. Quando passa o prazo (sexta, 7h), ela fecha sozinha e a loja mostra "Os pedidos desta semana já fecharam". Na semana seguinte, a Margo abre de novo na tela Início.
- **Desligar o fechamento automático:** em Configurações, o interruptor **Fechar a loja sozinha depois do prazo**. Desligado, a loja não fecha no prazo e os pedidos passam para a entrega da semana seguinte.
- Fechar a loja apaga as reservas das sacolas; as sacolas ficam salvas nos aparelhos.

## Status do pedido

```
Aguardando Pix ──"Já paguei"──▶ Pagamento em análise ──Confirmar pagamento──▶ Pagamento confirmado ──código──▶ Concluído
      │                                                                            ▲
      └───────────── Confirmar pagamento (painel) ─────────────────────────────────┘
Qualquer um, menos Concluído ──Cancelar──▶ Cancelado
Aguardando Pix ──30 minutos sem pagar──▶ Não pago ──Confirmar pagamento (painel)──▶ Pagamento confirmado
```

| Status (no banco) | Para o cliente | No painel | Quem muda |
|---|---|---|---|
| `aguardando_pagamento` | Aguardando Pix | Aguardando Pix | Ao criar o pedido |
| `pagamento_informado` | Pagamento em análise | Cliente diz que pagou | O cliente, com "Já paguei o Pix" |
| `pago` | Pagamento confirmado | Pago, a entregar | A loja, com "Confirmar pagamento" |
| `entregue` | Concluído | Concluído | A loja, com o código de entrega ou "Concluir sem código" |
| `cancelado` | Cancelado | Cancelado | O cliente (só enquanto aguarda o Pix) ou a loja |
| `nao_pago` | Não pago | Não pago (prazo do Pix) | Sozinho, quando passam 30 minutos aguardando o Pix |

- O cliente só consegue avisar que pagou ou cancelar enquanto o pedido está "Aguardando Pix". Depois disso, a tela orienta a falar com a loja pelo WhatsApp.
- A loja pode **desfazer**: um cancelado volta para aguardando pagamento (com mais 30 minutos para pagar) e um concluído volta para pagamento confirmado.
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
