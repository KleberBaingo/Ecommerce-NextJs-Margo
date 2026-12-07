import { getServerSession } from "next-auth/next";
import { authOptions, isAdminEmail } from "@/pages/api/auth/[...nextauth]";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

// Envolve uma rota de API do painel: só administradores logados passam,
// e cada método HTTP vai para a função correspondente.
export function adminRoute(handlers) {
  return async function handler(req, res) {
    const session = await getServerSession(req, res, authOptions);
    if (!isAdminEmail(session?.user?.email)) {
      return res.status(401).json({ error: "Acesso restrito a administradores." });
    }
    if (!supabaseAdmin) {
      return res.status(500).json({ error: "SUPABASE_SECRET_KEY não configurada no servidor." });
    }
    const fn = handlers[req.method];
    if (!fn) {
      res.setHeader("Allow", Object.keys(handlers).join(", "));
      return res.status(405).json({ error: "Método não permitido." });
    }
    try {
      return await fn(req, res, supabaseAdmin);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: err.message || "Erro inesperado." });
    }
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(value) {
  return typeof value === "string" && UUID.test(value);
}
