-- Configurações da loja (uma linha só)
create table public.configuracoes (
  id int primary key default 1 check (id = 1),
  nome_loja text not null default 'Margo Bolos',
  empresa text,
  whatsapp text,
  pix_chave text,
  pix_nome text,
  pix_cidade text,
  pix_tipo text not null default 'telefone'
    check (pix_tipo in ('cpf', 'cnpj', 'telefone', 'email', 'aleatoria')),
  dia_entrega int not null default 5 check (dia_entrega between 0 and 6),
  dia_limite int not null default 4 check (dia_limite between 0 and 6),
  hora_limite text not null default '18:00' check (hora_limite ~ '^[0-2][0-9]:[0-5][0-9]$'),
  loja_aberta boolean not null default true,
  aviso text,
  updated_at timestamptz not null default now()
);
insert into public.configuracoes (id) values (1);

alter table public.configuracoes enable row level security;
create policy "Configurações visíveis para todos" on public.configuracoes
  for select to anon, authenticated using (true);

-- Pedidos: só o servidor (chave secreta) lê e grava
create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  codigo serial unique,
  cliente_nome text not null,
  cliente_telefone text not null,
  cliente_setor text,
  observacao text,
  itens jsonb not null,
  total numeric not null check (total >= 0),
  status text not null default 'aguardando_pagamento'
    check (status in ('aguardando_pagamento', 'pago', 'entregue', 'cancelado')),
  data_entrega date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index pedidos_data_entrega_idx on public.pedidos (data_entrega);

alter table public.pedidos enable row level security;
revoke all on public.pedidos from anon, authenticated;
revoke all on sequence public.pedidos_codigo_seq from anon, authenticated;
