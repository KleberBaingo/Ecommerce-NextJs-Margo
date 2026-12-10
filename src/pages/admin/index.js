import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { ChevronRight, LogOut, Store } from "lucide-react";
import Layout from "@/components/Layout";
import { ITENS_ADMIN } from "@/components/adminNav";

const DESCRICAO = {
  "/admin/orders": "Confirmar pagamentos e ver a lista de produção",
  "/admin/entregas": "Digitar o código do cliente e concluir",
  "/admin/products": "Bolos, preços e fotos",
  "/admin/categories": "Organizar o cardápio",
  "/admin/settings": "Pix, WhatsApp, prazo e aviso da loja",
};

export default function Home() {
  const { data: session } = useSession();
  const atalhos = ITENS_ADMIN.filter((i) => i.href !== "/admin");

  return (
    <Layout>
      <p className="text-[#85695e]">Painel da loja</p>
      <h1 className="!mb-0 !text-3xl font-semibold !text-[#4a2a1f]">Olá, {session?.user?.name?.split(" ")[0]}</h1>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {atalhos.map(({ href, rotulo, Icone }) => (
          <Link key={href} href={href} className="flex items-center gap-4 rounded-2xl border border-[#efe6e6] p-4 transition hover:border-[#e4b3ae] hover:bg-[#fbf5f4]">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#f9e3e6]">
              <Icone className="h-6 w-6" strokeWidth={1.8} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-semibold">{rotulo}</span>
              <span className="block text-sm text-[#85695e]">{DESCRICAO[href]}</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-[#85695e]" />
          </Link>
        ))}
        <Link href="/" className="flex items-center gap-4 rounded-2xl border border-[#efe6e6] p-4 transition hover:border-[#e4b3ae] hover:bg-[#fbf5f4]">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#f9e3e6]">
            <Store className="h-6 w-6" strokeWidth={1.8} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-semibold">Ver a loja</span>
            <span className="block text-sm text-[#85695e]">Como os clientes veem</span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-[#85695e]" />
        </Link>
      </div>

      <button
        type="button"
        onClick={() => signOut({ callbackUrl: "/admin" })}
        className="mt-8 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-[#85695e] hover:bg-[#fbf5f4] md:hidden"
      >
        <LogOut className="h-5 w-5" />
        Sair da conta ({session?.user?.email})
      </button>
    </Layout>
  );
}
