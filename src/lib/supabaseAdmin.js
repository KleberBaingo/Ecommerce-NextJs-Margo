// Cliente do Supabase com a chave SECRETA. Só pode ser importado em código de
// servidor (pages/api, getServerSideProps). Nunca use em componentes.
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;

export const supabaseAdmin =
  url && secretKey
    ? createClient(url, secretKey, { auth: { persistSession: false } })
    : null;
