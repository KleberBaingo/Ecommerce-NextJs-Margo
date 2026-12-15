import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, Search, Wand2 } from "lucide-react";
import Layout from "@/components/Layout";
import { adminFetch } from "@/lib/adminClient";
import { DIAS, formatarData, formatarHora, janelaEstoque } from "@/lib/entrega";

// Situação de cada bolo, a partir do que foi produzido e do que já foi pedido
function situacao(produzido, pedido) {
  if (!produzido && !pedido) return { chave: "fora", rotulo: "Fora do estoque", cor: "bg-[#f3eeec] text-[#85695e]" };
  if (!produzido) return { chave: "informar", rotulo: `Informe a produção`, cor: "bg-[#fdecc8] text-[#7a4b00]" };
  if (produzido < pedido) return { chave: "faltam", rotulo: `Faltam ${pedido - produzido}`, cor: "bg-[#fde2e2] text-[#9b1c1c]" };
  if (produzido === pedido) return { chave: "vendido", rotulo: "Tudo vendido", cor: "bg-[#efe6e3] text-[#4a2a1f]" };
  return { chave: "sobra", rotulo: `Sobra${produzido - pedido === 1 ? "" : "m"} ${produzido - pedido}`, cor: "bg-[#e1f2e5] text-[#1f6a35]" };
}

const FILTROS = [
  { chave: "todos", rotulo: "Todos" },
  { chave: "atencao", rotulo: "Precisam de atenção", teste: (s) => s.chave === "faltam" || s.chave === "informar" },
  { chave: "pedidos", rotulo: "Com pedidos", teste: (_, p) => p.pedido > 0 },
  { chave: "sobra", rotulo: "Sobrando", teste: (s) => s.chave === "sobra" },
];

