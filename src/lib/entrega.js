// Calcula a próxima data de entrega a partir das configurações da loja.
// Tudo no horário de Brasília, independente de onde o servidor roda.

const TZ = "America/Sao_Paulo";
export const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

// "Agora" em Brasília, como um Date em UTC com os mesmos números (truque para fazer contas de calendário)
function agoraEmBrasilia(agora = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(agora)
      .map((x) => [x.type, x.value])
  );
  return new Date(Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute));
}

function isoDia(d) {
  return d.toISOString().slice(0, 10);
}

/**
 * Retorna { data: 'AAAA-MM-DD', limite: Date(UTC-proxy) } da próxima entrega
 * cujo prazo de pedido ainda não passou.
 */
export function proximaEntrega(config, agora = new Date()) {
  const diaEntrega = config?.dia_entrega ?? 5;
  const diaLimite = config?.dia_limite ?? 4;
  const [h, m] = String(config?.hora_limite || "18:00").split(":").map(Number);
  const antecedencia = (diaEntrega - diaLimite + 7) % 7; // dias entre o prazo e a entrega

  const local = agoraEmBrasilia(agora);
  const hoje = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()));

  for (let i = 0; i < 21; i++) {
    const dia = new Date(hoje.getTime() + i * 86400000);
    if (dia.getUTCDay() !== diaEntrega) continue;
    const limite = new Date(dia.getTime() - antecedencia * 86400000 + (h * 60 + m) * 60000);
    if (local < limite) return { data: isoDia(dia), limite };
  }
  return null;
}

// "sexta, 11 de dezembro"
export function formatarData(iso, { comDiaSemana = true } = {}) {
  const [a, mo, d] = iso.split("-").map(Number);
  const data = new Date(Date.UTC(a, mo - 1, d, 12));
  const texto = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
  }).format(data);
  return comDiaSemana ? `${DIAS[data.getUTCDay()]}, ${texto}` : texto;
}

// "quinta, às 18h" / "quinta, às 18h30"
export function formatarLimite(config) {
  const [h, m] = String(config?.hora_limite || "18:00").split(":");
  const hora = m === "00" ? `${Number(h)}h` : `${Number(h)}h${m}`;
  return `${DIAS[config?.dia_limite ?? 4]}, às ${hora}`;
}

export function formatarPreco(valor) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    Number(valor) || 0
  );
}

// Próximo dia de entrega a partir de hoje (inclui hoje). É a sexta "desta semana".
export function entregaDaSemana(config, agora = new Date()) {
  const diaEntrega = config?.dia_entrega ?? 5;
  const local = agoraEmBrasilia(agora);
  const hoje = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()));
  for (let i = 0; i < 7; i++) {
    const dia = new Date(hoje.getTime() + i * 86400000);
    if (dia.getUTCDay() === diaEntrega) return isoDia(dia);
  }
  return null;
}

/**
 * Janela de "pronta entrega": depois do prazo normal e antes de `estoque_ate`
 * no dia da entrega, dá para pedir o que sobrou no estoque daquela entrega.
 * Retorna { data, limite } ou null.
 */
export function janelaEstoque(config, agora = new Date()) {
  const data = entregaDaSemana(config, agora);
  if (!data) return null;
  const local = agoraEmBrasilia(agora);
  const [a, mo, d] = data.split("-").map(Number);
  const diaEntrega = new Date(Date.UTC(a, mo - 1, d));
  const antecedencia = ((config?.dia_entrega ?? 5) - (config?.dia_limite ?? 4) + 7) % 7;
  const [hl, ml] = String(config?.hora_limite || "18:00").split(":").map(Number);
  const [he, me] = String(config?.estoque_ate || "07:00").split(":").map(Number);
  const prazoNormal = new Date(diaEntrega.getTime() - antecedencia * 86400000 + (hl * 60 + ml) * 60000);
  const limite = new Date(diaEntrega.getTime() + (he * 60 + me) * 60000);
  return local >= prazoNormal && local < limite ? { data, limite } : null;
}

export function formatarHora(hhmm) {
  const [h, m] = String(hhmm || "00:00").split(":");
  return m === "00" ? `${Number(h)}h` : `${Number(h)}h${m}`;
}
