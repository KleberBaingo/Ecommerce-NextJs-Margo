import { useState } from "react";
import { useRouter } from "next/router";
import { supabase } from "@/lib/supabase";
import { useCarrinho } from "./Carrinho";

// Coloca na sacola os mesmos bolos de um pedido anterior, com o preço de hoje
export default function PedirDeNovo({ itens, className = "" }) {
  const carrinho = useCarrinho();
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function repetir() {
    setOcupado(true);
    setMsg("");
    const { data, error } = await supabase
      .from("produtos")
      .select("*")
      .in("id", itens.map((i) => i.id));
    if (error) {
      setMsg("Não foi possível carregar o cardápio. Tente de novo.");
      setOcupado(false);
      return;
    }
    const atuais = Object.fromEntries((data || []).filter((p) => p.price != null && p.ativo !== false).map((p) => [p.id, p]));
    const fora = itens.filter((i) => !atuais[i.id]).map((i) => i.nome);
    for (const i of itens) if (atuais[i.id]) carrinho.adicionar(atuais[i.id], i.quantidade);
    if (fora.length && fora.length === itens.length) {
      setMsg("Nenhum desses bolos está no cardápio agora.");
      setOcupado(false);
      return;
    }
    router.push(fora.length ? `/carrinho?fora=${encodeURIComponent(fora.join(", "))}` : "/carrinho");
  }

  return (
    <div className={className}>
      <button type="button" className="botao-rosa w-full" disabled={ocupado} onClick={repetir}>
        {ocupado ? "Colocando na sacola..." : "Pedir de novo"}
      </button>
      {msg && <p className="mt-2 text-center" style={{ color: "var(--morango)" }}>{msg}</p>}
    </div>
  );
}
