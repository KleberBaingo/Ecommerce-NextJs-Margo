// Notificações no celular/computador dos administradores (Web Push)
import webpush from "web-push";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const publica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const privada = process.env.VAPID_PRIVATE_KEY;
const configurado = !!(publica && privada);
if (configurado) webpush.setVapidDetails("mailto:kleberdavidbaingo@gmail.com", publica, privada);

/** Envia para todos os aparelhos inscritos. Nunca derruba o pedido se falhar. */
export async function notificarAdmins({ titulo, corpo, url = "/admin" }) {
  if (!configurado || !supabaseAdmin) return;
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
