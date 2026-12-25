import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import AppShell from "@/components/loja/AppShell";
import FotoProduto from "@/components/loja/FotoProduto";
import { AvisoAjustes, useCarrinho, useLimitesEmDia } from "@/components/loja/Carrinho";
import { IconeCalendario, IconeLixeira } from "@/components/loja/Icones";
import { carregarCatalogo, carregarConfig, configPublica } from "@/lib/loja";
import { formatarTelefone } from "@/lib/telefone";
import { situacaoLoja } from "@/lib/estoque";
import { DIAS, formatarData, formatarHora, formatarLimite, formatarPreco } from "@/lib/entrega";
import { lerCliente, salvarCliente, salvarPedido } from "@/lib/clienteLocal";
import { useConta } from "@/lib/useConta";
import BotaoGoogle from "@/components/loja/BotaoGoogle";
import { useSituacaoAtual } from "@/lib/useSituacaoAtual";

export async function getServerSideProps({ res }) {
  res.setHeader("Cache-Control", "private, no-store");
  const [config, { produtos }] = await Promise.all([carregarConfig(), carregarCatalogo()]);
  const situacao = await situacaoLoja(config);
  // Cardápio atual, para conferir a sacola (só o que está à venda)
  const cardapio = Object.fromEntries(
    produtos
      .filter((p) => p.price != null && p.ativo !== false)
      .map((p) => [p.id, { nome: p.name, preco: Number(p.price), imagem: p.product_images?.[0] || null }])
  );
  return {
    props: {
      config: configPublica(config),
      cardapio,
      entrega: situacao.data,
      estoque: situacao.modo === "aberta" ? situacao.disponivel : null,
      previa: situacao.previa || [],
    },
  };
}

const VAZIO = { nome: "", telefone: "", setor: "", observacao: "" };

