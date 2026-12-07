import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import LojaLayout from "@/components/loja/LojaLayout";
import FotoProduto from "@/components/loja/FotoProduto";
import Quantidade from "@/components/loja/Quantidade";
import { useCarrinho } from "@/components/loja/Carrinho";
import { carregarCatalogo, carregarConfig, configPublica, entregaAtual } from "@/lib/loja";
import { formatarData, formatarLimite, formatarPreco } from "@/lib/entrega";

export async function getServerSideProps({ res }) {
  res.setHeader("Cache-Control", "public, s-maxage=30, stale-while-revalidate=300");
  const [config, { produtos, categorias }] = await Promise.all([carregarConfig(), carregarCatalogo()]);
  return {
    props: {
      config: configPublica(config),
      entrega: entregaAtual(config),
      produtos: produtos.filter((p) => p.price != null),
      categorias,
    },
  };
}

const capitalizar = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// Categoria "raiz" de cada categoria (Bolo de Pote -> Bolos)
function mapaRaiz(categorias) {
  const porId = Object.fromEntries(categorias.map((c) => [c.id, c]));
  const raiz = {};
  for (const c of categorias) {
    let atual = c;
    const vistos = new Set();
    while (atual.parentCategory && porId[atual.parentCategory] && !vistos.has(atual.id)) {
      vistos.add(atual.id);
      atual = porId[atual.parentCategory];
    }
    raiz[c.id] = atual.id;
  }
  return raiz;
}

