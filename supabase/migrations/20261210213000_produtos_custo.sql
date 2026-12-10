alter table public.produtos add column custo numeric check (custo >= 0);
