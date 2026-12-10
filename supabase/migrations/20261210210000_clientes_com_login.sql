create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  nome text,
  telefone text,
  setor text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.clientes enable row level security;
revoke all on public.clientes from anon, authenticated;

alter table public.pedidos add column cliente_id uuid references public.clientes(id) on delete set null;
create index pedidos_cliente_id_idx on public.pedidos (cliente_id);
