import { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/loja/AppShell";
import { SeloStatus } from "@/components/loja/status";
import { carregarConfig, configPublica } from "@/lib/loja";
import { formatarData, formatarPreco } from "@/lib/entrega";
import { lerPedidos } from "@/lib/clienteLocal";
import { useConta } from "@/lib/useConta";
import BotaoGoogle from "@/components/loja/BotaoGoogle";

export async function getServerSideProps() {
  return { props: { config: configPublica(await carregarConfig()) } };
}

export default function MeusPedidos({ config }) {
  const [locais, setLocais] = useState(null);
  const [erro, setErro] = useState("");
  const conta = useConta({ comPedidos: true });
  const pedidos = conta.logado ? conta.pedidos : locais;
  const setPedidos = setLocais;

  useEffect(() => {
    if (conta.carregando || conta.logado) return;
    const ids = lerPedidos();
    if (!ids.length) return setPedidos([]);
    fetch(`/api/pedidos?ids=${ids.join(",")}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setPedidos)
      .catch(() => setErro("Não foi possível carregar seus pedidos. Puxe a tela para atualizar."));
  }, [conta.carregando, conta.logado]);

  return (
    <AppShell config={config} titulo="Pedidos" barraTopo={{ titulo: "Pedidos" }}>
      <section className="px-4 pt-6">
        {erro && <p className="px-1">{erro}</p>}
        {!pedidos && !erro && <p className="px-1" style={{ color: "var(--cacau-suave)" }}>Carregando...</p>}
        {pedidos?.length === 0 && (
          <div className="px-2 py-16 text-center">
            <p className="text-2xl font-semibold">Nenhum pedido por aqui</p>
            <p className="mt-2" style={{ color: "var(--cacau-suave)" }}>
              {conta.logado
                ? "Os pedidos feitos com a sua conta aparecem aqui."
                : "Os pedidos feitos neste celular aparecem aqui. Entre com Google para ver em qualquer aparelho."}
            </p>
            {!conta.logado && <BotaoGoogle className="mt-6" />}
            <Link href="/" className="botao mt-8 w-full">
              Ver cardápio
            </Link>
          </div>
        )}
        <ul className="space-y-4">
          {pedidos?.map((p) => (
            <li key={p.id}>
              <Link href={`/pedido/${p.id}`} className="cartao block p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-lg font-semibold">Pedido #{p.codigo}</p>
                  <SeloStatus status={p.status} />
                </div>
                <p className="mt-1" style={{ color: "var(--cacau-suave)" }}>
                  Entrega {formatarData(p.data_entrega)}
                </p>
                <p className="mt-2 text-lg">
                  {p.quantidade} {p.quantidade === 1 ? "item" : "itens"}, {formatarPreco(p.total)}
                </p>
                {p.codigo_entrega && (
                  <p className="mt-3 inline-block rounded-xl px-3 py-1.5 font-semibold" style={{ background: "var(--fundo)" }}>
                    Código de entrega: <span className="font-mono tracking-widest">{p.codigo_entrega}</span>
                  </p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </AppShell>
  );
}
