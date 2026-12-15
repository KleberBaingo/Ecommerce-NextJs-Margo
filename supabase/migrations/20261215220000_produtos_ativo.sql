-- Bolo pode sair do cardápio por um tempo sem ser apagado
alter table public.produtos add column if not exists ativo boolean not null default true;
