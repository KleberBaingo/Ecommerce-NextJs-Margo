import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useCarrinho } from "./Carrinho";
import { IconeCasa, IconeConversa, IconeMais, IconePedidos, IconeSacola, IconeVoltar } from "./Icones";
import { linkWhatsapp } from "@/lib/whatsapp";

// Estrutura de "app" da loja: barra superior opcional, barra de abas embaixo e botão da sacola
export default function AppShell({
  config,
  titulo,
  children,
  barraTopo, // { titulo, voltar: href, acao: <elemento> }
  abas = true,
  sacolaFlutuante = true,
  rodape, // conteúdo fixo acima da barra de abas (ex.: resumo da sacola)
}) {
  const nome = config?.nome_loja || "Margo Bolos";
  const { pathname } = useRouter();
  const { quantidade, carregado } = useCarrinho();
  const zap = linkWhatsapp(config?.whatsapp, `Olá! Vim pelo site da ${nome}.`);
  const mostrarSacola = sacolaFlutuante && carregado && quantidade > 0;

  return (
    <div className="loja min-h-screen">
      <Head>
        <title>{titulo ? `${titulo} | ${nome}` : nome}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#f9e3e6" />
      </Head>

      {/* Cabeçalho do computador: menu em cima */}
      <header className="sticky top-0 z-30 hidden bg-white/95 backdrop-blur md:block" style={{ borderBottom: "1px solid var(--linha)" }}>
        <div className="mx-auto flex h-20 max-w-6xl items-center gap-4 px-6 lg:gap-8">
          <Link href="/" className="fonte-marca shrink-0 whitespace-nowrap text-3xl leading-none" style={{ color: "var(--morango)" }}>
            {nome}
          </Link>
          <nav className="flex flex-1 items-center gap-1" aria-label="Menu">
            <LinkTopo href="/" ativo={pathname === "/"}>Cardápio</LinkTopo>
            <LinkTopo href="/pedidos" ativo={pathname.startsWith("/pedido")}>Pedidos</LinkTopo>
            <LinkTopo href="/mais" ativo={pathname === "/mais"}>Minha conta</LinkTopo>
            {zap && (
              <a href={zap} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap rounded-full px-3 py-2 text-[1.05rem] lg:px-4" style={{ color: "var(--cacau-suave)" }}>
                Contato
              </a>
            )}
          </nav>
          <Link
            href="/carrinho"
            className="relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-5 py-3 font-semibold text-white"
            style={{ background: "var(--cacau)" }}
          >
            <IconeSacola className="h-5 w-5" />
            Sacola
            {carregado && quantidade > 0 && (
              <span className="grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs" style={{ background: "var(--rosa-forte)" }}>
                {quantidade}
              </span>
            )}
          </Link>
        </div>
      </header>

      {barraTopo && (
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur md:static md:bg-transparent md:backdrop-blur-none" style={{ borderBottom: "1px solid var(--linha)" }}>
          <div className="mx-auto grid h-16 max-w-xl grid-cols-[3rem_1fr_auto] items-center px-3 md:max-w-6xl md:px-6">
            {barraTopo.voltar ? (
              <Link
                href={barraTopo.voltar}
                className="grid h-11 w-11 place-items-center rounded-full"
                style={{ background: "var(--fundo)" }}
                aria-label="Voltar"
              >
                <IconeVoltar className="h-6 w-6" />
              </Link>
            ) : (
              <span />
            )}
            <h1 className="text-center text-xl font-semibold">{barraTopo.titulo}</h1>
            <div className="min-w-[3rem] text-right">{barraTopo.acao}</div>
          </div>
        </header>
      )}

      <main
        className={`mx-auto max-w-xl md:max-w-6xl md:px-2 ${
          // Sacola: resumo ao lado só em tela grande; no tablet e no celular fica fixo embaixo
          rodape ? "pb-72 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-8 lg:pb-16" : `${abas ? "pb-28" : "pb-10"} md:pb-16`
        }`}
      >
        {rodape ? <div className="min-w-0">{children}</div> : children}
        {rodape && (
          <aside className="cartao sticky top-28 mt-6 hidden p-6 lg:block">{rodape}</aside>
        )}
      </main>

      {mostrarSacola && (
        <Link
          href="/carrinho"
          className="fixed z-30 grid h-16 w-16 place-items-center rounded-full text-white shadow-lg md:hidden"
          style={{ background: "var(--rosa-forte)", right: "max(1rem, calc(50% - 18rem + 1rem))", bottom: abas ? "6.25rem" : "1.5rem" }}
          aria-label={`Abrir sacola, ${quantidade} ${quantidade === 1 ? "item" : "itens"}`}
        >
          <IconeSacola className="h-8 w-8" />
          <span
            className="absolute left-1.5 top-2 grid h-6 min-w-6 place-items-center rounded-full px-1 text-xs font-bold"
            style={{ background: "var(--cacau)" }}
          >
            {quantidade}
          </span>
        </Link>
      )}

      {rodape && (
        <div
          className="fixed inset-x-0 z-20 bg-white lg:hidden"
          style={{ bottom: abas ? "4.75rem" : 0, boxShadow: "0 -8px 24px -12px rgba(74,42,31,.25)" }}
        >
          <div className="mx-auto max-w-xl px-5 pb-4 pt-4">{rodape}</div>
        </div>
      )}

      {abas && (
        <nav
          className="fixed inset-x-0 bottom-0 z-20 bg-white md:hidden"
          style={{ borderTop: "1px solid var(--linha)", paddingBottom: "env(safe-area-inset-bottom)" }}
          aria-label="Navegação"
        >
          <div className={`mx-auto grid h-[4.75rem] max-w-xl ${zap ? "grid-cols-4" : "grid-cols-3"}`}>
            <Aba href="/" ativo={pathname === "/"} rotulo="Início" Icone={IconeCasa} />
            <Aba href="/pedidos" ativo={pathname.startsWith("/pedido")} rotulo="Pedidos" Icone={IconePedidos} />
            {zap && (
              <a href={zap} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center justify-center gap-1 text-[0.95rem]" style={{ color: "var(--cacau-suave)" }}>
                <IconeConversa className="h-7 w-7" />
                Contato
              </a>
            )}
            <Aba href="/mais" ativo={pathname === "/mais"} rotulo="Perfil" Icone={IconeMais} />
          </div>
        </nav>
      )}
    </div>
  );
}

function Aba({ href, ativo, rotulo, Icone }) {
  return (
    <Link
      href={href}
      aria-current={ativo ? "page" : undefined}
      className="flex flex-col items-center justify-center gap-1 text-[0.95rem]"
      style={{ color: ativo ? "var(--cacau)" : "var(--cacau-suave)", fontWeight: ativo ? 600 : 400 }}
    >
      <Icone className="h-7 w-7" cheio={ativo} />
      {rotulo}
    </Link>
  );
}

function LinkTopo({ href, ativo, children }) {
  return (
    <Link
      href={href}
      aria-current={ativo ? "page" : undefined}
      className="whitespace-nowrap rounded-full px-3 py-2 text-[1.05rem] lg:px-4"
      style={ativo ? { background: "var(--topo)", color: "var(--cacau)", fontWeight: 600 } : { color: "var(--cacau-suave)" }}
    >
      {children}
    </Link>
  );
}
