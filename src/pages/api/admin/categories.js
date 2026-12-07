import { adminRoute, isUuid } from "@/lib/adminApi";

function categoryFields(body) {
  if (!body.name || !String(body.name).trim()) throw new Error("A categoria precisa de um nome.");
  const properties = Array.isArray(body.properties) ? body.properties : [];
  return {
    name: String(body.name).trim(),
    parentCategory: isUuid(body.parentCategory) ? body.parentCategory : "",
    properties: properties
      .filter((p) => p && String(p.name || "").trim())
      .map((p) => ({
        name: String(p.name).trim(),
        values: (Array.isArray(p.values) ? p.values : String(p.values || "").split(","))
          .map((v) => String(v).trim())
          .filter(Boolean),
      })),
  };
}

export default adminRoute({
  async POST(req, res, db) {
    const { data, error } = await db
      .from("categorias")
      .insert(categoryFields(req.body))
      .select("id")
      .single();
    if (error) throw error;
    return res.status(201).json(data);
  },

  async PUT(req, res, db) {
    const { id } = req.body;
    if (!isUuid(id)) return res.status(400).json({ error: "id inválido." });
    const fields = categoryFields(req.body);
    if (fields.parentCategory === id) {
      return res.status(400).json({ error: "Uma categoria não pode ser pai dela mesma." });
    }
    const { error } = await db.from("categorias").update(fields).eq("id", id);
    if (error) throw error;
    return res.status(200).json({ id });
  },

  async DELETE(req, res, db) {
    const { id } = req.query;
    if (!isUuid(id)) return res.status(400).json({ error: "id inválido." });
    const { error } = await db.from("categorias").delete().eq("id", id);
    if (error) throw error;
    return res.status(200).json({ id });
  },
});
