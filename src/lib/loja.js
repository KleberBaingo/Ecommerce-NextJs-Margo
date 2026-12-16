// Leituras da loja feitas no servidor (getServerSideProps), com a chave pública.
import { supabase } from "@/lib/supabase";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { proximaEntrega } from "@/lib/entrega";
import { gerarPix } from "@/lib/pix";
import { linkWhatsapp } from "@/lib/whatsapp";
import { formatarPreco } from "@/lib/entrega";
import { expirarPedidos } from "@/lib/estoque";

export async function carregarConfig() {
  const { data } = await supabase.from("configuracoes").select("*").eq("id", 1).single();
  return data || {};
}

// O que o navegador pode ver das configurações
export function configPublica(config) {
  return {
    nome_loja: config.nome_loja || "Margo Bolos",
    empresa: config.empresa || "",
    whatsapp: config.whatsapp || "",
    dia_entrega: config.dia_entrega ?? 5,
    dia_limite: config.dia_limite ?? 5,
    hora_limite: config.hora_limite || "07:00",
    loja_aberta: config.loja_aberta !== false,
    fechar_sozinha: config.fechar_sozinha !== false,
    aviso: config.aviso || "",
    pix_configurado: !!(config.pix_chave && config.pix_nome && config.pix_cidade),
  };
}

export async function carregarCatalogo() {
  const [{ data: produtos }, { data: categorias }] = await Promise.all([
    supabase.from("produtos").select("*").order("name"),
    supabase.from("categorias").select("*").order("name"),
  ]);
  return { produtos: produtos || [], categorias: categorias || [] };
}

export function entregaAtual(config) {
  const e = proximaEntrega(config);
  return e ? e.data : null;
}

/** Dados do pedido para a tela de pagamento (com Pix e link do WhatsApp). */
export async function carregarPedido(id, config) {
  if (!supabaseAdmin) return null;
  await expirarPedidos();
  const { data: pedidos } = await supabaseAdmin
    .from("pedidos")
    .select("id, codigo, cliente_nome, itens, total, status, data_entrega, created_at, cancelado_por, codigo_entrega, pagar_ate")
    .eq("id", id)
    .limit(1);
  const pedido = pedidos?.[0];
  if (!pedido) return null;

  const pix = gerarPix({
    chave: config.pix_chave,
    tipo: config.pix_tipo,
    nome: config.pix_nome,
    cidade: config.pix_cidade,
    valor: pedido.total,
    txid: `MARGO${pedido.codigo}`,
  });
  const whatsapp = linkWhatsapp(
    config.whatsapp,
    `Olá! Segue o comprovante do pedido #${pedido.codigo} (${pedido.cliente_nome}), no valor de ${formatarPreco(pedido.total)}.`
  );
  return { pedido, pix, whatsapp };
}

// Bolos mais pedidos nas últimas semanas (para a seção "Os mais pedidos" da loja)
export async function maisPedidos({ dias = 42, limite = 4 } = {}) {
  if (!supabaseAdmin) return [];
  const desde = new Date(Date.now() - dias * 86400000).toISOString();
  const { data, error } = await supabaseAdmin
    .from("pedidos")
    .select("itens, status")
    .gte("created_at", desde)
    .not("status", "in", "(cancelado,nao_pago)")
    .limit(2000);
  if (error || !data) return [];
  const contagem = {};
  for (const p of data) {
    if (p.status === "cancelado" || p.status === "nao_pago") continue;
    for (const i of p.itens || []) contagem[i.id] = (contagem[i.id] || 0) + Number(i.quantidade || 0);
  }
  return Object.entries(contagem)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limite * 2) // sobra margem para bolos que saíram do cardápio
    .map(([id]) => id);
}
