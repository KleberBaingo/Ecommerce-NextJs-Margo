// Histórico de pedidos do cliente logado.
// POST { ids } liga à conta os pedidos que foram feitos neste celular antes do login.
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { clienteDaSessao } from "@/lib/clientes";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  try {
    const cliente = await clienteDaSessao(req, res);
    if (!cliente) return res.status(401).json({ error: "Entre com sua conta Google." });

    if (req.method === "POST") {
      const ids = (Array.isArray(req.body?.ids) ? req.body.ids : []).filter((id) => UUID.test(id)).slice(0, 30);
      if (ids.length) {
        const { error } = await supabaseAdmin
          .from("pedidos")
          .update({ cliente_id: cliente.id })
          .in("id", ids)
          .is("cliente_id", null);
        if (error) throw error;
      }
    } else if (req.method !== "GET") {
      res.setHeader("Allow", "GET, POST");
      return res.status(405).json({ error: "Método não permitido." });
    }

    const { data, error } = await supabaseAdmin
      .from("pedidos")
      .select("id, codigo, status, total, data_entrega, created_at, itens, codigo_entrega")
      .eq("cliente_id", cliente.id)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return res.status(200).json(
      data.map((p) => ({
        ...p,
        quantidade: p.itens.reduce((s, i) => s + i.quantidade, 0),
        itens: undefined,
        codigo_entrega: p.status === "pago" ? p.codigo_entrega : null,
      }))
    );
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Não foi possível carregar seus pedidos." });
  }
}
