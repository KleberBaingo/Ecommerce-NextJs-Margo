# Documentação da Margo Bolos

Site de encomenda de bolos da Margo, feito para os funcionários de uma empresa. Os clientes escolhem os bolos pelo celular, pagam com Pix e recebem tudo na entrega semanal (sexta-feira, por padrão). A Margo e os administradores cuidam de pedidos, estoque, entregas, cardápio e financeiro pelo painel.

Endereço: https://margo-bolos.vercel.app (painel em `/admin`).

## Onde está cada assunto

| Documento | Para quem | O que explica |
|---|---|---|
| [Loja (cliente)](loja.md) | Quem compra | Cardápio, sacola, Pix, acompanhamento do pedido, conta Google, perfil |
| [Painel (administração)](painel.md) | Margo e administradores | Cada tela do painel e o que dá para fazer nela |
| [Regras de funcionamento](regras.md) | Todos | Prazos, venda pelo estoque, reserva na sacola, prazo do Pix, status dos pedidos, código de entrega, contas do financeiro |
| [Parte técnica](tecnico.md) | Quem mexe no código | Tecnologias, pastas, rotas da API, banco de dados, segurança, publicação, testes |
| [Registro de mudanças](mudancas.md) | Todos | O que entrou, mudou ou saiu, PR por PR |

## Resumo do caminho de um pedido

1. O cliente monta a sacola no cardápio e faz o pedido com nome, WhatsApp e setor.
2. A tela do pedido mostra o QR Code do Pix. Depois de pagar, o cliente toca em "Já paguei o Pix" e manda o comprovante pelo WhatsApp.
3. A Margo confere o Pix e toca em "Confirmar pagamento" no painel. O cliente passa a ver um código de entrega de 4 números.
4. Na entrega, quem entrega digita o código do cliente na tela Entregas do painel e o pedido fica concluído.

Os detalhes de cada passo estão em [Regras de funcionamento](regras.md).

## Como esta documentação é mantida

A documentação fica no mesmo repositório do código e muda junto com ele:

- Todo PR que inclui, altera ou remove uma funcionalidade atualiza os documentos desta pasta no mesmo PR.
- Todo PR ganha uma linha no [Registro de mudanças](mudancas.md).
- O modelo de PR (`.github/pull_request_template.md`) tem um item para conferir isso.
- As instruções para quem programa com o Claude estão em [`CLAUDE.md`](../CLAUDE.md), na raiz do projeto.
