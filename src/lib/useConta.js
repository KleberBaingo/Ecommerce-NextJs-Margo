import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { lerPedidos } from "@/lib/clienteLocal";

/**
 * Conta do cliente logado com Google.
 * Ao carregar, liga à conta os pedidos feitos neste celular antes do login.
 */
export function useConta({ comPedidos = false } = {}) {
  const { data: session, status } = useSession();
  const logado = status === "authenticated" && !!session?.user?.email;
  const [conta, setConta] = useState(null);
  const [pedidos, setPedidos] = useState(null);

  useEffect(() => {
    if (!logado) return;
    fetch("/api/conta")
      .then((r) => (r.ok ? r.json() : null))
      .then(setConta)
      .catch(() => setConta(null));
    if (comPedidos) {
      fetch("/api/conta/pedidos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: lerPedidos() }),
      })
        .then((r) => (r.ok ? r.json() : []))
        .then(setPedidos)
        .catch(() => setPedidos([]));
    }
  }, [logado, comPedidos]);

  const salvar = useCallback(async (dados) => {
    const r = await fetch("/api/conta", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
    });
    const json = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(json.error || "Não foi possível salvar.");
    setConta(json);
    return json;
  }, []);

  return {
    carregando: status === "loading" || (logado && !conta),
    logado,
    usuario: session?.user || null,
    conta,
    pedidos,
    salvar,
  };
}
