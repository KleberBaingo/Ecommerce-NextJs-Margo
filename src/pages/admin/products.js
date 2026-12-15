import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Plus, Search } from "lucide-react";
import Layout from "@/components/Layout";
import { supabase } from "@/lib/supabase";
import { adminFetch } from "@/lib/adminClient";
import { formatarPreco } from "@/lib/entrega";
import { calcularMargem, faixaMargem, formatarPercentual } from "@/lib/margem";
import { Aviso, Filtros, Numero, Pilula, Topo } from "@/components/admin/ui";

const FILTROS = [
  { chave: "todos", rotulo: "Todos", teste: () => true },
  { chave: "cardapio", rotulo: "No cardápio", teste: (p) => p.ativo !== false && p.price != null },
  { chave: "fora", rotulo: "Fora do cardápio", teste: (p) => p.ativo === false || p.price == null },
  { chave: "semcusto", rotulo: "Sem custo", teste: (p) => p.custo == null },
  { chave: "baixa", rotulo: "Margem baixa", teste: (p) => (calcularMargem(p.price, p.custo)?.margem ?? 1) < 0.3 },
];

export default function Produtos() {
  const [produtos, setProdutos] = useState(null);
  const [categorias, setCategorias] = useState([]);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [mudando, setMudando] = useState(null);

  useEffect(() => {
    Promise.all([supabase.from("produtos").select("*").order("name"), supabase.from("categorias").select("id, name").order("name")]).then(
      ([p, c]) => {
        if (p.error) return setErro(p.error.message);
        setProdutos(p.data);
        setCategorias(c.data || []);
      }
    );
  }, []);

  async function alternar(p) {
    const ativo = p.ativo === false;
    setMudando(p.id);
    setProdutos((lista) => lista.map((x) => (x.id === p.id ? { ...x, ativo } : x)));
    try {
      await adminFetch("/api/admin/products", { method: "PATCH", body: { id: p.id, ativo } });
    } catch (e) {
      setProdutos((lista) => lista.map((x) => (x.id === p.id ? { ...x, ativo: !ativo } : x)));
      setErro("Não foi possível mudar: " + e.message);
    }
    setMudando(null);
  }

  const lista = produtos || [];
  const noCardapio = lista.filter(FILTROS[1].teste).length;
  const margens = lista.map((p) => calcularMargem(p.price, p.custo)).filter(Boolean);
  const margemMedia = margens.length ? margens.reduce((s, r) => s + r.margem, 0) / margens.length : null;
  const semCusto = lista.filter((p) => p.custo == null).length;

  const opcoes = FILTROS.map((f) => ({ ...f, contagem: lista.filter(f.teste).length }));
  const grupos = useMemo(() => {
    const f = FILTROS.find((x) => x.chave === filtro);
    const termo = busca.trim().toLowerCase();
    const visiveis = lista.filter(f.teste).filter((p) => !termo || p.name.toLowerCase().includes(termo));
    const ids = new Set(categorias.map((c) => c.id));
    return [...categorias, { id: null, name: "Sem categoria" }]
      .map((c) => ({ ...c, itens: visiveis.filter((p) => (c.id ? p.category === c.id : !ids.has(p.category))) }))
      .filter((g) => g.itens.length);
  }, [lista, categorias, filtro, busca]);

  return (
    <Layout>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="!mb-0">Produtos</h1>
        <Link href="/admin/products/new" className="btn-primary">
          <Plus className="h-4 w-4" aria-hidden="true" /> Novo produto
        </Link>
      </div>

      {produtos && (
        <Topo>
          <dl className="grid grid-cols-3 gap-2">
            <Numero rotulo="No cardápio" valor={`${noCardapio}`} detalhe={`de ${lista.length} produtos`} />
            <Numero rotulo="Margem média" valor={margemMedia == null ? "—" : formatarPercentual(margemMedia)} />
            <Numero rotulo="Sem custo" valor={semCusto} destaque={semCusto > 0} />
          </dl>
        </Topo>
      )}

      {semCusto > 0 && (
        <div className="mt-4">
          <Aviso
            acao={
              <button type="button" className="btn-primary !bg-[#7a4b00]" onClick={() => setFiltro("semcusto")}>
                Ver
              </button>
            }
          >
            {semCusto === 1 ? "1 produto está" : `${semCusto} produtos estão`} sem custo. Sem o custo, o lucro deles não entra no Financeiro.
          </Aviso>
        </div>
      )}
      {erro && (
        <div className="mt-4">
          <Aviso tipo="erro">{erro}</Aviso>
        </div>
      )}

      {produtos && (
        <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative block lg:w-72">
            <span className="sr-only">Buscar produto</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#85695e]" aria-hidden="true" />
            <input className="!mb-0 !pl-10" placeholder="Buscar produto" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </label>
          <Filtros opcoes={opcoes} valor={filtro} onChange={setFiltro} rotulo="Filtrar produtos" />
        </div>
      )}

      {produtos && grupos.length === 0 && <p className="mt-6 text-[#85695e]">Nenhum produto neste filtro.</p>}

      {grupos.map((g) => (
        <section key={g.id || "sem"} className="mt-6">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-[#85695e]">
            {g.name} <span className="font-normal">({g.itens.length})</span>
          </h2>
          <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {g.itens.map((p) => (
              <CartaoProduto key={p.id} p={p} ocupado={mudando === p.id} onAlternar={() => alternar(p)} />
            ))}
          </ul>
        </section>
      ))}

      {!produtos && !erro && <p className="mt-4 text-gray-500">Carregando...</p>}
    </Layout>
  );
}

function CartaoProduto({ p, ocupado, onAlternar }) {
  const r = calcularMargem(p.price, p.custo);
  const faixa = faixaMargem(r?.margem ?? null);
  const semPreco = p.price == null;
  const ativo = p.ativo !== false && !semPreco;
  const foto = p.product_images?.[0];

  return (
    <li className={`flex items-center gap-3 rounded-2xl border border-[#efe6e6] bg-white p-3 ${ativo ? "" : "bg-[#fbf8f7]"}`}>
      <Link href={"/admin/products/edit/" + p.id} className="flex min-w-0 flex-1 items-center gap-3">
        {foto ? (
          <img src={foto} alt="" className={`h-16 w-16 shrink-0 rounded-xl object-cover ${ativo ? "" : "opacity-50 grayscale"}`} loading="lazy" />
        ) : (
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-[#f8d4d9] text-2xl font-bold text-[#b4234f]" aria-hidden="true">
            {p.name[0]}
          </div>
        )}
        <span className="min-w-0 flex-1">
          <span className={`block font-semibold leading-snug ${ativo ? "" : "text-[#85695e]"}`}>{p.name}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <span className="tabular-nums">{semPreco ? "Sem preço" : formatarPreco(p.price)}</span>
            {r && <span className="text-[#85695e]">lucro {formatarPreco(r.lucro)}</span>}
            <Pilula cor={faixa.cor}>{r ? `${formatarPercentual(r.margem)}, ${faixa.rotulo.toLowerCase()}` : faixa.rotulo}</Pilula>
          </span>
        </span>
        <ChevronRight className="hidden h-5 w-5 shrink-0 text-[#c9b3ad] sm:block" aria-hidden="true" />
      </Link>
      <button
        type="button"
        role="switch"
        aria-checked={ativo}
        aria-label={`${p.name} no cardápio`}
        title={semPreco ? "Cadastre o preço para pôr no cardápio" : ativo ? "Tirar do cardápio" : "Pôr no cardápio"}
        disabled={ocupado || semPreco}
        onClick={onAlternar}
        className="flex min-h-[2.75rem] shrink-0 flex-col items-center justify-center gap-1 px-1 disabled:opacity-40"
      >
        <span className={`relative h-6 w-11 rounded-full transition ${ativo ? "bg-[#2f8a45]" : "bg-[#d9c9c4]"}`} aria-hidden="true">
          <span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all ${ativo ? "left-6" : "left-1"}`} />
        </span>
        <span className="text-[0.7rem] leading-none text-[#85695e]">{ativo ? "No cardápio" : "Fora"}</span>
      </button>
    </li>
  );
}
