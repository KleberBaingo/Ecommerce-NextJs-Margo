import { getServerSession } from "next-auth/next";
import { adminRoute } from "@/lib/adminApi";
import { authOptions } from "@/pages/api/auth/[...nextauth]";
import { notificarAdmins } from "@/lib/notificacoes";

const valida = (s) =>
  s && typeof s.endpoint === "string" && s.endpoint.startsWith("https://") && s.keys?.p256dh && s.keys?.auth;

export default adminRoute({
  // Inscreve este aparelho e manda uma notificação de teste
  async POST(req, res, db) {
    const inscricao = req.body?.inscricao;
    if (!valida(inscricao)) return res.status(400).json({ error: "Inscrição inválida." });
    const session = await getServerSession(req, res, authOptions);
    const { error } = await db
      .from("notificacoes_inscricoes")
      .upsert({ endpoint: inscricao.endpoint, chaves: inscricao.keys, email: session.user.email.toLowerCase() });
    if (error) throw error;
    await notificarAdmins({ titulo: "Notificações ativadas", corpo: "Você vai ser avisado de pedidos novos e de Pix informado.", url: "/admin" });
    return res.status(201).json({ ok: true });
  },
  async DELETE(req, res, db) {
    const endpoint = String(req.body?.endpoint || "");
    if (endpoint) await db.from("notificacoes_inscricoes").delete().eq("endpoint", endpoint);
    return res.status(200).json({ ok: true });
  },
});
