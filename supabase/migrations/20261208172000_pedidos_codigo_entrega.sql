alter table public.pedidos
  add column codigo_entrega text check (codigo_entrega ~ '^[0-9]{4}$'),
  add column pago_em timestamptz,
  add column entregue_em timestamptz;
create unique index pedidos_codigo_entrega_unico
  on public.pedidos (data_entrega, codigo_entrega)
  where codigo_entrega is not null;
