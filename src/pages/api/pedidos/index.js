// Cria um pedido. O preço é sempre recalculado aqui a partir do banco,
// nunca confiando no valor que veio do navegador.
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { carregarConfig } from "@/lib/loja";
import { proximaEntrega } from "@/lib/entrega";
import { atualizarCliente, clienteDaSessao } from "@/lib/clientes";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const texto = (v, max) => String(v ?? "").trim().slice(0, max);

// Lista resumida dos pedidos cujos ids o cliente guardou no celular
async function listar(req, res) {
  const ids = String(req.query.ids || "")
    .split(",")
    .filter((id) => UUID.test(id))
    .slice(0, 30);
  if (!ids.length) return res.status(200).json([]);
  const { data, error } = await supabaseAdmin
    .from("pedidos")
    .select("id, codigo, status, total, data_entrega, created_at, itens, codigo_entrega")
    .in("id", ids)
    .order("created_at", { ascending: false });
  if (error) throw error;
  res.setHeader("Cache-Control", "private, no-store");
  return res.status(200).json(
    data.map((p) => ({
      ...p,
      quantidade: p.itens.reduce((s, i) => s + i.quantidade, 0),
      itens: undefined,
      // o código só aparece enquanto o pedido espera a entrega
      codigo_entrega: p.status === "pago" ? p.codigo_entrega : null,
    }))
  );
}

export default async function handler(req, res) {
  if (req.method === "GET") {
    if (!supabaseAdmin) return res.status(500).json({ error: "Servidor sem configuração do banco." });
    try {
      return await listar(req, res);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Não foi possível carregar os pedidos." });
    }
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Método não permitido." });
  }
  if (!supabaseAdmin) return res.status(500).json({ error: "Servidor sem configuração do banco." });

  try {
    const body = req.body || {};
    const nome = texto(body.nome, 80);
    const telefone = texto(body.telefone, 30);
    const setor = texto(body.setor, 80);
    const observacao = texto(body.observacao, 500);
    if (nome.length < 2) return res.status(400).json({ error: "Informe seu nome." });
    if (telefone.replace(/\D/g, "").length < 10) {
      return res.status(400).json({ error: "Informe um WhatsApp com DDD." });
    }

    // Junta itens repetidos e valida quantidades
    const quantidades = new Map();
    for (const item of Array.isArray(body.itens) ? body.itens : []) {
      const qtd = Math.floor(Number(item?.quantidade));
      if (!UUID.test(item?.id) || !(qtd > 0)) continue;
      quantidades.set(item.id, Math.min((quantidades.get(item.id) || 0) + qtd, 50));
    }
    if (!quantidades.size) return res.status(400).json({ error: "O carrinho está vazio." });

    const config = await carregarConfig();
    if (config.loja_aberta === false) {
      return res.status(409).json({ error: "A loja não está recebendo pedidos agora." });
    }
    const entrega = proximaEntrega(config);
    if (!entrega) return res.status(409).json({ error: "Não há data de entrega disponível." });

    const { data: produtos, error } = await supabaseAdmin
      .from("produtos")
      .select("id, name, price, custo")
      .in("id", [...quantidades.keys()]);
    if (error) throw error;

    const itens = [];
    for (const p of produtos) {
      if (p.price == null) continue;
      const quantidade = quantidades.get(p.id);
      itens.push({
        id: p.id,
        nome: p.name,
        preco: Number(p.price),
        custo: p.custo == null ? null : Number(p.custo),
        quantidade,
      });
    }
    if (itens.length !== quantidades.size) {
      return res.status(409).json({
        error: "Algum produto do carrinho não está mais disponível. Revise o carrinho.",
      });
    }
    const total = Math.round(itens.reduce((s, i) => s + i.preco * i.quantidade, 0) * 100) / 100;

    // Cliente logado: o pedido fica na conta e os dados do formulário atualizam o cadastro
    const cliente = await clienteDaSessao(req, res);
    if (cliente) await atualizarCliente(cliente.id, { nome, telefone, setor });

    const { data: pedido, error: erroPedido } = await supabaseAdmin
      .from("pedidos")
      .insert({
        cliente_id: cliente?.id || null,
        cliente_nome: nome,
        cliente_telefone: telefone,
        cliente_setor: setor || null,
        observacao: observacao || null,
        itens,
        total,
        data_entrega: entrega.data,
      })
      .select("id, codigo")
      .single();
    if (erroPedido) throw erroPedido;

    return res.status(201).json(pedido);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Não foi possível registrar o pedido. Tente de novo." });
  }
}
