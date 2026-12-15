import { useEffect, useState } from "react";
import Link from "next/link";
import { getServerSession } from "next-auth/next";
import AppShell from "@/components/loja/AppShell";
import { useCarrinho } from "@/components/loja/Carrinho";
import { IconeSacola, IconeSeta } from "@/components/loja/Icones";
import { SeloStatus } from "@/components/loja/status";
import { authOptions, isAdminEmail } from "@/pages/api/auth/[...nextauth]";
import { carregarConfig, configPublica } from "@/lib/loja";
import { DIAS, formatarData, formatarLimite, formatarPreco } from "@/lib/entrega";
import { linkWhatsapp } from "@/lib/whatsapp";
import { lerCliente, lerPedidos, salvarCliente } from "@/lib/clienteLocal";
import { useConta } from "@/lib/useConta";
import BotaoGoogle from "@/components/loja/BotaoGoogle";
import { signOut } from "next-auth/react";
import { formatarTelefone } from "@/lib/telefone";

export async function getServerSideProps({ req, res }) {
  res.setHeader("Cache-Control", "private, no-store");
  // Só informa à página se quem abriu é administrador (para mostrar o botão do painel)
  const [config, session] = await Promise.all([carregarConfig(), getServerSession(req, res, authOptions)]);
  return { props: { config: configPublica(config), admin: isAdminEmail(session?.user?.email) } };
}

function iniciais(nome) {
  const partes = String(nome || "").trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return "";
  return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : "")).toUpperCase();
}

