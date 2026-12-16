-- A loja passa a vender só o que está no estoque, com reserva na sacola,
-- prazo para pagar o Pix e fechamento automático depois do prazo.

-- Pedido: prazo para avisar o Pix e o status "não pago"
alter table public.pedidos add column if not exists pagar_ate timestamptz;
alter table public.pedidos add column if not exists nao_pago_em timestamptz;
alter table public.pedidos drop constraint if exists pedidos_status_check;
alter table public.pedidos add constraint pedidos_status_check
  check (status = any (array['aguardando_pagamento', 'pagamento_informado', 'pago', 'entregue', 'cancelado', 'nao_pago']));

-- Configurações: fechar sozinha depois do prazo e para qual entrega a loja foi aberta
alter table public.configuracoes add column if not exists fechar_sozinha boolean not null default true;
alter table public.configuracoes add column if not exists aberta_para date;

-- Prazo único dos pedidos: sexta às 7h (o mesmo dia da entrega)
update public.configuracoes set dia_limite = dia_entrega, hora_limite = '07:00' where id = 1;

-- Reservas da sacola: cada sacola segura os bolos por um tempo
create table if not exists public.reservas (
  sacola text not null,
  produto_id uuid not null references public.produtos (id) on delete cascade,
  data_entrega date not null,
  quantidade integer not null check (quantidade > 0),
  expira_em timestamptz not null,
  primary key (sacola, produto_id, data_entrega)
);
create index if not exists reservas_entrega_idx on public.reservas (data_entrega, expira_em);
alter table public.reservas enable row level security;
-- Sem políticas: só o servidor (chave secreta) lê e grava
