import { adminRoute, isUuid } from "@/lib/adminApi";
import { MINUTOS_PAGAR, entregaAtual, expirarPedidos } from "@/lib/estoque";
import { hojeEmBrasilia } from "@/lib/entrega";
import { garantirCodigoEntrega } from "@/lib/codigoEntrega";

// O código de entrega não vai para a lista do painel: quem entrega precisa recebê-lo do cliente
const COLUNAS =
  "id, codigo, cliente_nome, cliente_telefone, cliente_setor, observacao, itens, total, status, data_entrega, created_at, updated_at, pagamento_informado_em, pago_em, entregue_em, cancelado_em, cancelado_por, pagar_ate, nao_pago_em";

// "nao_pago" só acontece sozinho (prazo do Pix vencido); a loja não escolhe esse status
const STATUS = ["aguardando_pagamento", "pagamento_informado", "pago", "entregue", "cancelado"];
const DATA = /^\d{4}-\d{2}-\d{2}$/;

export default adminRoute({
  // Lista os pedidos de uma data de entrega e as datas que têm pedidos. Padrão: a entrega mais
  // próxima (hoje ou depois) com pedido em aberto; sem nenhum, a entrega que está à venda.
  // Assim, na sexta depois do prazo, o painel continua nos pedidos que vão ser entregues no dia.
  async GET(req, res, db) {
    await expirarPedidos(db);
    const { data: config } = await db.from("configuracoes").select("*").eq("id", 1).single();
    const proxima = entregaAtual(config);

    const { data: linhas, error: erroDatas } = await db
      .from("pedidos")
      .select("data_entrega")
      .order("data_entrega", { ascending: false })
      .limit(1000);
    if (erroDatas) throw erroDatas;
    const datas = [...new Set([...(proxima ? [proxima] : []), ...linhas.map((l) => l.data_entrega)])].sort().reverse();

    const { data: abertos, error: erroAbertos } = await db
      .from("pedidos")
      .select("data_entrega")
      .in("status", ["aguardando_pagamento", "pagamento_informado", "pago"])
      .gte("data_entrega", hojeEmBrasilia())
      .order("data_entrega", { ascending: true })
      .limit(1);
    if (erroAbertos) throw erroAbertos;

    const data = DATA.test(req.query.data || "") ? req.query.data : abertos[0]?.data_entrega || proxima || datas[0] || null;
    let pedidos = [];
    if (data) {
      const { data: rows, error } = await db
        .from("pedidos")
        .select(COLUNAS)
        .eq("data_entrega", data)
        .order("codigo", { ascending: true });
      if (error) throw error;
      pedidos = rows;
    }
    return res.status(200).json({ data, proxima, datas, pedidos, loja: config?.nome_loja || "Margo Bolos" });
  },

  // Muda o status de um pedido
  async PUT(req, res, db) {
    const { id, status } = req.body || {};
    if (!isUuid(id) || !STATUS.includes(status)) {
      return res.status(400).json({ error: "Dados inválidos." });
    }
    const agora = new Date().toISOString();
    const campos = { status, updated_at: agora };
    if (status === "cancelado") Object.assign(campos, { cancelado_em: agora, cancelado_por: "loja" });
    else Object.assign(campos, { cancelado_em: null, cancelado_por: null });
    if (status === "pago") campos.pago_em = agora;
    // Voltou a aguardar o Pix (desfazer): ganha um prazo novo de 30 minutos
    if (status === "aguardando_pagamento") Object.assign(campos, { pagar_ate: new Date(Date.now() + MINUTOS_PAGAR * 60000).toISOString(), nao_pago_em: null });
    if (status === "entregue") campos.entregue_em = agora;

    const { data: atual, error: erroAtual } = await db
      .from("pedidos")
      .update(campos)
      .eq("id", id)
      .select("id, codigo_entrega")
      .single();
    if (erroAtual) throw erroAtual;

    // Pagamento confirmado: o cliente passa a ver o código de entrega
    if (status === "pago") await garantirCodigoEntrega(db, atual);

    const { data, error } = await db.from("pedidos").select(COLUNAS).eq("id", id).single();
    if (error) throw error;
    return res.status(200).json(data);
  },
});
