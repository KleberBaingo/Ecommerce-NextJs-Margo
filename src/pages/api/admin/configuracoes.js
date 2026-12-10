import { adminRoute } from "@/lib/adminApi";
import { chaveValida } from "@/lib/pix";

const TIPOS = ["cpf", "cnpj", "telefone", "email", "aleatoria"];
const texto = (v, max) => {
  const t = String(v ?? "").trim().slice(0, max);
  return t || null;
};

export default adminRoute({
  // Abrir ou fechar a loja com um toque (sem mexer nas outras configurações)
  async PATCH(req, res, db) {
    if (typeof req.body?.loja_aberta !== "boolean") {
      return res.status(400).json({ error: "Informe se a loja está aberta ou fechada." });
    }
    const { data, error } = await db
      .from("configuracoes")
      .update({ loja_aberta: req.body.loja_aberta, updated_at: new Date().toISOString() })
      .eq("id", 1)
      .select("*")
      .single();
    if (error) throw error;
    return res.status(200).json(data);
  },

  async GET(req, res, db) {
    const { data, error } = await db.from("configuracoes").select("*").eq("id", 1).single();
    if (error) throw error;
    return res.status(200).json(data);
  },

  async PUT(req, res, db) {
    const b = req.body || {};
    const dia = (v) => {
      const n = Number(v);
      return Number.isInteger(n) && n >= 0 && n <= 6 ? n : null;
    };
    const campos = {
      nome_loja: texto(b.nome_loja, 60) || "Margo Bolos",
      empresa: texto(b.empresa, 80),
      whatsapp: texto(b.whatsapp, 30),
      pix_tipo: TIPOS.includes(b.pix_tipo) ? b.pix_tipo : "telefone",
      pix_chave: texto(b.pix_chave, 77),
      pix_nome: texto(b.pix_nome, 60),
      pix_cidade: texto(b.pix_cidade, 40),
      dia_entrega: dia(b.dia_entrega),
      dia_limite: dia(b.dia_limite),
      hora_limite: /^([01]\d|2[0-3]):[0-5]\d$/.test(b.hora_limite || "") ? b.hora_limite : null,
      estoque_ate: /^([01]\d|2[0-3]):[0-5]\d$/.test(b.estoque_ate || "") ? b.estoque_ate : "07:00",
      loja_aberta: b.loja_aberta !== false,
      aviso: texto(b.aviso, 300),
      updated_at: new Date().toISOString(),
    };
    if (campos.dia_entrega == null || campos.dia_limite == null || !campos.hora_limite) {
      return res.status(400).json({ error: "Confira o dia de entrega, o dia limite e o horário." });
    }
    if (campos.pix_chave && !chaveValida(campos.pix_chave, campos.pix_tipo)) {
      return res.status(400).json({ error: "A chave Pix não confere com o tipo escolhido." });
    }
    if (campos.whatsapp && campos.whatsapp.replace(/\D/g, "").length < 10) {
      return res.status(400).json({ error: "Informe o WhatsApp com DDD." });
    }
    const { data, error } = await db.from("configuracoes").update(campos).eq("id", 1).select("*").single();
    if (error) throw error;
    return res.status(200).json(data);
  },
});
