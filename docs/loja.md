# Loja (o que o cliente vê)

A loja foi feita para o celular, com um menu embaixo: **Início**, **Pedidos**, **Contato** e **Perfil**. No computador e no tablet o menu fica no topo (Cardápio, Pedidos, Minha conta, Contato e o botão Sacola).

Não é preciso criar conta para comprar. Entrar com Google é opcional e serve para guardar os dados e o histórico em qualquer aparelho.

## Início (cardápio)

- **Topo:** saudação com o primeiro nome do cliente (da conta Google ou do último pedido feito no aparelho), o nome da loja e um selo com a situação:
  - **Aberta para pedidos:** só aparecem os bolos do estoque da semana, com o prazo ("Pedidos até sexta, às 7h, enquanto durar o estoque"). Veja [Venda pelo estoque](regras.md#venda-pelo-estoque).
  - **Fechada esta semana:** aparecem só os bolos que já estão no estoque da próxima entrega ("Veja o que vem por aí!"), sem dar para pedir. Sem estoque, aparece "A loja está fechada". Se fechou sozinha no prazo, aparece "Os pedidos desta semana já fecharam. Volte na próxima semana!".
- **Data da entrega:** um botão com o dia (ex.: "sex 18/12").
- **Atalhos de categoria:** quadrados com foto ("Ver todos" e uma por categoria) que rolam a tela até a seção. Ao rolar, uma barra de categorias fica fixa no topo (no celular).
- **Busca:** campo "Buscar sabor" (aparece quando o cardápio tem mais de 6 bolos). Procura no nome e na descrição, sem ligar para acentos ("pacoca" acha "Paçoca"), e mostra os resultados numa grade, ou "Nenhum bolo encontrado" com o link para voltar ao cardápio todo.
- **Aviso da semana:** se a loja tiver um aviso cadastrado (ex.: "Nesta semana tem bolo de pote de Natal!"), ele aparece numa faixa de destaque.
- **Os mais pedidos:** seção com até 4 bolos mais pedidos nas últimas 6 semanas (sem cancelados e não pagos), com o selo "Mais pedido" no cartão, também nas outras seções. Só entram bolos do estoque, e a seção só aparece quando a loja mostra mais de 6 bolos. Não aparece durante uma busca.
- **Seções por categoria:** cada categoria mostra seus bolos, em ordem alfabética das categorias. Bolos fora do cardápio ou sem preço não aparecem. Cada cartão tem foto, nome, preço e o botão **Adicionar**; depois de adicionar, vira um controle de − / quantidade / +.
- **Estoque no cartão:** cada cartão mostra quantos ainda dá para pedir ("12 disponíveis", "Restam 3 unidades", "Você pegou as últimas") e o + para no limite. Bolo que acabou fica cinza, com o selo e o botão **Esgotado**. As unidades nas sacolas de outras pessoas não contam como disponíveis.
- **Cardápio em preparação:** com a loja aberta e o estoque vazio, aparece "O cardápio da semana está sendo preparado".
- **Sacola ajustada:** se algum bolo da sacola acabou, aparece o aviso "Acabou o estoque de alguns bolos e sua sacola foi ajustada", com o que mudou e o botão **Entendi**.
- **Janela do produto:** tocar na foto ou no nome abre a janela com todas as fotos (deslizar para ver mais), categoria, preço, descrição, escolha da quantidade e o botão "Adicionar R$ ...". No computador a foto fica à esquerda e as informações à direita; o botão de adicionar fica sempre visível embaixo.
- **Sacola flutuante (celular):** botão redondo com o número de itens, que leva à sacola.
- **Atualização automática:** a página confere a situação da loja ao abrir, ao voltar para o app e a cada minuto. Se a loja mudou (o estoque mudou, a loja abriu ou fechou), ela se atualiza sozinha.

O máximo por bolo na sacola é o que estiver disponível no estoque (e nunca mais que 50).

## Sacola

- **Sacola sempre em dia:** ao abrir, nome, preço e foto de cada item são conferidos com o cardápio atual. Bolo que saiu do cardápio aparece com "Saiu do cardápio" e o botão de pedir vira **Tirar o bolo que saiu do cardápio**.
- Lista dos itens com foto, quantidade e subtotal, com − / + (no 1, o − vira lixeira) e o botão **Limpar** no topo.
- **Resumo do pedido:** subtotal, entrega (grátis) e total. No celular e no tablet fica fixo embaixo; no computador fica ao lado.
- **Dados do cliente:** nome (obrigatório), WhatsApp com DDD (obrigatório, formatado enquanto se digita: (11) 91234-5678), setor ou andar e observação (opcionais). São preenchidos sozinhos com os dados da conta Google ou do último pedido feito no aparelho.
- **Convite para entrar com Google**, para salvar o pedido na conta (opcional).
- Botão **Fazer pedido e pagar com Pix**: cria o pedido e abre a tela dele.
- **Reserva:** no topo, "Seus bolos estão separados até 21h05 (faltam N min). Faça o pedido antes disso." Quando a hora acaba: "O tempo de separação acabou e os bolos voltaram para o estoque", com o botão **Separar de novo**. Veja [Reserva na sacola](regras.md#reserva-na-sacola-1-hora).
- **Estoque:** se algum bolo da sacola passou do que tem, aparece "Só restam N" ou "Esgotado" e o botão vira **Ajustar ao estoque disponível**. No limite aparece "Você pegou as últimas unidades".
- **Prazo:** o cartão da entrega lembra "Pedidos até sexta, às 7h. Depois de fazer o pedido, você tem 30 minutos para pagar o Pix."
- Se a loja estiver fechada: "A loja não está recebendo pedidos agora. Sua sacola fica salva."
- A sacola fica guardada no aparelho (não se perde ao fechar o site).

## Tela do pedido

Cada pedido tem uma tela própria (`/pedido/<id>`), que muda conforme o status:

| Status | O que o cliente vê |
|---|---|
| Aguardando Pix | "Falta só o Pix": contagem regressiva dos 30 minutos ("Pague e toque em Já paguei o Pix até 20h36"), QR Code do Pix com o valor, o código copia e cola, botão **Copiar código Pix**, botão **Já paguei o Pix** e **Enviar comprovante no WhatsApp**. Embaixo, **Cancelar pedido**. |
| Pagamento em análise | "Recebemos seu aviso": a Margo vai conferir o Pix; botão para mandar o comprovante pelo WhatsApp. O Pix e o cancelamento somem. |
| Pagamento confirmado | O **código de entrega** de 4 números, em destaque, para mostrar a quem entregar. |
| Concluído | "Obrigado! Pedido entregue e concluído." |
| Cancelado | Diz se o cliente ou a loja cancelou; os itens aparecem riscados. |
| Não pago | "Pedido não pago": o prazo de 30 minutos acabou e os bolos voltaram para o estoque; se já pagou, falar com a loja pelo WhatsApp. Itens riscados e **Pedir de novo**. |

Todas as telas mostram o resumo do pedido (itens, valores e total) e a data da entrega. Nos pedidos que não estão aguardando Pix aparece **Pedir de novo**, que coloca os mesmos bolos na sacola; os que não estão mais no cardápio ficam de fora, com um aviso na sacola.

Se a loja ainda não cadastrou a chave Pix, a tela diz para combinar o pagamento pelo WhatsApp.

## Pedidos

Lista dos pedidos com número, data da entrega, quantidade de itens, total e status. Pedidos pagos mostram o código de entrega.

- **Sem login:** aparecem os pedidos feitos neste aparelho.
- **Com login Google:** aparecem os pedidos da conta, de qualquer aparelho. Ao entrar, os pedidos feitos antes no aparelho passam para a conta.

## Perfil (Minha conta)

- **Sem login:** convite para entrar com Google e formulário com nome, WhatsApp e setor, salvos no aparelho.
- **Com login:** "Olá, <nome>", e-mail, formulário de dados salvo na conta e botão **Sair da conta**.
- Atalho para um pedido que ainda espera o Pix e para a sacola, se tiver itens.
- **Meus pedidos:** os últimos pedidos, com link "Ver todos".
- **Como funciona:** dia de entrega, empresa atendida, prazo e forma de pagamento.
- **Falar com a Margo Bolos:** abre o WhatsApp da loja.
- **Painel da loja:** botão que aparece só para administradores.

## Contato

Abre o WhatsApp da loja com a mensagem "Olá! Vim pelo site da Margo Bolos."

## Instalar no celular

A loja pode ser adicionada à Tela de Início (no iPhone: Compartilhar → "Adicionar à Tela de Início"). Ela abre como um app, com o ícone da Margo.
