import { useEffect, useState } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { CheckCircle2, ChevronRight, LogOut, Store } from "lucide-react";
import Layout from "@/components/Layout";
import { adminFetch } from "@/lib/adminClient";
import { formatarData, formatarLimite, formatarPreco, proximaEntrega } from "@/lib/entrega";
import { Aviso, Bloco, Numero, Topo } from "@/components/admin/ui";
import { ITENS_ADMIN } from "@/components/adminNav";
import Notificacoes from "@/components/admin/Notificacoes";
import Lembrete from "@/components/admin/Lembrete";

const DESCRICAO = {
  "/admin/orders": "Confirmar pagamentos e ver a lista de produção",
  "/admin/entregas": "Digitar o código do cliente e concluir",
  "/admin/products": "Bolos, preços e fotos",
  "/admin/financeiro": "Vendas, custo e lucro da semana, mês e ano",
  "/admin/estoque": "O que foi produzido para a sexta",
  "/admin/etiquetas": "Etiquetas dos pedidos para imprimir",
  "/admin/categories": "Organizar o cardápio",
  "/admin/settings": "Pix, WhatsApp, prazo e aviso da loja",
};

export default function Home() {
  const { data: session } = useSession();
  const atalhos = ITENS_ADMIN.filter((i) => i.href !== "/admin");

  return (
    <Layout>
      <p className="text-[#85695e]">Painel da loja</p>
      <h1 className="!mb-0 !text-3xl font-semibold !text-[#4a2a1f]">Olá, {session?.user?.name?.split(" ")[0]}</h1>

      <InterruptorLoja />

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem] xl:items-start">
        <div className="min-w-0 space-y-6">
          <Semana />
        </div>
        <div className="min-w-0 space-y-6 [&>section]:!mt-0">
          <Notificacoes />
          <LembreteComConfig />
        </div>

        {/* No celular e no tablet, atalhos para as telas que não estão na barra de baixo */}
        <div className="grid gap-3 sm:grid-cols-2 lg:hidden xl:col-span-2">
          {atalhos.map(({ href, rotulo, Icone }) => (
            <Link key={href} href={href} className="flex items-center gap-3 rounded-2xl border border-[#efe6e6] p-3 transition hover:border-[#e4b3ae] hover:bg-[#fbf5f4]">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#f9e3e6]">
                <Icone className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{rotulo}</span>
                <span className="block text-sm text-[#85695e]">{DESCRICAO[href]}</span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-[#85695e]" />
            </Link>
          ))}
          <Link href="/" className="flex items-center gap-3 rounded-2xl border border-[#efe6e6] p-3 transition hover:border-[#e4b3ae] hover:bg-[#fbf5f4]">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#f9e3e6]">
              <Store className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Ver a loja</span>
              <span className="block text-sm text-[#85695e]">Como os clientes veem</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-[#85695e]" />
          </Link>
        </div>
      </div>

      <button
        type="button"
        onClick={() => signOut({ callbackUrl: "/admin" })}
        className="mt-8 inline-flex min-h-[2.75rem] items-center gap-2 rounded-xl px-3 text-[#85695e] hover:bg-[#fbf5f4] md:hidden"
      >
        <LogOut className="h-5 w-5" />
        Sair da conta ({session?.user?.email})
      </button>
    </Layout>
  );
}

// Números da próxima entrega e o que precisa ser feito agora
function Semana() {
  const [pedidos, setPedidos] = useState(null);
  const [estoque, setEstoque] = useState(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    adminFetch("/api/admin/pedidos").then(setPedidos).catch((e) => setErro(e.message));
    adminFetch("/api/admin/estoque").then(setEstoque).catch(() => {});
  }, []);

  if (erro) return <Aviso tipo="erro">{erro}</Aviso>;
  if (!pedidos) return <div className="h-48 rounded-3xl bg-[#fbf5f4]" />;

  const lista = pedidos.pedidos || [];
  const ativos = lista.filter((p) => p.status !== "cancelado" && p.status !== "nao_pago");
  const conta = (st) => lista.filter((p) => p.status === st).length;
  const soma = (f) => ativos.filter(f).reduce((s, p) => s + Number(p.total), 0);
  const unidades = ativos.reduce((s, p) => s + p.itens.reduce((t, i) => t + i.quantidade, 0), 0);
  const semProducao = (estoque?.produtos || []).filter((p) => p.pedido > 0 && (p.produzido || 0) < p.pedido).length;
  const semEstoque = estoque?.estado?.aberta && !(estoque.produtos || []).some((p) => p.produzido > 0);

  const tarefas = [
    conta("pagamento_informado") > 0 && {
      href: "/admin/orders?filtro=conferir",
      cor: "bg-[#dcecfb] text-[#124a78]",
      n: conta("pagamento_informado"),
      texto: conta("pagamento_informado") === 1 ? "cliente avisou que pagou: confira o Pix" : "clientes avisaram que pagaram: confira o Pix",
    },
    conta("aguardando_pagamento") > 0 && {
      href: "/admin/orders?filtro=conferir",
      cor: "bg-[#fdecc8] text-[#7a4b00]",
      n: conta("aguardando_pagamento"),
      texto: conta("aguardando_pagamento") === 1 ? "pedido esperando o Pix" : "pedidos esperando o Pix",
    },
    conta("pago") > 0 && {
      href: "/admin/entregas",
      cor: "bg-[#e1f2e5] text-[#1f6a35]",
      n: conta("pago"),
      texto: conta("pago") === 1 ? "pedido pago para entregar" : "pedidos pagos para entregar",
    },
    semEstoque && {
      href: "/admin/estoque",
      cor: "bg-[#fde2e2] text-[#9b1c1c]",
      n: "!",
      texto: "A loja está aberta, mas sem estoque: os clientes não conseguem pedir. Cadastre o estoque",
    },
    semProducao > 0 && {
      href: "/admin/estoque",
      cor: "bg-[#fde2e2] text-[#9b1c1c]",
      n: semProducao,
      texto: semProducao === 1 ? "bolo com produção abaixo dos pedidos" : "bolos com produção abaixo dos pedidos",
    },
  ].filter(Boolean);

  return (
    <>
      <Topo>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[#85695e]">Próxima entrega</p>
            <p className="text-2xl font-semibold md:text-3xl">{pedidos.data ? formatarData(pedidos.data) : "—"}</p>
          </div>
          <Link href="/admin/orders" className="inline-flex min-h-[2.75rem] items-center gap-1 rounded-full bg-white px-4 text-sm font-semibold">
            Ver pedidos <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Numero className="col-span-2 sm:col-span-1" rotulo="Pedidos" valor={ativos.length} detalhe={`${unidades} ${unidades === 1 ? "unidade" : "unidades"}`} />
          <Numero rotulo="Vendido" valor={formatarPreco(soma(() => true))} />
          <Numero rotulo="Recebido" valor={formatarPreco(soma((p) => ["pago", "entregue"].includes(p.status)))} destaque />
        </dl>
      </Topo>

      <Bloco titulo="Para fazer agora">
        {tarefas.length === 0 ? (
          <p className="flex items-center gap-2 text-[#1f6a35]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" /> Tudo em dia. Nada esperando por você.
          </p>
        ) : (
          <ul className="space-y-2">
            {tarefas.map((t) => (
              <li key={t.texto}>
                <Link href={t.href} className="flex min-h-[3.25rem] items-center gap-3 rounded-2xl border border-[#efe6e6] p-2 pr-3 transition hover:bg-[#fbf5f4]">
                  <span className={`grid h-10 min-w-[2.5rem] place-items-center rounded-xl px-2 text-lg font-semibold tabular-nums ${t.cor}`}>{t.n}</span>
                  <span className="flex-1">{t.texto}</span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[#85695e]" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Bloco>
    </>
  );
}

function InterruptorLoja() {
  const [config, setConfig] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    adminFetch("/api/admin/configuracoes").then(setConfig).catch((e) => setErro(e.message));
  }, []);

  async function alternar() {
    const abrir = !(config.estado?.aberta ?? config.loja_aberta);
    if (!abrir && !confirm("Fechar a loja? Os clientes não conseguirão fazer pedidos até você abrir de novo.")) return;
    setSalvando(true);
    setErro("");
    try {
      setConfig(await adminFetch("/api/admin/configuracoes", { method: "PATCH", body: { loja_aberta: abrir } }));
    } catch (e) {
      setErro(e.message);
    }
    setSalvando(false);
  }

  if (!config) {
    return erro ? <p className="mt-6 rounded-2xl bg-red-50 p-4 text-red-800">{erro}</p> : <div className="mt-6 h-[7.5rem] rounded-3xl bg-[#fbf5f4]" />;
  }

  // A loja pode estar ligada no painel mas ter fechado sozinha no prazo
  const aberta = config.estado?.aberta ?? config.loja_aberta;
  const fechouNoPrazo = !aberta && config.estado?.motivo === "prazo";
  const entrega = config.estado?.data ? { data: config.estado.data } : proximaEntrega(config);
  const proxima = proximaEntrega(config);
  return (
    <section
      className="mt-6 flex flex-col gap-4 rounded-3xl p-5 sm:flex-row sm:items-center"
      style={aberta ? { background: "#e9f6ec" } : { background: "#f9e3e6" }}
    >
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-xl font-semibold">
          <span className="h-3 w-3 rounded-full" style={{ background: aberta ? "#2f8a45" : "#b4234f" }} aria-hidden="true" />
          {aberta ? "Loja aberta para pedidos" : fechouNoPrazo ? "Loja fechou sozinha no prazo" : "Loja fechada"}
        </p>
        <p className="mt-1 text-[#6e5146]">
          {aberta && entrega
            ? `Recebendo pedidos para ${formatarData(entrega.data)}, até ${formatarLimite(config)}, só do que está no estoque.`
            : fechouNoPrazo && proxima
            ? `Quando cadastrar o estoque, abra para a entrega de ${formatarData(proxima.data)}.`
            : "Os clientes veem só os bolos que já estão no estoque, sem poder pedir."}
        </p>
        {erro && <p className="mt-2 text-red-800">{erro}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={aberta}
        onClick={alternar}
        disabled={salvando}
        className="inline-flex shrink-0 items-center justify-center gap-3 rounded-2xl bg-white px-5 py-3 text-lg font-semibold shadow-sm disabled:opacity-60"
      >
        <span className={`relative h-7 w-12 rounded-full transition ${aberta ? "bg-[#2f8a45]" : "bg-[#d9c9c4]"}`} aria-hidden="true">
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${aberta ? "left-6" : "left-1"}`} />
        </span>
        {salvando ? "Salvando..." : aberta ? "Fechar loja" : "Abrir loja"}
      </button>
    </section>
  );
}

function LembreteComConfig() {
  const [config, setConfig] = useState(null);
  useEffect(() => {
    adminFetch("/api/admin/configuracoes").then(setConfig).catch(() => {});
  }, []);
  return <Lembrete config={config} />;
}
