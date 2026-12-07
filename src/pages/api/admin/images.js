import { adminRoute, isUuid } from "@/lib/adminApi";

// Lista as fotos de um produto
async function GET(req, res, db) {
  const { productId } = req.query;
  if (!isUuid(productId)) return res.status(400).json({ error: "productId inválido." });
  const { data, error } = await db.storage
    .from("imagens")
    .list(productId, { sortBy: { column: "created_at", order: "asc" } });
  if (error) throw error;
  return res.status(200).json(data.filter((f) => !f.name.startsWith(".")).map((f) => ({ name: f.name })));
}

// Gera um link de envio de uso único: o navegador envia a foto direto para o
// Storage, sem precisar de permissão de gravação na chave pública.
async function POST(req, res, db) {
  const { productId, fileName } = req.body;
  if (!isUuid(productId)) return res.status(400).json({ error: "productId inválido." });
  const safeName = String(fileName || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .slice(-100);
  if (!safeName || safeName.startsWith(".")) {
    return res.status(400).json({ error: "Nome de arquivo inválido." });
  }
  const path = `${productId}/${Date.now()}-${safeName}`;
  const { data, error } = await db.storage.from("imagens").createSignedUploadUrl(path);
  if (error) throw error;
  return res.status(200).json({ path: data.path, token: data.token });
}

// Apaga uma foto
async function DELETE(req, res, db) {
  const { productId, name } = req.query;
  if (!isUuid(productId) || !name || name.includes("/")) {
    return res.status(400).json({ error: "Parâmetros inválidos." });
  }
  const { error } = await db.storage.from("imagens").remove([`${productId}/${name}`]);
  if (error) throw error;
  return res.status(200).json({ ok: true });
}

export default adminRoute({ GET, POST, DELETE });
