import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import QRCode from "qrcode";
import AppShell from "@/components/loja/AppShell";
import { SeloStatus } from "@/components/loja/status";
import PedirDeNovo from "@/components/loja/PedirDeNovo";
import { carregarConfig, carregarPedido, configPublica } from "@/lib/loja";
import { formatarData, formatarPreco } from "@/lib/entrega";
import { salvarPedido } from "@/lib/clienteLocal";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getServerSideProps({ params, res }) {
  res.setHeader("Cache-Control", "private, no-store");
  if (!UUID.test(params.id)) return { notFound: true };
  const config = await carregarConfig();
  const dados = await carregarPedido(params.id, config);
  if (!dados) return { notFound: true };
  // O Pix só é gerado enquanto o pedido espera pagamento
  const aguardando = dados.pedido.status === "aguardando_pagamento";
  const pix = aguardando ? dados.pix : null;
  const qr = pix
    ? await QRCode.toDataURL(pix, { margin: 1, width: 560, color: { dark: "#4a2a1f", light: "#ffffff" } })
    : null;
  return { props: { config: configPublica(config), pedido: dados.pedido, whatsapp: dados.whatsapp, pix, qr } };
}

export default function Pedido({ config, pedido, pix, qr, whatsapp }) {
  const router = useRouter();
  const [copiado, setCopiado] = useState(false);
  const [enviando, setEnviando] = useState(null);
  const [erro, setErro] = useState("");
  const primeiroNome = pedido.cliente_nome.split(" ")[0];
  const status = pedido.status;

  // Garante que o pedido aparece em "Pedidos" neste celular
  useEffect(() => salvarPedido(pedido.id), [pedido.id]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(pix);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 3000);
    } catch {
      window.prompt("Copie o código Pix:", pix);
    }
  }

  async function agir(acao) {
    const pergunta =
      acao === "cancelar"
        ? `Cancelar o pedido #${pedido.codigo}? Ele continua no seu histórico, mas não será entregue.`
        : "Confirma que já fez o Pix? A Margo vai conferir o pagamento.";
    if (!confirm(pergunta)) return;
    setErro("");
    setEnviando(acao);
    try {
      const r = await fetch(`/api/pedidos/${pedido.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao }),
      });
      const json = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(json.error || "Não foi possível atualizar o pedido.");
      await router.replace(router.asPath, undefined, { scroll: false });
    } catch (e) {
      setErro(e.message);
    }
    setEnviando(null);
  }

  const titulo = {
    aguardando_pagamento: `Falta só o Pix, ${primeiroNome}`,
    pagamento_informado: `Recebemos seu aviso, ${primeiroNome}`,
    pago: "Pagamento confirmado",
    entregue: `Obrigado, ${primeiroNome}!`,
    cancelado: "Pedido cancelado",
    nao_pago: "Pedido não pago",
  }[status];

  const mensagem = {
    pagamento_informado: "Assim que a Margo conferir o Pix, seu pedido fica garantido. Se ainda não mandou o comprovante, envie pelo WhatsApp.",
    pago: "Seu pedido está garantido. Na entrega, mostre o código abaixo para receber.",
    entregue: "Pedido entregue e concluído. Bom apetite!",
    cancelado:
      pedido.cancelado_por === "cliente"
        ? "Você cancelou este pedido. Ele fica aqui no histórico, mas não será entregue."
        : "Este pedido foi cancelado pela loja. Fale com a gente pelo WhatsApp se tiver dúvidas.",
    nao_pago:
      "O prazo de 30 minutos para pagar o Pix acabou e os bolos voltaram para o estoque. Se você já pagou, fale com a loja pelo WhatsApp. Para pedir de novo, toque no botão abaixo.",
  }[status];

  return (
    <AppShell config={config} titulo={`Pedido #${pedido.codigo}`} barraTopo={{ titulo: `Pedido #${pedido.codigo}`, voltar: "/pedidos" }}>
      <section className="px-5 pt-6">
        <div className="flex items-center justify-between gap-3">
          <p style={{ color: "var(--cacau-suave)" }}>Entrega {formatarData(pedido.data_entrega)}</p>
          <SeloStatus status={status} />
        </div>
        <h2 className="mt-2 text-[1.7rem] font-semibold leading-tight">{titulo}</h2>
        {mensagem && <p className="mt-2 text-lg">{mensagem}</p>}
      </section>

      {erro && (
        <p role="alert" className="mx-4 mt-4 rounded-xl px-4 py-3 font-medium text-white" style={{ background: "var(--morango)" }}>
          {erro}
        </p>
      )}

      {status === "aguardando_pagamento" && pedido.pagar_ate && <PrazoPix ate={pedido.pagar_ate} onFim={() => router.replace(router.asPath, undefined, { scroll: false })} />}

      {status === "aguardando_pagamento" && (
        <ol className="mt-6 space-y-5 px-4">
          <li className="cartao p-5">
            <h3 className="text-lg font-semibold">1. Pague {formatarPreco(pedido.total)} no Pix</h3>
            {pix ? (
              <>
                <img src={qr} alt={`QR Code Pix de ${formatarPreco(pedido.total)}`} className="mx-auto mt-4 aspect-square w-full max-w-[260px]" />
                <p className="mt-4 text-center" style={{ color: "var(--cacau-suave)" }}>
                  Escaneie no app do banco ou use o copia e cola:
                </p>
                <p className="mt-3 break-all rounded-xl px-3 py-2 font-mono text-xs" style={{ background: "var(--fundo)" }}>
                  {pix}
                </p>
                <button type="button" onClick={copiar} className="botao-rosa mt-3 w-full">
                  {copiado ? "Código copiado" : "Copiar código Pix"}
                </button>
              </>
            ) : (
              <p className="mt-2">O Pix ainda não foi configurado pela loja. Combine o pagamento pelo WhatsApp.</p>
            )}
          </li>
          <li className="cartao p-5">
            <h3 className="text-lg font-semibold">2. Avise que pagou</h3>
            <p className="mt-1" style={{ color: "var(--cacau-suave)" }}>
              Depois do Pix, toque no botão e mande o comprovante pelo WhatsApp.
            </p>
            <button type="button" className="botao mt-4 w-full" disabled={!!enviando} onClick={() => agir("informar_pagamento")}>
              {enviando === "informar_pagamento" ? "Avisando..." : "Já paguei o Pix"}
            </button>
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="botao-rosa mt-3 w-full">
                Enviar comprovante no WhatsApp
              </a>
            )}
          </li>
        </ol>
      )}

      {status === "pago" && pedido.codigo_entrega && (
        <section className="mt-6 px-4">
          <div className="rounded-[1.6rem] p-6 text-center text-white" style={{ background: "var(--cacau)" }}>
            <p className="text-lg">Código de entrega</p>
            <p className="mt-2 font-mono text-6xl font-bold tracking-[0.3em]" aria-label={`Código ${pedido.codigo_entrega.split("").join(" ")}`}>
              {pedido.codigo_entrega}
            </p>
            <p className="mt-3 opacity-80">Mostre para quem entregar seu pedido.</p>
          </div>
        </section>
      )}

      {status === "pagamento_informado" && whatsapp && (
        <section className="mt-6 px-4">
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="botao w-full">
            Enviar comprovante no WhatsApp
          </a>
        </section>
      )}

      <section className="mt-8 px-5">
        <h3 className="titulo-secao text-base">Resumo do pedido</h3>
        <ul className={`mt-3 space-y-2 text-lg ${status === "cancelado" || status === "nao_pago" ? "line-through opacity-60" : ""}`}>
          {pedido.itens.map((i) => (
            <li key={i.id} className="flex justify-between gap-4">
              <span>
                {i.quantidade}× {i.nome}
              </span>
              <span>{formatarPreco(i.preco * i.quantidade)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between border-t pt-3 text-xl font-semibold" style={{ borderColor: "var(--linha)" }}>
          <span>Total</span>
          <span>{formatarPreco(pedido.total)}</span>
        </div>
        {status !== "aguardando_pagamento" && <PedirDeNovo itens={pedido.itens} className="mt-6" />}
      </section>

      {status === "aguardando_pagamento" && (
        <section className="px-5 pt-10 text-center">
          <button
            type="button"
            className="min-h-[2.75rem] px-4 text-base font-semibold underline"
            style={{ color: "var(--morango)" }}
            disabled={!!enviando}
            onClick={() => agir("cancelar")}
          >
            {enviando === "cancelar" ? "Cancelando..." : "Cancelar pedido"}
          </button>
        </section>
      )}
      {status === "pagamento_informado" && (
        <p className="px-5 pt-10 text-center text-sm" style={{ color: "var(--cacau-suave)" }}>
          Precisa cancelar? Como o pagamento já foi informado, fale com a Margo pelo WhatsApp.
        </p>
      )}
    </AppShell>
  );
}

// Contagem regressiva do prazo para pagar o Pix
function PrazoPix({ ate, onFim }) {
  const fim = new Date(ate).getTime();
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const resta = Math.max(0, fim - agora);
  useEffect(() => {
    if (resta === 0) {
      const t = setTimeout(onFim, 1500); // o servidor marca como não pago
      return () => clearTimeout(t);
    }
  }, [resta === 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const min = Math.floor(resta / 60000);
  const seg = Math.floor((resta % 60000) / 1000);
  const hora = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(fim);
  const pouco = resta < 5 * 60000;
  return (
    <div
      className="mx-4 mt-5 flex items-center justify-between gap-3 rounded-2xl px-4 py-3"
      style={{ background: pouco ? "#fde2e2" : "#fdecc8", color: pouco ? "#9b1c1c" : "#7a4b00" }}
      role="timer"
      aria-live="off"
    >
      <p className="text-[0.95rem] leading-snug">
        Pague e toque em <strong>“Já paguei o Pix”</strong> até <strong>{hora}</strong>. Depois disso o pedido é cancelado e os bolos voltam para o estoque.
      </p>
      <span className="shrink-0 rounded-xl bg-white px-3 py-2 font-mono text-xl font-semibold tabular-nums">
        {String(min).padStart(2, "0")}:{String(seg).padStart(2, "0")}
      </span>
    </div>
  );
}
