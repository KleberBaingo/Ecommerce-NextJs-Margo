// Contas de lucro e margem usadas no painel
export function calcularMargem(preco, custo) {
  const p = Number(preco);
  const c = Number(custo);
  if (!(p > 0) || custo === "" || custo == null || !Number.isFinite(c)) return null;
  const lucro = p - c;
  return { lucro, margem: lucro / p };
}

export function formatarPercentual(v) {
  if (v == null || !Number.isFinite(v)) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 }).format(v);
}

// Cores de leitura rápida da margem (com texto, nunca só a cor)
export function faixaMargem(m) {
  if (m == null) return { rotulo: "Sem custo", cor: "bg-gray-100 text-gray-700" };
  if (m < 0) return { rotulo: "Prejuízo", cor: "bg-red-100 text-red-800" };
  if (m < 0.3) return { rotulo: "Margem baixa", cor: "bg-amber-100 text-amber-900" };
  return { rotulo: "Margem boa", cor: "bg-green-100 text-green-900" };
}
