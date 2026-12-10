// Dados da conta do cliente logado
import { atualizarCliente, clienteDaSessao, clientePublico } from "@/lib/clientes";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  try {
    const cliente = await clienteDaSessao(req, res);
    if (!cliente) return res.status(401).json({ error: "Entre com sua conta Google." });

    if (req.method === "GET") return res.status(200).json(clientePublico(cliente));
    if (req.method === "PUT") {
      const b = req.body || {};
      if (b.telefone && String(b.telefone).replace(/\D/g, "").length < 10) {
        return res.status(400).json({ error: "Informe o WhatsApp com DDD." });
      }
      const atualizado = await atualizarCliente(cliente.id, { nome: b.nome, telefone: b.telefone, setor: b.setor });
      return res.status(200).json(clientePublico(atualizado));
    }
    res.setHeader("Allow", "GET, PUT");
    return res.status(405).json({ error: "Método não permitido." });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Não foi possível carregar sua conta." });
  }
}
