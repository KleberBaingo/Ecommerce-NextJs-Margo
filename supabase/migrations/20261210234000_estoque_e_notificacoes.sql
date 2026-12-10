create table public.estoque_semana (
  data_entrega date not null,
  produto_id uuid not null references public.produtos(id) on delete cascade,
  quantidade int not null check (quantidade >= 0),
  updated_at timestamptz not null default now(),
  primary key (data_entrega, produto_id)
);
alter table public.estoque_semana enable row level security;
revoke all on public.estoque_semana from anon, authenticated;

alter table public.configuracoes
  add column estoque_ate text not null default '07:00' check (estoque_ate ~ '^[0-2][0-9]:[0-5][0-9]$');

create table public.notificacoes_inscricoes (
  endpoint text primary key,
  chaves jsonb not null,
  email text not null,
  created_at timestamptz not null default now()
);
alter table public.notificacoes_inscricoes enable row level security;
revoke all on public.notificacoes_inscricoes from anon, authenticated;
