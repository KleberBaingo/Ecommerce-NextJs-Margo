// Notificações no celular/computador dos administradores (Web Push)
// A versão 4 do web-push só tem exportações nomeadas (sem "default")
import * as webpush from "web-push";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const publica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const privada = process.env.VAPID_PRIVATE_KEY;

// Prepara as chaves só na hora de enviar e nunca deixa um erro aqui
// derrubar quem chamou (ex.: a criação de um pedido)
let preparado = null;
function preparar() {
  if (preparado !== null) return preparado;
  try {
    if (!publica || !privada) return (preparado = false);
    webpush.setVapidDetails("mailto:kleberdavidbaingo@gmail.com", publica, privada);
    preparado = true;
  } catch (err) {
    console.error("Avisos desligados: chaves inválidas", err?.message);
    preparado = false;
  }
  return preparado;
}

/** Envia para todos os aparelhos inscritos. Nunca derruba o pedido se falhar. */
export async function notificarAdmins({ titulo, corpo, url = "/admin" }) {
  if (!supabaseAdmin || !preparar()) return;
  try {
    const { data: inscricoes } = await supabaseAdmin.from("notificacoes_inscricoes").select("endpoint, chaves");
    const mensagem = JSON.stringify({ titulo, corpo, url });
    await Promise.all(
      (inscricoes || []).map(async (i) => {
        try {
          await webpush.sendNotification({ endpoint: i.endpoint, keys: i.chaves }, mensagem, { TTL: 60 * 60 * 24 });
        } catch (err) {
          // Aparelho desinscrito ou expirado: remove da lista
          if (err.statusCode === 404 || err.statusCode === 410) {
            await supabaseAdmin.from("notificacoes_inscricoes").delete().eq("endpoint", i.endpoint);
          } else {
            console.error("Falha ao notificar", err.statusCode, err.body);
          }
        }
      })
    );
  } catch (err) {
    console.error("Falha nas notificações", err);
  }
}