export default function Loja({ config, entrega, produtos, categorias }) {
  const carrinho = useCarrinho();
  const [filtro, setFiltro] = useState("tudo");
  const [aberto, setAberto] = useState(null);

  const raiz = useMemo(() => mapaRaiz(categorias), [categorias]);
  const filtros = useMemo(() => {
    const usadas = new Set(produtos.map((p) => raiz[p.category]).filter(Boolean));
    return categorias.filter((c) => usadas.has(c.id));
  }, [produtos, categorias, raiz]);
  const nomeCategoria = useMemo(
    () => Object.fromEntries(categorias.map((c) => [c.id, c.name])),
    [categorias]
  );

  const visiveis = filtro === "tudo" ? produtos : produtos.filter((p) => raiz[p.category] === filtro);
  const podePedir = config.loja_aberta && !!entrega;

  return (
    <LojaLayout config={config}>
      <section className="pb-8 pt-10">
        {podePedir ? (
          <>
            <p className="text-base font-medium" style={{ color: "var(--cacau-suave)" }}>
              Próxima entrega{config.empresa ? ` na ${config.empresa}` : ""}
            </p>
            <h1 className="fonte-marca mt-1 text-[2.6rem] leading-[1.05] sm:text-6xl" style={{ color: "var(--cacau)" }}>
              {capitalizar(formatarData(entrega))}
            </h1>
            <p className="mt-3 text-lg">
              Faça seu pedido até <strong>{formatarLimite(config)}</strong>.
            </p>
          </>
        ) : (
          <>
            <h1 className="fonte-marca text-4xl leading-tight sm:text-5xl">Pedidos pausados</h1>
            <p className="mt-3 text-lg">
              A loja não está recebendo pedidos agora. Você ainda pode ver o cardápio.
            </p>
          </>
        )}
        {config.aviso && (
          <p
            className="mt-5 rounded-2xl px-4 py-3 text-[0.95rem]"
            style={{ background: "var(--pistache)" }}
          >
            {config.aviso}
          </p>
        )}
      </section>

      {filtros.length > 1 && (
        <nav aria-label="Categorias" className="-mx-5 mb-4 flex gap-2 overflow-x-auto px-5 pb-1">
          {[{ id: "tudo", name: "Tudo" }, ...filtros].map((c) => {
            const ativo = filtro === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setFiltro(c.id)}
                aria-pressed={ativo}
                className="shrink-0 rounded-full px-4 py-2 text-sm font-semibold"
                style={
                  ativo
                    ? { background: "var(--cacau)", color: "#fff" }
                    : { background: "#fff", border: "1.5px solid var(--glace)" }
                }
              >
                {c.name}
              </button>
            );
          })}
        </nav>
      )}

      {visiveis.length === 0 ? (
        <p className="py-10 text-center" style={{ color: "var(--cacau-suave)" }}>
          O cardápio desta semana ainda não foi publicado. Volte mais tarde.
        </p>
      ) : (
        <ul className="divide-y" style={{ borderColor: "var(--glace)" }}>
          {visiveis.map((p) => {
            const noCarrinho = carrinho.itens.find((i) => i.id === p.id)?.quantidade || 0;
            return (
              <li key={p.id} className="flex items-center gap-4 py-4" style={{ borderColor: "var(--glace)" }}>
                <button
                  type="button"
                  onClick={() => setAberto(p)}
                  className="flex min-w-0 flex-1 items-center gap-4 text-left"
                >
                  <FotoProduto produto={p} className="h-20 w-20 shrink-0 rounded-2xl" />
                  <span className="min-w-0">
                    <span className="block text-[1.05rem] font-semibold leading-snug">{p.name}</span>
                    <span className="mt-0.5 block text-sm" style={{ color: "var(--cacau-suave)" }}>
                      {nomeCategoria[p.category] || ""}
                    </span>
                    <span className="mt-1 block font-semibold" style={{ color: "var(--morango)" }}>
                      {formatarPreco(p.price)}
                    </span>
                  </span>
                </button>
                {podePedir && (
                  <button
                    type="button"
                    onClick={() => carrinho.adicionar(p)}
                    className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full text-2xl leading-none text-white"
                    style={{ background: "var(--morango)" }}
                    aria-label={`Adicionar ${p.name} ao pedido`}
                  >
                    +
                    {noCarrinho > 0 && (
                      <span
                        className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs font-bold"
                        style={{ background: "var(--cacau)" }}
                      >
                        {noCarrinho}
                      </span>
                    )}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {aberto && (
        <DetalheProduto
          produto={aberto}
          categoria={nomeCategoria[aberto.category]}
          podePedir={podePedir}
          onFechar={() => setAberto(null)}
          onAdicionar={(qtd) => {
            carrinho.adicionar(aberto, qtd);
            setAberto(null);
          }}
        />
      )}

      {carrinho.carregado && carrinho.quantidade > 0 && !aberto && (
        <div className="fixed inset-x-0 bottom-0 z-20 px-4 pb-4">
          <Link
            href="/carrinho"
            className="mx-auto flex w-full max-w-2xl items-center justify-between rounded-2xl px-5 py-4 text-base font-semibold text-white shadow-lg"
            style={{ background: "var(--morango)" }}
          >
            <span>
              Ver pedido ({carrinho.quantidade} {carrinho.quantidade === 1 ? "item" : "itens"})
            </span>
            <span>{formatarPreco(carrinho.total)}</span>
          </Link>
        </div>
      )}
    </LojaLayout>
  );
}

function DetalheProduto({ produto, categoria, podePedir, onFechar, onAdicionar }) {
  const [qtd, setQtd] = useState(1);
  const fechar = useRef(null);
  const fotos = produto.product_images?.length ? produto.product_images : [null];
  const props = Object.entries(produto.productProperties || {}).filter(([, v]) => v);

  useEffect(() => {
    fechar.current?.focus();
    const onKey = (e) => e.key === "Escape" && onFechar();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onFechar]);

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-labelledby="detalhe-titulo">
      <button type="button" className="absolute inset-0 bg-black/40" onClick={onFechar} aria-label="Fechar" tabIndex={-1} />
      <div
        className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl sm:rounded-3xl"
        style={{ background: "var(--cobertura)" }}
      >
        <div className="flex snap-x snap-mandatory overflow-x-auto">
          {fotos.map((url, i) => (
            <div key={i} className={`${url ? "aspect-[4/3]" : "aspect-[2/1]"} w-full shrink-0 snap-center`}>
              <FotoProduto
                produto={url ? { product_images: [url] } : produto}
                className="h-full w-full"
                tamanho="text-7xl"
              />
            </div>
          ))}
        </div>
        <button
          ref={fechar}
          type="button"
          onClick={onFechar}
          className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-xl"
          aria-label="Fechar"
        >
          ×
        </button>

        <div className="p-6">
          {categoria && (
            <p className="text-sm" style={{ color: "var(--cacau-suave)" }}>
              {categoria}
            </p>
          )}
          <h2 id="detalhe-titulo" className="text-2xl font-bold leading-tight">
            {produto.name}
          </h2>
          <p className="mt-1 text-xl font-semibold" style={{ color: "var(--morango)" }}>
            {formatarPreco(produto.price)}
          </p>
          {produto.description && <p className="mt-4 leading-relaxed">{produto.description}</p>}
          {props.length > 0 && (
            <dl className="mt-4 flex flex-wrap gap-2 text-sm">
              {props.map(([k, v]) => (
                <div key={k} className="rounded-full px-3 py-1" style={{ background: "var(--glace)" }}>
                  <dt className="inline capitalize">{k}: </dt>
                  <dd className="inline font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          )}

          {podePedir && (
            <div className="mt-6 flex items-center gap-3">
              <Quantidade valor={qtd} onChange={setQtd} min={1} />
              <button type="button" className="botao flex-1" onClick={() => onAdicionar(qtd)}>
                Adicionar {formatarPreco(qtd * Number(produto.price))}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
