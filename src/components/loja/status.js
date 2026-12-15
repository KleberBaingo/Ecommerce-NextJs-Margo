export const STATUS_PEDIDO = {
  aguardando_pagamento: { rotulo: "Aguardando Pix", fundo: "#fdecc8", cor: "#7a4b00" },
  pagamento_informado: { rotulo: "Pagamento em análise", fundo: "#dcecf9", cor: "#174a73" },
  pago: { rotulo: "Pagamento confirmado", fundo: "#d9f0dc", cor: "#1d5a2a" },
  entregue: { rotulo: "Concluído", fundo: "#ece4f7", cor: "#4b2f78" },
  cancelado: { rotulo: "Cancelado", fundo: "#eee", cor: "#666" },
  nao_pago: { rotulo: "Não pago", fundo: "#eee", cor: "#666" },
};

export function SeloStatus({ status }) {
  const s = STATUS_PEDIDO[status] || STATUS_PEDIDO.aguardando_pagamento;
  return (
    <span className="shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold" style={{ background: s.fundo, color: s.cor }}>
      {s.rotulo}
    </span>
  );
}
