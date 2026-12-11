import { useCallback, useEffect, useMemo, useState } from "react";
import Layout from "@/components/Layout";
import Link from "next/link";
import { adminFetch } from "@/lib/adminClient";
import { formatarData, formatarPreco } from "@/lib/entrega";
import { linkWhatsapp } from "@/lib/whatsapp";

const STATUS = {
  aguardando_pagamento: { rotulo: "Aguardando pagamento", cor: "bg-amber-100 text-amber-900" },
  pagamento_informado: { rotulo: "Cliente diz que pagou", cor: "bg-sky-100 text-sky-900" },
  pago: { rotulo: "Pagamento confirmado", cor: "bg-green-100 text-green-900" },
  entregue: { rotulo: "Concluído", cor: "bg-violet-100 text-violet-900" },
  cancelado: { rotulo: "Cancelado", cor: "bg-gray-200 text-gray-600 line-through" },
};

export default function Orders() {
  const [dados, setDados] = useState(null);
  const [data, setData] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(null);

  const carregar = useCallback(async (d) => {
    setErro("");
    try {
      const r = await adminFetch(`/api/admin/pedidos${d ? `?data=${d}` : ""}`);
      setDados(r);
      setData(r.data || "");
    } catch (e) {
      setErro(e.message);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function mudarStatus(pedido, status) {
    if (status === "cancelado" && !confirm(`Cancelar o pedido #${pedido.codigo} de ${pedido.cliente_nome}?`)) return;
    setSalvando(pedido.id);
    try {
      const atualizado = await adminFetch("/api/admin/pedidos", { method: "PUT", body: { id: pedido.id, status } });
      setDados((d) => ({ ...d, pedidos: d.pedidos.map((p) => (p.id === atualizado.id ? atualizado : p)) }));
    } catch (e) {
      alert("Não foi possível atualizar: " + e.message);
    }
    setSalvando(null);
  }

  const pedidos = dados?.pedidos || [];
  const ativos = pedidos.filter((p) => p.status !== "cancelado");
  const resumo = useMemo(() => {
    const producao = {};
    for (const p of ativos) {
      for (const i of p.itens) producao[i.nome] = (producao[i.nome] || 0) + i.quantidade;
    }
    return {
      producao: Object.entries(producao).sort((a, b) => b[1] - a[1]),
      total: ativos.reduce((s, p) => s + Number(p.total), 0),
      recebido: ativos.filter((p) => ["pago", "entregue"].includes(p.status)).reduce((s, p) => s + Number(p.total), 0),
      aguardando: ativos.filter((p) => p.status === "aguardando_pagamento").length,
      informados: ativos.filter((p) => p.status === "pagamento_informado").length,
    };
  }, [ativos]);

  return (
    <Layout>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1>Pedidos</h1>
        {dados?.datas?.length > 0 && (
          <label className="flex w-full min-w-0 items-center gap-2 text-sm sm:w-auto">
            Entrega
            <select className="!mb-0 min-w-0 flex-1 sm:!w-auto" value={data} onChange={(e) => carregar(e.target.value)}>
              {dados.datas.map((d) => (
                <option key={d} value={d}>
                  {formatarData(d)}
                  {d === dados.proxima ? " (próxima)" : ""}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {erro && <p className="mt-3 rounded bg-red-100 p-2 text-red-800">{erro}</p>}
      {!dados && !erro && <p className="mt-4 text-gray-500">Carregando...</p>}

      {dados && pedidos.length === 0 && (
        <p className="mt-6 text-gray-600">
          Nenhum pedido para {data ? formatarData(data) : "a próxima entrega"} ainda. Compartilhe o link da loja com a
          empresa para receber pedidos.
        </p>
      )}

      {pedidos.length > 0 && (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Caixa titulo="Pedidos" valor={ativos.length} detalhe={`${resumo.aguardando} aguardando, ${resumo.informados} para conferir o Pix`} />
            <Caixa titulo="Total vendido" valor={formatarPreco(resumo.total)} />
            <Caixa titulo="Já pago" valor={formatarPreco(resumo.recebido)} />
          </div>

          <section className="mt-6">
            <h2 className="mb-2 font-semibold text-violet-900">Lista de produção</h2>
            <table className="basic">
              <thead>
                <tr>
                  <td>Produto</td>
                  <td className="w-24 text-right">Quantidade</td>
                </tr>
              </thead>
              <tbody>
                {resumo.producao.map(([nome, qtd]) => (
                  <tr key={nome}>
                    <td>{nome}</td>
                    <td className="text-right font-semibold">{qtd}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="mt-6">
            <h2 className="mb-2 font-semibold text-violet-900">Pedidos da entrega</h2>
            <ul className="space-y-3">
              {pedidos.map((p) => {
                const zap = linkWhatsapp(p.cliente_telefone, `Olá, ${p.cliente_nome.split(" ")[0]}! Sobre o seu pedido #${p.codigo}:`);
                return (
                  <li key={p.id} className="rounded-lg border border-gray-200 p-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold">
                          #{p.codigo} {p.cliente_nome}
                          {p.cliente_setor ? <span className="font-normal text-gray-600"> ({p.cliente_setor})</span> : null}
                        </p>
                        <p className="text-sm text-gray-600">
                          {zap ? (
                            <a href={zap} target="_blank" rel="noopener noreferrer" className="underline">
                              {p.cliente_telefone}
                            </a>
                          ) : (
                            p.cliente_telefone
                          )}
                        </p>
                      </div>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS[p.status].cor}`}>
                        {STATUS[p.status].rotulo}
                        {p.status === "cancelado" && p.cancelado_por === "cliente" ? " pelo cliente" : ""}
                      </span>
                    </div>
                    <ul className="mt-2 text-sm">
                      {p.itens.map((i) => (
                        <li key={i.id}>
                          {i.quantidade}× {i.nome} <span className="text-gray-500">({formatarPreco(i.preco)})</span>
                        </li>
                      ))}
                    </ul>
                    {p.observacao && <p className="mt-1 text-sm italic text-gray-700">“{p.observacao}”</p>}
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">{formatarPreco(p.total)}</span>
                      <div className="flex flex-wrap gap-2">
                        {(p.status === "aguardando_pagamento" || p.status === "pagamento_informado") && (
                          <button className="btn-primary text-sm" disabled={salvando === p.id} onClick={() => mudarStatus(p, "pago")}>
                            Confirmar pagamento
                          </button>
                        )}
                        {p.status === "pago" && (
                          <>
                            <Link href="/admin/entregas" className="btn-primary text-sm">
                              Entregar com código
                            </Link>
                            <button
                              className="min-h-[2.75rem] px-2 text-sm text-violet-900 underline"
                              disabled={salvando === p.id}
                              onClick={() =>
                                confirm(`Concluir o pedido #${p.codigo} sem o código do cliente?`) && mudarStatus(p, "entregue")
                              }
                            >
                              Concluir sem código
                            </button>
                          </>
                        )}
                        {p.status !== "cancelado" && p.status !== "entregue" && (
                          <button className="btn-default" disabled={salvando === p.id} onClick={() => mudarStatus(p, "cancelado")}>
                            Cancelar
                          </button>
                        )}
                        {(p.status === "cancelado" || p.status === "entregue") && (
                          <button
                            className="min-h-[2.75rem] px-2 text-sm text-violet-900 underline"
                            disabled={salvando === p.id}
                            onClick={() => mudarStatus(p, p.status === "entregue" ? "pago" : "aguardando_pagamento")}
                          >
                            Desfazer
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </Layout>
  );
}

function Caixa({ titulo, valor, detalhe }) {
  return (
    <div className="rounded-lg bg-violet-50 p-3">
      <p className="text-sm text-violet-900">{titulo}</p>
      <p className="text-2xl font-bold text-violet-950">{valor}</p>
      {detalhe && <p className="text-xs text-gray-600">{detalhe}</p>}
    </div>
  );
}
