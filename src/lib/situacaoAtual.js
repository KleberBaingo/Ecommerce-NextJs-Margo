// Assinatura da situação da loja (aberta ou fechada, entrega e estoque). Serve para a
// página aberta no celular perceber que a loja mudou e se atualizar sozinha.
export function assinaturaSituacao({ modo, data, disponivel, previa }) {
  const estoque =
    modo === "aberta"
      ? Object.keys(disponivel || {})
          .sort()
          .map((id) => `${id}:${disponivel[id]}`)
          .join(",")
      : [...(previa || [])].sort().join(",");
  return `${modo}|${data || ""}|${estoque}`;
}

// A mesma assinatura a partir das props que as páginas recebem
export function assinaturaDasProps({ entrega, estoque, previa }) {
  return assinaturaSituacao({ modo: entrega ? "aberta" : "fechada", data: entrega, disponivel: estoque, previa });
}
