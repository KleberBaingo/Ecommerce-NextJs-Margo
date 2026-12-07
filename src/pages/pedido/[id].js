import { useState } from "react";
import QRCode from "qrcode";
import LojaLayout from "@/components/loja/LojaLayout";
import { carregarConfig, carregarPedido, configPublica } from "@/lib/loja";
import { formatarData, formatarPreco } from "@/lib/entrega";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getServerSideProps({ params, res }) {
  res.setHeader("Cache-Control", "private, no-store");
  if (!UUID.test(params.id)) return { notFound: true };
  const config = await carregarConfig();
  const dados = await carregarPedido(params.id, config);
  if (!dados) return { notFound: true };
  const qr = dados.pix
    ? await QRCode.toDataURL(dados.pix, { margin: 1, width: 560, color: { dark: "#3a2117", light: "#ffffff" } })
    : null;
  return { props: { config: configPublica(config), ...dados, qr } };
}

const STATUS = {
  aguardando_pagamento: null,
  pago: "Pagamento confirmado. Seu pedido está garantido.",
  entregue: "Pedido entregue. Bom apetite!",
  cancelado: "Este pedido foi cancelado. Fale com a gente pelo WhatsApp se tiver dúvidas.",
};

export default function Pedido({ config, pedido, pix, qr, whatsapp }) {
  const [copiado, setCopiado] = useState(false);
  const aguardando = pedido.status === "aguardando_pagamento";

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
    <LojaLayout config={config} titulo={`Pedido #${pedido.codigo}`}>
      <section className="pt-10">
        <p className="font-medium" style={{ color: "var(--cacau-suave)" }}>
          Pedido #{pedido.codigo}, para {formatarData(pedido.data_entrega)}
        </p>
        <h1 className="fonte-marca mt-1 text-4xl leading-tight">
          {aguardando ? `Falta só o Pix, ${pedido.cliente_nome.split(" ")[0]}` : `Obrigado, ${pedido.cliente_nome.split(" ")[0]}!`}
        </h1>
        {!aguardando && (
          <p className="mt-4 rounded-2xl px-4 py-3 font-medium" style={{ background: "var(--pistache)" }}>
            {STATUS[pedido.status]}
          </p>
        )}
      </section>

      {aguardando && (
        <ol className="mt-8 space-y-8">
          <li>
            <h2 className="text-lg font-bold">1. Pague {formatarPreco(pedido.total)} no Pix</h2>
            {pix ? (
              <div className="mt-4 rounded-3xl bg-white p-5" style={{ border: "1.5px solid var(--glace)" }}>
                <img
                  src={qr}
                  alt={`QR Code Pix de ${formatarPreco(pedido.total)}`}
                  className="mx-auto aspect-square w-full max-w-[280px]"
                />
                <p className="mt-4 text-center text-sm" style={{ color: "var(--cacau-suave)" }}>
                  Abra o app do banco e escaneie o código, ou use o Pix copia e cola:
                </p>
                <p
                  className="mt-3 break-all rounded-xl px-3 py-2 font-mono text-xs"
                  style={{ background: "var(--cobertura)" }}
                >
                  {pix}
                </p>
                <button type="button" onClick={copiar} className="botao mt-3 w-full">
                  {copiado ? "Código copiado" : "Copiar código Pix"}
                </button>
              </div>
            ) : (
              <p className="mt-3">
                O Pix ainda não foi configurado pela loja. Combine o pagamento pelo WhatsApp.
              </p>
            )}
          </li>
          <li>
            <h2 className="text-lg font-bold">2. Envie o comprovante</h2>
            <p className="mt-1">Seu pedido é confirmado quando recebermos o comprovante.</p>
            {whatsapp ? (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="botao mt-4 w-full py-4 text-lg">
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

      <section className="mt-12">
        <h2 className="text-lg font-bold">Resumo</h2>
        <ul className="mt-3 space-y-2">
          {pedido.itens.map((i) => (
            <li key={i.id} className="flex justify-between gap-4">
              <span>
                {i.quantidade}× {i.nome}
              </span>
              <span>{formatarPreco(i.preco * i.quantidade)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between border-t pt-3 text-lg font-bold" style={{ borderColor: "var(--cacau)" }}>
          <span>Total</span>
          <span>{formatarPreco(pedido.total)}</span>
        </div>
        <p className="mt-6 text-sm" style={{ color: "var(--cacau-suave)" }}>
          Guarde este link para acompanhar o pedido.
        </p>
      </section>
    </LojaLayout>
  );
}
