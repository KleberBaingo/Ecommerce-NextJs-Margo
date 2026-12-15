import { adminRoute, isUuid } from "@/lib/adminApi";
import { proximaEntrega } from "@/lib/entrega";

const CODIGO = /^\d{4}$/;
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const COLUNAS = "id, codigo, cliente_nome, cliente_setor, observacao, itens, total, data_entrega";

export default adminRoute({
  // Pedidos pagos que ainda faltam entregar (sem mostrar os códigos)
  async GET(req, res, db) {
    const { data: config } = await db.from("configuracoes").select("*").eq("id", 1).single();
    const data = DATA.test(req.query.data || "") ? req.query.data : proximaEntrega(config)?.data;
    const { data: pendentes, error } = await db
      .from("pedidos")
      .select(COLUNAS)
      .eq("status", "pago")
      .lte("data_entrega", data || "9999-12-31")
      .order("data_entrega")
      .order("codigo");
    if (error) throw error;
    // Andamento da entrega do dia: quantos pedidos pagos já foram entregues
    const { data: doDia, error: erroDia } = await db
      .from("pedidos")
      .select("status")
      .eq("data_entrega", data || "")
      .in("status", ["pago", "entregue"]);
    if (erroDia) throw erroDia;
    const entregues = doDia.filter((p) => p.status === "entregue").length;
    return res.status(200).json({ data, pendentes, andamento: { entregues, total: doDia.length } });
  },

  // Procura o pedido pago pelo código que o cliente mostrou
  async POST(req, res, db) {
    const codigo = String(req.body?.codigo || "").trim();
    if (!CODIGO.test(codigo)) return res.status(400).json({ error: "O código tem 4 números." });
    const { data, error } = await db
      .from("pedidos")
      .select(COLUNAS)
      .eq("status", "pago")
      .eq("codigo_entrega", codigo)
      .order("data_entrega", { ascending: false });
    if (error) throw error;
    if (!data.length) {
      return res.status(404).json({ error: "Nenhum pedido pago com esse código. Confira os números com o cliente." });
    }
    return res.status(200).json(data);
  },

  // Conclui a entrega: só se o código bater e o pedido estiver pago
  async PUT(req, res, db) {
    const { id } = req.body || {};
    const codigo = String(req.body?.codigo || "").trim();
    if (!isUuid(id) || !CODIGO.test(codigo)) return res.status(400).json({ error: "Dados inválidos." });
    const agora = new Date().toISOString();
    const { data, error } = await db
      .from("pedidos")
      .update({ status: "entregue", entregue_em: agora, updated_at: agora })
      .eq("id", id)
      .eq("codigo_entrega", codigo)
      .eq("status", "pago")
      .select(COLUNAS);
    if (error) throw error;
    if (!data[0]) return res.status(409).json({ error: "Este pedido já foi concluído ou o código não confere." });
    return res.status(200).json(data[0]);
  },
});
