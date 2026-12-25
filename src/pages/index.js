import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AppShell from "@/components/loja/AppShell";
import FotoProduto from "@/components/loja/FotoProduto";
import Quantidade from "@/components/loja/Quantidade";
import { AvisoAjustes, useCarrinho, useLimitesEmDia } from "@/components/loja/Carrinho";
import { useSession } from "next-auth/react";
import { IconeCalendario, IconeGrade, IconeLocal } from "@/components/loja/Icones";
import { carregarCatalogo, carregarConfig, configPublica, maisPedidos } from "@/lib/loja";
import { situacaoLoja } from "@/lib/estoque";
import { DIAS, formatarData, formatarHora, formatarLimite, formatarPreco } from "@/lib/entrega";
import { useSituacaoAtual } from "@/lib/useSituacaoAtual";

export async function getServerSideProps({ res }) {
  // Sem cache: o estoque muda a cada pedido e a cada sacola
  res.setHeader("Cache-Control", "private, no-store");
  const [config, { produtos, categorias }, populares] = await Promise.all([carregarConfig(), carregarCatalogo(), maisPedidos()]);
  const situacao = await situacaoLoja(config);
  const aberta = situacao.modo === "aberta";
  // Só os bolos que a Margo pôs no estoque, com a loja aberta ou fechada.
  // Aberta: os que acabaram aparecem como esgotados. Fechada: os da próxima entrega, só para ver.
  const noEstoque = new Set(aberta ? Object.keys(situacao.disponivel) : situacao.previa);
  const visiveis = produtos.filter((p) => p.price != null && p.ativo !== false && noEstoque.has(p.id));
  const ids = new Set(visiveis.map((p) => p.id));
  return {
    props: {
      config: configPublica(config),
      entrega: situacao.data,
      // Quanto de cada bolo ainda dá para pedir (descontando pedidos e sacolas de outras pessoas)
      estoque: aberta ? situacao.disponivel : null,
      previa: situacao.previa || [],
      fechouNoPrazo: situacao.motivo === "prazo",
      produtos: visiveis,
      categorias,
      // Só mostra os mais pedidos quando há variedade
      maisPedidos:
        visiveis.length > 6 ? populares.filter((id) => ids.has(id) && (!aberta || situacao.disponivel[id] > 0)).slice(0, 4) : [],
    },
  };
}

// Uma seção do cardápio por categoria, na ordem das categorias
function montarSecoes(produtos, categorias) {
  const ids = new Set(categorias.map((c) => c.id));
  const secoes = categorias
    .map((c) => ({ id: c.id, nome: c.name, produtos: produtos.filter((p) => p.category === c.id) }))
    .filter((s) => s.produtos.length);
  const outros = produtos.filter((p) => !ids.has(p.category));
  if (outros.length) secoes.push({ id: "outros", nome: "Outros", produtos: outros });
  return secoes;
}

const fotoDaSecao = (s) => s.produtos.find((p) => p.product_images?.length) || s.produtos[0];

