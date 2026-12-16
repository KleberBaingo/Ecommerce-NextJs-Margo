// Cria um pedido. O preço é sempre recalculado aqui a partir do banco,
// nunca confiando no valor que veio do navegador.
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { carregarConfig } from "@/lib/loja";
import { MINUTOS_PAGAR, disponivelNaEntrega, expirarPedidos, situacaoLoja } from "@/lib/estoque";
import { notificarAdmins } from "@/lib/notificacoes";
import { formatarPreco } from "@/lib/entrega";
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
  await expirarPedidos();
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
    // A sacola de quem pede: as reservas dela valem para ela
    const sacola = /^[0-9a-f-]{36}$/i.test(String(body.sacola || "")) ? body.sacola : null;
    const entrega = await situacaoLoja(config, { sacola });
    if (entrega.modo === "fechada") {
      return res.status(409).json({ error: "A loja fechou para esta semana. Sua sacola fica salva para a próxima." });
    }

    // Só o que tem no estoque (descontando pedidos e reservas de outras sacolas)
    const semEstoque = (disp) =>
      [...quantidades].filter(([id, q]) => (disp[id] || 0) < q).map(([id]) => id);
    if (semEstoque(entrega.disponivel).length) {
      return res.status(409).json({
        error: "Algum bolo da sacola acabou ou não tem a quantidade pedida. Revise a sacola.",
        semEstoque: semEstoque(entrega.disponivel),
      });
    }

    const { data: produtos, error } = await supabaseAdmin
      .from("produtos")
      .select("id, name, price, custo, ativo")
      .in("id", [...quantidades.keys()]);
    if (error) throw error;

    const itens = [];
    for (const p of produtos) {
      if (p.price == null || p.ativo === false) continue;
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
        // Prazo para avisar o Pix; depois disso vira "não pago" e o estoque volta
        pagar_ate: new Date(Date.now() + MINUTOS_PAGAR * 60000).toISOString(),
      })
      .select("id, codigo")
      .single();
    if (erroPedido) throw erroPedido;

    // Dois pedidos ao mesmo tempo podem passar do estoque: confere de novo e desfaz se passou
    const { produzido, vendido } = await disponivelNaEntrega(entrega.data);
    const passou = [...quantidades.keys()].some((id) => (vendido[id] || 0) > (produzido[id] || 0));
    if (passou) {
      await supabaseAdmin.from("pedidos").delete().eq("id", pedido.id);
      return res.status(409).json({ error: "Acabou o estoque de algum bolo enquanto você pedia. Revise a sacola." });
    }

    // O pedido agora segura os bolos: a reserva da sacola não é mais necessária
    if (sacola) await supabaseAdmin.from("reservas").delete().eq("sacola", sacola);

    await notificarAdmins({
      titulo: `Pedido #${pedido.codigo}: ${formatarPreco(total)}`,
      corpo: `${nome}${setor ? ` (${setor})` : ""}: ${itens.map((i) => `${i.quantidade}× ${i.nome}`).join(", ")}`,
      url: "/admin/orders",
    });

    return res.status(201).json(pedido);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Não foi possível registrar o pedido. Tente de novo." });
  }
}
