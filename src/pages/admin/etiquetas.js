import { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import Layout from "@/components/Layout";
import { adminFetch } from "@/lib/adminClient";
import { formatarData } from "@/lib/entrega";
import { Aviso, Filtros, Topo } from "@/components/admin/ui";

// Etiquetas dos pedidos de uma entrega, para imprimir (ou salvar em PDF)
export default function Etiquetas() {
  const [dados, setDados] = useState(null);
  const [data, setData] = useState("");
  const [incluirPendentes, setIncluirPendentes] = useState(false);
  const [ordem, setOrdem] = useState("numero");
  const [erro, setErro] = useState("");

  async function carregar(d) {
    try {
      const r = await adminFetch(`/api/admin/pedidos${d ? `?data=${d}` : ""}`);
      setDados(r);
      setData(r.data || "");
    } catch (e) {
      setErro(e.message);
    }
  }
  useEffect(() => {
    carregar();
  }, []);

  const pedidos = (dados?.pedidos || [])
    .filter((p) => (incluirPendentes ? !["cancelado", "nao_pago"].includes(p.status) : ["pago", "entregue"].includes(p.status)))
    .sort((a, b) =>
      ordem === "setor"
        ? (a.cliente_setor || "~").localeCompare(b.cliente_setor || "~") || a.cliente_nome.localeCompare(b.cliente_nome)
        : a.codigo - b.codigo
    );

  return (
    <Layout>
      <div className="no-print">
        <h1>Etiquetas</h1>
        <Topo>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[#85695e]">Entrega de</p>
              {dados?.datas?.length > 1 ? (
                <select
                  className="!mb-0 !w-auto !border-0 !bg-transparent !p-0 !pr-8 text-2xl font-semibold !ring-0"
                  value={data}
                  onChange={(e) => carregar(e.target.value)}
                  aria-label="Data da entrega"
                >
                  {dados.datas.map((d) => (
                    <option key={d} value={d}>
                      {formatarData(d)}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-2xl font-semibold">{data ? formatarData(data) : "—"}</p>
              )}
            </div>
            <button type="button" className="btn-primary" onClick={() => window.print()} disabled={!pedidos.length}>
              <Printer className="h-5 w-5" aria-hidden="true" /> Imprimir {pedidos.length} {pedidos.length === 1 ? "etiqueta" : "etiquetas"}
            </button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="flex items-center gap-2">
              <span className="text-sm text-[#6e5146]">Ordem</span>
              <Filtros
                rotulo="Ordem das etiquetas"
                valor={ordem}
                onChange={setOrdem}
                opcoes={[
                  { chave: "numero", rotulo: "Número" },
                  { chave: "setor", rotulo: "Setor" },
                ]}
              />
            </div>
            <label className="flex min-h-[2.75rem] cursor-pointer items-center gap-2">
              <input type="checkbox" checked={incluirPendentes} onChange={(e) => setIncluirPendentes(e.target.checked)} />
              Incluir pedidos ainda sem pagamento confirmado
            </label>
          </div>
        </Topo>
        <p className="mt-3 text-sm text-[#85695e]">Uma etiqueta por pedido, para colar na caixinha. Na hora de imprimir, dá para escolher “Salvar como PDF”.</p>
        {erro && (
          <div className="mt-3">
            <Aviso tipo="erro">{erro}</Aviso>
          </div>
        )}
        {dados && !pedidos.length && <p className="mt-4 text-[#6e5146]">Nenhum pedido confirmado para esta entrega.</p>}
      </div>

      <div className="etiquetas mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {pedidos.map((p) => (
          <article key={p.id} className="etiqueta rounded-xl border-2 border-dashed border-[#d9c9c4] p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="loja-marca text-xl leading-none text-[#b4234f]">Margo</p>
              <p className="text-2xl font-bold">#{p.codigo}</p>
            </div>
            <p className="mt-2 text-xl font-bold leading-tight">{p.cliente_nome}</p>
            {p.cliente_setor && <p className="text-lg">{p.cliente_setor}</p>}
            <ul className="mt-2 border-t border-[#efe6e6] pt-2">
              {p.itens.map((i) => (
                <li key={i.id}>
                  <strong>{i.quantidade}×</strong> {i.nome}
                </li>
              ))}
            </ul>
            {p.observacao && !p.observacao.startsWith("[TESTE]") && <p className="mt-1 text-sm italic">Obs.: {p.observacao}</p>}
            <p className="mt-2 text-sm text-[#6e5146]">
              Entrega {formatarData(p.data_entrega)}
              {p.status !== "pago" && p.status !== "entregue" ? ", pagamento pendente" : ""}
            </p>
          </article>
        ))}
      </div>
    </Layout>
  );
}
