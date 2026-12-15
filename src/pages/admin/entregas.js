import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, MapPin } from "lucide-react";
import Layout from "@/components/Layout";
import { adminFetch } from "@/lib/adminClient";
import { formatarData, formatarPreco } from "@/lib/entrega";
import { Aviso, Topo } from "@/components/admin/ui";

export default function Entregas() {
  const [codigo, setCodigo] = useState("");
  const [encontrados, setEncontrados] = useState(null);
  const [dados, setDados] = useState(null);
  const [msg, setMsg] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const campo = useRef(null);

  const carregar = useCallback(async () => {
    try {
      setDados(await adminFetch("/api/admin/entregas"));
    } catch (e) {
      setMsg({ tipo: "erro", texto: e.message });
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function buscar(valor) {
    setMsg(null);
    setEncontrados(null);
    setOcupado(true);
    try {
      setEncontrados(await adminFetch("/api/admin/entregas", { method: "POST", body: { codigo: valor } }));
    } catch (err) {
      setMsg({ tipo: "erro", texto: err.message });
    }
    setOcupado(false);
  }

  // Ao completar os 4 números, já procura o pedido
  function digitar(e) {
    const v = e.target.value.replace(/\D/g, "").slice(0, 4);
    setCodigo(v);
    setEncontrados(null);
    if (v.length === 4) buscar(v);
  }

  async function concluir(pedido) {
    setOcupado(true);
    try {
      await adminFetch("/api/admin/entregas", { method: "PUT", body: { id: pedido.id, codigo } });
      setMsg({ tipo: "sucesso", texto: `Pedido #${pedido.codigo} de ${pedido.cliente_nome} entregue e concluído.` });
      setEncontrados(null);
      setCodigo("");
      await carregar();
      campo.current?.focus();
    } catch (err) {
      setMsg({ tipo: "erro", texto: err.message });
    }
    setOcupado(false);
  }

  // Pedidos a entregar, agrupados por setor (para andar pela empresa)
  const porSetor = useMemo(() => {
    const grupos = {};
    for (const p of dados?.pendentes || []) {
      const s = (p.cliente_setor || "").trim() || "Sem setor";
      (grupos[s] ||= []).push(p);
    }
    return Object.entries(grupos).sort(([a], [b]) => (a === "Sem setor") - (b === "Sem setor") || a.localeCompare(b));
  }, [dados]);

  const and = dados?.andamento;
  const pct = and?.total ? Math.round((and.entregues / and.total) * 100) : 0;

  return (
    <Layout>
      <h1>Entregas</h1>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start">
        <div className="space-y-4">
          <Topo>
            {dados?.data && (
              <>
                <p className="text-[#85695e]">Entrega de</p>
                <p className="text-2xl font-semibold">{formatarData(dados.data)}</p>
                {and?.total > 0 && (
                  <div className="mt-3">
                    <div className="flex items-baseline justify-between text-sm">
                      <span>
                        <strong className="text-lg tabular-nums">{and.entregues}</strong> de {and.total} entregues
                      </span>
                      <span className="text-[#85695e]">{pct}%</span>
                    </div>
                    <div className="mt-1 h-3 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Andamento das entregas">
                      <div className="h-full rounded-full bg-[#2f8a4a] transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )}
              </>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (codigo.length === 4) buscar(codigo);
              }}
              className="mt-5"
            >
              <label htmlFor="codigo" className="block font-semibold">
                Código do cliente
              </label>
              <p className="mb-2 text-sm text-[#6e5146]">Peça os 4 números que aparecem no pedido dele. A busca é automática.</p>
              <input
                id="codigo"
                ref={campo}
                value={codigo}
                onChange={digitar}
                inputMode="numeric"
                autoComplete="off"
                placeholder="• • • •"
                maxLength={4}
                className="!mb-0 !min-h-[4.5rem] text-center font-mono !text-4xl font-semibold tracking-[0.5em]"
              />
            </form>
          </Topo>

          {msg && <Aviso tipo={msg.tipo}>{msg.texto}</Aviso>}
          {ocupado && !encontrados && <p className="text-[#85695e]">Procurando...</p>}

          {encontrados?.map((p) => (
            <div key={p.id} className="rounded-3xl border-2 border-[#4a2a1f] bg-white p-5">
              <p className="text-sm text-[#85695e]">Pedido #{p.codigo}, entrega {formatarData(p.data_entrega)}</p>
              <p className="text-2xl font-semibold">{p.cliente_nome}</p>
              {p.cliente_setor && <p className="text-lg text-[#6e5146]">{p.cliente_setor}</p>}
              <ul className="mt-3 space-y-1 text-lg">
                {p.itens.map((i) => (
                  <li key={i.id}>
                    <strong className="tabular-nums">{i.quantidade}×</strong> {i.nome}
                  </li>
                ))}
              </ul>
              {p.observacao && !p.observacao.startsWith("[TESTE]") && (
                <p className="mt-2 rounded-xl bg-[#fff8ea] px-3 py-2 text-sm text-[#7a4b00]">Obs.: {p.observacao}</p>
              )}
              <p className="mt-2 text-[#85695e]">{formatarPreco(p.total)}, já pago</p>
              <button type="button" className="btn-primary mt-4 w-full !min-h-[3.5rem] text-lg" disabled={ocupado} onClick={() => concluir(p)}>
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" /> Confirmar entrega
              </button>
            </div>
          ))}
        </div>

        <section>
          <h2 className="mb-1 text-lg font-semibold">Faltam entregar {dados ? `(${dados.pendentes.length})` : ""}</h2>
          <p className="mb-3 text-sm text-[#85695e]">Separados por setor, para facilitar a volta pela empresa.</p>
          {dados?.pendentes.length === 0 && (
            <div className="rounded-3xl bg-[#eef8f1] p-6 text-center text-[#1f6a35]">
              <CheckCircle2 className="mx-auto h-8 w-8" aria-hidden="true" />
              <p className="mt-2 font-semibold">Tudo entregue!</p>
              <p className="text-sm">Nenhum pedido pago esperando entrega.</p>
            </div>
          )}
          <div className="space-y-5">
            {porSetor.map(([setor, lista]) => (
              <div key={setor}>
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-[0.12em] text-[#85695e]">
                  <MapPin className="h-4 w-4" aria-hidden="true" /> {setor} <span className="font-normal">({lista.length})</span>
                </h3>
                <ul className="space-y-2">
                  {lista.map((p) => (
                    <li key={p.id} className="rounded-2xl border border-[#efe6e6] bg-white p-3">
                      <p className="flex flex-wrap items-baseline justify-between gap-2 font-semibold">
                        <span>
                          <span className="text-[#85695e]">#{p.codigo}</span> {p.cliente_nome}
                        </span>
                        {dados.data && p.data_entrega !== dados.data && (
                          <span className="rounded-full bg-[#fdecc8] px-2 py-0.5 text-xs text-[#7a4b00]">de {formatarData(p.data_entrega)}</span>
                        )}
                      </p>
                      <p className="text-sm text-[#6e5146]">{p.itens.map((i) => `${i.quantidade}× ${i.nome}`).join(", ")}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
    </Layout>
  );
}
