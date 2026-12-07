import "@fontsource/shrikhand/400.css";
import "@fontsource-variable/figtree";
import "@/styles/globals.css";
import { useRouter } from "next/router";
import { SessionProvider } from "next-auth/react";
import { CarrinhoProvider } from "@/components/loja/Carrinho";

export default function App({ Component, pageProps: { session, ...pageProps } }) {
  const { pathname } = useRouter();

  // O login só é usado no painel; a loja não precisa consultar a sessão
  if (pathname.startsWith("/admin")) {
    return (
      <SessionProvider session={session}>
        <Component {...pageProps} />
      </SessionProvider>
    );
  }

  return (
    <CarrinhoProvider>
      <Component {...pageProps} />
    </CarrinhoProvider>
  );
}
