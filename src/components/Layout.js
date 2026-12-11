import Head from "next/head";
import Link from "next/link";
import { useState } from "react";
import { useSession, signIn, signOut } from "next-auth/react";
import { useRouter } from "next/router";
import Nav, { NavCelular } from "./Nav";

export default function Layout({ children }) {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return <div className="admin min-h-screen bg-[#faf7f7]" aria-busy="true" />;
  }
  if (!session) return <TelaLogin />;
  // Cliente logado tentando abrir o painel
  if (!session.user?.isAdmin) return <TelaLogin contaSemAcesso={session.user?.email} />;

  return (
    <div className="admin min-h-screen bg-[#faf7f7] text-[#4a2a1f]">
      <Head>
        <title>Painel | Margo</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      </Head>

      {/* Topo do celular */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#efe6e6] bg-white/95 px-4 backdrop-blur md:hidden">
        <Link href="/admin" className="loja-marca text-2xl leading-none text-[#b4234f]">
          Margo
        </Link>
        <Link href="/" className="rounded-full bg-[#f9e3e6] px-3 py-1.5 text-sm font-semibold">
          Ver loja
        </Link>
      </header>

      <div className="mx-auto flex max-w-[1400px] gap-6 p-3 pb-28 md:p-4">
        <Nav />
        <main className="min-w-0 flex-1 rounded-3xl bg-white p-4 shadow-[0_6px_18px_-8px_rgba(74,42,31,.18)] md:p-8">
          {children}
        </main>
      </div>
      <NavCelular />
    </div>
  );
}

function IconeGoogle() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function TelaLogin({ contaSemAcesso }) {
  const { query } = useRouter();
  const [entrando, setEntrando] = useState(false);
  const negado = query.error === "AccessDenied" || !!contaSemAcesso;
  const falhou = query.error && !negado;

  return (
    <div className="admin min-h-screen bg-[#faf7f7] text-[#4a2a1f] lg:grid lg:grid-cols-[1.1fr_1fr]">
      <Head>
        <title>Entrar | Painel da Margo</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#4a2a1f" />
      </Head>

      {/* Lado da marca */}
      <section className="relative overflow-hidden rounded-b-[2.5rem] bg-[#4a2a1f] px-8 pb-14 pt-14 text-[#f8d4d9] lg:flex lg:flex-col lg:justify-between lg:rounded-none lg:p-14">
        {/* bolo visto de cima: anéis de cobertura */}
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-40 h-[28rem] w-[28rem] rounded-full border-[3.5rem] border-[#5a3125] lg:-bottom-56 lg:-right-56 lg:h-[44rem] lg:w-[44rem] lg:border-[5rem]">
          <div className="absolute inset-10 rounded-full border-[2rem] border-[#6e3a2c] lg:inset-16 lg:border-[3rem]" />
        </div>

        <div className="relative">
          <p className="loja-marca text-7xl leading-none lg:text-[7rem] xl:text-[8.5rem]">Margo</p>
          <p className="mt-4 max-w-sm text-lg text-[#f1d5d4] lg:text-xl">
            Painel da loja: pedidos, entregas e cardápio da semana em um só lugar.
          </p>
        </div>
        <p className="relative mt-10 hidden text-sm text-[#cf8a80] lg:block">Feito à mão, pedido a pedido.</p>
      </section>

      {/* Lado do login */}
      <section className="flex items-start justify-center px-5 py-10 lg:items-center lg:py-0">
        <div className="w-full max-w-sm">
          <h1 className="!mb-0 !text-3xl md:!text-4xl">Entrar no painel</h1>
          <p className="mt-2 text-[1.05rem] text-[#85695e]">Use a conta Google cadastrada como administradora da loja.</p>

          {negado && (
            <p role="alert" className="mt-6 rounded-2xl bg-[#f9e3e6] px-4 py-3">
              <strong>{contaSemAcesso ? `${contaSemAcesso} não tem acesso ao painel.` : "Essa conta não tem acesso."}</strong>{" "}
              Entre com um e-mail de administrador ou peça para ser adicionado.
            </p>
          )}
          {falhou && (
            <p role="alert" className="mt-6 rounded-2xl bg-[#f9e3e6] px-4 py-3">
              Não foi possível entrar agora. Tente de novo em alguns segundos.
            </p>
          )}

          <button
            type="button"
            onClick={async () => {
              setEntrando(true);
              // Se já estiver logado com uma conta de cliente, sai antes de trocar de conta
              if (contaSemAcesso) await signOut({ redirect: false });
              signIn("google", { callbackUrl: "/admin" }, { prompt: "select_account" });
            }}
            disabled={entrando}
            className="mt-8 flex w-full items-center justify-center gap-3 rounded-2xl border-[1.5px] border-[#efe6e6] bg-white px-5 py-4 text-lg font-semibold shadow-sm transition hover:border-[#e4b3ae] disabled:opacity-60"
          >
            <IconeGoogle />
            {entrando ? "Abrindo o Google..." : contaSemAcesso ? "Entrar com outra conta" : "Entrar com Google"}
          </button>

          <Link href="/" className="mt-8 block text-center text-[#85695e] underline-offset-4 hover:underline">
            Voltar para a loja
          </Link>
        </div>
      </section>
    </div>
  );
}
