import { adminRoute, isUuid } from "@/lib/adminApi";
import { disponivelNaEntrega, entregaAtual, estadoLoja, expirarPedidos } from "@/lib/estoque";

const DATA = /^\d{4}-\d{2}-\d{2}$/;

async function dataAlvo(req, db) {
  if (DATA.test(req.query.data || req.body?.data || "")) return req.query.data || req.body.data;
  const { data: config } = await db.from("configuracoes").select("*").eq("id", 1).single();
  // A entrega para a qual a loja está aberta (ou a próxima, para já deixar o estoque pronto)
  return entregaAtual(config);
}

export default adminRoute({
  // Produtos com o que foi produzido, o que já foi pedido e o que sobra, para uma entrega
  async GET(req, res, db) {
    const data = await dataAlvo(req, db);
    const [{ data: produtos, error }, { data: config }, { data: categorias }] = await Promise.all([
      db.from("produtos").select("id, name, price, category, product_images, ativo").order("name"),
      db.from("configuracoes").select("*").eq("id", 1).single(),
      db.from("categorias").select("id, name").order("name"),
    ]);
    if (error) throw error;
    await expirarPedidos(db);
    const { produzido, vendido, reservado, disponivel } = await disponivelNaEntrega(data, { db });
    return res.status(200).json({
      data,
      config,
      estado: estadoLoja(config),
      categorias: categorias || [],
      produtos: produtos
        .filter((p) => p.price != null && p.ativo !== false)
        .map((p) => ({
          id: p.id,
          nome: p.name,
          foto: p.product_images?.[0] || null,
          categoria: p.category || null,
          produzido: produzido[p.id] ?? null,
          pedido: vendido[p.id] || 0,
          reservado: reservado[p.id] || 0,
          disponivel: disponivel[p.id] ?? null,
        })),
    });
  },

  // Salva as quantidades produzidas (vazio = remove do estoque)
  async PUT(req, res, db) {
    const data = await dataAlvo(req, db);
    const itens = Array.isArray(req.body?.itens) ? req.body.itens : [];
    const salvar = [];
    const remover = [];
    for (const i of itens) {
      if (!isUuid(i?.id)) continue;
      if (i.quantidade === "" || i.quantidade == null) remover.push(i.id);
      else {
        const q = Math.floor(Number(i.quantidade));
        if (!(q >= 0) || q > 999) return res.status(400).json({ error: "Quantidade inválida." });
        salvar.push({ data_entrega: data, produto_id: i.id, quantidade: q, updated_at: new Date().toISOString() });
      }
    }
    if (salvar.length) {
      const { error } = await db.from("estoque_semana").upsert(salvar);
      if (error) throw error;
    }
    if (remover.length) {
      const { error } = await db.from("estoque_semana").delete().eq("data_entrega", data).in("produto_id", remover);
      if (error) throw error;
    }
    return res.status(200).json({ ok: true, data });
  },
});
