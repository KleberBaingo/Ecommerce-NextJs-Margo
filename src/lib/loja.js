// Leituras da loja feitas no servidor (getServerSideProps), com a chave pública.
import { supabase } from "@/lib/supabase";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { proximaEntrega } from "@/lib/entrega";
import { gerarPix } from "@/lib/pix";
import { linkWhatsapp } from "@/lib/whatsapp";
import { formatarPreco } from "@/lib/entrega";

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
    dia_limite: config.dia_limite ?? 4,
    hora_limite: config.hora_limite || "18:00",
    loja_aberta: config.loja_aberta !== false,
    estoque_ate: config.estoque_ate || "07:00",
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
  const { data: pedidos } = await supabaseAdmin
    .from("pedidos")
    .select("id, codigo, cliente_nome, itens, total, status, data_entrega, created_at, cancelado_por, codigo_entrega")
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
