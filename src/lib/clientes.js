// Contas de clientes (login com Google). Só usado no servidor.
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/pages/api/auth/[...nextauth]";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const texto = (v, max) => {
  const t = String(v ?? "").trim().slice(0, max);
  return t || null;
};

/** Busca (ou cria no primeiro acesso) o cliente da sessão. Retorna null se não estiver logado. */
export async function clienteDaSessao(req, res) {
  const session = await getServerSession(req, res, authOptions);
  const email = session?.user?.email?.toLowerCase();
  if (!email || !supabaseAdmin) return null;

  // (sem maybeSingle: esta versão do cliente do Supabase trata "0 linhas" como erro)
  const { data: achados, error } = await supabaseAdmin.from("clientes").select("*").eq("email", email).limit(1);
  if (error) throw error;
  if (achados[0]) return achados[0];

  const { data: novo, error: erroNovo } = await supabaseAdmin
    .from("clientes")
    .upsert({ email, nome: texto(session.user.name, 80) }, { onConflict: "email" })
    .select("*")
    .single();
  if (erroNovo) throw erroNovo;
  return novo;
}

/** Atualiza os dados do cliente (só os campos enviados e preenchidos). */
export async function atualizarCliente(id, dados, { soVazios = false, atual = {} } = {}) {
  const campos = {};
  for (const [k, max] of [["nome", 80], ["telefone", 30], ["setor", 80]]) {
    if (!(k in dados)) continue;
    const v = texto(dados[k], max);
    if (soVazios && atual[k]) continue;
    if (v !== null || !soVazios) campos[k] = v;
  }
  if (!Object.keys(campos).length) return atual;
  const { data, error } = await supabaseAdmin
    .from("clientes")
    .update({ ...campos, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export function clientePublico(c) {
  return c ? { email: c.email, nome: c.nome || "", telefone: c.telefone || "", setor: c.setor || "" } : null;
}
