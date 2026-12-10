import "@fontsource/shrikhand/400.css";
import "@fontsource-variable/figtree";
import "@/styles/globals.css";
import { useRouter } from "next/router";
import { SessionProvider } from "next-auth/react";
import { CarrinhoProvider } from "@/components/loja/Carrinho";

export default function App({ Component, pageProps: { session, ...pageProps } }) {
  const { pathname } = useRouter();

  // Painel e loja usam a mesma sessão (login com Google)
  return (
    <SessionProvider session={session} refetchOnWindowFocus={false}>
      {pathname.startsWith("/admin") ? (
        <Component {...pageProps} />
      ) : (
        <CarrinhoProvider>
          <Component {...pageProps} />
        </CarrinhoProvider>
      )}
    </SessionProvider>
  );
}
