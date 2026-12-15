// Peças visuais do painel, para todas as telas terem a mesma cara
// (cores da loja: cacau, morango e rosa)

export const STATUS_PEDIDO = {
  aguardando_pagamento: { rotulo: "Aguardando Pix", cor: "bg-[#fdecc8] text-[#7a4b00]", ordem: 1 },
  pagamento_informado: { rotulo: "Cliente diz que pagou", cor: "bg-[#dcecfb] text-[#124a78]", ordem: 0 },
  pago: { rotulo: "Pago, a entregar", cor: "bg-[#e1f2e5] text-[#1f6a35]", ordem: 2 },
  entregue: { rotulo: "Concluído", cor: "bg-[#efe6e3] text-[#4a2a1f]", ordem: 3 },
  cancelado: { rotulo: "Cancelado", cor: "bg-[#f3eeec] text-[#85695e] line-through", ordem: 4 },
  nao_pago: { rotulo: "Não pago (prazo do Pix)", cor: "bg-[#f3eeec] text-[#85695e]", ordem: 5 },
};

// Quadro rosa do topo das telas
export function Topo({ children, className = "" }) {
  return <section className={`rounded-3xl bg-[#f9e3e6] p-5 text-[#4a2a1f] md:p-6 ${className}`}>{children}</section>;
}

// Número grande com rótulo (dentro do Topo)
export function Numero({ rotulo, valor, destaque, detalhe, className = "" }) {
  return (
    <div className={`min-w-0 rounded-2xl p-3 text-center ${destaque ? "bg-[#4a2a1f] text-white" : "bg-white"} ${className}`}>
      <dd className="text-xl font-semibold tabular-nums sm:text-2xl md:text-3xl">{valor}</dd>
      <dt className={`text-sm ${destaque ? "text-[#f1d5d4]" : "text-[#85695e]"}`}>{rotulo}</dt>
      {detalhe && <p className={`mt-0.5 text-xs ${destaque ? "text-[#f1d5d4]" : "text-[#85695e]"}`}>{detalhe}</p>}
    </div>
  );
}

// Filtros em forma de pílula, com contagem
export function Filtros({ opcoes, valor, onChange, rotulo = "Filtrar" }) {
  return (
    <div className="sem-barra -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label={rotulo}>
      {opcoes.map((f) => (
        <button
          key={f.chave}
          type="button"
          role="tab"
          aria-selected={valor === f.chave}
          onClick={() => onChange(f.chave)}
          className={`min-h-[2.75rem] shrink-0 rounded-full px-4 text-sm font-semibold transition-colors ${
            valor === f.chave ? "bg-[#4a2a1f] text-white" : "bg-[#f6efee] text-[#4a2a1f] hover:bg-[#efe3e1]"
          }`}
        >
          {f.rotulo}
          {f.contagem != null && <span className="ml-1 opacity-70">{f.contagem}</span>}
        </button>
      ))}
    </div>
  );
}

export function Pilula({ cor, children }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${cor}`}>{children}</span>;
}

// Faixa de aviso (atenção) ou de sucesso/erro
export function Aviso({ tipo = "atencao", children, acao }) {
  const cores = {
    atencao: "border-[#f3d9a8] bg-[#fff8ea] text-[#7a4b00]",
    info: "border-[#c9def3] bg-[#f1f7fd] text-[#124a78]",
    sucesso: "border-[#bfe3c8] bg-[#eef8f1] text-[#1f6a35]",
    erro: "border-[#f3c4c4] bg-[#fdf0f0] text-[#9b1c1c]",
  };
  return (
    <div role={tipo === "erro" ? "alert" : "status"} className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${cores[tipo]}`}>
      <div className="min-w-0 flex-1">{children}</div>
      {acao}
    </div>
  );
}

// Bloco branco com título
export function Bloco({ titulo, ajuda, children, className = "", acao }) {
  return (
    <section className={`rounded-3xl border border-[#efe6e6] bg-white p-4 md:p-5 ${className}`}>
      {(titulo || acao) && (
        <div className="flex flex-wrap items-start justify-between gap-2">
          {titulo && <h2 className="text-lg font-semibold text-[#4a2a1f]">{titulo}</h2>}
          {acao}
        </div>
      )}
      {ajuda && <p className="text-sm text-[#85695e]">{ajuda}</p>}
      <div className={titulo ? "mt-3" : ""}>{children}</div>
    </section>
  );
}

// "há 5 min", "há 2 h", "ontem às 14h", "12/12 às 9h"
export function tempoDesde(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const min = Math.round((Date.now() - d.getTime()) / 60000);
  if (min < 1) return "agora mesmo";
  if (min < 60) return `há ${min} min`;
  if (min < 60 * 12) return `há ${Math.round(min / 60)} h`;
  const fmt = (data, o) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", ...o }).format(data);
  const hora = fmt(d, { hour: "2-digit", minute: "2-digit" }).replace(":00", "h").replace(":", "h");
  const dia = (data) => fmt(data, { day: "2-digit", month: "2-digit" });
  if (dia(d) === dia(new Date())) return `hoje às ${hora}`;
  if (dia(d) === dia(new Date(Date.now() - 86400000))) return `ontem às ${hora}`;
  return `${dia(d)} às ${hora}`;
}
