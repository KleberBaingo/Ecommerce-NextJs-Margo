-- Estrutura do banco da loja (aplicada no projeto margo-bolos em 07/12/2026)
create table public.categorias (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  "parentCategory" text,
  properties jsonb not null default '[]'::jsonb
);

create table public.produtos (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price numeric check (price >= 0),
  product_images jsonb not null default '[]'::jsonb,
  category text,
  "productProperties" jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Leitura pública; gravação só pelo servidor (chave secreta), via /api/admin/*
alter table public.categorias enable row level security;
alter table public.produtos enable row level security;

create policy "Categorias visíveis para todos" on public.categorias
  for select to anon, authenticated using (true);
create policy "Produtos visíveis para todos" on public.produtos
  for select to anon, authenticated using (true);

-- Fotos: bucket público para leitura; envio por link assinado gerado no servidor
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('imagens', 'imagens', true, 5242880, array['image/png','image/jpeg','image/webp','image/gif','image/avif']);
