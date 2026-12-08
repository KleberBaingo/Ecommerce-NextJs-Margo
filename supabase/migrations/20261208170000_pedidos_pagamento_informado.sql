alter table public.pedidos drop constraint pedidos_status_check;
alter table public.pedidos add constraint pedidos_status_check
  check (status in ('aguardando_pagamento', 'pagamento_informado', 'pago', 'entregue', 'cancelado'));
alter table public.pedidos
  add column pagamento_informado_em timestamptz,
  add column cancelado_em timestamptz,
  add column cancelado_por text check (cancelado_por in ('cliente', 'loja'));
