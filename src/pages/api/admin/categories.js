import { adminRoute, isUuid } from "@/lib/adminApi";

function nomeDaCategoria(body) {
  const name = String(body.name || "").trim();
  if (!name) throw new Error("A categoria precisa de um nome.");
  if (name.length > 60) throw new Error("Use um nome com até 60 letras.");
  return name;
}

export default adminRoute({
  async POST(req, res, db) {
    const { data, error } = await db
      .from("categorias")
      .insert({ name: nomeDaCategoria(req.body) })
      .select("id")
      .single();
    if (error) throw error;
    return res.status(201).json(data);
  },

  async PUT(req, res, db) {
    const { id } = req.body;
    if (!isUuid(id)) return res.status(400).json({ error: "id inválido." });
    const { error } = await db.from("categorias").update({ name: nomeDaCategoria(req.body) }).eq("id", id);
    if (error) throw error;
    return res.status(200).json({ id });
  },

  async DELETE(req, res, db) {
    const { id } = req.query;
    if (!isUuid(id)) return res.status(400).json({ error: "id inválido." });
    // Categoria com bolos não pode ser apagada: os bolos sumiriam da seção certa do cardápio
    const { count, error: erroContagem } = await db
      .from("produtos")
      .select("id", { count: "exact", head: true })
      .eq("category", id);
    if (erroContagem) throw erroContagem;
    if (count > 0) {
      return res.status(409).json({
        error: `Esta categoria tem ${count} ${count === 1 ? "bolo" : "bolos"}. Mude os bolos de categoria antes de excluir.`,
      });
    }
    const { error } = await db.from("categorias").delete().eq("id", id);
    if (error) throw error;
    return res.status(200).json({ id });
  },
});
