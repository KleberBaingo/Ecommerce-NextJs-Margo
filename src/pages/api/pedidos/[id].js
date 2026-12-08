// Ações do cliente no próprio pedido. O id (UUID) só é conhecido por quem fez o pedido.
import { supabaseAdmin } from "@/lib/supabaseAdmin";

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
    // Só muda se o pedido ainda estiver aguardando pagamento (evita cancelar algo já pago)
    const { data, error } = await supabaseAdmin
      .from("pedidos")
      .update({ ...acao(), updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("status", "aguardando_pagamento")
      .select("id, status")
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      return res.status(409).json({
        error: "Este pedido não pode mais ser alterado por aqui. Fale com a loja pelo WhatsApp.",
      });
    }
    return res.status(200).json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Não foi possível atualizar o pedido. Tente de novo." });
  }
}
