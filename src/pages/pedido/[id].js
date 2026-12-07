import { useEffect, useState } from "react";
import QRCode from "qrcode";
import AppShell from "@/components/loja/AppShell";
import { SeloStatus } from "@/components/loja/status";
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
  const qr = dados.pix
    ? await QRCode.toDataURL(dados.pix, { margin: 1, width: 560, color: { dark: "#4a2a1f", light: "#ffffff" } })
    : null;
  return { props: { config: configPublica(config), ...dados, qr } };
}

const MENSAGEM = {
  pago: "Pagamento confirmado. Seu pedido está garantido.",
  entregue: "Pedido entregue. Bom apetite!",
  cancelado: "Este pedido foi cancelado. Fale com a gente pelo WhatsApp se tiver dúvidas.",
};

export default function Pedido({ config, pedido, pix, qr, whatsapp }) {
  const [copiado, setCopiado] = useState(false);
  const aguardando = pedido.status === "aguardando_pagamento";
  const primeiroNome = pedido.cliente_nome.split(" ")[0];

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

  return (
    <AppShell config={config} titulo={`Pedido #${pedido.codigo}`} barraTopo={{ titulo: `Pedido #${pedido.codigo}`, voltar: "/pedidos" }}>
      <section className="px-5 pt-6">
        <div className="flex items-center justify-between gap-3">
          <p style={{ color: "var(--cacau-suave)" }}>Entrega {formatarData(pedido.data_entrega)}</p>
          <SeloStatus status={pedido.status} />
        </div>
        <h2 className="mt-2 text-[1.7rem] font-semibold leading-tight">
          {aguardando ? `Falta só o Pix, ${primeiroNome}` : `Obrigado, ${primeiroNome}!`}
        </h2>
        {!aguardando && <p className="mt-2 text-lg">{MENSAGEM[pedido.status]}</p>}
      </section>

      {aguardando && (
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
            <h3 className="text-lg font-semibold">2. Envie o comprovante</h3>
            <p className="mt-1" style={{ color: "var(--cacau-suave)" }}>
              Seu pedido é confirmado quando recebermos o comprovante.
            </p>
            {whatsapp ? (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="botao mt-4 w-full">
                Enviar comprovante no WhatsApp
              </a>
            ) : (
              <p className="mt-3 text-sm" style={{ color: "var(--cacau-suave)" }}>
                O WhatsApp da loja ainda não foi cadastrado.
              </p>
            )}
          </li>
        </ol>
      )}

      <section className="mt-8 px-5">
        <h3 className="titulo-secao text-base">Resumo do pedido</h3>
        <ul className="mt-3 space-y-2 text-lg">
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
      </section>
    </AppShell>
  );
}
