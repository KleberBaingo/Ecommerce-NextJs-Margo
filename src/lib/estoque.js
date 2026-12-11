// Estoque da semana (só no servidor: a tabela não é pública)
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { janelaEstoque, proximaEntrega } from "@/lib/entrega";

/** Quantos de cada produto ainda dá para vender numa entrega: produzido − pedido. */
export async function disponivelNaEntrega(data, db = supabaseAdmin) {
  const [{ data: estoque, error }, { data: pedidos, error: erroPed }] = await Promise.all([
    db.from("estoque_semana").select("produto_id, quantidade").eq("data_entrega", data),
    db.from("pedidos").select("itens").eq("data_entrega", data).neq("status", "cancelado"),
  ]);
  if (error) throw error;
  if (erroPed) throw erroPed;
  const vendido = {};
  for (const p of pedidos) for (const i of p.itens) vendido[i.id] = (vendido[i.id] || 0) + i.quantidade;
  const produzido = {};
  const disponivel = {};
  for (const e of estoque) {
    produzido[e.produto_id] = e.quantidade;
    disponivel[e.produto_id] = Math.max(0, e.quantidade - (vendido[e.produto_id] || 0));
  }
  return { produzido, vendido, disponivel };
}

/**
 * Situação da loja agora:
 * - "estoque": depois do prazo normal, vendendo o que sobrou para esta sexta
 * - "normal": pedidos sob encomenda para a próxima entrega
 * - "fechada": loja fechada pelo painel ou sem data
 */
export async function situacaoLoja(config) {
  if (config.loja_aberta === false) return { modo: "fechada", data: null, limite: null, disponivel: {} };
  const janela = janelaEstoque(config);
  if (janela && supabaseAdmin) {
    const { disponivel } = await disponivelNaEntrega(janela.data);
    if (Object.values(disponivel).some((q) => q > 0)) {
      return { modo: "estoque", data: janela.data, limite: config.estoque_ate || "07:00", disponivel };
    }
  }
  const normal = proximaEntrega(config);
  return normal ? { modo: "normal", data: normal.data, limite: null, disponivel: {} } : { modo: "fechada", data: null, limite: null, disponivel: {} };
}
