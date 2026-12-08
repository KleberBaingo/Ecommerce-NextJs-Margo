import { adminRoute, isUuid } from "@/lib/adminApi";
import { proximaEntrega } from "@/lib/entrega";

const STATUS = ["aguardando_pagamento", "pagamento_informado", "pago", "entregue", "cancelado"];
const DATA = /^\d{4}-\d{2}-\d{2}$/;

export default adminRoute({
  // Lista os pedidos de uma data de entrega (padrão: a próxima) e as datas que têm pedidos
  async GET(req, res, db) {
    const { data: config } = await db.from("configuracoes").select("*").eq("id", 1).single();
    const proxima = proximaEntrega(config)?.data || null;

    const { data: linhas, error: erroDatas } = await db
      .from("pedidos")
      .select("data_entrega")
      .order("data_entrega", { ascending: false })
      .limit(1000);
    if (erroDatas) throw erroDatas;
    const datas = [...new Set([...(proxima ? [proxima] : []), ...linhas.map((l) => l.data_entrega)])].sort().reverse();

    const data = DATA.test(req.query.data || "") ? req.query.data : proxima || datas[0] || null;
    let pedidos = [];
    if (data) {
      const { data: rows, error } = await db
        .from("pedidos")
        .select("*")
        .eq("data_entrega", data)
        .order("codigo", { ascending: true });
      if (error) throw error;
      pedidos = rows;
    }
    return res.status(200).json({ data, proxima, datas, pedidos });
  },

  // Muda o status de um pedido
  async PUT(req, res, db) {
    const { id, status } = req.body || {};
    if (!isUuid(id) || !STATUS.includes(status)) {
      return res.status(400).json({ error: "Dados inválidos." });
    }
    const { data, error } = await db
      .from("pedidos")
      .update({
        status,
        updated_at: new Date().toISOString(),
        ...(status === "cancelado"
          ? { cancelado_em: new Date().toISOString(), cancelado_por: "loja" }
          : { cancelado_em: null, cancelado_por: null }),
      })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw error;
    return res.status(200).json(data);
  },
});
