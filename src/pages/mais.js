import { useEffect, useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { getServerSession } from "next-auth/next";
import AppShell from "@/components/loja/AppShell";
import { IconeSeta } from "@/components/loja/Icones";
import { authOptions, isAdminEmail } from "@/pages/api/auth/[...nextauth]";
import { carregarConfig, configPublica } from "@/lib/loja";
import { formatarLimite, DIAS } from "@/lib/entrega";
import { linkWhatsapp } from "@/lib/whatsapp";
import { lerCliente, salvarCliente } from "@/lib/clienteLocal";

export async function getServerSideProps({ req, res }) {
  res.setHeader("Cache-Control", "private, no-store");
  // A área da Margo só é enviada para a página quando quem abriu é administrador
  const [config, session] = await Promise.all([carregarConfig(), getServerSession(req, res, authOptions)]);
  const email = session?.user?.email;
  const admin = isAdminEmail(email) ? { nome: session.user.name || "", email } : null;
  return { props: { config: configPublica(config), admin } };
}

const AREA_MARGO = [
  { href: "/admin/orders", titulo: "Pedidos da semana", detalhe: "Confirmar pagamentos e lista de produção" },
  { href: "/admin/products", titulo: "Produtos", detalhe: "Cadastrar bolos, preços e fotos" },
  { href: "/admin/categories", titulo: "Categorias", detalhe: "Organizar o cardápio" },
  { href: "/admin/settings", titulo: "Configurações", detalhe: "Pix, WhatsApp, prazo e aviso da loja" },
];

export default function Mais({ config, admin }) {
  const [dados, setDados] = useState({ nome: "", telefone: "", setor: "" });
  const [salvo, setSalvo] = useState(false);
  const zap = linkWhatsapp(config.whatsapp, `Olá! Vim pelo site da ${config.nome_loja}.`);

  useEffect(() => {
    const c = lerCliente();
    setDados({ nome: c.nome || "", telefone: c.telefone || "", setor: c.setor || "" });
  }, []);

  function salvar(e) {
    e.preventDefault();
    salvarCliente(dados);
    setSalvo(true);
    setTimeout(() => setSalvo(false), 2500);
  }

  const campo = (k) => ({ value: dados[k], onChange: (e) => setDados({ ...dados, [k]: e.target.value }) });

  return (
    <AppShell config={config} titulo="Mais" barraTopo={{ titulo: "Mais" }}>
      {admin && (
        <section className="px-4 pt-6">
          <div className="rounded-[1.6rem] p-5" style={{ background: "var(--cacau)", color: "#fff" }}>
            <p className="fonte-marca text-2xl">Área da Margo</p>
            <p className="mt-1 opacity-80">Conectado como {admin.email}</p>
          </div>
          <ul className="cartao mt-3 divide-y overflow-hidden" style={{ borderColor: "var(--linha)" }}>
            {AREA_MARGO.map((item) => (
              <li key={item.href} style={{ borderColor: "var(--linha)" }}>
                <Link href={item.href} className="flex items-center gap-3 px-5 py-4">
                  <span className="flex-1">
                    <span className="block text-lg font-semibold">{item.titulo}</span>
                    <span className="block text-sm" style={{ color: "var(--cacau-suave)" }}>
                      {item.detalhe}
                    </span>
                  </span>
                  <IconeSeta className="h-5 w-5 shrink-0" />
                </Link>
              </li>
            ))}
            <li style={{ borderColor: "var(--linha)" }}>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/mais" })}
                className="w-full px-5 py-4 text-left text-lg"
                style={{ color: "var(--morango)" }}
              >
                Sair da conta
              </button>
            </li>
          </ul>
        </section>
      )}

      <section className="px-4 pt-6">
        <h2 className="titulo-secao px-1 text-base">Seus dados</h2>
        <form onSubmit={salvar} className="cartao mt-3 space-y-3 p-5">
          <p className="text-sm" style={{ color: "var(--cacau-suave)" }}>
            Ficam salvos neste celular e preenchem o próximo pedido.
          </p>
          <label className="block">
            <span className="mb-1 block">Nome</span>
            <input className="campo" maxLength={80} autoComplete="name" {...campo("nome")} />
          </label>
          <label className="block">
            <span className="mb-1 block">WhatsApp</span>
            <input className="campo" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} {...campo("telefone")} />
          </label>
          <label className="block">
            <span className="mb-1 block">Setor ou andar</span>
            <input className="campo" maxLength={80} {...campo("setor")} />
          </label>
          <button type="submit" className="botao-rosa w-full">
            {salvo ? "Dados salvos" : "Salvar dados"}
          </button>
        </form>
      </section>

      <section className="px-4 pt-6">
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

      {!admin && (
        <p className="px-5 pt-10 text-center">
          <Link href="/admin" className="text-sm underline" style={{ color: "var(--cacau-suave)" }}>
            Acesso da equipe
          </Link>
        </p>
      )}
    </AppShell>
  );
}
