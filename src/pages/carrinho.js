import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import LojaLayout from "@/components/loja/LojaLayout";
import FotoProduto from "@/components/loja/FotoProduto";
import Quantidade from "@/components/loja/Quantidade";
import { useCarrinho } from "@/components/loja/Carrinho";
import { carregarConfig, configPublica, entregaAtual } from "@/lib/loja";
import { formatarData, formatarLimite, formatarPreco } from "@/lib/entrega";

export async function getServerSideProps() {
  const config = await carregarConfig();
  return { props: { config: configPublica(config), entrega: entregaAtual(config) } };
}

const CHAVE_CLIENTE = "margo-cliente";

function lerCliente() {
  try {
    return JSON.parse(window.localStorage.getItem(CHAVE_CLIENTE) || "{}");
  } catch {
    return {};
  }
}

export default function Carrinho({ config, entrega }) {
  const carrinho = useCarrinho();
  const router = useRouter();
  const [form, setForm] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  // Preenche nome/telefone/setor usados no último pedido
  useEffect(() => {
    const c = lerCliente();
    setForm({ nome: c.nome || "", telefone: c.telefone || "", setor: c.setor || "", observacao: "" });
  }, []);
  const dados = form || { nome: "", telefone: "", setor: "", observacao: "" };
  const campo = (k) => ({
    value: dados[k],
    onChange: (e) => setForm({ ...dados, [k]: e.target.value }),
  });

  const podePedir = config.loja_aberta && !!entrega;

  async function fazerPedido(e) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      const res = await fetch("/api/pedidos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...dados,
          itens: carrinho.itens.map((i) => ({ id: i.id, quantidade: i.quantidade })),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Não foi possível registrar o pedido. Tente de novo.");
      try {
        window.localStorage.setItem(
          CHAVE_CLIENTE,
          JSON.stringify({ nome: dados.nome, telefone: dados.telefone, setor: dados.setor })
        );
      } catch {}
      carrinho.limpar();
      router.push(`/pedido/${json.id}`);
    } catch (err) {
      setErro(err.message);
      setEnviando(false);
    }
  }

  if (!carrinho.carregado) return <LojaLayout config={config} titulo="Seu pedido" esconderCarrinho />;

  if (carrinho.itens.length === 0) {
    return (
      <LojaLayout config={config} titulo="Seu pedido" esconderCarrinho>
        <section className="py-16 text-center">
          <h1 className="fonte-marca text-4xl">Seu pedido está vazio</h1>
          <p className="mt-3">Escolha seus bolos no cardápio.</p>
          <Link href="/" className="botao mt-8">
            Ver cardápio
          </Link>
        </section>
      </LojaLayout>
    );
  }

  return (
    <LojaLayout config={config} titulo="Seu pedido" esconderCarrinho>
      <Link href="/" className="mt-6 inline-block text-sm font-semibold" style={{ color: "var(--morango)" }}>
        ← Continuar escolhendo
      </Link>
      <h1 className="fonte-marca mt-4 text-4xl">Seu pedido</h1>

      <ul className="mt-6 divide-y" style={{ borderColor: "var(--glace)" }}>
        {carrinho.itens.map((i) => (
          <li key={i.id} className="flex items-center gap-3 py-4" style={{ borderColor: "var(--glace)" }}>
            <FotoProduto produto={i} className="h-16 w-16 shrink-0 rounded-xl" tamanho="text-2xl" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-snug">{i.nome}</p>
              <p className="text-sm" style={{ color: "var(--cacau-suave)" }}>
                {formatarPreco(i.preco)} cada
              </p>
            </div>
            <Quantidade valor={i.quantidade} onChange={(q) => carrinho.alterar(i.id, q)} />
          </li>
        ))}
      </ul>

      <div className="mt-2 flex items-baseline justify-between border-t pt-4" style={{ borderColor: "var(--cacau)" }}>
        <span className="text-lg font-semibold">Total</span>
        <span className="text-2xl font-bold">{formatarPreco(carrinho.total)}</span>
      </div>

      {podePedir ? (
        <form onSubmit={fazerPedido} className="mt-10 space-y-4">
          <div className="rounded-2xl px-4 py-3" style={{ background: "var(--glace)" }}>
            Entrega <strong>{formatarData(entrega)}</strong>
            {config.empresa ? ` na ${config.empresa}` : ""}. Pedidos até {formatarLimite(config)}.
          </div>

          <label className="block">
            <span className="mb-1 block font-semibold">Seu nome</span>
            <input className="campo" required minLength={2} maxLength={80} autoComplete="name" {...campo("nome")} />
          </label>
          <label className="block">
            <span className="mb-1 block font-semibold">WhatsApp</span>
            <input
              className="campo"
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="(11) 91234-5678"
              maxLength={30}
              {...campo("telefone")}
            />
          </label>
          <label className="block">
            <span className="mb-1 block font-semibold">Setor ou andar</span>
            <span className="mb-1 block text-sm" style={{ color: "var(--cacau-suave)" }}>
              Para a entrega chegar até você.
            </span>
            <input className="campo" maxLength={80} {...campo("setor")} />
          </label>
          <label className="block">
            <span className="mb-1 block font-semibold">Observação (opcional)</span>
            <textarea className="campo" rows={2} maxLength={500} {...campo("observacao")} />
          </label>

          {erro && (
            <p role="alert" className="rounded-xl px-4 py-3 font-medium text-white" style={{ background: "var(--morango-escuro)" }}>
              {erro}
            </p>
          )}

          <button type="submit" className="botao w-full py-4 text-lg" disabled={enviando}>
            {enviando ? "Registrando pedido..." : `Fazer pedido de ${formatarPreco(carrinho.total)}`}
          </button>
          <p className="text-center text-sm" style={{ color: "var(--cacau-suave)" }}>
            Na próxima tela aparece o Pix para pagamento.
          </p>
        </form>
      ) : (
        <p className="mt-10 rounded-2xl px-4 py-3" style={{ background: "var(--glace)" }}>
          A loja não está recebendo pedidos agora. Seu carrinho fica salvo para quando reabrir.
        </p>
      )}
    </LojaLayout>
  );
}
