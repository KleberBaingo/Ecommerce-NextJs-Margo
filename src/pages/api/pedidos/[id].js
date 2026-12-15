// Ações do cliente no próprio pedido. O id (UUID) só é conhecido por quem fez o pedido.
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { notificarAdmins } from "@/lib/notificacoes";
import { formatarPreco } from "@/lib/entrega";
import { expirarPedidos } from "@/lib/estoque";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ACOES = {
  // "Já paguei": a loja ainda confere o Pix antes de marcar como pago
  informar_pagamento: () => ({ status: "pagamento_informado", pagamento_informado_em: new Date().toISOString() }),
  // Cancelar só enquanto o pagamento não foi feito nem informado
  cancelar: () => ({ status: "cancelado", cancelado_em: new Date().toISOString(), cancelado_por: "cliente" }),
};

export default async function handler(req, res) {
  if (req.method !== "PATCH") {
    res.setHeader("Allow", "PATCH");
    return res.status(405).json({ error: "Método não permitido." });
  }
  if (!supabaseAdmin) return res.status(500).json({ error: "Servidor sem configuração do banco." });

  const { id } = req.query;
  const acao = ACOES[req.body?.acao];
  if (!UUID.test(id) || !acao) return res.status(400).json({ error: "Pedido ou ação inválida." });

  try {
    // Pedido com o prazo do Pix vencido vira "não pago" antes de qualquer ação
    await expirarPedidos();
    // Só muda se o pedido ainda estiver aguardando pagamento (evita cancelar algo já pago)
    const { data, error } = await supabaseAdmin
      .from("pedidos")
      .update({ ...acao(), updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("status", "aguardando_pagamento")
      .select("id, status, codigo, cliente_nome, total");
    if (error) throw error;
    if (!data[0]) {
      const { data: atual } = await supabaseAdmin.from("pedidos").select("status").eq("id", id).limit(1);
      if (atual?.[0]?.status === "nao_pago") {
        return res.status(409).json({
          error: "O prazo de 30 minutos para pagar acabou e os bolos voltaram para o estoque. Se você já pagou, fale com a loja pelo WhatsApp.",
        });
      }
      return res.status(409).json({
        error: "Este pedido não pode mais ser alterado por aqui. Fale com a loja pelo WhatsApp.",
      });
    }
    const p = data[0];
    await notificarAdmins(
      p.status === "pagamento_informado"
        ? { titulo: `Pix informado: pedido #${p.codigo}`, corpo: `${p.cliente_nome} diz que pagou ${formatarPreco(p.total)}. Confira e confirme.`, url: "/admin/orders" }
        : { titulo: `Pedido #${p.codigo} cancelado`, corpo: `${p.cliente_nome} cancelou o pedido de ${formatarPreco(p.total)}.`, url: "/admin/orders" }
    );
    return res.status(200).json({ id: p.id, status: p.status });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Não foi possível atualizar o pedido. Tente de novo." });
  }
}
