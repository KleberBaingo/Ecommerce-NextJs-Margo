import { useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/router";
import { assinaturaDasProps } from "@/lib/situacaoAtual";

const INTERVALO = 60 * 1000;

/**
 * Mantém a página igual à situação real da loja. Confere ao abrir, ao voltar
 * para o app ou aba e a cada minuto; se mudou (a loja abriu ou fechou, o estoque
 * mudou, a loja fechou), recarrega os dados da página sem perder a rolagem.
 * Devolve uma função para forçar a atualização (ex.: depois de um erro de estoque).
 */
export function useSituacaoAtual({ entrega, estoque, previa }) {
  const router = useRouter();
  const atual = useRef(assinaturaDasProps({ entrega, estoque, previa }));
  atual.current = assinaturaDasProps({ entrega, estoque, previa });
  const ocupado = useRef(false);

  const recarregar = useCallback(
    () => router.replace(router.asPath, undefined, { scroll: false }),
    [router]
  );

  const conferir = useCallback(async () => {
    if (ocupado.current || document.visibilityState === "hidden") return;
    ocupado.current = true;
    try {
      const res = await fetch("/api/loja/situacao", { cache: "no-store" });
      if (!res.ok) return;
      const { assinatura } = await res.json();
      if (assinatura && assinatura !== atual.current) await recarregar();
    } catch {
      // sem internet: tenta de novo na próxima vez
    } finally {
      ocupado.current = false;
    }
  }, [recarregar]);

  useEffect(() => {
    conferir();
    const timer = setInterval(conferir, INTERVALO);
    const aoVoltar = () => document.visibilityState === "visible" && conferir();
    // Safari guarda a página inteira ao voltar (bfcache): confere ao reaparecer
    const aoMostrar = (e) => e.persisted && conferir();
    document.addEventListener("visibilitychange", aoVoltar);
    window.addEventListener("focus", aoVoltar);
    window.addEventListener("pageshow", aoMostrar);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener("focus", aoVoltar);
      window.removeEventListener("pageshow", aoMostrar);
    };
  }, [conferir]);

  return recarregar;
}
