// Situação atual da loja, sem cache: a página aberta no celular consulta
// para saber se precisa se atualizar (troca para pronta entrega, estoque acabando etc.)
import { carregarConfig } from "@/lib/loja";
import { situacaoLoja } from "@/lib/estoque";
import { assinaturaSituacao } from "@/lib/situacaoAtual";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Método não permitido." });
  }
  try {
    const situacao = await situacaoLoja(await carregarConfig());
    return res.status(200).json({ assinatura: assinaturaSituacao(situacao) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Não foi possível consultar a loja." });
  }
}