export default function Loja({ config, entrega, estoque, previa, fechouNoPrazo, produtos, categorias, maisPedidos = [] }) {
  const carrinho = useCarrinho();
  useSituacaoAtual({ entrega, estoque, previa });
  useLimitesEmDia(estoque);
  const [aberto, setAberto] = useState(null);
  const [cliente, setCliente] = useState("");
  const [barraFixa, setBarraFixa] = useState(false);
  const [busca, setBusca] = useState("");
  const atalhosRef = useRef(null);

  const secoes = useMemo(() => montarSecoes(produtos, categorias), [produtos, categorias]);
  const podePedir = config.loja_aberta && !!entrega;
  const populares = useMemo(() => maisPedidos.map((id) => produtos.find((p) => p.id === id)).filter(Boolean), [maisPedidos, produtos]);
  const destaques = useMemo(() => new Set(maisPedidos), [maisPedidos]);

  // Busca pelo nome ou pela descrição, sem ligar para acentos
  const semAcento = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const termo = semAcento(busca.trim());
  const encontrados = useMemo(
    () => (termo ? produtos.filter((p) => semAcento(p.name).includes(termo) || semAcento(p.description).includes(termo)) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [termo, produtos]
  );

  const cartao = (p, largo) => (
    <CartaoProduto
      key={p.id}
      produto={p}
      largo={largo}
      maisPedido={destaques.has(p.id)}
      podePedir={podePedir}
      maximo={podePedir ? carrinho.maximo(p.id, estoque) : null}
      quantidade={carrinho.itens.find((i) => i.id === p.id)?.quantidade || 0}
      onAbrir={() => setAberto(p)}
      onAdicionar={() => carrinho.adicionar(p)}
      onAlterar={(q) => carrinho.alterar(p.id, q)}
    />
  );

  const { data: session } = useSession();
  useEffect(() => {
    if (session?.user?.name) return setCliente(session.user.name.split(" ")[0]);
    try {
      const c = JSON.parse(window.localStorage.getItem("margo-cliente") || "{}");
      if (c.nome) setCliente(c.nome.split(" ")[0]);
    } catch {}
  }, [session]);

  // Mostra a barra de categorias fixa quando os atalhos com foto saem da tela
  useEffect(() => {
    const el = atalhosRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(([e]) => setBarraFixa(!e.isIntersecting && e.boundingClientRect.top < 0));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const irPara = useCallback((id) => {
    document.getElementById(`secao-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  return (
    <AppShell config={config}>
      {/* Topo rosado com saudação e entrega */}
      <section className="rounded-b-[2.5rem] px-5 pb-7 pt-6 md:mx-4 md:mt-6 md:rounded-[2.5rem] md:px-10 md:py-10" style={{ background: "var(--topo)" }}>
        <p className="text-xl">
          Olá{cliente ? ", " : "!"}
          {cliente && <strong>{cliente}</strong>}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
          <p className="fonte-marca text-2xl" style={{ color: "var(--morango)" }}>
            {config.nome_loja}
          </p>
          <StatusLoja aberta={podePedir} />
        </div>

        <div className="mt-5 flex items-center gap-3">
          <IconeLocal className="h-8 w-8 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[1.05rem] font-bold uppercase tracking-wide">
              {config.empresa || "Entrega semanal"}
            </p>
            <p className="leading-snug" style={{ color: "var(--cacau-suave)" }}>
              {podePedir
                ? `Pedidos até ${formatarLimite(config)}, enquanto durar o estoque`
                : fechouNoPrazo
                ? "Os pedidos desta semana já fecharam. Volte na próxima semana!"
                : produtos.length
                ? "Ainda não estamos recebendo pedidos. Veja o que vem por aí!"
                : "Não estamos recebendo pedidos agora."}
            </p>
          </div>
          {podePedir && (
            <span
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-4 py-2.5 font-semibold"
              style={{ borderBottom: "3px solid var(--cacau)" }}
              title={`Entrega ${formatarData(entrega)}`}
            >
              <IconeCalendario className="h-5 w-5" />
              {formatarData(entrega).split(",")[0].slice(0, 3)} {entrega.slice(8, 10)}/{entrega.slice(5, 7)}
            </span>
          )}
        </div>
      </section>

      {/* Atalhos de categoria com foto */}
      {secoes.length > 1 && (
        <nav ref={atalhosRef} aria-label="Categorias" className="sem-barra flex gap-4 overflow-x-auto px-5 pb-2 pt-5">
          <Atalho rotulo="Ver todos" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            <IconeGrade className="h-10 w-10" />
          </Atalho>
          {secoes.map((s) => (
            <Atalho key={s.id} rotulo={s.nome} onClick={() => irPara(s.id)}>
              <FotoProduto produto={fotoDaSecao(s)} className="h-full w-full" tamanho="text-3xl" />
            </Atalho>
          ))}
        </nav>
      )}

      {/* Barra fixa de categorias ao rolar */}
      {barraFixa && (
        <div className="fixed inset-x-0 top-0 z-20 md:hidden" style={{ background: "var(--topo)" }}>
          <div className="sem-barra mx-auto flex max-w-xl gap-2 overflow-x-auto px-4 py-3">
            {secoes.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => irPara(s.id)}
                className="cartao flex shrink-0 items-center gap-2 rounded-xl py-1.5 pl-1.5 pr-4 text-sm font-semibold uppercase tracking-wider"
              >
                <FotoProduto produto={fotoDaSecao(s)} className="h-9 w-9 rounded-lg" tamanho="text-base" />
                {s.nome}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Busca no cardápio */}
      {produtos.length > 6 && (
        <div className="px-5 pt-4 md:px-4">
          <label className="relative block">
            <span className="sr-only">Buscar no cardápio</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2" style={{ color: "var(--cacau-suave)" }} aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16 16 4 4" />
            </svg>
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar sabor, ex.: ninho, morango"
              className="cartao w-full rounded-2xl py-3.5 pl-12 pr-4 text-[1.05rem] outline-none focus:ring-2"
              style={{ "--tw-ring-color": "var(--morango)" }}
            />
          </label>
        </div>
      )}

      {termo && (
        <section className="mt-6" aria-live="polite">
          <h2 className="titulo-secao px-5">
            {encontrados.length ? `${encontrados.length} ${encontrados.length === 1 ? "bolo encontrado" : "bolos encontrados"}` : "Nenhum bolo encontrado"}
          </h2>
          {encontrados.length === 0 && (
            <p className="px-5 pt-2" style={{ color: "var(--cacau-suave)" }}>
              Tente outro sabor ou{" "}
              <button type="button" className="underline" onClick={() => setBusca("")}>
                veja o cardápio todo
              </button>
              .
            </p>
          )}
          <div className="mt-4 grid grid-cols-2 gap-3 px-5 pb-6 md:grid-cols-3 md:gap-6 lg:grid-cols-4">{encontrados.map((p) => cartao(p, true))}</div>
        </section>
      )}

      <AvisoAjustes className="mx-5 mt-5" />

      {produtos.length === 0 && (
        <div className="cartao mx-5 mt-5 p-6 text-center">
          <p className="text-xl font-semibold">{podePedir ? "O cardápio da semana está sendo preparado" : "A loja está fechada"}</p>
          <p className="mt-2" style={{ color: "var(--cacau-suave)" }}>
            {podePedir
              ? "Logo aparecem aqui os bolos disponíveis. Volte daqui a pouco!"
              : "Quando ela abrir, os bolos da semana aparecem aqui."}
          </p>
        </div>
      )}

      {!termo && config.aviso && (
        <div className="mx-5 mt-5 rounded-3xl px-6 py-6" style={{ background: "var(--cacau)", color: "#fff" }}>
          <p className="fonte-marca text-2xl leading-tight">{config.aviso}</p>
        </div>
      )}

      {!termo && populares.length >= 2 && (
        <section className="mt-8">
          <h2 className="titulo-secao px-5">Os mais pedidos</h2>
          <div className="sem-barra mt-4 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-6 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible lg:grid-cols-4">
            {populares.map((p) => cartao(p))}
          </div>
        </section>
      )}


      {!termo &&
        secoes.map((s) => (
          <section key={s.id} id={`secao-${s.id}`} className="mt-8 scroll-mt-20">
            <h2 className="titulo-secao px-5">{s.nome}</h2>
            <div className="sem-barra mt-4 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-6 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible lg:grid-cols-4">
              {s.produtos.map((p) => cartao(p))}
            </div>
          </section>
        ))}

      {aberto && (
        <DetalheProduto
          produto={aberto}
          categoria={categorias.find((c) => c.id === aberto.category)?.name}
          podePedir={podePedir}
          maximo={Math.max(0, carrinho.maximo(aberto.id, estoque) - (carrinho.itens.find((i) => i.id === aberto.id)?.quantidade || 0))}
          onFechar={() => setAberto(null)}
          onAdicionar={(qtd) => {
            carrinho.adicionar(aberto, qtd);
            setAberto(null);
          }}
        />
      )}
    </AppShell>
  );
}

function StatusLoja({ aberta }) {
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold"
      style={aberta ? { background: "#d9f0dc", color: "#1d5a2a" } : { background: "#fff", color: "var(--morango)" }}
    >
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: aberta ? "#2f8a45" : "var(--morango)" }} aria-hidden="true" />
      {aberta ? "Aberta para pedidos" : "Fechada esta semana"}
    </span>
  );
}

function Atalho({ rotulo, onClick, children }) {
  return (
    <button type="button" onClick={onClick} className="flex w-24 shrink-0 flex-col items-center gap-2 text-center">
      <span className="cartao grid h-24 w-24 place-items-center overflow-hidden rounded-[1.4rem] p-1.5">
        <span className="grid h-full w-full place-items-center overflow-hidden rounded-[1rem]">{children}</span>
      </span>
      <span className="text-[0.95rem] leading-tight">{rotulo}</span>
    </button>
  );
}

function CartaoProduto({ produto, largo, maisPedido, podePedir, maximo, quantidade, onAbrir, onAdicionar, onAlterar }) {
  // maximo: quantos deste bolo esta pessoa pode ter na sacola (null = loja fechada)
  const restam = maximo == null ? null : Math.max(0, maximo - quantidade);
  const esgotado = maximo === 0;
  const noLimite = restam != null && restam <= 0;
  return (
    <article className={`cartao flex flex-col overflow-hidden ${largo ? "min-w-0" : "w-[17rem] shrink-0 snap-start md:w-auto"}`}>
      <button type="button" onClick={onAbrir} className="relative block" aria-label={`Ver detalhes de ${produto.name}`}>
        <FotoProduto produto={produto} className={`aspect-square w-full ${esgotado ? "opacity-50 grayscale" : ""}`} tamanho="text-7xl" />
        {esgotado && (
          <span className="absolute inset-x-0 top-1/2 mx-auto w-max -translate-y-1/2 rounded-full bg-white px-4 py-1.5 font-semibold shadow" style={{ color: "var(--cacau)" }}>
            Esgotado
          </span>
        )}
        {maisPedido && !esgotado && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold shadow" style={{ color: "var(--morango)" }}>
            Mais pedido
          </span>
        )}
      </button>
      <div className="flex flex-1 flex-col p-4">
        <button type="button" onClick={onAbrir} className="text-left">
          <h3 className="line-clamp-2 text-[1.2rem] leading-snug tracking-wide">{produto.name}</h3>
          <p className="mt-1 text-[1.15rem]" style={{ color: "var(--morango)" }}>
            {formatarPreco(produto.price)}
          </p>
          {restam != null && !esgotado && (
            <p className="mt-1 text-sm font-semibold" style={{ color: "#7a4b00" }}>
              {quantidade > 0 && restam === 0
                ? "Você pegou as últimas"
                : restam === 1
                ? "Resta 1 unidade"
                : restam <= 5
                ? `Restam ${restam} unidades`
                : `${restam} disponíveis`}
            </p>
          )}
        </button>
        {podePedir && (
          <div className="mt-auto pt-4">
            {quantidade > 0 ? (
              <div className="flex items-center justify-between rounded-xl" style={{ background: "var(--rosa)" }}>
                <button type="button" className="h-12 w-14 text-2xl" onClick={() => onAlterar(quantidade - 1)} aria-label={`Diminuir ${produto.name}`}>
                  −
                </button>
                <span className="text-lg font-semibold" aria-live="polite">
                  {quantidade}
                </span>
                <button
                  type="button"
                  className="h-12 w-14 text-2xl disabled:opacity-30"
                  disabled={noLimite}
                  onClick={() => onAlterar(quantidade + 1)}
                  aria-label={`Aumentar ${produto.name}`}
                >
                  +
                </button>
              </div>
            ) : (
              <button type="button" className="botao-rosa w-full disabled:opacity-50" onClick={onAdicionar} disabled={esgotado}>
                {esgotado ? "Esgotado" : "Adicionar"}
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function DetalheProduto({ produto, categoria, podePedir, maximo = 50, onFechar, onAdicionar }) {
  const [qtd, setQtd] = useState(1);
  const fechar = useRef(null);
  const fotos = produto.product_images?.length ? produto.product_images : [null];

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
    <div className="fixed inset-0 z-40 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-labelledby="detalhe-titulo">
      <button type="button" className="absolute inset-0 bg-black/40" onClick={onFechar} aria-label="Fechar" tabIndex={-1} />
      <div className="relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-[2rem] bg-white sm:rounded-[2rem] md:max-h-[85vh] md:max-w-4xl md:flex-row">
        {/* Foto: no celular em cima e mais baixa; no computador à esquerda */}
        <div className="relative shrink-0 md:w-1/2 md:self-center">
          <div className="sem-barra flex snap-x snap-mandatory overflow-x-auto">
            {fotos.map((url, i) => (
              <div key={i} className={`${url ? "aspect-square max-h-[38vh] md:max-h-[85vh]" : "aspect-[2/1] md:aspect-square"} w-full shrink-0 snap-center`}>
                <FotoProduto produto={url ? { product_images: [url] } : produto} className="h-full w-full" tamanho="text-7xl" />
              </div>
            ))}
          </div>
          {fotos.length > 1 && (
            <p className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-sm shadow">{fotos.length} fotos, deslize</p>
          )}
        </div>
        <button
          ref={fechar}
          type="button"
          onClick={onFechar}
          className="absolute right-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/90 text-2xl shadow"
          aria-label="Fechar"
        >
          ×
        </button>

        <div className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto p-6 md:pr-16 md:pt-10">
          {categoria && <p style={{ color: "var(--cacau-suave)" }}>{categoria}</p>}
          <h2 id="detalhe-titulo" className="text-2xl leading-tight tracking-wide">
            {produto.name}
          </h2>
          <p className="mt-2 text-xl" style={{ color: "var(--morango)" }}>
            {formatarPreco(produto.price)}
          </p>
          {produto.description && <p className="mt-4 text-[1.05rem] leading-relaxed">{produto.description}</p>}

        </div>
        {podePedir && (
          <div className="shrink-0 px-6 pb-6 pt-4" style={{ borderTop: "1px solid var(--linha)", paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}>
          {podePedir && maximo < 1 && (
            <p className="rounded-xl px-4 py-3" style={{ background: "#fdecc8", color: "#7a4b00" }}>
              Não há mais unidades disponíveis deste bolo (as que restavam já estão em sacolas ou pedidos).
            </p>
          )}
          {podePedir && maximo >= 1 && (
            <div className="flex items-center gap-3">
              <Quantidade valor={Math.min(qtd, maximo)} onChange={(q) => setQtd(Math.min(q, maximo))} min={1} />
              <button type="button" className="botao flex-1" onClick={() => onAdicionar(Math.min(qtd, maximo))}>
                Adicionar {formatarPreco(Math.min(qtd, maximo) * Number(produto.price))}
              </button>
            </div>
          )}
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
