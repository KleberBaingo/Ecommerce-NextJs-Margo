import { adminRoute, isUuid } from "@/lib/adminApi";

function productFields(body) {
  const price = body.price === "" || body.price == null ? null : Number(body.price);
  if (price !== null && (!Number.isFinite(price) || price < 0)) {
    throw new Error("Preço inválido.");
  }
  const custo = body.custo === "" || body.custo == null ? null : Number(body.custo);
  if (custo !== null && (!Number.isFinite(custo) || custo < 0)) {
    throw new Error("Custo inválido.");
  }
  if (!body.name || !String(body.name).trim()) throw new Error("O produto precisa de um nome.");
  return {
    name: String(body.name).trim(),
    description: body.description || "",
    price,
    custo,
    product_images: Array.isArray(body.product_images) ? body.product_images : [],
    category: body.category || null,
    // "No cardápio": só muda quando o formulário manda
    ...(typeof body.ativo === "boolean" ? { ativo: body.ativo } : {}),
  };
}

export default adminRoute({
  // Cria produto (o id vem do formulário, para casar com a pasta das fotos)
  async POST(req, res, db) {
    const { id } = req.body;
    if (!isUuid(id)) return res.status(400).json({ error: "id inválido." });
    const { error } = await db.from("produtos").insert({ id, ...productFields(req.body) });
    if (error) throw error;
    return res.status(201).json({ id });
  },

  async PUT(req, res, db) {
    const { id } = req.body;
    if (!isUuid(id)) return res.status(400).json({ error: "id inválido." });
    const { error } = await db.from("produtos").update(productFields(req.body)).eq("id", id);
    if (error) throw error;
    return res.status(200).json({ id });
  },

  // Tira ou põe o bolo no cardápio, sem mexer no resto
  async PATCH(req, res, db) {
    const { id, ativo } = req.body || {};
    if (!isUuid(id) || typeof ativo !== "boolean") return res.status(400).json({ error: "Dados inválidos." });
    const { error } = await db.from("produtos").update({ ativo }).eq("id", id);
    if (error) throw error;
    return res.status(200).json({ id, ativo });
  },

  // Apaga o produto e as fotos dele
  async DELETE(req, res, db) {
    const { id } = req.query;
    if (!isUuid(id)) return res.status(400).json({ error: "id inválido." });
    const { error } = await db.from("produtos").delete().eq("id", id);
    if (error) throw error;
    const { data: files } = await db.storage.from("imagens").list(id);
    if (files?.length) {
      await db.storage.from("imagens").remove(files.map((f) => `${id}/${f.name}`));
    }
    return res.status(200).json({ id });
  },
});
