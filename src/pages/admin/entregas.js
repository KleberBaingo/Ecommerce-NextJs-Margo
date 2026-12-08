import { useCallback, useEffect, useState } from "react";
import Layout from "@/components/Layout";
import { adminFetch } from "@/lib/adminClient";
import { formatarData, formatarPreco } from "@/lib/entrega";

export default function Entregas() {
  const [codigo, setCodigo] = useState("");
  const [encontrados, setEncontrados] = useState(null);
  const [pendentes, setPendentes] = useState(null);
  const [msg, setMsg] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const carregarPendentes = useCallback(async () => {
    try {
      const r = await adminFetch("/api/admin/entregas");
      setPendentes(r.pendentes);
    } catch (e) {
      setMsg({ erro: true, texto: e.message });
    }
  }, []);

  useEffect(() => {
    carregarPendentes();
  }, [carregarPendentes]);

  async function buscar(e) {
    e.preventDefault();
    setMsg(null);
    setEncontrados(null);
    setOcupado(true);
    try {
      setEncontrados(await adminFetch("/api/admin/entregas", { method: "POST", body: { codigo } }));
    } catch (err) {
      setMsg({ erro: true, texto: err.message });
    }
    setOcupado(false);
  }

  async function concluir(pedido) {
    setOcupado(true);
    try {
      await adminFetch("/api/admin/entregas", { method: "PUT", body: { id: pedido.id, codigo } });
      setMsg({ texto: `Pedido #${pedido.codigo} de ${pedido.cliente_nome} concluído.` });
      setEncontrados(null);
      setCodigo("");
      carregarPendentes();
    } catch (err) {
      setMsg({ erro: true, texto: err.message });
    }
    setOcupado(false);
  }

  return (
    <Layout>
      <h1>Confirmar entrega</h1>
      <p className="text-gray-600">Peça ao cliente o código de 4 números que aparece no pedido dele.</p>

      <form onSubmit={buscar} className="mt-4 flex max-w-sm flex-col gap-2 sm:flex-row">
        <input
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 4))}
          inputMode="numeric"
          autoComplete="off"
          placeholder="0000"
          aria-label="Código de entrega"
          className="!mb-0 py-2 text-center font-mono text-2xl tracking-[0.3em]"
        />
        <button type="submit" className="btn-primary py-2" disabled={codigo.length !== 4 || ocupado}>
          Buscar
        </button>
      </form>

      {msg && (
        <p className={`mt-4 max-w-xl rounded p-3 ${msg.erro ? "bg-red-100 text-red-800" : "bg-green-100 text-green-900"}`}>{msg.texto}</p>
      )}

      {encontrados?.map((p) => (
        <div key={p.id} className="mt-4 max-w-xl rounded-lg border-2 border-violet-900 p-4">
          <p className="text-lg font-semibold">
            #{p.codigo} {p.cliente_nome}
            {p.cliente_setor ? <span className="font-normal text-gray-600"> ({p.cliente_setor})</span> : null}
          </p>
          <p className="text-sm text-gray-600">Entrega {formatarData(p.data_entrega)}</p>
          <ul className="mt-2">
            {p.itens.map((i) => (
              <li key={i.id}>
                {i.quantidade}× {i.nome}
              </li>
            ))}
          </ul>
          <p className="mt-1 font-semibold">{formatarPreco(p.total)}</p>
          <button type="button" className="btn-primary mt-3 w-full py-3 text-lg" disabled={ocupado} onClick={() => concluir(p)}>
            Confirmar entrega e concluir pedido
          </button>
        </div>
      ))}

      <section className="mt-8 max-w-xl">
        <h2 className="mb-2 font-semibold text-violet-900">Faltam entregar{pendentes ? ` (${pendentes.length})` : ""}</h2>
        {pendentes?.length === 0 && <p className="text-gray-600">Nenhum pedido pago esperando entrega.</p>}
        <ul className="space-y-2">
          {pendentes?.map((p) => (
            <li key={p.id} className="rounded border border-gray-200 p-2">
              <span className="font-semibold">
                #{p.codigo} {p.cliente_nome}
              </span>
              {p.cliente_setor && <span className="text-gray-600"> ({p.cliente_setor})</span>}
              <span className="block text-sm text-gray-600">
                {p.itens.map((i) => `${i.quantidade}× ${i.nome}`).join(", ")}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </Layout>
  );
}
