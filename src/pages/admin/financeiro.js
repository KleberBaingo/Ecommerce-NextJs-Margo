import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Layout from "@/components/Layout";
import { adminFetch } from "@/lib/adminClient";
import { formatarPreco } from "@/lib/entrega";
import { formatarPercentual } from "@/lib/margem";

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

  return (
    <Layout>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="!mb-0">Financeiro</h1>
        <div className="inline-flex rounded-xl bg-[#fbf5f4] p-1" role="tablist" aria-label="Período">
          {PERIODOS.map(([v, r]) => (
            <button
              key={v}
              role="tab"
              aria-selected={tipo === v}
              onClick={() => {
                setTipo(v);
                setRef("");
              }}
              className={`rounded-lg px-4 py-1.5 font-semibold ${tipo === v ? "bg-white text-[#4a2a1f] shadow-sm" : "text-[#85695e]"}`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <button className="rounded-lg p-2 hover:bg-[#fbf5f4]" aria-label="Período anterior" onClick={() => dados && setRef(dados.periodo.anterior)}>
          <ChevronLeft className="h-5 w-5" />
        </button>
        <p className="min-w-[12rem] text-center text-lg font-semibold">{dados ? dados.periodo.rotulo.charAt(0).toUpperCase() + dados.periodo.rotulo.slice(1) : "..."}</p>
        <button className="rounded-lg p-2 hover:bg-[#fbf5f4]" aria-label="Próximo período" onClick={() => dados && setRef(dados.periodo.proximo)}>
          <ChevronRight className="h-5 w-5" />
        </button>
        {ref && (
          <button className="ml-2 text-sm text-[#85695e] underline" onClick={() => setRef("")}>
            Voltar para hoje
          </button>
        )}
      </div>

      {erro && <p className="mt-3 rounded bg-red-100 p-2 text-red-800">{erro}</p>}

      {t && (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Numero titulo="Vendas" valor={formatarPreco(t.faturamento)} delta={variacao(t.faturamento, dados.anterior.faturamento)} />
            <Numero titulo="Custo" valor={formatarPreco(t.custo)} detalhe={t.semCusto ? `+ ${formatarPreco(t.semCusto)} sem custo cadastrado` : null} />
            <Numero titulo="Lucro" valor={formatarPreco(t.lucro)} delta={variacao(t.lucro, dados.anterior.lucro)} destaque />
            <Numero titulo="Margem" valor={formatarPercentual(t.margem)} detalhe={`${t.pedidos} pedidos, ticket médio ${formatarPreco(t.ticketMedio)}`} />
          </div>
          <p className="mt-2 text-sm text-[#85695e]">
            Conta só pedidos com pagamento confirmado ou concluídos, pela data de entrega. Comparação com {dados.anterior.rotulo}.
          </p>

          {(dados.pendentes.pedidos > 0 || t.semCusto > 0 || t.custoEstimado) && (
            <div className="mt-4 space-y-2">
              {dados.pendentes.pedidos > 0 && (
                <p className="rounded-xl bg-[#dcecf9] px-4 py-2 text-[#174a73]">
                  Ainda a receber: {dados.pendentes.pedidos} {dados.pendentes.pedidos === 1 ? "pedido" : "pedidos"}, {formatarPreco(dados.pendentes.valor)} (não entram nas contas acima).
                </p>
              )}
              {t.semCusto > 0 && (
                <p className="rounded-xl bg-amber-50 px-4 py-2 text-amber-900">
                  {formatarPreco(t.semCusto)} em vendas de produtos sem custo cadastrado ficaram fora do lucro e da margem. Cadastre o custo em Produtos.
                </p>
              )}
              {t.custoEstimado && (
                <p className="rounded-xl bg-[#fbf5f4] px-4 py-2 text-[#6e5146]">
                  Alguns pedidos foram feitos antes do custo ser cadastrado; para eles usamos o custo atual do produto.
                </p>
              )}
            </div>
          )}

          {/* Gráfico: cada barra é o total vendido, dividido em custo e lucro */}
          <section className="mt-8">
            <h2 className="font-semibold">
              Vendas por {tipo === "ano" ? "mês" : tipo === "mes" ? "semana" : "dia"}, divididas em custo e lucro
            </h2>
            <div className="mt-2 flex flex-wrap gap-4 text-sm">
              <Legenda cor={COR.lucro} texto="Lucro" />
              <Legenda cor={COR.custo} texto="Custo" />
              {t.semCusto > 0 && <Legenda fundo={LISTRA} texto="Vendas sem custo cadastrado" />}
            </div>

            <div className="mt-3 h-6 text-sm text-[#4a2a1f]" aria-live="polite">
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
                          <span
                            className={`block w-full ${f.semCusto > 0 ? "" : "rounded-t"}`}
                            style={{ height: px(lucro), background: COR.lucro }}
                          />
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
          </section>

          {/* Tabela por produto */}
          <section className="mt-8">
            <h2 className="mb-2 font-semibold">Por produto</h2>
            {dados.produtos.length === 0 ? (
              <p className="text-[#85695e]">Nenhuma venda confirmada neste período.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="basic min-w-[36rem]">
                  <thead>
                    <tr>
                      <td>Produto</td>
                      <td className="text-right">Qtd.</td>
                      <td className="text-right">Vendas</td>
                      <td className="text-right">Custo</td>
                      <td className="text-right">Lucro</td>
                      <td className="text-right">Margem</td>
                    </tr>
                  </thead>
                  <tbody>
                    {dados.produtos.map((p) => (
                      <tr key={p.id}>
                        <td>{p.nome}</td>
                        <td className="text-right">{p.quantidade}</td>
                        <td className="whitespace-nowrap text-right">{formatarPreco(p.faturamento)}</td>
                        <td className="whitespace-nowrap text-right">{p.semCusto ? "sem custo" : formatarPreco(p.custo)}</td>
                        <td className="whitespace-nowrap text-right">{p.lucro == null ? "—" : formatarPreco(p.lucro)}</td>
                        <td className="whitespace-nowrap text-right">{formatarPercentual(p.margem)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
      {!dados && !erro && <p className="mt-4 text-gray-500">Carregando...</p>}
    </Layout>
  );
}

function Numero({ titulo, valor, delta, detalhe, destaque }) {
  return (
    <div className={`rounded-2xl p-4 ${destaque ? "bg-[#4a2a1f] text-white" : "bg-[#fbf5f4]"}`}>
      <p className={destaque ? "text-[#f1d5d4]" : "text-[#85695e]"}>{titulo}</p>
      <p className="mt-1 text-xl font-bold sm:text-2xl">{valor}</p>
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
