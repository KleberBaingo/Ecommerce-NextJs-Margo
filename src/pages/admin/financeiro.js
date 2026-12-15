import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Layout from "@/components/Layout";
import { adminFetch } from "@/lib/adminClient";
import { formatarPreco } from "@/lib/entrega";
import { formatarPercentual } from "@/lib/margem";
import { Aviso, Bloco, Filtros, Topo } from "@/components/admin/ui";

// Cores do gráfico (validadas para daltonismo): lucro = morango, custo = caramelo
const COR = { lucro: "#b4234f", custo: "#d6a04a" };
const LISTRA = "repeating-linear-gradient(45deg,#d9cfcb 0 4px,#efe9e7 4px 8px)";
const PERIODOS = [
  ["semana", "Semana"],
  ["mes", "Mês"],
  ["ano", "Ano"],
];

function variacao(atual, anterior) {
  if (!anterior) return null;
  return (atual - anterior) / Math.abs(anterior);
}

export default function Financeiro() {
  const [tipo, setTipo] = useState("mes");
  const [ref, setRef] = useState("");
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState("");
  const [foco, setFoco] = useState(null);
  const [ordem, setOrdem] = useState("lucro");

  const carregar = useCallback(async (t, r) => {
    setErro("");
    try {
      setDados(await adminFetch(`/api/admin/financeiro?periodo=${t}${r ? `&ref=${r}` : ""}`));
      setFoco(null);
    } catch (e) {
      setErro(e.message);
    }
  }, []);

  useEffect(() => {
    carregar(tipo, ref);
  }, [tipo, ref, carregar]);

  const t = dados?.totais;
  const maior = Math.max(1, ...(dados?.fatias || []).map((f) => f.faturamento));
  const fatiaFoco = foco != null ? dados?.fatias[foco] : null;

  const ranking = [...(dados?.produtos || [])].sort((a, b) => (b[ordem] ?? -Infinity) - (a[ordem] ?? -Infinity));
  const maiorRank = Math.max(1, ...ranking.map((p) => Math.abs(p[ordem] || 0)));
  const rotuloPeriodo = dados ? dados.periodo.rotulo.charAt(0).toUpperCase() + dados.periodo.rotulo.slice(1) : "...";

  return (
    <Layout>
      <h1>Financeiro</h1>

      <Topo>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Filtros
            rotulo="Período"
            valor={tipo}
            onChange={(v) => {
              setTipo(v);
              setRef("");
            }}
            opcoes={PERIODOS.map(([chave, rotulo]) => ({ chave, rotulo }))}
          />
          <div className="flex items-center gap-1">
            <button className="grid h-11 w-11 place-items-center rounded-full bg-white" aria-label="Período anterior" onClick={() => dados && setRef(dados.periodo.anterior)}>
              <ChevronLeft className="h-5 w-5" />
            </button>
            <p className="min-w-[10rem] text-center text-lg font-semibold">{rotuloPeriodo}</p>
            <button className="grid h-11 w-11 place-items-center rounded-full bg-white" aria-label="Próximo período" onClick={() => dados && setRef(dados.periodo.proximo)}>
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
        {ref && (
          <button className="mt-2 min-h-[2.75rem] text-sm underline" onClick={() => setRef("")}>
            Voltar para o período atual
          </button>
        )}

        {t && (
          <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
            <Numero titulo="Vendas" valor={formatarPreco(t.faturamento)} delta={variacao(t.faturamento, dados.anterior.faturamento)} />
            <Numero titulo="Custo" valor={formatarPreco(t.custo)} detalhe={t.semCusto ? `+ ${formatarPreco(t.semCusto)} sem custo cadastrado` : null} />
            <Numero titulo="Lucro" valor={formatarPreco(t.lucro)} delta={variacao(t.lucro, dados.anterior.lucro)} destaque />
            <Numero titulo="Margem" valor={formatarPercentual(t.margem)} detalhe={`${t.pedidos} pedidos, ticket médio ${formatarPreco(t.ticketMedio)}`} />
          </div>
        )}
      </Topo>

      {erro && (
        <div className="mt-4">
          <Aviso tipo="erro">{erro}</Aviso>
        </div>
      )}

      {t && (
        <>
          <p className="mt-3 text-sm text-[#85695e]">
            Conta só pedidos pagos ou concluídos, pela data de entrega. Comparação com {dados.anterior.rotulo}.
          </p>

          {(dados.pendentes.pedidos > 0 || t.semCusto > 0 || t.custoEstimado) && (
            <div className="mt-4 space-y-2">
              {dados.pendentes.pedidos > 0 && (
                <Aviso tipo="info">
                  Ainda a receber: {dados.pendentes.pedidos} {dados.pendentes.pedidos === 1 ? "pedido" : "pedidos"}, {formatarPreco(dados.pendentes.valor)} (fora das contas acima).
                </Aviso>
              )}
              {t.semCusto > 0 && (
                <Aviso>
                  {formatarPreco(t.semCusto)} em vendas de produtos sem custo cadastrado ficaram fora do lucro e da margem. Cadastre o custo em Produtos.
                </Aviso>
              )}
              {t.custoEstimado && (
                <p className="rounded-2xl bg-[#fbf5f4] px-4 py-3 text-sm text-[#6e5146]">
                  Alguns pedidos foram feitos antes do custo ser cadastrado; para eles usamos o custo atual do produto.
                </p>
              )}
            </div>
          )}

          <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:items-start">
            {/* Gráfico: cada barra é o total vendido, dividido em custo e lucro */}
            <Bloco titulo={`Vendas por ${tipo === "ano" ? "mês" : tipo === "mes" ? "semana" : "dia"}`} ajuda="Cada barra é o total vendido, dividido em custo e lucro. Toque numa barra para ver os valores.">
              <div className="flex flex-wrap gap-4 text-sm">
                <Legenda cor={COR.lucro} texto="Lucro" />
                <Legenda cor={COR.custo} texto="Custo" />
                {t.semCusto > 0 && <Legenda fundo={LISTRA} texto="Vendas sem custo cadastrado" />}
              </div>

              <div className="mt-3 min-h-[2.5rem] text-sm text-[#4a2a1f]" aria-live="polite">
                {fatiaFoco &&
                  (fatiaFoco.faturamento
                    ? `${fatiaFoco.rotulo}: vendas ${formatarPreco(fatiaFoco.faturamento)}, custo ${formatarPreco(fatiaFoco.custo)}, lucro ${formatarPreco(fatiaFoco.lucro)} (${fatiaFoco.pedidos} pedidos)`
                    : `${fatiaFoco.rotulo}: sem vendas`)}
              </div>

              <div className="relative mt-1 h-56 border-b border-[#efe6e6]">
                <div className="absolute inset-0 flex items-end gap-1 sm:gap-2">
                  {dados.fatias.map((f, i) => {
                    const lucro = Math.max(0, f.lucro);
                    const custo = Math.min(f.custo, f.faturamento - f.semCusto);
                    const px = (v) => Math.max(2, Math.round((v / maior) * 208)); // altura em pixels (gráfico de 224px)
                    return (
                      <button
                        key={f.inicio}
                        type="button"
                        className="group flex h-full min-w-0 flex-1 flex-col justify-end rounded-t-md px-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#b4234f]"
                        onMouseEnter={() => setFoco(i)}
                        onFocus={() => setFoco(i)}
                        onClick={() => setFoco(i)}
                        aria-label={`${f.rotulo}: vendas ${formatarPreco(f.faturamento)}, lucro ${formatarPreco(f.lucro)}`}
                      >
                        <span className={`flex w-full flex-col gap-[2px] ${foco === i ? "opacity-100" : foco != null ? "opacity-60" : ""}`}>
                          {f.semCusto > 0 && <span className="block w-full rounded-t" style={{ height: px(f.semCusto), background: LISTRA }} />}
                          {lucro > 0 && (
                            <span className={`block w-full ${f.semCusto > 0 ? "" : "rounded-t"}`} style={{ height: px(lucro), background: COR.lucro }} />
                          )}
                          {custo > 0 && <span className="block w-full" style={{ height: px(custo), background: COR.custo }} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="mt-1 flex gap-1 sm:gap-2">
                {dados.fatias.map((f) => (
                  <span key={f.inicio} className="min-w-0 flex-1 truncate text-center text-xs text-[#85695e]">
                    {f.rotulo}
                  </span>
                ))}
              </div>
            </Bloco>

            {/* Ranking por produto */}
            <Bloco titulo="Mais vendidos" ajuda="Bolos do período, do maior para o menor.">
              <Filtros
                rotulo="Ordenar por"
                valor={ordem}
                onChange={setOrdem}
                opcoes={[
                  { chave: "lucro", rotulo: "Lucro" },
                  { chave: "faturamento", rotulo: "Vendas" },
                  { chave: "quantidade", rotulo: "Quantidade" },
                ]}
              />
              {ranking.length === 0 ? (
                <p className="mt-3 text-[#85695e]">Nenhuma venda confirmada neste período.</p>
              ) : (
                <ol className="mt-3 space-y-3">
                  {ranking.map((p, i) => {
                    const v = p[ordem];
                    const largura = v == null ? 0 : Math.max(2, (Math.abs(v) / maiorRank) * 100);
                    return (
                      <li key={p.id}>
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                          <span className="min-w-0">
                            <span className="mr-1 tabular-nums text-[#85695e]">{i + 1}.</span>
                            <span className="font-semibold">{p.nome}</span>
                          </span>
                          <span className="shrink-0 font-semibold tabular-nums">
                            {ordem === "quantidade" ? `${p.quantidade} un.` : v == null ? "sem custo" : formatarPreco(v)}
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#f6efee]" aria-hidden="true">
                          <div className="h-full rounded-full" style={{ width: `${largura}%`, background: ordem === "lucro" ? COR.lucro : "#4a2a1f" }} />
                        </div>
                        <p className="mt-0.5 text-xs text-[#85695e]">
                          {p.quantidade} un., vendas {formatarPreco(p.faturamento)}
                          {p.lucro != null ? `, lucro ${formatarPreco(p.lucro)} (${formatarPercentual(p.margem)})` : ", sem custo cadastrado"}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </Bloco>
          </div>
        </>
      )}
      {!dados && !erro && <p className="mt-4 text-gray-500">Carregando...</p>}
    </Layout>
  );
}

function Numero({ titulo, valor, delta, detalhe, destaque }) {
  return (
    <div className={`min-w-0 rounded-2xl p-4 ${destaque ? "bg-[#4a2a1f] text-white" : "bg-white"}`}>
      <p className={destaque ? "text-[#f1d5d4]" : "text-[#85695e]"}>{titulo}</p>
      <p className="mt-1 text-xl font-bold tabular-nums sm:text-2xl">{valor}</p>
      {delta != null && Number.isFinite(delta) && (
        <p className={`mt-1 text-sm ${destaque ? "text-[#f1d5d4]" : "text-[#6e5146]"}`}>
          {delta >= 0 ? "▲" : "▼"} {formatarPercentual(Math.abs(delta))} {delta >= 0 ? "a mais" : "a menos"} que o período anterior
        </p>
      )}
      {detalhe && <p className={`mt-1 text-sm ${destaque ? "text-[#f1d5d4]" : "text-[#6e5146]"}`}>{detalhe}</p>}
    </div>
  );
}

function Legenda({ cor, fundo, texto }) {
  return (
    <span className="inline-flex items-center gap-2 text-[#4a2a1f]">
      <span className="h-3 w-3 rounded-sm" style={{ background: fundo || cor }} aria-hidden="true" />
      {texto}
    </span>
  );
}
