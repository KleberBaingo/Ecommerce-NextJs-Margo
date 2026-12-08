import { randomInt } from "crypto";

// Gera um código de 4 dígitos que não se repete entre os pedidos da mesma entrega.
// O banco também garante isso com um índice único; aqui tentamos de novo se colidir.
export async function garantirCodigoEntrega(db, pedido) {
  if (pedido.codigo_entrega) return pedido.codigo_entrega;
  for (let tentativa = 0; tentativa < 15; tentativa++) {
    const codigo = String(randomInt(0, 10000)).padStart(4, "0");
    const { data, error } = await db
      .from("pedidos")
      .update({ codigo_entrega: codigo })
      .eq("id", pedido.id)
      .is("codigo_entrega", null)
      .select("codigo_entrega")
      .maybeSingle();
    if (!error) return data?.codigo_entrega || codigo;
    if (error.code !== "23505") throw error; // 23505 = código repetido nesta entrega
  }
  throw new Error("Não foi possível gerar o código de entrega. Tente de novo.");
}
