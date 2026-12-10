// Períodos do painel financeiro (datas como texto AAAA-MM-DD, sem fuso)
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

const d = (iso) => new Date(iso + "T12:00:00Z");
const iso = (dt) => dt.toISOString().slice(0, 10);
const somaDias = (dt, n) => new Date(dt.getTime() + n * 86400000);

export function hojeBrasilia() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

function inicioSemana(dt) {
  const dow = (dt.getUTCDay() + 6) % 7; // segunda = 0
  return somaDias(dt, -dow);
}
const curto = (dt) => `${dt.getUTCDate()} ${MESES[dt.getUTCMonth()]}`;

/** Intervalo, rótulo, navegação e "fatias" (para o gráfico) de um período. */
export function periodo(tipo, ref) {
  const r = d(ref);
  if (tipo === "semana") {
    const ini = inicioSemana(r);
    const fim = somaDias(ini, 6);
    return {
      tipo,
      inicio: iso(ini),
      fim: iso(fim),
      rotulo: `${curto(ini)} a ${curto(fim)} ${fim.getUTCFullYear()}`,
      anterior: iso(somaDias(ini, -7)),
      proximo: iso(somaDias(ini, 7)),
      // uma fatia por dia (normalmente só o dia da entrega tem vendas)
      fatias: Array.from({ length: 7 }, (_, i) => {
        const dia = somaDias(ini, i);
        return { inicio: iso(dia), fim: iso(dia), rotulo: ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"][i] };
      }),
    };
  }
  if (tipo === "ano") {
    const a = r.getUTCFullYear();
    return {
      tipo,
      inicio: `${a}-01-01`,
      fim: `${a}-12-31`,
      rotulo: String(a),
      anterior: `${a - 1}-06-15`,
      proximo: `${a + 1}-06-15`,
      fatias: MESES.map((m, i) => {
        const ini = new Date(Date.UTC(a, i, 1, 12));
        const fim = new Date(Date.UTC(a, i + 1, 0, 12));
        return { inicio: iso(ini), fim: iso(fim), rotulo: m };
      }),
    };
  }
  // mês: fatias por semana (segunda a domingo), cortadas no mês
  const a = r.getUTCFullYear();
  const m = r.getUTCMonth();
  const ini = new Date(Date.UTC(a, m, 1, 12));
  const fim = new Date(Date.UTC(a, m + 1, 0, 12));
  const fatias = [];
  for (let s = inicioSemana(ini); s <= fim; s = somaDias(s, 7)) {
    const fi = s < ini ? ini : s;
    const ff = somaDias(s, 6) > fim ? fim : somaDias(s, 6);
    fatias.push({ inicio: iso(fi), fim: iso(ff), rotulo: `${fi.getUTCDate()}–${ff.getUTCDate()}` });
  }
  return {
    tipo: "mes",
    inicio: iso(ini),
    fim: iso(fim),
    rotulo: `${MESES_LONGOS[m]} de ${a}`,
    anterior: iso(new Date(Date.UTC(a, m - 1, 15, 12))),
    proximo: iso(new Date(Date.UTC(a, m + 1, 15, 12))),
    fatias,
  };
}
