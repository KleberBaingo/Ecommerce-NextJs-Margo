// Reserva da sacola: enquanto os bolos estão na sacola de alguém, ninguém mais
// consegue pegar as mesmas unidades. A reserva vale por MINUTOS_RESERVA a
// partir do primeiro bolo; depois disso, as unidades voltam para o estoque.
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { carregarConfig } from "@/lib/loja";
import { MINUTOS_RESERVA, situacaoLoja } from "@/lib/estoque";

const SACOLA = /^[0-9a-f-]{36}$/i;

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (!["GET", "PUT"].includes(req.method)) {
    res.setHeader("Allow", "GET, PUT");
    return res.status(405).json({ error: "Método não permitido." });
  }
  const sacola = String((req.method === "GET" ? req.query.sacola : req.body?.sacola) || "");
  if (!SACOLA.test(sacola)) return res.status(400).json({ error: "Sacola inválida." });
  const db = supabaseAdmin;
  if (!db) return res.status(503).json({ error: "Reservas indisponíveis." });

  try {
    const config = await carregarConfig();
    // O que esta sacola pode ter de cada bolo (as próprias reservas não contam contra ela)
    const situacao = await situacaoLoja(config, { sacola });
    if (situacao.modo !== "aberta") {
      await db.from("reservas").delete().eq("sacola", sacola);
      return res.status(200).json({ aberta: false, itens: [], disponivel: {}, expira_em: null });
    }

    const { data: atuais, error: erroAtuais } = await db.from("reservas").select("*").eq("sacola", sacola);
    if (erroAtuais) throw erroAtuais;
    const agora = new Date();
    const validas = (atuais || []).filter((r) => r.data_entrega === situacao.data && new Date(r.expira_em) > agora);

    if (req.method === "GET") {
      return res.status(200).json({
        aberta: true,
        data: situacao.data,
        disponivel: situacao.disponivel,
        itens: validas.map((r) => ({ id: r.produto_id, quantidade: r.quantidade })),
        expira_em: validas[0]?.expira_em || null,
      });
    }

    // PUT: a sacola manda o que quer; reserva o que der
    const pedidos = Array.isArray(req.body.itens) ? req.body.itens.slice(0, 60) : [];
    const itens = [];
    for (const i of pedidos) {
      const quer = Math.max(0, Math.min(50, Math.floor(Number(i?.quantidade) || 0)));
      const pode = situacao.disponivel[i?.id] || 0;
      const fica = Math.min(quer, pode);
      if (fica > 0) itens.push({ id: i.id, quantidade: fica });
    }

    // O prazo conta a partir do primeiro bolo; uma sacola vazia libera tudo
    const expira = validas.length ? validas[0].expira_em : new Date(agora.getTime() + MINUTOS_RESERVA * 60000).toISOString();
    await db.from("reservas").delete().eq("sacola", sacola);
    if (itens.length) {
      const { error } = await db.from("reservas").insert(
        itens.map((i) => ({ sacola, produto_id: i.id, data_entrega: situacao.data, quantidade: i.quantidade, expira_em: expira }))
      );
      if (error) throw error;
    }
    return res.status(200).json({
      aberta: true,
      data: situacao.data,
      disponivel: situacao.disponivel,
      itens,
      expira_em: itens.length ? expira : null,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Não foi possível reservar os bolos agora." });
  }
}
