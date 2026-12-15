-- Categorias simples: só o nome. Deixam de ser usadas a categoria-pai e as
-- propriedades (sabor, peso...) das categorias e dos produtos.
-- As colunas continuam na tabela, vazias, para não quebrar nada antigo.

-- "Tortas" e "Torta Fit" não têm nenhum bolo (só apaga se continuar assim)
delete from public.categorias c
where c.name in ('Torta Fit', 'Tortas')
  and not exists (select 1 from public.produtos p where p.category = c.id::text);

update public.categorias
set "parentCategory" = '', properties = '[]'::jsonb
where coalesce("parentCategory", '') <> '' or properties <> '[]'::jsonb;

-- O Bolo de Pote Ninho mostrava "sabor: chocolate, peso: 200" na loja
update public.produtos
set "productProperties" = '{}'::jsonb
where "productProperties" is not null and "productProperties" <> '{}'::jsonb;