export default function Estoque() {
  const [dados, setDados] = useState(null);
  const [valores, setValores] = useState({});
  const [originais, setOriginais] = useState({});
  const [msg, setMsg] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("todos");

  async function carregar() {
    const r = await adminFetch("/api/admin/estoque");
    const v = Object.fromEntries(r.produtos.map((p) => [p.id, p.produzido ?? 0]));
    setDados(r);
    setValores(v);
    setOriginais(v);
  }
  useEffect(() => {
    carregar().catch((e) => setMsg({ erro: true, texto: e.message }));
  }, []);

  const alterados = useMemo(() => Object.keys(valores).filter((id) => valores[id] !== originais[id]), [valores, originais]);

  // Avisa antes de sair da página com mudanças não salvas
  useEffect(() => {
    if (!alterados.length) return;
    const aviso = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [alterados.length]);

  const produtos = useMemo(
    () => (dados?.produtos || []).map((p) => ({ ...p, qtd: valores[p.id] ?? 0, sit: situacao(valores[p.id] ?? 0, p.pedido) })),
    [dados, valores]
  );

  const contagem = useMemo(
    () => Object.fromEntries(FILTROS.map((f) => [f.chave, f.teste ? produtos.filter((p) => f.teste(p.sit, p)).length : produtos.length])),
    [produtos]
  );

  const visiveis = useMemo(() => {
    const f = FILTROS.find((x) => x.chave === filtro);
    const termo = busca.trim().toLowerCase();
    return produtos.filter((p) => (!f.teste || f.teste(p.sit, p)) && (!termo || p.nome.toLowerCase().includes(termo)));
  }, [produtos, filtro, busca]);

  // Agrupa por categoria, na ordem do cardápio
  const grupos = useMemo(() => {
    const cats = [...(dados?.categorias || []), { id: null, name: "Sem categoria" }];
    return cats
      .map((c) => ({ ...c, itens: visiveis.filter((p) => (p.categoria || null) === c.id || (!c.id && !cats.some((x) => x.id && x.id === p.categoria))) }))
      .filter((g) => g.itens.length);
  }, [dados, visiveis]);

  const totais = produtos.reduce(
    (t, p) => ({ pedidos: t.pedidos + p.pedido, produzidos: t.produzidos + p.qtd, sobra: t.sobra + Math.max(0, p.qtd - p.pedido) }),
    { pedidos: 0, produzidos: 0, sobra: 0 }
  );
  const semProducao = produtos.filter((p) => p.pedido > 0 && p.qtd < p.pedido);

  function mudar(id, qtd) {
    const n = Math.max(0, Math.min(999, Math.floor(Number(qtd) || 0)));
    setValores((v) => ({ ...v, [id]: n }));
  }

  function preencherComPedidos() {
    setValores((v) => {
      const novo = { ...v };
      for (const p of semProducao) novo[p.id] = p.pedido;
      return novo;
    });
  }

  async function salvar() {
    setSalvando(true);
    setMsg(null);
    try {
      await adminFetch("/api/admin/estoque", {
        method: "PUT",
        // 0 tira o bolo do estoque
        body: { data: dados.data, itens: alterados.map((id) => ({ id, quantidade: valores[id] > 0 ? valores[id] : "" })) },
      });
      await carregar();
      setMsg({ texto: "Estoque salvo. O que sobrar aparece na loja como pronta entrega depois do prazo dos pedidos." });
    } catch (e) {
      setMsg({ erro: true, texto: e.message });
    }
    setSalvando(false);
  }

  const c = dados?.config;
  const agoraProntaEntrega = c ? Boolean(janelaEstoque(c)) : false;

  return (
    <Layout>
      <h1>Estoque da semana</h1>

      {dados && (
        <section className="rounded-3xl bg-[#f9e3e6] p-5 text-[#4a2a1f] md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[#85695e]">Entrega de</p>
              <p className="text-2xl font-semibold md:text-3xl">{formatarData(dados.data)}</p>
            </div>
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ${
                agoraProntaEntrega ? "bg-[#fdecc8] text-[#7a4b00]" : "bg-white text-[#4a2a1f]"
              }`}
            >
              <span className={`h-2.5 w-2.5 rounded-full ${agoraProntaEntrega ? "bg-[#c77d00]" : "bg-[#2f8a4a]"}`} aria-hidden="true" />
              {agoraProntaEntrega ? "Pronta entrega agora" : "Recebendo pedidos"}
            </span>
          </div>

          {/* As duas fases da semana */}
          <ol className="mt-5 grid gap-2 sm:grid-cols-2">
            <Fase
              ativa={!agoraProntaEntrega}
              titulo="Pedidos normais"
              texto={`Até ${DIAS[c.dia_limite ?? 4]}, ${formatarHora(c.hora_limite)}. Informe a produção até quinta às 19h.`}
            />
            <Fase
              ativa={agoraProntaEntrega}
              titulo="Pronta entrega"
              texto={`Até ${DIAS[c.dia_entrega ?? 5]}, ${formatarHora(c.estoque_ate || "07:00")}. A loja vende só o que sobrar.`}
            />
          </ol>

          <dl className="mt-4 grid grid-cols-3 gap-2">
            <Numero rotulo="Pedidos" valor={totais.pedidos} />
            <Numero rotulo="Produzidos" valor={totais.produzidos} />
            <Numero rotulo="Sobrando" valor={totais.sobra} destaque />
          </dl>
        </section>
      )}

      {msg && (
        <p role="status" className={`mt-4 rounded-2xl p-3 ${msg.erro ? "bg-red-100 text-red-800" : "bg-green-100 text-green-900"}`}>
          {msg.texto}
        </p>
      )}

      {dados && semProducao.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#f3d9a8] bg-[#fff8ea] p-4">
          <p className="text-[#7a4b00]">
            {semProducao.length === 1 ? "1 bolo tem" : `${semProducao.length} bolos têm`} menos produção do que pedidos.
          </p>
          <button type="button" className="btn-primary !bg-[#7a4b00]" onClick={preencherComPedidos}>
            <Wand2 className="h-4 w-4" aria-hidden="true" /> Igualar aos pedidos
          </button>
        </div>
      )}

      {dados && (
        <>
          <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
            <label className="relative block lg:w-80">
              <span className="sr-only">Buscar bolo</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#85695e]" aria-hidden="true" />
              <input className="!mb-0 !pl-10" placeholder="Buscar bolo" value={busca} onChange={(e) => setBusca(e.target.value)} />
            </label>
            <div className="sem-barra -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Filtrar bolos">
              {FILTROS.map((f) => (
                <button
                  key={f.chave}
                  type="button"
                  role="tab"
                  aria-selected={filtro === f.chave}
                  onClick={() => setFiltro(f.chave)}
                  className={`min-h-[2.75rem] shrink-0 rounded-full px-4 text-sm font-semibold transition-colors ${
                    filtro === f.chave ? "bg-[#4a2a1f] text-white" : "bg-[#f6efee] text-[#4a2a1f] hover:bg-[#efe3e1]"
                  }`}
                >
                  {f.rotulo} <span className="opacity-70">{contagem[f.chave]}</span>
                </button>
              ))}
            </div>
          </div>

          {grupos.length === 0 && <p className="mt-6 text-[#85695e]">Nenhum bolo encontrado.</p>}

          {grupos.map((g) => (
            <section key={g.id || "sem"} className="mt-6">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-[#85695e]">{g.name}</h2>
              <ul className="grid gap-3 2xl:grid-cols-2">
                {g.itens.map((p) => (
                  <CartaoBolo key={p.id} p={p} alterado={alterados.includes(p.id)} onMudar={(q) => mudar(p.id, q)} />
                ))}
              </ul>
            </section>
          ))}

          {/* Barra de salvar: fica presa embaixo enquanto houver mudanças */}
          <div className={`${alterados.length ? "sticky bottom-24 z-10 md:bottom-4" : ""} mt-6`}>
            <div
              className={`flex items-center justify-between gap-3 rounded-2xl p-3 pl-5 shadow-[0_10px_30px_-10px_rgba(74,42,31,.45)] transition-colors ${
                alterados.length ? "bg-[#4a2a1f] text-white" : "bg-[#f6efee] text-[#85695e]"
              }`}
            >
              <p className="text-sm sm:text-base">
                {alterados.length
                  ? `${alterados.length} ${alterados.length === 1 ? "bolo alterado" : "bolos alterados"}`
                  : "Tudo salvo"}
              </p>
              <div className="flex gap-2">
                {alterados.length > 0 && (
                  <button type="button" className="min-h-[2.75rem] rounded-xl px-3 text-sm underline" onClick={() => setValores(originais)}>
                    Desfazer
                  </button>
                )}
                <button
                  type="button"
                  className="min-h-[2.75rem] rounded-xl bg-white px-5 font-semibold text-[#4a2a1f] disabled:opacity-50"
                  disabled={salvando || !alterados.length}
                  onClick={salvar}
                >
                  {salvando ? "Salvando..." : "Salvar estoque"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
      {!dados && !msg && <p className="text-gray-500">Carregando...</p>}
    </Layout>
  );
}

function Fase({ ativa, titulo, texto }) {
  return (
    <li className={`rounded-2xl p-3 ${ativa ? "bg-white shadow-sm" : "bg-white/40"}`}>
      <p className="flex items-center gap-2 font-semibold">
        <span className={`h-2.5 w-2.5 rounded-full ${ativa ? "bg-[#b4234f]" : "bg-[#d9c4bd]"}`} aria-hidden="true" />
        {titulo}
        {ativa && <span className="text-sm font-normal text-[#b4234f]">agora</span>}
      </p>
      <p className="mt-1 text-sm text-[#6e5146]">{texto}</p>
    </li>
  );
}

function Numero({ rotulo, valor, destaque }) {
  return (
    <div className={`rounded-2xl p-3 text-center ${destaque ? "bg-[#4a2a1f] text-white" : "bg-white"}`}>
      <dd className="text-2xl font-semibold tabular-nums md:text-3xl">{valor}</dd>
      <dt className={`text-sm ${destaque ? "text-[#f1d5d4]" : "text-[#85695e]"}`}>{rotulo}</dt>
    </div>
  );
}

function CartaoBolo({ p, alterado, onMudar }) {
  return (
    <li
      className={`flex flex-wrap items-center gap-3 rounded-2xl border bg-white p-3 transition-colors sm:flex-nowrap ${
        alterado ? "border-[#4a2a1f]" : "border-[#efe6e6]"
      }`}
    >
      {p.foto ? (
        <img src={p.foto} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" loading="lazy" />
      ) : (
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-[#f8d4d9] text-2xl font-bold text-[#b4234f]" aria-hidden="true">
          {p.nome[0]}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-snug">{p.nome}</p>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[#85695e]">
          {p.pedido} {p.pedido === 1 ? "pedido" : "pedidos"}
          <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${p.sit.cor}`}>{p.sit.rotulo}</span>
          {p.pedido > 0 && p.qtd < p.pedido && (
            <button
              type="button"
              className="-my-2 inline-flex min-h-[2.75rem] items-center whitespace-nowrap px-1 text-sm font-semibold text-[#b4234f] underline"
              onClick={() => onMudar(p.pedido)}
              aria-label={`Colocar ${p.pedido}, igual aos pedidos de ${p.nome}`}
            >
              Colocar {p.pedido}
            </button>
          )}
        </p>
      </div>
      <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
        <div className="flex items-center rounded-2xl bg-[#f6efee]" role="group" aria-label={`Produzidos de ${p.nome}`}>
          <button
            type="button"
            className="grid h-12 w-12 place-items-center rounded-2xl text-[#4a2a1f] disabled:opacity-30"
            onClick={() => onMudar(p.qtd - 1)}
            disabled={p.qtd <= 0}
            aria-label={`Menos um ${p.nome}`}
          >
            <Minus className="h-5 w-5" />
          </button>
          <input
            type="number"
            inputMode="numeric"
            min="0"
            max="999"
            value={p.qtd}
            onFocus={(e) => e.target.select()}
            onChange={(e) => onMudar(e.target.value)}
            className="sem-setas !mb-0 !min-h-0 h-12 w-14 !border-0 !bg-transparent !p-0 text-center text-lg font-semibold tabular-nums !ring-0"
            aria-label={`Quantidade produzida de ${p.nome}`}
          />
          <button
            type="button"
            className="grid h-12 w-12 place-items-center rounded-2xl text-[#4a2a1f]"
            onClick={() => onMudar(p.qtd + 1)}
            aria-label={`Mais um ${p.nome}`}
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
      </div>
    </li>
  );
}
