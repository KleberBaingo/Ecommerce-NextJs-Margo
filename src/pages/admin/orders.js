import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { MessageCircle, Search, Undo2 } from "lucide-react";
import Layout from "@/components/Layout";
import { adminFetch } from "@/lib/adminClient";
import { formatarData, formatarPreco } from "@/lib/entrega";
import { linkWhatsapp } from "@/lib/whatsapp";
import { Aviso, Bloco, Filtros, Numero, Pilula, STATUS_PEDIDO, tempoDesde, Topo } from "@/components/admin/ui";

const FILTROS = [
  { chave: "todos", rotulo: "Todos", teste: () => true },
  { chave: "conferir", rotulo: "Para conferir", teste: (p) => ["pagamento_informado", "aguardando_pagamento"].includes(p.status) },
  { chave: "entregar", rotulo: "A entregar", teste: (p) => p.status === "pago" },
  { chave: "concluidos", rotulo: "Concluídos", teste: (p) => p.status === "entregue" },
  { chave: "cancelados", rotulo: "Cancelados e não pagos", teste: (p) => p.status === "cancelado" || p.status === "nao_pago" },
];

// Mensagem pronta para o cliente, conforme a situação do pedido
function mensagemWhatsapp(p, loja) {
  const nome = p.cliente_nome.split(" ")[0];
  const quando = formatarData(p.data_entrega);
  if (p.status === "aguardando_pagamento")
    return `Olá, ${nome}! Seu pedido #${p.codigo} na ${loja} (${formatarPreco(p.total)}) para ${quando} está esperando o Pix. Se já pagou, é só mandar o comprovante aqui.`;
  if (p.status === "pagamento_informado")
    return `Olá, ${nome}! Recebi o aviso do Pix do pedido #${p.codigo}. Pode me mandar o comprovante por aqui?`;
  if (p.status === "pago") return `Olá, ${nome}! Seu pedido #${p.codigo} está confirmado para ${quando}.`;
  return `Olá, ${nome}! Sobre o seu pedido #${p.codigo}:`;
}

