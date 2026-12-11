import { useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Layout from "@/components/Layout";
import { supabase } from "@/lib/supabase";
import { formatarPreco } from "@/lib/entrega";
import { calcularMargem, faixaMargem, formatarPercentual } from "@/lib/margem";

export default function Produtos() {
  const [produtos, setProdutos] = useState(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    supabase
      .from("produtos")
      .select("*")
      .order("name")
      .then(({ data, error }) => (error ? setErro(error.message) : setProdutos(data)));
  }, []);

  const semCusto = (produtos || []).filter((p) => p.custo == null).length;

  return (
    <Layout>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="!mb-0">Produtos</h1>
        <Link href="/admin/products/new" className="btn-primary inline-flex items-center gap-2 py-2">
          <Plus className="h-4 w-4" /> Adicionar produto
        </Link>
      </div>

      {erro && <p className="mt-3 rounded bg-red-100 p-2 text-red-800">{erro}</p>}
      {semCusto > 0 && (
        <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-amber-900">
          {semCusto} {semCusto === 1 ? "produto está" : "produtos estão"} sem custo cadastrado. Sem o custo, o lucro desses
          produtos não entra no painel financeiro.
        </p>
      )}

      <ul className="mt-4 space-y-3 md:hidden">
        {produtos?.map((p) => {
          const r = calcularMargem(p.price, p.custo);
          const faixa = faixaMargem(r?.margem ?? null);
          return (
            <li key={p.id} className="rounded-2xl border border-[#efe6e6] p-4">
              <p className="font-semibold leading-snug">{p.name}</p>
              <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
                <div><dt className="text-gray-500">Preço</dt><dd>{p.price == null ? "—" : formatarPreco(p.price)}</dd></div>
                <div><dt className="text-gray-500">Custo</dt><dd>{p.custo == null ? "—" : formatarPreco(p.custo)}</dd></div>
                <div><dt className="text-gray-500">Lucro</dt><dd>{r ? formatarPreco(r.lucro) : "—"}</dd></div>
              </dl>
              <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${faixa.cor}`}>
                {r ? `Margem ${formatarPercentual(r.margem)} (${faixa.rotulo.toLowerCase()})` : faixa.rotulo}
              </span>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link href={"/admin/products/edit/" + p.id} className="btn-primary">
                  <Pencil className="h-4 w-4" /> Editar
                </Link>
                <Link href={"/admin/products/delete/" + p.id} className="btn-red">
                  <Trash2 className="h-4 w-4" /> Excluir
                </Link>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 hidden overflow-x-auto md:block">
        <table className="basic min-w-[40rem]">
          <thead>
            <tr>
              <td>Produto</td>
              <td className="text-right">Preço</td>
              <td className="text-right">Custo</td>
              <td className="text-right">Lucro</td>
              <td>Margem</td>
              <td />
            </tr>
          </thead>
          <tbody>
            {produtos?.map((p) => {
              const r = calcularMargem(p.price, p.custo);
              const faixa = faixaMargem(r?.margem ?? null);
              return (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td className="whitespace-nowrap text-right">{p.price == null ? "—" : formatarPreco(p.price)}</td>
                  <td className="whitespace-nowrap text-right">{p.custo == null ? "—" : formatarPreco(p.custo)}</td>
                  <td className="whitespace-nowrap text-right">{r ? formatarPreco(r.lucro) : "—"}</td>
                  <td className="whitespace-nowrap">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${faixa.cor}`}>
                      {r ? `${formatarPercentual(r.margem)} (${faixa.rotulo.toLowerCase()})` : faixa.rotulo}
                    </span>
                  </td>
                  <td className="whitespace-nowrap">
                    <Link href={"/admin/products/edit/" + p.id}>
                      <Pencil className="h-4 w-4" /> Editar
                    </Link>
                    <Link href={"/admin/products/delete/" + p.id}>
                      <Trash2 className="h-4 w-4" /> Excluir
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!produtos && !erro && <p className="mt-4 text-gray-500">Carregando...</p>}
    </Layout>
  );
}
