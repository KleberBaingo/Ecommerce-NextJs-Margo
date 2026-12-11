import { useEffect, useState } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { ChevronRight, LogOut, Store } from "lucide-react";
import Layout from "@/components/Layout";
import { adminFetch } from "@/lib/adminClient";
import { formatarData, formatarLimite, proximaEntrega } from "@/lib/entrega";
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
      <Notificacoes />

      <div className="mt-6 grid gap-3 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
        {atalhos.map(({ href, rotulo, Icone }) => (
          <Link key={href} href={href} className="flex items-center gap-4 rounded-2xl border border-[#efe6e6] p-4 transition hover:border-[#e4b3ae] hover:bg-[#fbf5f4]">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#f9e3e6]">
              <Icone className="h-6 w-6" strokeWidth={1.8} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-semibold">{rotulo}</span>
              <span className="block text-sm text-[#85695e]">{DESCRICAO[href]}</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-[#85695e]" />
          </Link>
        ))}
        <Link href="/" className="flex items-center gap-4 rounded-2xl border border-[#efe6e6] p-4 transition hover:border-[#e4b3ae] hover:bg-[#fbf5f4]">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#f9e3e6]">
            <Store className="h-6 w-6" strokeWidth={1.8} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-semibold">Ver a loja</span>
            <span className="block text-sm text-[#85695e]">Como os clientes veem</span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-[#85695e]" />
        </Link>
      </div>

      <LembreteComConfig />

      <button
        type="button"
        onClick={() => signOut({ callbackUrl: "/admin" })}
        className="mt-8 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-[#85695e] hover:bg-[#fbf5f4] md:hidden"
      >
        <LogOut className="h-5 w-5" />
        Sair da conta ({session?.user?.email})
      </button>
    </Layout>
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
    const abrir = !config.loja_aberta;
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

  const aberta = config.loja_aberta;
  const entrega = proximaEntrega(config);
  return (
    <section
      className="mt-6 flex flex-col gap-4 rounded-3xl p-5 sm:flex-row sm:items-center"
      style={aberta ? { background: "#e9f6ec" } : { background: "#f9e3e6" }}
    >
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-xl font-semibold">
          <span className="h-3 w-3 rounded-full" style={{ background: aberta ? "#2f8a45" : "#b4234f" }} aria-hidden="true" />
          {aberta ? "Loja aberta para pedidos" : "Loja fechada"}
        </p>
        <p className="mt-1 text-[#6e5146]">
          {aberta && entrega
            ? `Recebendo pedidos para ${formatarData(entrega.data)}, até ${formatarLimite(config)}.`
            : "Os clientes veem o cardápio, mas não conseguem fazer pedidos."}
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
