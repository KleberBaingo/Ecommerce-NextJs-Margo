import { useEffect, useMemo, useState } from "react";
import Layout from "@/components/Layout";
import { adminFetch } from "@/lib/adminClient";
import { DIAS, formatarData, formatarHora, formatarLimite } from "@/lib/entrega";

export default function Estoque() {
  const [dados, setDados] = useState(null);
  const [valores, setValores] = useState({});
  const [msg, setMsg] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [filtro, setFiltro] = useState("");

  async function carregar() {
    const r = await adminFetch("/api/admin/estoque");
    setDados(r);
    setValores(Object.fromEntries(r.produtos.map((p) => [p.id, p.produzido ?? ""])));
  }
  useEffect(() => {
    carregar().catch((e) => setMsg({ erro: true, texto: e.message }));
  }, []);

  const lista = useMemo(
    () => (dados?.produtos || []).filter((p) => p.nome.toLowerCase().includes(filtro.toLowerCase())),
    [dados, filtro]
  );

  async function salvar() {
    setSalvando(true);
    setMsg(null);
    try {
      await adminFetch("/api/admin/estoque", {
        method: "PUT",
        body: { data: dados.data, itens: Object.entries(valores).map(([id, quantidade]) => ({ id, quantidade })) },
      });
      await carregar();
      setMsg({ texto: "Estoque salvo. O que sobrou já aparece na loja depois do prazo de pedidos." });
    } catch (e) {
      setMsg({ erro: true, texto: e.message });
    }
    setSalvando(false);
  }

  const c = dados?.config;
  const totalSobra = (dados?.produtos || []).reduce((s, p) => s + (p.disponivel || 0), 0);

  return (
    <Layout>
      <h1>Estoque da semana</h1>
      {dados && (
        <div className="max-w-2xl rounded-2xl bg-[#fbf5f4] p-4 text-[#4a2a1f]">
          <p className="text-lg font-semibold">Entrega {formatarData(dados.data)}</p>
          <p className="mt-1 text-[#6e5146]">
            Informe quantas unidades de cada bolo você produziu, de preferência até quinta às 19h. Os pedidos normais vão até{" "}
            {formatarLimite(c)}. Depois disso, quem quiser pode pedir <strong>só o que sobrou</strong> até{" "}
            {formatarHora(c.estoque_ate || "07:00")} de {DIAS[c.dia_entrega ?? 5]}.
          </p>
          <p className="mt-2 font-semibold">{totalSobra > 0 ? `${totalSobra} unidades sobrando para vender.` : "Nada sobrando no estoque ainda."}</p>
        </div>
      )}

      {msg && <p className={`mt-4 max-w-2xl rounded p-3 ${msg.erro ? "bg-red-100 text-red-800" : "bg-green-100 text-green-900"}`}>{msg.texto}</p>}

      {dados && (
        <>
          <input className="mt-4 max-w-sm" placeholder="Buscar bolo" value={filtro} onChange={(e) => setFiltro(e.target.value)} aria-label="Buscar bolo" />
          <div className="mt-2 overflow-x-auto">
            <table className="basic max-w-3xl sm:min-w-[34rem]">
              <thead>
                <tr>
                  <td>Bolo</td>
                  <td className="w-24 text-center sm:w-28">Produzidos</td>
                  <td className="hidden w-24 text-right sm:table-cell">Pedidos</td>
                  <td className="hidden w-24 text-right sm:table-cell">Sobra</td>
                </tr>
              </thead>
              <tbody>
                {lista.map((p) => {
                  const v = valores[p.id];
                  const sobra = v === "" || v == null ? null : Math.max(0, Number(v) - p.pedido);
                  const faltou = v !== "" && v != null && Number(v) < p.pedido;
                  return (
                    <tr key={p.id}>
                      <td>
                        {p.nome}
                        {/* no celular, pedidos e sobra aparecem embaixo do nome */}
                        <span className={`block text-sm sm:hidden ${faltou ? "font-semibold text-red-700" : "text-gray-500"}`}>
                          {p.pedido} {p.pedido === 1 ? "pedido" : "pedidos"}
                          {sobra == null ? "" : faltou ? `, faltam ${p.pedido - Number(v)}` : `, sobra ${sobra}`}
                        </span>
                      </td>
                      <td>
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          max="999"
                          className="!mb-0 text-center"
                          value={v ?? ""}
                          onChange={(e) => setValores({ ...valores, [p.id]: e.target.value })}
                          aria-label={`Produzidos de ${p.nome}`}
                        />
                      </td>
                      <td className="hidden text-right sm:table-cell">{p.pedido}</td>
                      <td className={`hidden text-right font-semibold sm:table-cell ${faltou ? "text-red-700" : ""}`}>
                        {sobra == null ? "—" : faltou ? `faltam ${p.pedido - Number(v)}` : sobra}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <button type="button" className="btn-primary mt-4 w-full text-lg sm:w-auto" disabled={salvando} onClick={salvar}>
            {salvando ? "Salvando..." : "Salvar estoque"}
          </button>
        </>
      )}
      {!dados && !msg && <p className="text-gray-500">Carregando...</p>}
    </Layout>
  );
}