export default function Pedidos() {
  const router = useRouter();
  const [dados, setDados] = useState(null);
  const [data, setData] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(null);
  const [filtro, setFiltro] = useState("todos");
  const [busca, setBusca] = useState("");
  const [aviso, setAviso] = useState(null);

  useEffect(() => {
    if (router.query.filtro && FILTROS.some((f) => f.chave === router.query.filtro)) setFiltro(router.query.filtro);
  }, [router.query.filtro]);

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

  async function mudarStatus(pedido, status, texto) {
    if (status === "cancelado" && !confirm(`Cancelar o pedido #${pedido.codigo} de ${pedido.cliente_nome}?`)) return;
    setSalvando(pedido.id);
    setAviso(null);
    try {
      const atualizado = await adminFetch("/api/admin/pedidos", { method: "PUT", body: { id: pedido.id, status } });
      setDados((d) => ({ ...d, pedidos: d.pedidos.map((p) => (p.id === atualizado.id ? atualizado : p)) }));
      if (texto) setAviso({ tipo: "sucesso", texto });
    } catch (e) {
      setAviso({ tipo: "erro", texto: "Não foi possível atualizar: " + e.message });
    }
    setSalvando(null);
  }

  const pedidos = dados?.pedidos || [];
  const ativos = pedidos.filter((p) => p.status !== "cancelado" && p.status !== "nao_pago");

  const resumo = useMemo(() => {
    const producao = {};
    for (const p of ativos) for (const i of p.itens) producao[i.nome] = (producao[i.nome] || 0) + i.quantidade;
    const soma = (lista) => lista.reduce((s, p) => s + Number(p.total), 0);
    return {
      producao: Object.entries(producao).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
      unidades: Object.values(producao).reduce((a, b) => a + b, 0),
      vendido: soma(ativos),
      recebido: soma(ativos.filter((p) => ["pago", "entregue"].includes(p.status))),
      aReceber: soma(ativos.filter((p) => ["aguardando_pagamento", "pagamento_informado"].includes(p.status))),
      informados: ativos.filter((p) => p.status === "pagamento_informado").length,
    };
  }, [ativos]);

  const opcoes = FILTROS.map((f) => ({ ...f, contagem: pedidos.filter(f.teste).length }));
  const visiveis = useMemo(() => {
    const f = FILTROS.find((x) => x.chave === filtro);
    const termo = busca.trim().toLowerCase().replace(/^#/, "");
    return pedidos
      .filter(f.teste)
      .filter(
        (p) =>
          !termo ||
          String(p.codigo) === termo ||
          p.cliente_nome.toLowerCase().includes(termo) ||
          (p.cliente_setor || "").toLowerCase().includes(termo)
      )
      .sort((a, b) => STATUS_PEDIDO[a.status].ordem - STATUS_PEDIDO[b.status].ordem || a.codigo - b.codigo);
  }, [pedidos, filtro, busca]);

  return (
    <Layout>
      <h1>Pedidos</h1>

      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {!dados && !erro && <p className="text-gray-500">Carregando...</p>}

      {dados && (
        <Topo>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[#85695e]">Entrega de</p>
              {dados.datas?.length > 1 ? (
                <select
                  className="!mb-0 !w-auto !border-0 !bg-transparent !p-0 !pr-8 text-2xl font-semibold !ring-0 md:text-3xl"
                  value={data}
                  onChange={(e) => carregar(e.target.value)}
                  aria-label="Data da entrega"
                >
                  {dados.datas.map((d) => (
                    <option key={d} value={d}>
                      {formatarData(d)}
                      {d === dados.proxima ? " (próxima)" : ""}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-2xl font-semibold md:text-3xl">{data ? formatarData(data) : "—"}</p>
              )}
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
            <Numero rotulo="Pedidos" valor={ativos.length} detalhe={`${resumo.unidades} ${resumo.unidades === 1 ? "unidade" : "unidades"}`} />
            <Numero rotulo="Vendido" valor={formatarPreco(resumo.vendido)} />
            <Numero rotulo="A receber" valor={formatarPreco(resumo.aReceber)} />
            <Numero rotulo="Recebido" valor={formatarPreco(resumo.recebido)} destaque />
          </dl>
        </Topo>
      )}

      {resumo.informados > 0 && filtro !== "conferir" && (
        <div className="mt-4">
          <Aviso
            tipo="info"
            acao={
              <button type="button" className="btn-primary !bg-[#124a78]" onClick={() => setFiltro("conferir")}>
                Ver
              </button>
            }
          >
            {resumo.informados === 1 ? "1 cliente avisou" : `${resumo.informados} clientes avisaram`} que já pagou. Confira o Pix no banco e confirme.
          </Aviso>
        </div>
      )}

      {aviso && (
        <div className="mt-4">
          <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>
        </div>
      )}

      {dados && pedidos.length === 0 && (
        <p className="mt-6 text-[#85695e]">
          Nenhum pedido para {data ? formatarData(data) : "a próxima entrega"} ainda. Mande o lembrete no grupo da empresa pela tela Início.
        </p>
      )}

      {pedidos.length > 0 && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
          <div className="min-w-0">
            <div className="flex flex-col gap-3">
              <label className="relative block">
                <span className="sr-only">Buscar pedido</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#85695e]" aria-hidden="true" />
                <input className="!mb-0 !pl-10" placeholder="Buscar por nome, setor ou número" value={busca} onChange={(e) => setBusca(e.target.value)} />
              </label>
              <Filtros opcoes={opcoes} valor={filtro} onChange={setFiltro} rotulo="Filtrar pedidos" />
            </div>

            {/* No celular, a lista de produção fica recolhida aqui */}
            <details className="mt-4 rounded-2xl bg-[#f6efee] lg:hidden">
              <summary className="flex min-h-[2.75rem] cursor-pointer items-center justify-between px-4 font-semibold">
                Lista de produção <span className="font-normal text-[#85695e]">{resumo.unidades} unidades</span>
              </summary>
              <ListaProducao itens={resumo.producao} />
            </details>

            {visiveis.length === 0 && <p className="mt-6 text-[#85695e]">Nenhum pedido neste filtro.</p>}
            <ul className="mt-4 space-y-3">
              {visiveis.map((p) => (
                <CartaoPedido key={p.id} p={p} loja={dados.loja} ocupado={salvando === p.id} onStatus={mudarStatus} />
              ))}
            </ul>
          </div>

          <aside className="hidden lg:sticky lg:top-4 lg:block">
            <Bloco titulo="Lista de produção" ajuda={`${resumo.unidades} unidades, sem os cancelados`}>
              <ListaProducao itens={resumo.producao} />
            </Bloco>
          </aside>
        </div>
      )}
    </Layout>
  );
}

function ListaProducao({ itens }) {
  return (
    <ul className="divide-y divide-[#efe6e6] px-4 pb-2 lg:px-0">
      {itens.map(([nome, qtd]) => (
        <li key={nome} className="flex items-center justify-between gap-3 py-2">
          <span className="text-sm">{nome}</span>
          <span className="min-w-[2rem] rounded-full bg-white px-2 text-center font-semibold tabular-nums lg:bg-[#f6efee]">{qtd}</span>
        </li>
      ))}
    </ul>
  );
}

function CartaoPedido({ p, loja, ocupado, onStatus }) {
  const st = STATUS_PEDIDO[p.status];
  const zap = linkWhatsapp(p.cliente_telefone, mensagemWhatsapp(p, loja));
  // "nao_pago": o prazo do Pix acabou; se o cliente pagou atrasado, ainda dá para confirmar
  const aPagar = ["aguardando_pagamento", "pagamento_informado", "nao_pago"].includes(p.status);
  const encerrado = ["entregue", "cancelado", "nao_pago"].includes(p.status);

  return (
    <li className={`rounded-2xl border bg-white p-4 ${p.status === "pagamento_informado" ? "border-[#9cc3e8]" : "border-[#efe6e6]"} ${encerrado ? "opacity-80" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold">
            <span className="text-[#85695e]">#{p.codigo}</span> {p.cliente_nome}
          </p>
          <p className="text-sm text-[#85695e]">
            {[p.cliente_setor, `feito ${tempoDesde(p.created_at)}`].filter(Boolean).join(", ")}
          </p>
        </div>
        <Pilula cor={(st || STATUS_PEDIDO.cancelado).cor}>
          {(st || STATUS_PEDIDO.cancelado).rotulo}
          {p.status === "cancelado" && p.cancelado_por === "cliente" ? " pelo cliente" : ""}
        </Pilula>
      </div>

      <ul className="mt-3 space-y-0.5">
        {p.itens.map((i) => (
          <li key={i.id} className="text-[0.95rem]">
            <strong className="tabular-nums">{i.quantidade}×</strong> {i.nome}
          </li>
        ))}
      </ul>
      {p.observacao && !p.observacao.startsWith("[TESTE]") && (
        <p className="mt-2 rounded-xl bg-[#fff8ea] px-3 py-2 text-sm text-[#7a4b00]">Obs.: {p.observacao}</p>
      )}

      <div className="mt-3 border-t border-[#f3eeec] pt-3">
        <div className="flex items-center gap-2">
          <span className="mr-auto text-lg font-semibold tabular-nums">{formatarPreco(p.total)}</span>
          {zap && (
            <a
              href={zap}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[2.75rem] min-w-[2.75rem] items-center justify-center gap-1.5 rounded-xl bg-[#e7f6ec] px-3 text-sm font-semibold text-[#1f6a35]"
              aria-label={p.status === "aguardando_pagamento" ? `Cobrar o Pix de ${p.cliente_nome} no WhatsApp` : `Conversar com ${p.cliente_nome} no WhatsApp`}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {p.status === "aguardando_pagamento" ? "Cobrar Pix" : "WhatsApp"}
            </a>
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          {aPagar && (
            <button
              type="button"
              className="btn-primary w-full sm:w-auto"
              disabled={ocupado}
              onClick={() => onStatus(p, "pago", `Pagamento do pedido #${p.codigo} confirmado. ${p.cliente_nome.split(" ")[0]} já vê o código de entrega.`)}
            >
              Confirmar pagamento
            </button>
          )}
          {p.status === "pago" && (
            <>
              <Link href="/admin/entregas" className="btn-primary w-full sm:w-auto">
                Entregar com código
              </Link>
              <button
                type="button"
                className="min-h-[2.75rem] px-2 text-sm underline"
                disabled={ocupado}
                onClick={() => confirm(`Concluir o pedido #${p.codigo} sem o código do cliente?`) && onStatus(p, "entregue", `Pedido #${p.codigo} concluído.`)}
              >
                Concluir sem código
              </button>
            </>
          )}
          {!encerrado && (
            <button
              type="button"
              className="min-h-[2.75rem] px-2 text-sm font-semibold text-[#9b1c1c] underline sm:ml-auto"
              disabled={ocupado}
              onClick={() => onStatus(p, "cancelado", `Pedido #${p.codigo} cancelado.`)}
            >
              Cancelar pedido
            </button>
          )}
          {encerrado && p.status !== "nao_pago" && (
            <button
              type="button"
              className="inline-flex min-h-[2.75rem] items-center gap-1.5 px-2 text-sm underline"
              disabled={ocupado}
              onClick={() => onStatus(p, p.status === "entregue" ? "pago" : "aguardando_pagamento", `Pedido #${p.codigo} voltou para ${p.status === "entregue" ? "a entregar" : "aguardando Pix"}.`)}
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" /> Desfazer
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
