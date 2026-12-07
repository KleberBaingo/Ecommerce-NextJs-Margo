import Head from "next/head";
import Link from "next/link";
import { useCarrinho } from "./Carrinho";

export default function LojaLayout({ config, titulo, children, esconderCarrinho }) {
  const { quantidade, carregado } = useCarrinho();
  const nome = config?.nome_loja || "Margo Bolos";

  return (
    <div className="loja min-h-screen">
      <Head>
        <title>{titulo ? `${titulo} | ${nome}` : nome}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#fff6f8" />
      </Head>

      <header className="mx-auto flex max-w-2xl items-center justify-between px-5 pt-5">
        <Link href="/" className="fonte-marca text-2xl leading-none" style={{ color: "var(--morango)" }}>
          {nome}
        </Link>
        {!esconderCarrinho && (
          <Link
            href="/carrinho"
            className="relative inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold"
            style={{ background: "#fff", border: "1.5px solid var(--glace)" }}
            aria-label={`Seu pedido, ${quantidade} ${quantidade === 1 ? "item" : "itens"}`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M5 8h14l-1.2 11.2a1.5 1.5 0 0 1-1.5 1.3H7.7a1.5 1.5 0 0 1-1.5-1.3L5 8Z" strokeLinejoin="round" />
              <path d="M9 8V6.5a3 3 0 0 1 6 0V8" strokeLinecap="round" />
            </svg>
            Pedido
            {carregado && quantidade > 0 && (
              <span
                className="grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs text-white"
                style={{ background: "var(--morango)" }}
              >
                {quantidade}
              </span>
            )}
          </Link>
        )}
      </header>

      <main className="mx-auto max-w-2xl px-5 pb-32">{children}</main>

      <footer className="mx-auto max-w-2xl px-5 pb-10 text-sm" style={{ color: "var(--cacau-suave)" }}>
        Feito à mão pela {nome}.
      </footer>
    </div>
  );
}
