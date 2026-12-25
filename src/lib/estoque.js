// Estoque da semana, reservas da sacola e situação da loja (só no servidor)
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { prazoPassou, proximaEntrega } from "@/lib/entrega";

export const MINUTOS_RESERVA = 60; // a sacola segura os bolos por 1 hora
export const MINUTOS_PAGAR = 30; // depois do pedido, 30 minutos para avisar o Pix
export const STATUS_INATIVOS = ["cancelado", "nao_pago"]; // não seguram estoque nem contam como venda

/** Pedidos aguardando Pix com o prazo vencido viram "não pago" e devolvem o estoque. */
export async function expirarPedidos(db = supabaseAdmin) {
  if (!db) return;
  const agora = new Date().toISOString();
  const { error } = await db
    .from("pedidos")
    .update({ status: "nao_pago", nao_pago_em: agora })
    .eq("status", "aguardando_pagamento")
    .lt("pagar_ate", agora);
  if (error) console.error("Falha ao expirar pedidos", error.message);
}

/** O pedido ainda segura estoque? (os aguardando com prazo vencido não seguram, mesmo antes de virar "não pago") */
function seguraEstoque(p, agora) {
  if (STATUS_INATIVOS.includes(p.status)) return false;
  if (p.status === "aguardando_pagamento" && p.pagar_ate && new Date(p.pagar_ate) < agora) return false;
  return true;
}

/**
 * Quanto de cada bolo dá para vender numa entrega:
 * produzido − pedidos ativos − reservas de outras sacolas que ainda valem.
 * `exceto`: a sacola de quem está pedindo (as reservas dela são dela).
 */
export async function disponivelNaEntrega(data, { exceto = null, db = supabaseAdmin } = {}) {
  const agora = new Date();
  const [{ data: estoque, error }, { data: pedidos, error: erroPed }, { data: reservas, error: erroRes }] = await Promise.all([
    db.from("estoque_semana").select("produto_id, quantidade").eq("data_entrega", data),
    db.from("pedidos").select("itens, status, pagar_ate").eq("data_entrega", data),
    db.from("reservas").select("sacola, produto_id, quantidade, expira_em").eq("data_entrega", data),
  ]);
  if (error) throw error;
  if (erroPed) throw erroPed;
  if (erroRes) throw erroRes;

  const vendido = {};
  for (const p of pedidos) {
    if (!seguraEstoque(p, agora)) continue;
    for (const i of p.itens) vendido[i.id] = (vendido[i.id] || 0) + i.quantidade;
  }
  const reservado = {};
  for (const r of reservas || []) {
    if (new Date(r.expira_em) <= agora || (exceto && r.sacola === exceto)) continue;
    reservado[r.produto_id] = (reservado[r.produto_id] || 0) + r.quantidade;
  }
  const produzido = {};
  const disponivel = {};
  for (const e of estoque) {
    if (!(e.quantidade > 0)) continue; // 0 = fora do estoque
    produzido[e.produto_id] = e.quantidade;
    disponivel[e.produto_id] = Math.max(0, e.quantidade - (vendido[e.produto_id] || 0) - (reservado[e.produto_id] || 0));
  }
  return { produzido, vendido, reservado, disponivel };
}

/** Bolos cadastrados no estoque de uma entrega (só os ids), para mostrar a loja fechada. */
async function bolosNoEstoque(data) {
  if (!data || !supabaseAdmin) return [];
  const { data: linhas, error } = await supabaseAdmin
    .from("estoque_semana")
    .select("produto_id, quantidade")
    .eq("data_entrega", data);
  if (error) throw error;
  return linhas.filter((l) => l.quantidade > 0).map((l) => l.produto_id);
}

/** Para qual entrega a loja está vendendo (ou venderia, se for aberta agora). */
export function entregaAtual(config) {
  return estadoLoja(config).data || proximaEntrega(config)?.data || null;
}

/**
 * Estado da loja sem consultar o estoque:
 * { aberta, motivo ("painel" | "prazo"), data (entrega à venda) }
 */
export function estadoLoja(config) {
  if (config.loja_aberta === false) return { aberta: false, motivo: "painel", data: null };
  if (config.fechar_sozinha !== false) {
    // Fecha sozinha: vale só para a entrega para a qual foi aberta
    const data = config.aberta_para;
    if (!data || prazoPassou(config, data)) return { aberta: false, motivo: "prazo", data: null };
    return { aberta: true, motivo: null, data };
  }
  const data = proximaEntrega(config)?.data;
  return data ? { aberta: true, motivo: null, data } : { aberta: false, motivo: "painel", data: null };
}

/**
 * Situação da loja agora:
 * - "aberta": vendendo o estoque da entrega `data`, com `disponivel` por bolo
 * - "fechada": fechada no painel, ou fechou sozinha depois do prazo (`motivo: "prazo"`);
 *   `previa` são os bolos já no estoque da próxima entrega, só para ver
 */
export async function situacaoLoja(config, { sacola = null } = {}) {
  const e = estadoLoja(config);
  if (!e.aberta) {
    const previa = await bolosNoEstoque(entregaAtual(config));
    return { modo: "fechada", motivo: e.motivo, data: null, disponivel: {}, previa };
  }
  if (!supabaseAdmin) return { modo: "aberta", data: e.data, disponivel: {} };
  await expirarPedidos();
  const { disponivel } = await disponivelNaEntrega(e.data, { exceto: sacola });
  return { modo: "aberta", data: e.data, disponivel };
}
