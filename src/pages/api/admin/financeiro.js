import { adminRoute } from "@/lib/adminApi";
import { hojeBrasilia, periodo } from "@/lib/periodos";

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const VENDIDO = ["pago", "entregue"];
const PENDENTE = ["aguardando_pagamento", "pagamento_informado"];

// Soma faturamento, custo e lucro de uma lista de pedidos.
// Usa o custo guardado no pedido; se não houver, o custo atual do produto (marcado como estimado).
function somar(pedidos, custoAtual) {
  const t = { pedidos: 0, itens: 0, faturamento: 0, faturamentoComCusto: 0, custo: 0, semCusto: 0, custoEstimado: false };
  const porProduto = {};
  for (const p of pedidos) {
    t.pedidos += 1;
    for (const i of p.itens) {
      const venda = i.preco * i.quantidade;
      let custoUn = i.custo;
      if (custoUn == null && custoAtual[i.id] != null) {
        custoUn = custoAtual[i.id];
        t.custoEstimado = true;
      }
      const pp = (porProduto[i.id] ||= { id: i.id, nome: i.nome, quantidade: 0, faturamento: 0, custo: 0, semCusto: false });
      pp.quantidade += i.quantidade;
      pp.faturamento += venda;
      t.itens += i.quantidade;
      t.faturamento += venda;
      if (custoUn == null) {
        t.semCusto += venda;
        pp.semCusto = true;
      } else {
        t.custo += custoUn * i.quantidade;
        t.faturamentoComCusto += venda;
        pp.custo += custoUn * i.quantidade;
      }
    }
  }
  t.lucro = t.faturamentoComCusto - t.custo;
  t.margem = t.faturamentoComCusto > 0 ? t.lucro / t.faturamentoComCusto : null;
  t.ticketMedio = t.pedidos ? t.faturamento / t.pedidos : 0;
  return { totais: t, porProduto: Object.values(porProduto) };
}

const arred = (n) => Math.round(n * 100) / 100;

export default adminRoute({
  async GET(req, res, db) {
    const tipo = ["semana", "mes", "ano"].includes(req.query.periodo) ? req.query.periodo : "mes";
    const ref = DATA.test(req.query.ref || "") ? req.query.ref : hojeBrasilia();
    const atual = periodo(tipo, ref);
    const anterior = periodo(tipo, atual.anterior);

    const [{ data: pedidos, error }, { data: produtos, error: erroProd }] = await Promise.all([
      db
        .from("pedidos")
        .select("status, itens, total, data_entrega")
        .gte("data_entrega", anterior.inicio)
        .lte("data_entrega", atual.fim)
        .in("status", [...VENDIDO, ...PENDENTE]),
      db.from("produtos").select("id, custo"),
    ]);
    if (error) throw error;
    if (erroProd) throw erroProd;
    const custoAtual = Object.fromEntries(produtos.map((p) => [p.id, p.custo == null ? null : Number(p.custo)]));

    const noPeriodo = (p, per) => p.data_entrega >= per.inicio && p.data_entrega <= per.fim;
    const vendidosAtual = pedidos.filter((p) => VENDIDO.includes(p.status) && noPeriodo(p, atual));
    const vendidosAnterior = pedidos.filter((p) => VENDIDO.includes(p.status) && noPeriodo(p, anterior));
    const pendentes = pedidos.filter((p) => PENDENTE.includes(p.status) && noPeriodo(p, atual));

    const { totais, porProduto } = somar(vendidosAtual, custoAtual);
    const { totais: totaisAnterior } = somar(vendidosAnterior, custoAtual);

    const fatias = atual.fatias.map((f) => {
      const { totais: tf } = somar(
        vendidosAtual.filter((p) => p.data_entrega >= f.inicio && p.data_entrega <= f.fim),
        custoAtual
      );
      return { rotulo: f.rotulo, inicio: f.inicio, fim: f.fim, faturamento: arred(tf.faturamento), custo: arred(tf.custo), lucro: arred(tf.lucro), semCusto: arred(tf.semCusto), pedidos: tf.pedidos };
    });

    return res.status(200).json({
      periodo: { tipo, inicio: atual.inicio, fim: atual.fim, rotulo: atual.rotulo, anterior: atual.anterior, proximo: atual.proximo },
      totais,
      anterior: { faturamento: totaisAnterior.faturamento, lucro: totaisAnterior.lucro, rotulo: anterior.rotulo },
      pendentes: { pedidos: pendentes.length, valor: pendentes.reduce((s, p) => s + Number(p.total), 0) },
      fatias,
      produtos: porProduto
        .map((p) => ({ ...p, lucro: p.semCusto ? null : p.faturamento - p.custo, margem: p.semCusto || !p.faturamento ? null : (p.faturamento - p.custo) / p.faturamento }))
        .sort((a, b) => b.faturamento - a.faturamento),
    });
  },
});
