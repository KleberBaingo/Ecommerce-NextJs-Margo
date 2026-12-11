import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { DIAS, formatarData, formatarHora, formatarLimite, proximaEntrega } from "@/lib/entrega";

// Mensagens prontas para mandar no grupo da empresa pelo WhatsApp
export default function Lembrete({ config }) {
  const [tipo, setTipo] = useState("prazo");
  if (!config) return null;
  const site = typeof window !== "undefined" ? window.location.origin : "https://margo-bolos.vercel.app";
  const entrega = proximaEntrega(config);
  const nome = config.nome_loja || "Margo Bolos";
  const dia = DIAS[config.dia_entrega ?? 5];

  const mensagens = {
    prazo: entrega
      ? `🍰 ${nome}: os pedidos para ${formatarData(entrega.data)} vão até ${formatarLimite(config)}!\nEscolha seus bolos aqui: ${site}`
      : `🍰 ${nome}: confira o cardápio da semana: ${site}`,
    estoque: `🍰 Sobraram alguns bolos para a entrega de ${dia}! Dá para pedir até ${formatarHora(config.estoque_ate || "07:00")} de ${dia}, enquanto durar o estoque: ${site}`,
  };
  const link = `https://wa.me/?text=${encodeURIComponent(mensagens[tipo])}`;

  return (
    <section className="mt-4 rounded-3xl border border-[#efe6e6] p-5">
      <p className="text-lg font-semibold">Lembrete para o grupo da empresa</p>
      <div className="mt-2 inline-flex rounded-xl bg-[#fbf5f4] p-1">
        {[
          ["prazo", "Prazo da semana"],
          ["estoque", "Sobrou estoque"],
        ].map(([v, r]) => (
          <button
            key={v}
            type="button"
            onClick={() => setTipo(v)}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${tipo === v ? "bg-white shadow-sm" : "text-[#85695e]"}`}
          >
            {r}
          </button>
        ))}
      </div>
      <p className="mt-3 whitespace-pre-line rounded-xl bg-[#fbf5f4] p-3 text-[#4a2a1f]">{mensagens[tipo]}</p>
      <a href={link} target="_blank" rel="noopener noreferrer" className="btn-primary mt-3 inline-flex items-center gap-2 py-2">
        <MessageCircle className="h-5 w-5" /> Enviar no WhatsApp
      </a>
    </section>
  );
}