export default function MinhaConta({ config, admin }) {
  const carrinho = useCarrinho();
  const [dados, setDados] = useState({ nome: "", telefone: "", setor: "" });
  const [editando, setEditando] = useState(false);
  const [pedidosLocais, setPedidosLocais] = useState(null);
  const [erro, setErro] = useState("");
  const zap = linkWhatsapp(config.whatsapp, `Olá! Vim pelo site da ${config.nome_loja}.`);
  const conta = useConta({ comPedidos: true });
  const verificando = conta.carregando;

  // Sem login: dados e pedidos guardados neste celular
  useEffect(() => {
    if (verificando || conta.logado) return;
    const c = lerCliente();
    const d = { nome: c.nome || "", telefone: formatarTelefone(c.telefone), setor: c.setor || "" };
    setDados(d);
    setEditando(!d.nome);

    const ids = lerPedidos();
    if (!ids.length) return setPedidosLocais([]);
    fetch(`/api/pedidos?ids=${ids.join(",")}`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setPedidosLocais)
      .catch(() => setPedidosLocais([]));
  }, [verificando, conta.logado]);

  // Com login: dados vêm do banco
  useEffect(() => {
    if (!conta.conta) return;
    const d = { nome: conta.conta.nome, telefone: formatarTelefone(conta.conta.telefone), setor: conta.conta.setor };
    setDados(d);
    setEditando(!d.nome || !d.telefone);
  }, [conta.conta]);

  const pedidos = conta.logado ? conta.pedidos : pedidosLocais;

  async function salvar(e) {
    e.preventDefault();
    setErro("");
    try {
      if (conta.logado) await conta.salvar(dados);
      salvarCliente(dados);
      setEditando(false);
    } catch (err) {
      setErro(err.message);
    }
  }

  const campo = (k) => ({ value: dados[k], onChange: (e) => setDados({ ...dados, [k]: k === "telefone" ? formatarTelefone(e.target.value) : e.target.value }) });
  const emAberto = (pedidos || []).filter((p) => p.status === "aguardando_pagamento");
  const recentes = (pedidos || []).slice(0, 3);

  return (
    <AppShell config={config} titulo="Minha conta" sacolaFlutuante={false}>
      {/* Topo com os dados do cliente */}
      <section className="rounded-b-[2.5rem] px-5 pb-7 pt-8 md:mx-4 md:mt-6 md:rounded-[2.5rem] md:px-10" style={{ background: "var(--topo)" }}>
        <div className="flex items-center gap-4">
          {conta.usuario?.image ? (
            <img src={conta.usuario.image} alt="" className="h-16 w-16 shrink-0 rounded-full" referrerPolicy="no-referrer" />
          ) : (
            <span
              className="fonte-marca grid h-16 w-16 shrink-0 place-items-center rounded-full text-2xl text-white"
              style={{ background: "var(--morango)" }}
              aria-hidden="true"
            >
              {iniciais(dados.nome) || "M"}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-2xl font-semibold">{dados.nome ? `Olá, ${dados.nome.split(" ")[0]}` : "Minha conta"}</p>
            <p className="truncate" style={{ color: "var(--cacau-suave)" }}>
              {conta.logado
                ? conta.usuario.email
                : [dados.telefone, dados.setor].filter(Boolean).join(", ") || "Complete seus dados para pedir mais rápido"}
            </p>
          </div>
          {!editando && (
            <button type="button" onClick={() => setEditando(true)} className="shrink-0 rounded-full bg-white px-4 py-2 font-semibold">
              Editar
            </button>
          )}
        </div>
      </section>

      {!verificando && !conta.logado && (
        <section className="px-4 pt-6">
          <div className="cartao p-5">
            <p className="text-lg font-semibold">Entre para salvar seus pedidos</p>
            <p className="mt-1" style={{ color: "var(--cacau-suave)" }}>
              Com a conta Google, seus dados e o histórico de pedidos ficam guardados e aparecem em qualquer celular.
            </p>
            <BotaoGoogle className="mt-4" />
          </div>
        </section>
      )}

      {editando && (
        <section className="px-4 pt-6">
          <form onSubmit={salvar} className="cartao space-y-3 p-5">
            <p className="text-sm" style={{ color: "var(--cacau-suave)" }}>
              {conta.logado
                ? "Seus dados ficam salvos na sua conta e preenchem o próximo pedido."
                : "Seus dados ficam salvos neste celular e preenchem o próximo pedido."}
            </p>
            <label className="block">
              <span className="mb-1 block">Nome</span>
              <input className="campo" maxLength={80} autoComplete="name" {...campo("nome")} />
            </label>
            <label className="block">
              <span className="mb-1 block">WhatsApp</span>
              <input className="campo" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} placeholder="(11) 91234-5678" {...campo("telefone")} />
            </label>
            <label className="block">
              <span className="mb-1 block">Setor ou andar</span>
              <input className="campo" maxLength={80} {...campo("setor")} />
            </label>
            {erro && (
              <p role="alert" className="rounded-xl px-4 py-3 text-white" style={{ background: "var(--morango)" }}>
                {erro}
              </p>
            )}
            <button type="submit" className="botao w-full">
              Salvar dados
            </button>
          </form>
        </section>
      )}

      {/* Pedidos esperando o Pix */}
      {emAberto.map((p) => (
        <section key={p.id} className="px-4 pt-6">
          <Link href={`/pedido/${p.id}`} className="flex items-center gap-4 rounded-[1.4rem] p-5" style={{ background: "#fdecc8" }}>
            <span className="flex-1">
              <span className="block text-lg font-semibold">Pedido #{p.codigo} aguardando o Pix</span>
              <span className="block" style={{ color: "var(--cacau-suave)" }}>
                {formatarPreco(p.total)}. Toque para pagar e enviar o comprovante.
              </span>
            </span>
            <IconeSeta className="h-6 w-6 shrink-0" />
          </Link>
        </section>
      ))}

      {/* Sacola em andamento */}
      {carrinho.carregado && carrinho.quantidade > 0 && (
        <section className="px-4 pt-6">
          <Link href="/carrinho" className="cartao flex items-center gap-4 p-5">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full" style={{ background: "var(--rosa)" }}>
              <IconeSacola className="h-6 w-6" />
            </span>
            <span className="flex-1">
              <span className="block text-lg font-semibold">Sua sacola</span>
              <span className="block" style={{ color: "var(--cacau-suave)" }}>
                {carrinho.quantidade} {carrinho.quantidade === 1 ? "item" : "itens"}, {formatarPreco(carrinho.total)}
              </span>
            </span>
            <IconeSeta className="h-5 w-5 shrink-0" />
          </Link>
        </section>
      )}

      {/* Histórico */}
      <section className="px-4 pt-8">
        <div className="flex items-baseline justify-between px-1">
          <h2 className="titulo-secao text-base">Meus pedidos</h2>
          {pedidos?.length > 3 && (
            <Link href="/pedidos" className="font-semibold" style={{ color: "var(--rosa-forte)" }}>
              Ver todos
            </Link>
          )}
        </div>
        {pedidos === null && (
          <p className="mt-3 px-1" style={{ color: "var(--cacau-suave)" }}>
            Carregando...
          </p>
        )}
        {pedidos?.length === 0 && (
          <div className="cartao mt-3 p-5">
            <p>Você ainda não fez pedidos neste celular.</p>
            <Link href="/" className="botao-rosa mt-4 w-full">
              Ver cardápio
            </Link>
          </div>
        )}
        {recentes.length > 0 && (
          <ul className="cartao mt-3 divide-y overflow-hidden" style={{ borderColor: "var(--linha)" }}>
            {recentes.map((p) => (
              <li key={p.id} style={{ borderColor: "var(--linha)" }}>
                <Link href={`/pedido/${p.id}`} className="flex items-center gap-3 px-5 py-4">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">Pedido #{p.codigo}</span>
                    <span className="block text-sm" style={{ color: "var(--cacau-suave)" }}>
                      {formatarData(p.data_entrega)}, {formatarPreco(p.total)}
                    </span>
                    {p.codigo_entrega && (
                      <span className="mt-1 block text-sm font-semibold">
                        Código de entrega: <span className="font-mono tracking-widest">{p.codigo_entrega}</span>
                      </span>
                    )}
                  </span>
                  <SeloStatus status={p.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Como funciona e contato */}
      <section className="px-4 pt-8">
        <h2 className="titulo-secao px-1 text-base">Como funciona</h2>
        <div className="cartao mt-3 space-y-2 p-5 text-[1.05rem] leading-relaxed">
          <p>
            Entregamos toda {DIAS[config.dia_entrega]}
            {config.empresa ? ` na ${config.empresa}` : ""}. Os pedidos vão até {formatarLimite(config)}.
          </p>
          <p>Depois de fazer o pedido, pague pelo Pix e envie o comprovante pelo WhatsApp.</p>
        </div>
        {zap && (
          <a href={zap} target="_blank" rel="noopener noreferrer" className="botao mt-4 w-full">
            Falar com a {config.nome_loja}
          </a>
        )}
      </section>

      {conta.logado && (
        <section className="px-4 pt-10">
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/mais" })}
            className="w-full rounded-2xl bg-white px-5 py-3 text-lg font-semibold"
            style={{ border: "1.5px solid var(--linha)", color: "var(--morango)" }}
          >
            Sair da conta
          </button>
        </section>
      )}

      {/* Botão do painel: só existe na página para administradores */}
      {admin && (
        <section className="px-4 pt-10">
          <Link
            href="/admin"
            className="flex items-center justify-center gap-2 rounded-2xl px-5 py-3 font-semibold"
            style={{ border: "1.5px dashed var(--cacau-suave)", color: "var(--cacau-suave)" }}
          >
            Painel administrativo
            <IconeSeta className="h-4 w-4" />
          </Link>
        </section>
      )}
    </AppShell>
  );
}