export default function Sacola({ config, entrega, estoque, previa, cardapio = {} }) {
  const carrinho = useCarrinho();
  const router = useRouter();
  const [form, setForm] = useState(VAZIO);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  const conta = useConta();
  const atualizarSituacao = useSituacaoAtual({ entrega, estoque, previa });
  useLimitesEmDia(estoque);

  // Preenche nome/telefone/setor: da conta (se logado) ou do último pedido neste celular
  useEffect(() => {
    const c = lerCliente();
    setForm({ ...VAZIO, nome: c.nome || "", telefone: formatarTelefone(c.telefone), setor: c.setor || "" });
  }, []);
  useEffect(() => {
    if (!conta.conta) return;
    setForm((f) => ({
      ...f,
      nome: conta.conta.nome || f.nome,
      telefone: formatarTelefone(conta.conta.telefone) || f.telefone,
      setor: conta.conta.setor || f.setor,
    }));
  }, [conta.conta]);

  // Confere a sacola com o cardápio atual: preço, nome e foto em dia
  useEffect(() => {
    if (carrinho.carregado) carrinho.sincronizar(cardapio);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carrinho.carregado, cardapio]);
  const foraDoCardapio = carrinho.itens.filter((i) => !cardapio[i.id]);

  const campo = (k) => ({
    value: form[k],
    onChange: (e) => setForm({ ...form, [k]: k === "telefone" ? formatarTelefone(e.target.value) : e.target.value }),
  });
  const podePedir = config.loja_aberta && !!entrega;
  // Itens da sacola acima do que tem no estoque (normalmente a reserva já ajusta sozinha)
  const maximoDe = (id) => carrinho.maximo(id, estoque);
  const acimaDoEstoque = estoque ? carrinho.itens.filter((i) => cardapio[i.id] && i.quantidade > maximoDe(i.id)) : [];
  function ajustarAoEstoque() {
    for (const i of acimaDoEstoque) carrinho.alterar(i.id, maximoDe(i.id));
  }
  const vazio = carrinho.carregado && carrinho.itens.length === 0;

  async function fazerPedido(e) {
    e?.preventDefault();
    const formEl = document.getElementById("form-pedido");
    if (formEl && !formEl.reportValidity()) return;
    setErro("");
    setEnviando(true);
    try {
      const res = await fetch("/api/pedidos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          sacola: carrinho.sacola,
          itens: carrinho.itens.map((i) => ({ id: i.id, quantidade: i.quantidade })),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        // Estoque mudou enquanto a pessoa montava a sacola: traz os números novos
        if (res.status === 409) await atualizarSituacao();
        throw new Error(json.error || "Não foi possível registrar o pedido. Tente de novo.");
      }
      salvarCliente(form);
      salvarPedido(json.id);
      carrinho.limpar();
      router.push(`/pedido/${json.id}`);
    } catch (err) {
      setErro(err.message);
      setEnviando(false);
    }
  }

  const barraTopo = {
    titulo: "Sacola",
    voltar: "/",
    acao:
      carrinho.itens.length > 0 ? (
        <button
          type="button"
          className="min-h-[2.75rem] px-3 text-lg"
          onClick={() => confirm("Tirar todos os itens da sacola?") && carrinho.limpar()}
        >
          Limpar
        </button>
      ) : null,
  };

  if (!carrinho.carregado) return <AppShell config={config} titulo="Sacola" barraTopo={barraTopo} abas={false} sacolaFlutuante={false} />;

  if (vazio) {
    return (
      <AppShell config={config} titulo="Sacola" barraTopo={barraTopo} sacolaFlutuante={false}>
        <section className="px-6 py-20 text-center">
          <AvisoAjustes className="mb-8 text-left" />
          <p className="text-2xl font-semibold">Sua sacola está vazia</p>
          <p className="mt-2" style={{ color: "var(--cacau-suave)" }}>
            Escolha seus bolos no cardápio.
          </p>
          <Link href="/" className="botao mt-8 w-full">
            Ver cardápio
          </Link>
        </section>
      </AppShell>
    );
  }

  const resumo = (
    <div>
      <p className="titulo-secao text-base">Resumo do pedido</p>
      <dl className="mt-3 space-y-1.5 text-lg">
        <div className="flex justify-between" style={{ color: "var(--cacau-suave)" }}>
          <dt>Subtotal</dt>
          <dd>{formatarPreco(carrinho.total)}</dd>
        </div>
        <div className="flex justify-between" style={{ color: "var(--cacau-suave)" }}>
          <dt>Entrega</dt>
          <dd>Grátis</dd>
        </div>
        <div className="flex justify-between text-xl font-semibold">
          <dt>Total</dt>
          <dd>{formatarPreco(carrinho.total)}</dd>
        </div>
      </dl>
      {podePedir && foraDoCardapio.length > 0 ? (
        <button type="button" className="botao mt-4 w-full" onClick={() => foraDoCardapio.forEach((i) => carrinho.alterar(i.id, 0))}>
          Tirar {foraDoCardapio.length === 1 ? "o bolo que saiu" : "os bolos que saíram"} do cardápio
        </button>
      ) : podePedir && acimaDoEstoque.length > 0 ? (
        <button type="button" className="botao mt-4 w-full" onClick={ajustarAoEstoque}>
          Ajustar ao estoque disponível
        </button>
      ) : podePedir ? (
        <button type="button" className="botao mt-4 w-full" disabled={enviando} onClick={fazerPedido}>
          {enviando ? "Registrando pedido..." : "Fazer pedido e pagar com Pix"}
        </button>
      ) : (
        <p className="mt-4 rounded-xl px-4 py-3 text-center" style={{ background: "var(--fundo)" }}>
          A loja não está recebendo pedidos agora. Sua sacola fica salva.
        </p>
      )}
    </div>
  );

  return (
    <AppShell config={config} titulo="Sacola" barraTopo={barraTopo} abas={false} sacolaFlutuante={false} rodape={resumo}>
      <section className="px-4 pt-6">
        {router.query.fora && (
          <p className="mb-4 rounded-xl px-4 py-3" style={{ background: "#fdecc8", color: "#7a4b00" }}>
            Não estão no cardápio agora e ficaram de fora: {router.query.fora}.
          </p>
        )}
        <AvisoAjustes className="mb-4" />
        {podePedir && <AvisoReserva carrinho={carrinho} />}
        <h2 className="titulo-secao px-1 text-base">Itens do pedido</h2>
        <ul className="mt-4 space-y-4">
          {carrinho.itens.map((i) => (
            <li key={i.id} className="cartao p-4">
              <div className="flex gap-4">
                <div className="relative shrink-0">
                  <FotoProduto produto={i} className="h-24 w-24 rounded-2xl" tamanho="text-3xl" />
                  <span
                    className="absolute bottom-1.5 left-1.5 grid h-7 min-w-7 place-items-center rounded-full px-1 text-sm font-bold text-white"
                    style={{ background: "var(--cacau)" }}
                  >
                    {i.quantidade}
                  </span>
                </div>
                <div>
                  <p className="text-[1.15rem] leading-snug tracking-wide">{i.nome}</p>
                  {!cardapio[i.id] && (
                    <p className="mt-1 text-sm font-semibold" style={{ color: "var(--morango)" }}>
                      Saiu do cardápio
                    </p>
                  )}
                  {cardapio[i.id] && estoque && i.quantidade > maximoDe(i.id) && (
                    <p className="mt-1 text-sm font-semibold" style={{ color: "var(--morango)" }}>
                      {maximoDe(i.id) === 0 ? "Esgotado" : `Só restam ${maximoDe(i.id)}`}
                    </p>
                  )}
                  {cardapio[i.id] && estoque && i.quantidade > 0 && i.quantidade === maximoDe(i.id) && (
                    <p className="mt-1 text-sm" style={{ color: "var(--cacau-suave)" }}>
                      Você pegou as últimas unidades
                    </p>
                  )}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="text-lg" style={{ color: "var(--morango)" }}>
                  {formatarPreco(i.preco * i.quantidade)}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="grid h-12 w-12 place-items-center rounded-xl"
                    style={{ background: "var(--rosa)" }}
                    onClick={() => carrinho.alterar(i.id, i.quantidade - 1)}
                    aria-label={i.quantidade === 1 ? `Remover ${i.nome}` : `Diminuir ${i.nome}`}
                  >
                    {i.quantidade === 1 ? <IconeLixeira className="h-6 w-6" /> : <span className="text-2xl">−</span>}
                  </button>
                  <span className="w-8 text-center text-lg" aria-live="polite">
                    {i.quantidade}
                  </span>
                  <button
                    type="button"
                    className="grid h-12 w-12 place-items-center rounded-xl text-2xl disabled:opacity-30"
                    style={{ background: "var(--rosa)" }}
                    disabled={!!estoque && i.quantidade >= maximoDe(i.id)}
                    onClick={() => carrinho.alterar(i.id, i.quantidade + 1)}
                    aria-label={`Aumentar ${i.nome}`}
                  >
                    +
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <Link href="/" className="mt-6 block text-center text-lg" style={{ color: "var(--rosa-forte)" }}>
          Adicionar mais itens
        </Link>
      </section>

      {podePedir && (
        <form id="form-pedido" onSubmit={fazerPedido} className="mt-8 space-y-4 px-4">
          <div className="cartao flex items-center gap-3 p-4">
            <IconeCalendario className="h-7 w-7 shrink-0" />
            <p>
              Entrega <strong>{formatarData(entrega)}</strong>
              {config.empresa ? ` na ${config.empresa}` : ""}.{" "}
              Pedidos até {formatarLimite(config)}. Depois de fazer o pedido, você tem 30 minutos para pagar o Pix.
            </p>
          </div>

          <h2 className="titulo-secao px-1 pt-2 text-base">Seus dados</h2>
          {!conta.carregando && !conta.logado && (
            <div className="cartao p-4">
              <p style={{ color: "var(--cacau-suave)" }}>
                Entre com Google para salvar este pedido e seus dados na sua conta. Ou continue sem login.
              </p>
              <BotaoGoogle className="mt-3" />
            </div>
          )}
          {conta.logado && (
            <p className="px-1 text-sm" style={{ color: "var(--cacau-suave)" }}>
              Pedido salvo na conta {conta.usuario.email}.
            </p>
          )}
          <label className="block">
            <span className="mb-1 block">Nome</span>
            <input className="campo" required minLength={2} maxLength={80} autoComplete="name" {...campo("nome")} />
          </label>
          <label className="block">
            <span className="mb-1 block">WhatsApp</span>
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
            <span className="mb-1 block">Setor ou andar</span>
            <input className="campo" maxLength={80} placeholder="Para a entrega chegar até você" {...campo("setor")} />
          </label>
          <label className="block">
            <span className="mb-1 block">Observação (opcional)</span>
            <textarea className="campo" rows={2} maxLength={500} {...campo("observacao")} />
          </label>

          {erro && (
            <p role="alert" className="rounded-xl px-4 py-3 font-medium text-white" style={{ background: "var(--morango)" }}>
              {erro}
            </p>
          )}
          {/* permite enviar com Enter no teclado */}
          <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
        </form>
      )}
    </AppShell>
  );
}

// Quanto tempo os bolos da sacola ficam separados para esta pessoa
function AvisoReserva({ carrinho }) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);
  const expira = carrinho.reserva?.expira_em ? new Date(carrinho.reserva.expira_em).getTime() : null;
  if (!carrinho.itens.length || !carrinho.reserva?.aberta) return null;
  if (!expira || expira <= agora) {
    return (
      <div className="mb-4 rounded-xl px-4 py-3" style={{ background: "#fdecc8", color: "#7a4b00" }} role="status">
        <p>O tempo de separação acabou e os bolos voltaram para o estoque.</p>
        <button type="button" className="mt-1 min-h-[2.75rem] font-semibold underline" onClick={carrinho.reservarDeNovo}>
          Separar de novo
        </button>
      </div>
    );
  }
  const minutos = Math.max(1, Math.ceil((expira - agora) / 60000));
  const hora = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(expira);
  return (
    <p className="mb-4 rounded-xl px-4 py-3" style={{ background: "#e1f2e5", color: "#1f6a35" }} role="status">
      Seus bolos estão separados até <strong>{hora}</strong> (faltam {minutos} min). Faça o pedido antes disso.
    </p>
  );
}
