import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { adminFetch } from "@/lib/adminClient";

const CHAVE = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function chaveParaBytes(base64) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

// Liga/desliga notificações de pedidos neste aparelho
export default function Notificacoes() {
  const [estado, setEstado] = useState("carregando"); // carregando | indisponivel | ios | bloqueado | ativo | inativo
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    (async () => {
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const instalado = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !CHAVE) {
        return setEstado(ios && !instalado ? "ios" : "indisponivel");
      }
      if (Notification.permission === "denied") return setEstado("bloqueado");
      const reg = await navigator.serviceWorker.register("/sw.js");
      const sub = await reg.pushManager.getSubscription();
      setEstado(sub ? "ativo" : "inativo");
    })().catch(() => setEstado("indisponivel"));
  }, []);

  async function ativar() {
    setOcupado(true);
    setErro("");
    try {
      const permissao = await Notification.requestPermission();
      if (permissao !== "granted") {
        setEstado("bloqueado");
        return;
      }
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveParaBytes(CHAVE) });
      await adminFetch("/api/admin/notificacoes", { method: "POST", body: { inscricao: sub.toJSON() } });
      setEstado("ativo");
    } catch (e) {
      setErro(e.message || "Não foi possível ativar.");
    } finally {
      setOcupado(false);
    }
  }

  async function desativar() {
    setOcupado(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await adminFetch("/api/admin/notificacoes", { method: "DELETE", body: { endpoint: sub.endpoint } });
        await sub.unsubscribe();
      }
      setEstado("inativo");
    } finally {
      setOcupado(false);
    }
  }

  const textos = {
    carregando: "Verificando...",
    ativo: "Este aparelho recebe aviso de pedido novo e de Pix informado.",
    inativo: "Receba um aviso neste aparelho quando entrar pedido ou um cliente avisar que pagou.",
    bloqueado: "As notificações estão bloqueadas para este site. Libere nas configurações do navegador e recarregue a página.",
    ios: "No iPhone: toque em Compartilhar e em “Adicionar à Tela de Início”, abra o Margo pelo ícone e volte aqui para ativar.",
    indisponivel: "Este navegador não aceita notificações.",
  };

  return (
    <section className="mt-4 flex flex-col gap-3 rounded-3xl border border-[#efe6e6] p-5 sm:flex-row sm:items-center">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#f9e3e6]">
        {estado === "ativo" ? <Bell className="h-6 w-6" /> : <BellOff className="h-6 w-6" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-lg font-semibold">Avisos de pedidos</p>
        <p className="text-[#6e5146]">{textos[estado]}</p>
        {erro && <p className="mt-1 text-red-800">{erro}</p>}
      </div>
      {estado === "inativo" && (
        <button type="button" className="btn-primary py-2" disabled={ocupado} onClick={ativar}>
          {ocupado ? "Ativando..." : "Ativar neste aparelho"}
        </button>
      )}
      {estado === "ativo" && (
        <button type="button" className="text-[#85695e] underline" disabled={ocupado} onClick={desativar}>
          Desativar
        </button>
      )}
    </section>
  );
}
